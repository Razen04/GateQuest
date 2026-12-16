begin;
select
    plan (6);
\set heat_user  'a3000001-0000-4000-8000-000000000001'
\set subject_id '33333333-3333-3333-3333-333333333333'
\set question_id 'a3000002-0000-4000-8000-000000000002'
-- ─── Fixtures ─────────────────────────────────────────────────────
-- The test database is rebuilt from migrations without seed rows, so the
-- subject/goal mappings the heatmap relies on must be created here.
insert into public.exams (id, name, short_name)
values
    ('gate', 'GATE', 'GATE')
on conflict
    do nothing;
insert into public.branches (id, name)
values
    ('cs', 'Computer Science')
on conflict
    do nothing;
insert into public.subjects (id, name, slug, is_universal)
values
    (:'subject_id', 'Data Structures & Algorithms', 'dsa', false)
on conflict
    do nothing;
insert into public.exams_subjects (exams_id, subject_id)
values
    ('gate', :'subject_id')
on conflict
    do nothing;
insert into public.branch_subjects (branch_id, subject_id)
values
    ('cs', :'subject_id')
on conflict
    do nothing;
insert into public.questions (id, year, question_number, subject, subject_id, topic, question_type, question, options, correct_answer, marks, difficulty, explanation, source, added_by, verified, metadata)
values
    (:'question_id', 2026, 1, 'DSA', :'subject_id', 'T', 'multiple-choice', 'Q?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{}'::jsonb)
on conflict
    do nothing;
insert into auth.users (id, email)
values
    (:'heat_user', 'heatmap@test.com')
on conflict
    do nothing;
insert into public.users (id, email, username, name, "targetYear", version_number)
values
    (:'heat_user', 'heatmap@test.com', 'heatmaptest', 'Heatmap Test', 2027, 1)
on conflict
    do nothing;
insert into public.user_goals (user_id, branch_id, target_exams, is_active)
values
    (:'heat_user', 'cs', '["gate"]'::jsonb, true);
-- Today: questions only, no study row.
insert into public.user_question_activity (user_id, question_id, subject_id, branch_id, was_correct, attempted_at, attempt_number, user_version_number)
values
    (:'heat_user', :'question_id', :'subject_id', 'cs', true, now(), 1, 1),
    (:'heat_user', :'question_id', :'subject_id', 'cs', false, now(), 1, 1);
-- Yesterday: questions plus a study row.
insert into public.user_question_activity (user_id, question_id, subject_id, branch_id, was_correct, attempted_at, attempt_number, user_version_number)
values
    (:'heat_user', :'question_id', :'subject_id', 'cs', true, now() - interval '1 day', 1, 1);
insert into public.study_time_daily (user_id, day, branch_id, seconds)
values
    (:'heat_user', (now() at time zone 'Asia/Kolkata')::date - 1, 'cs', 1800);
-- Two days ago: study only, no questions.
insert into public.study_time_daily (user_id, day, branch_id, seconds)
values
    (:'heat_user', (now() at time zone 'Asia/Kolkata')::date - 2, 'cs', 3600);
-- 120 days ago: older than the 90-day retention window, questions but no
-- study row. The UI must treat this as NA, not zero time.
insert into public.user_question_activity (user_id, question_id, subject_id, branch_id, was_correct, attempted_at, attempt_number, user_version_number)
values
    (:'heat_user', :'question_id', :'subject_id', 'cs', true, now() - interval '120 days', 1, 1);
-- ─── Tests ────────────────────────────────────────────────────────
select
    is (
        (internal_calc_user_heatmap (:'heat_user', 1) -> 'data' ->> (now() at time zone 'Asia/Kolkata')::date::text)::jsonb ->> 'questions',
        '2',
        'today has two solved questions'
    );
select
    is (
        (internal_calc_user_heatmap (:'heat_user', 1) -> 'data' ->> (now() at time zone 'Asia/Kolkata')::date::text)::jsonb ->> 'seconds',
        '0',
        'recent day without a study row reports zero, not NA'
    );
select
    is (
        (internal_calc_user_heatmap (:'heat_user', 1) -> 'data' ->> ((now() at time zone 'Asia/Kolkata')::date - 1)::text)::jsonb ->> 'seconds',
        '1800',
        'yesterday reports stored study seconds'
    );
select
    is (
        (internal_calc_user_heatmap (:'heat_user', 1) -> 'data' ->> ((now() at time zone 'Asia/Kolkata')::date - 2)::text)::jsonb ->> 'questions',
        '0',
        'study-only day is present in the heatmap'
    );
select
    is (
        (internal_calc_user_heatmap (:'heat_user', 1) -> 'data' ->> ((now() at time zone 'Asia/Kolkata')::date - 2)::text)::jsonb ->> 'seconds',
        '3600',
        'study-only day reports its study seconds'
    );
select
    is (
        (internal_calc_user_heatmap (:'heat_user', 1) -> 'data' ->> ((now() at time zone 'Asia/Kolkata')::date - 120)::text)::jsonb ->> 'seconds',
        null::text,
        'day older than retention reports NULL seconds for the NA state'
    );
rollback;
