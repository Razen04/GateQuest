begin;
select
    plan (3);
\set progress_user 'c5000001-0000-4000-8000-000000000001'
\set subject_id  'c5000005-0000-4000-8000-000000000005'
\set q_ok        'c5000002-0000-4000-8000-000000000002'
\set q_unverified 'c5000003-0000-4000-8000-000000000003'
\set q_mock      'c5000004-0000-4000-8000-000000000004'
\set mock_id     'mock-progress-filter'
-- ─── Fixtures ─────────────────────────────────────────────────────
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
    (:'subject_id', 'Progress Filter Subject', 'progress-filter-subject', false)
on conflict (id)
    do update set
        is_universal = false;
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
insert into public.mocks (id, label, branch, starts_at, duration_seconds, attempt_min_tier, post_min_tier, status)
values
    (:'mock_id', 'Progress Filter', 'cs', now() - interval '2 hours', 3600, 0, 1, 'live');
insert into public.questions (id, year, question_number, subject, subject_id, topic, question_type, question, options, correct_answer, marks, difficulty, explanation, source, added_by, verified, metadata)
values
    (:'q_ok', 2026, 1, 'DSA', :'subject_id', 'Trees', 'multiple-choice', 'OK?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{"set":"CS","exam":["GATE"]}'::jsonb),
    (:'q_unverified', 2026, 2, 'DSA', :'subject_id', 'Trees', 'multiple-choice', 'Unverified?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', false, '{"set":"CS","exam":["GATE"]}'::jsonb),
    (:'q_mock', 2026, 3, 'DSA', :'subject_id', 'Trees', 'multiple-choice', 'Mock?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{"set":"CS","exam":["GATE"]}'::jsonb);
insert into public.mock_questions (mock_id, question_id, position)
values
    (:'mock_id', :'q_mock', 1);
insert into auth.users (id, email)
values
    (:'progress_user', 'progress-filter@test.com')
on conflict
    do nothing;
insert into public.users (id, email, username, name, version_number)
values
    (:'progress_user', 'progress-filter@test.com', 'progressfilter', 'Progress Filter', 1)
on conflict
    do nothing;
insert into public.user_goals (user_id, branch_id, target_exams, is_active)
values
    (:'progress_user', 'cs', '["gate"]'::jsonb, true);
insert into public.user_question_activity (user_id, question_id, subject_id, branch_id, was_correct, attempted_at, attempt_number, user_version_number)
values
    (:'progress_user', :'q_ok', :'subject_id', 'cs', true, now(), 1, 1),
    (:'progress_user', :'q_unverified', :'subject_id', 'cs', true, now(), 1, 1),
    (:'progress_user', :'q_mock', :'subject_id', 'cs', true, now(), 1, 1);
-- ─── Tests ────────────────────────────────────────────────────────
select
    is ((
        select (value ->> 'total_available')::int
        from jsonb_array_elements(
            internal_calc_exam_stats (:'progress_user', 1) -> 'gate' -> 'subjects'
        ) as value
        where value ->> 'subject_slug' = 'progress-filter-subject'
    ),
        1,
        'subject tile counts only verified, regular questions');
select
    is ((internal_calc_exam_stats (:'progress_user', 1) -> 'gate' ->> 'overall_attempted')::int,
        1,
        'progress attempts exclude unverified and mock questions');
select
    is ((
        select (value ->> 'attempted')::int
        from jsonb_array_elements(
            internal_calc_exam_stats (:'progress_user', 1) -> 'gate' -> 'subjects'
        ) as value
        where value ->> 'subject_slug' = 'progress-filter-subject'
    ),
        1,
        'subject tile attempts use the same eligible pool');
rollback;
