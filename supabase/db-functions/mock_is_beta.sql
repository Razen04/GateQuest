create or replace function public.mock_is_beta (p_mock_id text)
    returns boolean
    language sql
    stable
    security definer
    set search_path = public
    as $$
    select exists (
        select 1
        from public.mocks m
        where m.id = p_mock_id
            and coalesce(m.post_min_tier, 0) = 0
    );
$$;

revoke all on function public.mock_is_beta (text) from public;
grant execute on function public.mock_is_beta (text) to authenticated;
