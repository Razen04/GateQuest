-- ═══════════════════════════════════════════════════════════════════
-- Fix branch scope for core subjects
-- ═══════════════════════════════════════════════════════════════════
-- Only universal subjects carry branch-tagged questions. Core subjects
-- are already branch-specific through branch_subjects, so the branch
-- rule must not filter them out.
-- ═══════════════════════════════════════════════════════════════════

create or replace function public.user_all_branch_questions_for (p_user_id uuid)
    returns boolean
    language sql
    stable
    security definer
    set search_path = public
    as $$
    select coalesce((
        select (u.settings ->> 'allBranchQuestions')::boolean
        from public.users u
        where u.id = p_user_id
    ), false);
$$;

create or replace function public.user_all_branch_questions ()
    returns boolean
    language sql
    stable
    security definer
    set search_path = public
    as $$
    select public.user_all_branch_questions_for (auth.uid ());
$$;

revoke all on function public.user_all_branch_questions () from public;
grant execute on function public.user_all_branch_questions () to authenticated;
revoke all on function public.user_all_branch_questions_for (uuid) from public;
grant execute on function public.user_all_branch_questions_for (uuid) to authenticated;

-- Only universal subjects carry branch-tagged questions. Core subjects are
-- already branch-specific through branch_subjects, so they stay untouched;
-- their metadata.set holds paper-set numbers (or nothing), not branch codes.
-- For universal subjects, a question is in scope when tagged with the user's
-- branch or when the user enabled all-branch questions. Analytics for public
-- profiles pass the profile owner explicitly.
create or replace function public.question_in_branch_scope (
    p_question_id uuid,
    p_branch_id text,
    p_user_id uuid default auth.uid ()
)
    returns boolean
    language sql
    stable
    security definer
    set search_path = public
    as $$
    select
        case
            when not exists (
                select 1
                from public.subjects s
                where s.id = q.subject_id
                    and s.is_universal = true
            ) then true
            when jsonb_typeof(q.metadata -> 'set') = 'array' then exists (
                select 1
                from jsonb_array_elements_text(q.metadata -> 'set') as tag(value)
                where upper(tag.value) = upper(coalesce(p_branch_id, ''))
            )
            else upper(coalesce(q.metadata ->> 'set', '')) = upper(coalesce(p_branch_id, ''))
        end
        or public.user_all_branch_questions_for (p_user_id)
    from public.questions q
    where q.id = p_question_id;
$$;

revoke all on function public.question_in_branch_scope (uuid, text, uuid) from public;
grant execute on function public.question_in_branch_scope (uuid, text, uuid) to authenticated;

create or replace function public.get_exam_subject_counts (target_exams text[])
    returns table (
        subject_id uuid,
        exam_specific_count bigint
    )
    as $$
declare
    v_branch_id text;
begin
    select
        branch_id
    into
        v_branch_id
    from
        public.user_goals
    where
        user_id = auth.uid ()
    limit 1;
    return query
    select
        q.subject_id,
        COUNT(distinct q.id) as exam_specific_count
    from
        questions q
        join subjects s on q.subject_id = s.id
        cross join lateral jsonb_array_elements_text(
            case when jsonb_typeof(q.metadata -> 'exam') = 'array' then
                q.metadata -> 'exam'
            when q.metadata -> 'exam' is not null then
                jsonb_build_array(q.metadata ->> 'exam')
            else
                '["GATE"]'::jsonb
            end) as expanded_tags (tag)
where (
        (coalesce(s.is_universal, false)
            and public.question_in_branch_scope (q.id, v_branch_id))
        or (not coalesce(s.is_universal, false)
            and expanded_tags.tag = any (target_exams))
    )
        and q.verified = true
        and public.question_is_regular (q.id)
        group by
            q.subject_id;
end;
$$
language plpgsql;

create or replace function public.get_critical_question_count (p_valid_subjects uuid[])
    returns integer
    as $$
declare
    v_count integer;
    v_current_branch_id text;
begin
    select
        branch_id
    into
        v_current_branch_id
    from
        public.user_goals
    where
        user_id = auth.uid ()
    limit 1;
    select
        COUNT(distinct uiq.question_id)
    into
        v_count
    from
        user_incorrect_queue uiq
        join questions q on uiq.question_id = q.id
        join subjects s on q.subject_id = s.id
    where
        uiq.user_id = auth.uid ()
        and uiq.next_review_at <= NOW()
        and q.subject_id = any (p_valid_subjects)
        and q.verified = true
        and (
            (not coalesce(s.is_universal, false)
                and q.metadata ->> 'set' = UPPER(v_current_branch_id))
            or (coalesce(s.is_universal, false)
                and public.question_in_branch_scope (q.id, v_current_branch_id))
        )
        and public.question_is_regular (q.id);
    return v_count;
