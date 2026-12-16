create or replace function public.question_is_regular (p_question_id uuid)
    returns boolean
    language sql
    stable
    security definer
    set search_path = public
    as $$
    select not exists (
        select 1
        from public.mock_questions mq
        join public.mocks m on m.id = mq.mock_id
        where mq.question_id = p_question_id
            and coalesce(m.post_min_tier, 0) > 0
    );
$$;

revoke all on function public.question_is_regular (uuid) from public;
grant execute on function public.question_is_regular (uuid) to authenticated;
