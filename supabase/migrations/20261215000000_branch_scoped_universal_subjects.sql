-- ═══════════════════════════════════════════════════════════════════
-- Branch-scoped universal subjects
-- ═══════════════════════════════════════════════════════════════════
-- By default Aptitude and Engineering Mathematics only show questions
-- tagged with the user's branch. users.settings.allBranchQuestions = true
-- restores the previous all-branch behaviour. Counts, progress and daily
-- targets follow the same scope.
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

-- A question is in scope when it is tagged with the given branch, or when it
-- belongs to a universal subject and the given user enabled all-branch
-- questions. Default user is the caller; analytics for public profiles pass
-- the profile owner explicitly.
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
            when jsonb_typeof(q.metadata -> 'set') = 'array' then exists (
                select 1
                from jsonb_array_elements_text(q.metadata -> 'set') as tag(value)
                where upper(tag.value) = upper(coalesce(p_branch_id, ''))
            )
            else upper(coalesce(q.metadata ->> 'set', '')) = upper(coalesce(p_branch_id, ''))
        end
        or (
            public.user_all_branch_questions_for (p_user_id)
            and exists (
                select 1
                from public.subjects s
                where s.id = q.subject_id
                    and s.is_universal = true
            )
        )
    from public.questions q
    where q.id = p_question_id;
$$;

revoke all on function public.question_in_branch_scope (uuid, text, uuid) from public;
grant execute on function public.question_in_branch_scope (uuid, text, uuid) to authenticated;

create or replace function public.fetch_practice_questions (p_subject_id uuid, p_last_fetched_at timestamptz default null)
    returns setof public.questions
    language sql
    stable
    security definer
    set search_path = 'public'
    as $$
    select
        q.*
    from
        public.questions q
    where
        q.verified = true
        and q.subject_id = p_subject_id
        and (p_last_fetched_at is null
            or q.updated_at > p_last_fetched_at)
        and public.question_is_regular (q.id)
        and public.question_in_branch_scope (q.id, (
            select branch_id
            from public.user_goals
            where user_id = auth.uid ()
            limit 1
        ));
$$;

-- NOTE: p_total_seconds is accepted but IGNORED. The function computes
-- v_actual_count * 162. Fixing that is a separate concern.
create or replace function public.generate_topic_test (p_filters jsonb, p_question_count int, p_total_seconds int, p_already_attempted_questions boolean, p_branch_id text, p_record_activity boolean)
    returns jsonb
    language plpgsql
    security definer
    as $$
declare
    v_user_id uuid := auth.uid ();
    v_new_test_id uuid;
    v_existing_test_id uuid;
    v_actual_count int;
    v_total_marks int;
    v_topic_names text[];
    v_limit_new int := floor(p_question_count * 0.50);
    v_limit_rev int := floor(p_question_count * 0.30);
    v_limit_att int := p_question_count - (v_limit_new + v_limit_rev);
begin
    if v_user_id is null then
        raise exception 'not authenticated';
    end if;
    select
        id
    into
        v_existing_test_id
    from
        public.topic_tests
    where
        user_id = v_user_id
        and branch_id = p_branch_id
        and status != 'completed'
    limit 1;
    if v_existing_test_id is not null then
        return jsonb_build_object('error', 'an active test already exists for this branch', 'test_id', v_existing_test_id, 'status', 'active_exists');
    end if;
    select
        array_agg(distinct topic)
    into
        v_topic_names
    from
        jsonb_to_recordset(p_filters) as f (topic text);
    drop table if exists temp_selected_questions;
    create TEMP table temp_selected_questions on commit drop as
    with filter_params as (
        select
            subject_id,
            topic
        from
            jsonb_to_recordset(p_filters) as f (subject_id uuid,
                topic text)
),
user_history as (
    select distinct
        question_id
    from
        public.user_question_activity
    where
        user_id = v_user_id
),
revision_queue as (
    select
        question_id
    from
        public.user_incorrect_queue
    where
        user_id = v_user_id
        and box = 1
),
pool as (
    select
        q.id,
        q.marks,
        q.subject_id,
        q.topic,
        (uh.question_id is not null) as is_attempted,
        (rq.question_id is not null) as is_revision
from
    public.questions q
    inner join filter_params fp on q.subject_id = fp.subject_id
        and q.topic = fp.topic
    left join user_history uh on q.id = uh.question_id
        left join revision_queue rq on q.id = rq.question_id
    where
        q.verified = true
        and public.question_is_regular (q.id)
        and public.question_in_branch_scope (q.id, p_branch_id)
),
bucket_new as (
    select
        id,
        marks,
        1 as priority
    from
        pool
    where
        not is_attempted
    order by
        random()
    limit v_limit_new
),
bucket_rev as (
    select
        id,
        marks,
        2 as priority
    from
        pool
    where
        p_already_attempted_questions
        and is_revision
        and id not in (
            select
                id
            from
                bucket_new)
        order by
            random()
        limit v_limit_rev
),
bucket_att as (
    select
        id,
        marks,
        3 as priority
    from
        pool
    where
        id not in (
            select
                id
            from
                bucket_new
            union
            select
                id
            from
                bucket_rev)
            and (p_already_attempted_questions
                or not is_attempted)
        order by
            random()
        limit p_question_count
)
select
    id, marks
