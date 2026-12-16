-- ═══════════════════════════════════════════════════════════════════
-- Leaderboard for a PYQ paper
-- ═══════════════════════════════════════════════════════════════════
-- Topic tests created from a PYQ paper store the stable paper id in
-- topic_tests.paper_id. Rank one completed attempt per user per paper.
-- ═══════════════════════════════════════════════════════════════════

create or replace function public.get_pyq_paper_leaderboard (
    p_paper_id text,
    p_duration_seconds integer default 0
)
    returns jsonb
    language plpgsql
    stable
    security definer
    set search_path = public
    as $$
declare
    v_user_id uuid := auth.uid ();
    v_label text;
begin
    if v_user_id is null
        or p_paper_id is null
        or btrim(p_paper_id) = '' then
        return jsonb_build_object('error', 'invalid_paper');
    end if;

    select
        topics [1]
    into
        v_label
    from public.topic_tests
    where
        paper_id = p_paper_id
        and status = 'completed'
    limit 1;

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
            from public.topic_tests
            where
                paper_id = p_paper_id
                and status = 'completed'
            order by
                user_id,
                created_at asc),
        timed as (
            select
                *,
                public.effective_attempt_seconds(
                    started_at,
                    completed_at,
                    question_seconds,
                    coalesce(p_duration_seconds, 0)
                ) as time_seconds
            from first_attempts
        ),
        ranked as (
            select
                *,
                row_number() over (
                    order by score desc,
                    time_seconds asc,
                    completed_at asc,
                    id asc
                ) as rank,
                count(*) over () as total_participants
            from timed
    )
        select
            jsonb_build_object(
                'paper_label', coalesce(v_label, p_paper_id),
                'top', (
                    select
                        coalesce(jsonb_agg(jsonb_build_object(
                                'rank', r.rank,
                                'user_id', r.user_id,
                                'username', u.username,
                                'name', u.name,
                                'avatar', u.avatar,
                                'tier', case when 'donor:tier-3' = any (u.notification_tags) then
                                    3
                                when 'donor:tier-2' = any (u.notification_tags) then
                                    2
                                when 'donor:tier-1' = any (u.notification_tags) then
                                    1
                                else
                                    0
                                end,
                                'score', r.score,
                                'time_seconds', r.time_seconds
                            ) order by r.rank), '[]'::jsonb)
                    from ranked r
                    join public.users u on u.id = r.user_id
                    where r.rank <= 100
                ),
                'my_rank', (
                    select rank
                    from ranked
                    where user_id = v_user_id
                ),
                'total_participants', (
                    select max(total_participants)
                    from ranked
                )
            ));
end;
$$;

revoke all on function public.get_pyq_paper_leaderboard (text, integer) from public;
grant execute on function public.get_pyq_paper_leaderboard (text, integer) to authenticated;
