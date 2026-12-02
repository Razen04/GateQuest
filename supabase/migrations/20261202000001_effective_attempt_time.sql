-- ═══════════════════════════════════════════════════════════════════
-- Effective attempt time: wall-clock or per-question timers
-- ═══════════════════════════════════════════════════════════════════
-- Client-side per-question timers can drift and over-count, while
-- started_at/completed_at can be missing or wrong on resumed sessions.
-- Use wall-clock time when the two agree within 25%; otherwise fall back
-- to the sum of per-question timers, capped at the mock window duration.
-- ═══════════════════════════════════════════════════════════════════

create or replace function public.effective_attempt_seconds (
    p_started_at timestamptz,
    p_completed_at timestamptz,
    p_question_seconds integer,
    p_window_seconds integer
)
    returns integer
    language sql
    immutable
    set search_path = public
    as $$
    with values_ as (
        select
            greatest(
                0,
                coalesce(
                    extract(epoch from (p_completed_at - coalesce(p_started_at, p_completed_at)))::int,
                    0
                )
            ) as wall,
            greatest(0, coalesce(p_question_seconds, 0)) as question_seconds,
            greatest(0, coalesce(p_window_seconds, 0)) as cap
    ),
    clamped as (
        select
            wall,
            case when cap > 0 then least(question_seconds, cap) else question_seconds end as qs
        from values_
    )
    select
        case
            when qs <= 0 then wall
            when wall <= 0 then qs
            when abs(wall - qs) <= greatest(wall, qs) * 0.25 then wall
            else qs
        end
    from clamped;
$$;

grant execute on function public.effective_attempt_seconds (timestamptz, timestamptz, integer, integer) to authenticated;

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
    v_duration_seconds integer;
    v_is_admin boolean := public.is_superuser ();
begin
    select
        m.starts_at + make_interval (secs => m.duration_seconds),
        m.post_min_tier,
        coalesce(m.duration_seconds, 0)::int
    into
        v_window_end,
        v_post_min_tier,
        v_duration_seconds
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
                completed_at,
                coalesce((
                    select sum(a.time_spent_seconds)
                    from public.topic_tests_attempts a
                    where a.session_id = topic_tests.id
                ), 0)::int as question_seconds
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
                public.effective_attempt_seconds(
                    started_at,
                    completed_at,
                    question_seconds,
                    v_duration_seconds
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
