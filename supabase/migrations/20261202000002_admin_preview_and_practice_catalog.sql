-- ═══════════════════════════════════════════════════════════════════
-- Superuser preview only for mocks the user has not taken
-- ═══════════════════════════════════════════════════════════════════
-- Practice sessions are now recognised as attempts for a mock in the
-- catalog, so the View Leaderboard action disappears once practiced.
-- The admin_preview flag is only emitted when the viewer has no completed
-- session for that mock.
-- ═══════════════════════════════════════════════════════════════════

create or replace function public.get_mock_catalog (p_branch_id text)
    returns jsonb
    language sql
    stable
    security definer
    set search_path = 'public'
    as $$
    with user_sessions as (
        select distinct on (base_mock_id)
            base_mock_id,
            session_id,
            session_status,
            session_score,
            created_at
        from (
            select
                regexp_replace(t.paper_id, '(-r[0-9]+|-practice-[0-9]+)$', '') as base_mock_id,
                t.id as session_id,
                t.status as session_status,
                case when t.status = 'completed' then
                    t.score
                else
                    null
                end as session_score,
                t.created_at
            from
                public.topic_tests t
            where
                t.user_id = auth.uid ()
                and t.paper_id like 'mock-%') sub
        order by
            base_mock_id,
            created_at desc
),
active as (
    select
        id,
        topics[1] as label
    from
        public.topic_tests
    where
        user_id = auth.uid ()
        and upper(branch_id) = upper(p_branch_id)
        and status <> 'completed'
    limit 1
)
select
    coalesce(jsonb_agg(jsonb_build_object('mock_id', m.id, 'label', m.label, 'starts_at', m.starts_at, 'ends_at', m.starts_at + make_interval(secs => m.duration_seconds), 'duration_seconds', m.duration_seconds, 'question_count', (
                    select
                        count(*)
                    from public.mock_questions
                where
                    mock_id = m.id), 'total_marks', (
                    select
                        coalesce(sum(q.marks), 1)
                    from public.mock_questions mq
                    join public.questions q on q.id = mq.question_id
                where
                    mq.mock_id = m.id), 'attempt_min_tier', m.attempt_min_tier, 'post_min_tier', m.post_min_tier, 'series_number', m.series_number, 'blurb', m.blurb, 'announcement', m.announcement, 'is_live', now() >= m.starts_at
            and now() < m.starts_at + make_interval(secs => m.duration_seconds), 'results_released', now() >= m.starts_at + make_interval(secs => m.duration_seconds), 'can_attempt', auth.uid () is not null
and (m.attempt_min_tier = 0
    or public.get_my_tier () >= m.attempt_min_tier), 'attempt_lock_reason', case when auth.uid () is null then
    'login_required'
when m.attempt_min_tier > 0
    and public.get_my_tier () < m.attempt_min_tier then
    'tier_required'
else
    null
end, 'session_id', s.session_id, 'session_status', s.session_status, 'session_score', case when s.session_status = 'completed'
    and now() >= m.starts_at + make_interval(secs => m.duration_seconds) then
    s.session_score
else
    null
end, 'active_test_id', (
    select
        id
    from active), 'active_test_label', (
    select
        label
    from active))
order by m.series_number NULLS last, m.starts_at), '[]'::jsonb)
from
    public.mocks m
    left join user_sessions s on s.base_mock_id = m.id
where
    upper(m.branch) = upper(p_branch_id)
    and m.status in ('scheduled', 'live', 'archived');
$$;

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
    v_admin_preview boolean := false;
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

    -- Mark as an admin preview only when the superuser has not taken this
    -- mock (official attempt, re-attempt, or practice run).
    v_admin_preview := v_is_admin
        and not exists (
            select 1
            from public.topic_tests t
            where t.user_id = auth.uid ()
                and t.status = 'completed'
                and (t.paper_id = p_mock_id or t.paper_id like p_mock_id || '-%')
        );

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
                jsonb_build_object('admin_preview', v_admin_preview, 'top', (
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