from (
    select
        *
    from
        bucket_new
    union all
    select
        *
    from
        bucket_rev
    union all
    select
        *
    from
        bucket_att) combined
limit p_question_count;
    get diagnostics v_actual_count = row_count;
    if v_actual_count = 0 then
        raise exception 'no questions found matching these filters';
    end if;
insert into public.topic_tests (user_id, topics, total_questions, remaining_time_seconds, status, total_marks, branch_id, record_activity)
    values (v_user_id, v_topic_names, v_actual_count, (v_actual_count * 162), 'created', 0, p_branch_id, coalesce(p_record_activity, true))
returning
    id
into
    v_new_test_id;
insert into public.topic_tests_attempts (session_id, question_id, attempt_order, status)
select
    v_new_test_id,
    id,
    row_number() over (),
    'unvisited'
from
    temp_selected_questions;
    select
        coalesce(sum(marks), 0)
    into
        v_total_marks
    from
        temp_selected_questions;
    update
        public.topic_tests
    set
        total_marks = v_total_marks
    where
        id = v_new_test_id;
    return jsonb_build_object('test_id', v_new_test_id, 'actual_count', v_actual_count, 'total_marks', v_total_marks);
end;
$$;

create or replace function public.get_topic_counts (p_subject_id uuid)
    returns table (
        topic text,
        question_count bigint,
        unattempted_count bigint,
        subject_id uuid)
    language plpgsql
    as $$
declare
    v_user_version int;
    v_branch_id text;
begin
    select
        version_number
    into
        v_user_version
    from
        users
    where
        id = auth.uid ();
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
        q.topic,
        COUNT(*) as question_count,
        COUNT(*) filter (where not exists (
            select
                1 from user_question_activity uqa where uqa.question_id = q.id
                and uqa.user_id = auth.uid ()
                and uqa.user_version_number = v_user_version)) as unattempted_count,
    p_subject_id as subject_id
from
    questions q
where
    q.subject_id = p_subject_id
        and q.topic is not null
        and q.verified = true
        and public.question_is_regular (q.id)
        and public.question_in_branch_scope (q.id, v_branch_id)
        group by
            q.topic;
end;
$$;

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
        public.question_in_branch_scope (q.id, v_branch_id)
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
        and public.question_in_branch_scope (q.id, v_current_branch_id)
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
                and (public.question_in_branch_scope (q.id, p_branch_id)
                    or (not coalesce(s.is_universal, false)
                        and expanded_tags.tag = any (p_target_exams)))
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
            and (public.question_in_branch_scope (q.id, p_branch_id)
                or (not coalesce(s.is_universal, false)
                    and expanded_tags.tag = any (p_target_exams)))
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

create or replace function internal_calc_exam_stats(
    p_user_id uuid,
    p_version_number int
)
returns jsonb
language plpgsql
security definer
as $$
declare
    v_final_stats jsonb;
    v_branch_id text;
