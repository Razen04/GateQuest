begin;
select
    plan (10);
\set user_1    'f1000001-0000-4000-8000-000000000001'
\set user_2    'f1000002-0000-4000-8000-000000000002'
\set user_3    'f1000003-0000-4000-8000-000000000003'
\set paper     'gate-cs-2026-s1'
\set other     'gate-cs-2025-s1'
-- ─── Users (all free: no tier gate) ────────────────────────────────
insert into auth.users (id, email)
values
    (:'user_1', 'pyqlb1@test.com'),
    (:'user_2', 'pyqlb2@test.com'),
    (:'user_3', 'pyqlb3@test.com');
insert into public.users (id, username, name)
values
    (:'user_1', 'pyqlb1', 'One'),
    (:'user_2', 'pyqlb2', 'Two'),
    (:'user_3', 'pyqlb3', 'Three');
-- ─── Sessions ─────────────────────────────────────────────────────
-- u1: two completed attempts; only the first (score 60) must count.
insert into public.topic_tests (user_id, topics, total_questions, remaining_time_seconds, status, total_marks, branch_id, paper_id, record_activity, score, started_at, completed_at, created_at)
values
    (:'user_1', array['GATE CS 2026 Set 1'], 1, 0, 'completed', 100, 'cs', :'paper', false, 60, now() - interval '3 hours', now() - interval '2 hours', now() - interval '4 hours'),
    (:'user_1', array['GATE CS 2026 Set 1'], 1, 0, 'completed', 100, 'cs', :'paper', false, 95, now() - interval '1 hour', now(), now() - interval '2 hours');
-- u2: best score, fastest time, plus an attempt on a different paper.
insert into public.topic_tests (user_id, topics, total_questions, remaining_time_seconds, status, total_marks, branch_id, paper_id, record_activity, score, started_at, completed_at, created_at)
values
    (:'user_2', array['GATE CS 2026 Set 1'], 1, 0, 'completed', 100, 'cs', :'paper', false, 80, now() - interval '3 hours', now() - interval '2 hours - 10 minutes', now() - interval '4 hours'),
    (:'user_2', array['GATE CS 2025 Set 1'], 1, 0, 'completed', 100, 'cs', :'other', false, 100, now() - interval '3 hours', now() - interval '2 hours', now() - interval '4 hours');
-- u3: same score as u2 but slower, so time breaks the tie.
insert into public.topic_tests (user_id, topics, total_questions, remaining_time_seconds, status, total_marks, branch_id, paper_id, record_activity, score, started_at, completed_at, created_at)
values
    (:'user_3', array['GATE CS 2026 Set 1'], 1, 0, 'completed', 100, 'cs', :'paper', false, 80, now() - interval '3 hours', now() - interval '2 hours - 20 minutes', now() - interval '4 hours');
-- Caller is a free user (no donor tags).
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'user_1', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'user_1'::uuid, 'role', 'authenticated')::text, true);
select
    is (public.get_pyq_paper_leaderboard (:'paper', 10800) -> 'error',
        null,
        'free user can view the leaderboard');
select
    is (jsonb_array_length(public.get_pyq_paper_leaderboard (:'paper', 10800) -> 'top'),
        3,
        'only the three distinct first attempts for the exact paper are ranked');
select
    is ((public.get_pyq_paper_leaderboard (:'paper', 10800) ->> 'paper_label'),
        'GATE CS 2026 Set 1',
        'paper label comes from the stored session label');
select
    is ((public.get_pyq_paper_leaderboard (:'paper', 10800) ->> 'total_participants')::int,
        3,
        'total_participants counts first attempts only');
select
    is ((public.get_pyq_paper_leaderboard (:'paper', 10800) -> 'my_rank')::int,
        3,
        'caller rank uses first attempt, not the re-attempt');
select
    is ((public.get_pyq_paper_leaderboard (:'paper', 10800) -> 'top' -> 0 ->> 'user_id')::uuid,
        :'user_2'::uuid,
        'highest score ranks first');
select
    is ((public.get_pyq_paper_leaderboard (:'paper', 10800) -> 'top' -> 1 ->> 'user_id')::uuid,
        :'user_3'::uuid,
        'equal score is broken by faster time');
select
    is ((public.get_pyq_paper_leaderboard (:'paper', 10800) -> 'top' -> 2 ->> 'score')::int,
        60,
        'first attempt score is used, not the higher re-attempt');
select
    is ((public.get_pyq_paper_leaderboard (:'paper', 10800) -> 'top' -> 2 ->> 'user_id')::uuid,
        :'user_1'::uuid,
        'caller appears in the ranked list');
-- Blank paper id fails closed.
select
    is (public.get_pyq_paper_leaderboard ('', 10800) ->> 'error',
        'invalid_paper',
        'blank paper id returns invalid_paper');
rollback;
