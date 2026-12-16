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

-- Subjects whose questions are split across branches. Engineering
-- Mathematics is deliberately not flagged universal so XL students do not
-- receive it, so the slugs are the source of truth rather than
-- is_universal.
create or replace function public.subject_has_branch_questions (p_subject_id uuid)
    returns boolean
    language sql
    stable
    security definer
    set search_path = public
    as $$
    select exists (
        select 1
        from public.subjects s
        where s.id = p_subject_id
            and s.slug in ('aptitude', 'eng-maths')
    );
$$;

revoke all on function public.subject_has_branch_questions (uuid) from public;
grant execute on function public.subject_has_branch_questions (uuid) to authenticated;

-- Only shared subjects carry branch-tagged questions. Core subjects are
-- already branch-specific through branch_subjects, so they stay untouched;
-- their metadata.set holds paper-set numbers (or nothing), not branch codes.
-- For shared subjects, a question is in scope when tagged with the user's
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
            when not public.subject_has_branch_questions (q.subject_id) then true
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