begin
    select
        branch_id
    into
        v_branch_id
    from public.user_goals
    where user_id = p_user_id
      and is_active = true
    limit 1;

    with active_goal as (
        select target_exams
        from public.user_goals
        where user_id = p_user_id
          and is_active = true
        limit 1
    ),

    -- Exams currently selected by the user's active goal
    user_target_exams as (
        select distinct
            lower(te.exam_id) as exam_id
        from active_goal ag
        cross join jsonb_array_elements_text(ag.target_exams) as te(exam_id)
    ),

    -- Subjects currently belonging to the user's active goal
    goal_subjects as (
        select distinct subject_id
        from internal_get_user_goal_subjects(p_user_id)
    ),

    /*
     * Valid subject/exam combinations for the current goal.
     *
     * The helper determines whether the subject belongs to the goal.
     * exams_subjects determines whether that subject belongs to that exam.
     */
    exam_subjects as (
        select distinct
            ute.exam_id,
            s.id as subject_id,
            s.name as subject_name,
            s.slug as subject_slug,
            s.icon_name,
            s.theme_color
        from user_target_exams ute
        join public.exams_subjects es
            on lower(es.exams_id) = ute.exam_id
        join goal_subjects gs
            on gs.subject_id = es.subject_id
        join public.subjects s
            on s.id = gs.subject_id
    ),

    /*
     * Total available questions per exam + subject.
     */
    exam_question_counts as (
        select
            es.exam_id,
            q.subject_id,
            count(q.id)::int as available_count
        from exam_subjects es
        join public.questions q
            on q.subject_id = es.subject_id
        where (
            (
                jsonb_typeof(q.metadata->'exam') = 'array'
                and q.metadata->'exam' @> jsonb_build_array(upper(es.exam_id))
            )
            or
            (
                jsonb_typeof(q.metadata->'exam') = 'string'
                and lower(q.metadata->>'exam') = es.exam_id
            )
        )
        and public.question_in_branch_scope (q.id, v_branch_id, p_user_id)
        group by
            es.exam_id,
            q.subject_id
    ),

    /*
     * User's first-attempt statistics per exam + subject.
     */
    subject_activity as (
        select
            es.exam_id,
            q.subject_id,
            count(uqa.id)::int as attempted,
            sum(
                case
                    when uqa.was_correct then 1
                    else 0
                end
            )::int as correct
        from public.user_question_activity uqa
        join public.questions q
            on q.id = uqa.question_id
        join exam_subjects es
            on es.subject_id = q.subject_id
        where uqa.user_id = p_user_id
          and uqa.user_version_number = p_version_number
          and uqa.attempt_number = 1
          and (
              (
                  jsonb_typeof(q.metadata->'exam') = 'array'
                  and q.metadata->'exam' @> jsonb_build_array(upper(es.exam_id))
              )
              or
              (
                  jsonb_typeof(q.metadata->'exam') = 'string'
                  and lower(q.metadata->>'exam') = es.exam_id
              )
          )
          and public.question_in_branch_scope (q.id, v_branch_id, p_user_id)
        group by
            es.exam_id,
            q.subject_id
    ),

    /*
     * Combine availability + activity.
     */
    exam_agg as (
        select
            es.exam_id,

            jsonb_agg(
                jsonb_build_object(
                    'subject_name', es.subject_name,
                    'subject_slug', es.subject_slug,
                    'icon_name', es.icon_name,
                    'theme_color', es.theme_color,

                    'attempted',
                        coalesce(sa.attempted, 0),

                    'correct',
                        coalesce(sa.correct, 0),

                    'accuracy',
                        case
                            when coalesce(sa.attempted, 0) > 0
                            then least(
                                100,
                                round(
                                    coalesce(sa.correct, 0) * 100.0
                                    / nullif(sa.attempted, 0)
                                )
                            )::int
                            else 0
                        end,

                    'total_available',
                        coalesce(eqc.available_count, 0),

                    'progress',
                        case
                            when coalesce(eqc.available_count, 0) > 0
                            then least(
                                100,
                                round(
                                    coalesce(sa.attempted, 0) * 100.0
                                    / nullif(eqc.available_count, 0)
                                )
                            )::int
                            else 0
                        end
                )
                order by es.subject_name
            ) as subjects_array,

            sum(
                coalesce(eqc.available_count, 0)
            )::int as total_available,

            sum(
                coalesce(sa.attempted, 0)
            )::int as overall_attempted,

            sum(
                coalesce(sa.correct, 0)
            )::int as overall_correct

        from exam_subjects es

        left join exam_question_counts eqc
            on eqc.exam_id = es.exam_id
           and eqc.subject_id = es.subject_id

        left join subject_activity sa
            on sa.exam_id = es.exam_id
           and sa.subject_id = es.subject_id

        group by es.exam_id
    )

    /*
     * Build:
     *
     * {
     *   "gate": {
     *      ...
     *   },
     *   "isro": {
     *      ...
     *   }
     * }
     */
    select jsonb_object_agg(
        ea.exam_id,
        jsonb_build_object(
            'overall_attempted',
                coalesce(ea.overall_attempted, 0),

            'overall_accuracy',
                case
                    when coalesce(ea.overall_attempted, 0) > 0
                    then least(
                        100,
                        round(
                            coalesce(ea.overall_correct, 0) * 100.0
                            / nullif(ea.overall_attempted, 0)
                        )
                    )::int
                    else 0
                end,

            'total_available',
                coalesce(ea.total_available, 0),

            'subjects',
                coalesce(
                    ea.subjects_array,
                    '[]'::jsonb
                )
        )
    )
    into v_final_stats
    from exam_agg ea;

    return coalesce(
        v_final_stats,
        '{}'::jsonb
    );