end;
$$
language plpgsql;

create or replace function public.generate_weekly_revision_set (p_valid_subjects uuid[], p_target_exams text[], p_branch_id text)
    returns json
    as $$
declare
    v_user_id uuid;
    v_set_id uuid;
    v_start_of_week date;
    v_questions_added int;
    v_has_eligible boolean;
begin
    v_user_id := auth.uid ();
    if v_user_id is null then
        raise exception 'Not authenticated';
    end if;
    v_start_of_week := (current_date - EXTRACT(DOW from current_date)::int)::date;
    -- Existing set for this week?
    select
        id
    into
        v_set_id
    from
        weekly_revision_set
    where
        generated_for = v_user_id
        and start_of_week = v_start_of_week
        and branch_id = p_branch_id;
    if v_set_id is not null then
        return json_build_object('success', true, 'status', 'existing', 'message', 'Set already present for this week.');
    end if;
    -- Quick eligibility check.
    select
        exists (
            select
                1
            from
                user_incorrect_queue uiq
                join questions q on uiq.question_id = q.id
                join subjects s on q.subject_id = s.id
                cross join lateral jsonb_array_elements_text(
                    case when jsonb_typeof(q.metadata -> 'exam') = 'array' then
                        q.metadata -> 'exam'
                    when q.metadata -> 'exam' is not null then
                        jsonb_build_array(q.metadata ->> 'exam')
                    else
                        '[]'::jsonb
                    end) as expanded_tags (tag)
            where
                uiq.user_id = v_user_id
                and uiq.next_review_at <= NOW()
                and q.subject_id = any (p_valid_subjects)
                and q.verified = true
                and (
                    (coalesce(s.is_universal, false)
                        and public.question_in_branch_scope (q.id, p_branch_id, v_user_id))
                    or (not coalesce(s.is_universal, false)
                        and (q.metadata ->> 'set' = UPPER(p_branch_id)
                            or expanded_tags.tag = any (p_target_exams)))
                )
                and public.question_is_regular (q.id)
                    limit 1)
        into
            v_has_eligible;
    if not v_has_eligible then
        return json_build_object('success', true, 'status', 'empty', 'message', 'No questions due for review this week.');
    end if;
    -- Create the set header.
    insert into weekly_revision_set (generated_for, start_of_week, status, created_at, exam_tags, branch_id)
        values (v_user_id, v_start_of_week, 'pending', now(), p_target_exams, p_branch_id)
    returning
        id
    into
        v_set_id;
    with RankedQueue as (
        select distinct on (uiq.question_id)
            uiq.question_id,
            uiq.box,
            uiq.added_at
        from
            user_incorrect_queue uiq
            join questions q on uiq.question_id = q.id
            join subjects s on q.subject_id = s.id
            cross join lateral jsonb_array_elements_text(
                case when jsonb_typeof(q.metadata -> 'exam') = 'array' then
                    q.metadata -> 'exam'
                when q.metadata -> 'exam' is not null then
                    jsonb_build_array(q.metadata ->> 'exam')
                else
                    '[]'::jsonb
                end) as expanded_tags (tag)
        where
            uiq.user_id = v_user_id
            and uiq.next_review_at <= NOW()
            and q.subject_id = any (p_valid_subjects)
            and q.verified = true
            and (
                (coalesce(s.is_universal, false)
                    and public.question_in_branch_scope (q.id, p_branch_id, v_user_id))
                or (not coalesce(s.is_universal, false)
                    and (q.metadata ->> 'set' = UPPER(p_branch_id)
                        or expanded_tags.tag = any (p_target_exams)))
            )
            and public.question_is_regular (q.id))
        insert into revision_set_questions (set_id, question_id)
    select
        v_set_id,
        question_id
    from
        RankedQueue
    order by
        box asc,
        added_at asc
    limit 30;
    GET DIAGNOSTICS v_questions_added = ROW_COUNT;
    update
        weekly_revision_set
    set
        total_questions = v_questions_added
    where
        id = v_set_id;
    return json_build_object('success', true, 'status', 'created', 'message', 'Generated new smart revision set.');
exception
    when others then
        raise exception 'Failed to generate revision set: %', SQLERRM;
end;

$$
language plpgsql;
