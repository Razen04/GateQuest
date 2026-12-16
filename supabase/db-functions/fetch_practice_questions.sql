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
                and is_active = true
            limit 1
        ));
$$;
