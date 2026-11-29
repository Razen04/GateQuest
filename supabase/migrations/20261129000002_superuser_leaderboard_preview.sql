-- ═══════════════════════════════════════════════════════════════════
-- Single superuser: private leaderboard preview
-- ═══════════════════════════════════════════════════════════════════
-- `notification_tags` is not client-writable (column lockdown), so a
-- `role:superuser` tag is a safe server-side marker. The leaderboard RPC
-- skips embargo/tier gates for that account and flags the response so the
-- UI can visibly label it as an admin preview.
-- ═══════════════════════════════════════════════════════════════════

create or replace function public.is_superuser ()
    returns boolean
    language sql
    stable
    security definer
    set search_path = public
    as $$
    select exists (
        select 1
        from public.users u
        where u.id = auth.uid ()
            and u.deleted_at is null
            and 'role:superuser' = any (coalesce(u.notification_tags, array[]::text[]))
    );
$$;

grant execute on function public.is_superuser () to authenticated;

-- One-time bootstrap for the single superuser account.
update public.users
set notification_tags = case
    when 'role:superuser' = any (coalesce(notification_tags, array[]::text[])) then notification_tags
    else coalesce(notification_tags, array[]::text[]) || array['role:superuser'::text]
    end
where id = 'c53af76f-13bf-4b7f-a136-27aaf2e838c3'::uuid;

create or replace function public.get_mock_leaderboard (p_mock_id text)
    returns jsonb
    language plpgsql
    stable
    security definer
    set search_path = 'public'
    as $$
declare
    v_window_end timestamptz;
    v_post_min_tier smallint;
    v_is_admin boolean := public.is_superuser ();
begin
    select
        m.starts_at + make_interval (secs => m.duration_seconds),
        m.post_min_tier
    into
        v_window_end,
        v_post_min_tier
    from
        public.mocks m
    where
        m.id = p_mock_id;
    if not FOUND then
        return jsonb_build_object('error', 'mock_not_found');
    end if;

    -- The superuser can preview any leaderboard before release/tier unlock.
    if not v_is_admin then
        if now() < v_window_end then
            return jsonb_build_object('error', 'embargoed', 'results_at', v_window_end);
        end if;
        if v_post_min_tier > 0 and coalesce(public.get_my_tier (), 0) < v_post_min_tier then
            return jsonb_build_object('error', 'tier_required', 'min_tier', v_post_min_tier);
        end if;
    end if;

    return ( with first_attempts as (
            select distinct on (user_id)
                user_id,
                id,
                score,
                remaining_time_seconds,
                started_at,
                created_at,
                completed_at
            from
                public.topic_tests
            where
                paper_id = p_mock_id
                and status = 'completed'
            order by
                user_id,
                created_at asc),
        ranked as (
            select
                *,
                greatest(
                    0,
                    extract(epoch from (
                        completed_at - coalesce(started_at, created_at)
                    ))::int
                ) as time_seconds,
                row_number() over (order by score desc,
                    remaining_time_seconds desc,
                    completed_at asc,
                    id asc) as rank,
                count(*) over () as total_participants
            from
                first_attempts
    )
            select
                jsonb_build_object('admin_preview', v_is_admin, 'top', (
                        select
                            coalesce(jsonb_agg(jsonb_build_object('rank', r.rank, 'user_id', r.user_id, 'username', u.username, 'name', u.name, 'avatar', u.avatar, 'tier', case when 'donor:tier-3' = any (u.notification_tags) then
                                                3
                                            when 'donor:tier-2' = any (u.notification_tags) then
                                                2
                                            when 'donor:tier-1' = any (u.notification_tags) then
                                                1
                                            else
                                                0
                                            end, 'score', r.score, 'time_seconds', r.time_seconds)
                                    order by r.rank), '[]'::jsonb)
                        from ranked r
                        join public.users u on u.id = r.user_id
                        where
                            r.rank <= 100), 'my_rank', (
                            select
                                rank
                            from ranked
                            where
                                user_id = auth.uid ()), 'total_participants', (
                            select
                                max(total_participants)
                            from ranked)));
end;
$$;