end;
$$;

create or replace function internal_calc_global_stats(
    p_user_id uuid,
    p_version_number int
)
returns jsonb
language plpgsql
security definer
as $$
declare
    v_global_stats jsonb;
    v_branch_id text;
begin
    select
        branch_id
    into
        v_branch_id
    from public.user_goals
    where user_id = p_user_id
      and is_active = true
    limit 1;

    /*
     * Subjects belonging to the user's CURRENT active goal.
     *
     * This is the single source of truth for goal membership.
     */
    with goal_subjects as (
        select distinct subject_id
        from internal_get_user_goal_subjects(p_user_id)
    ),

    /*
     * Overall statistics are restricted to questions
     * belonging to the current goal.
     */
    overall as (
        select
            count(distinct uqa.question_id)::int as total_unique_solved,

            count(uqa.id)::int as total_attempts,

            coalesce(
                round(
                    sum(
                        case
                            when uqa.was_correct then 1
                            else 0
                        end
                    ) * 100.0
                    / nullif(count(uqa.id), 0)
                ),
                0
            )::int as overall_accuracy

        from public.user_question_activity uqa

        join public.questions q
            on q.id = uqa.question_id

        join goal_subjects gs
            on gs.subject_id = q.subject_id

        where uqa.user_id = p_user_id
          and uqa.user_version_number = p_version_number
          and public.question_in_branch_scope (q.id, v_branch_id, p_user_id)
    ),

    /*
     * Total available questions per question type,
     * restricted to the current goal subjects.
     */
    total_available_by_type as (
        select
            q.question_type as q_type,
            count(*)::int as total_available

        from public.questions q

        join goal_subjects gs
            on gs.subject_id = q.subject_id

        where public.question_in_branch_scope (q.id, v_branch_id, p_user_id)
        group by q.question_type
    ),

    /*
     * User activity per question type,
     * restricted to the current goal subjects.
     */
    type_counts as (
        select
            q.question_type as q_type,

            count(distinct uqa.question_id)::int as solved,

            coalesce(
                round(
                    sum(
                        case
                            when uqa.was_correct then 1
                            else 0
                        end
                    ) * 100.0
                    / nullif(count(uqa.id), 0)
                ),
                0
            )::int as accuracy

        from public.user_question_activity uqa

        join public.questions q
            on q.id = uqa.question_id

        join goal_subjects gs
            on gs.subject_id = q.subject_id

        where uqa.user_id = p_user_id
          and uqa.user_version_number = p_version_number
          and public.question_in_branch_scope (q.id, v_branch_id, p_user_id)

        group by q.question_type
    ),

    /*
     * Combine availability and activity.
     *
     * Types with available questions but no user activity
     * still appear with solved = 0 and accuracy = 0.
     */
    type_agg as (
        select
            coalesce(
                jsonb_agg(
                    jsonb_build_object(
                        'type', t.q_type,
                        'solved', coalesce(c.solved, 0),
                        'total_available', t.total_available,
                        'accuracy', coalesce(c.accuracy, 0)
                    )
                    order by t.q_type
                ),
                '[]'::jsonb
            ) as qt

        from total_available_by_type t

        left join type_counts c
            on c.q_type = t.q_type
    )

    select jsonb_build_object(
        'total_unique_solved',
            coalesce(o.total_unique_solved, 0),

        'total_attempts',
            coalesce(o.total_attempts, 0),

        'overall_accuracy',
            coalesce(o.overall_accuracy, 0),

        'question_types',
            ta.qt

    )
    into v_global_stats

    from overall o
    cross join type_agg ta;

    return coalesce(
        v_global_stats,
        '{}'::jsonb
    );

end;
$$;
