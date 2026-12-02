begin;
select
    plan (7);
\set user_id       'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1'
\set subject_id    'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2'
\set session_id    'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'
\set nat_id        'c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4'
\set mcq_id        'c5c5c5c5-c5c5-4c5c-8c5c-c5c5c5c5c5c5'
\set viewed_id     'c6c6c6c6-c6c6-4c6c-8c6c-c6c6c6c6c6c6'
-- Deterministic even if a previous failed run left rows behind.
delete from public.topic_tests_attempts where session_id = :'session_id';
delete from public.topic_tests where id = :'session_id';
delete from public.questions where id in (:'nat_id', :'mcq_id', :'viewed_id');
delete from public.users where id = :'user_id';
delete from auth.users where id = :'user_id';
insert into auth.users (id, email)
values
    (:'user_id', 'grade@test.com')
on conflict
    do nothing;
insert into public.users (id, username, name)
values
    (:'user_id', 'gradeuser', 'Grade User')
on conflict
    do nothing;
insert into public.subjects (id, name, slug, is_universal)
values
    (:'subject_id', 'Grade Subject', 'grade-subject', false)
on conflict
    do nothing;
insert into public.questions (id, year, question_number, subject, subject_id, topic, question_type, question, options, correct_answer, marks, difficulty, explanation, source, added_by, verified, metadata)
values
    (:'nat_id', 2026, 1, 'Grade Subject', :'subject_id', 'T', 'numerical', 'NAT?', array[]::text[], '{"type": "exact", "value": 3}'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{}'::jsonb),
    (:'mcq_id', 2026, 2, 'Grade Subject', :'subject_id', 'T', 'multiple-choice', 'MCQ?', array['A', 'B'], '[0]'::jsonb, 2, 'Easy', 'E', 'Test', 'test', true, '{}'::jsonb),
    (:'viewed_id', 2026, 3, 'Grade Subject', :'subject_id', 'T', 'multiple-choice', 'Skipped?', array['A', 'B'], '[0]'::jsonb, 2, 'Easy', 'E', 'Test', 'test', true, '{}'::jsonb);
insert into public.topic_tests (id, user_id, topics, total_questions, remaining_time_seconds, status, total_marks, branch_id, paper_id, record_activity)
values
    (:'session_id', :'user_id', array['T'], 3, 60, 'ongoing', 5, 'cs', 'topic-test-grade', false);
-- Heartbeat-style rows: answers are stored, is_correct is still NULL.
insert into public.topic_tests_attempts (session_id, question_id, attempt_order, user_answer, status, is_correct, score, time_spent_seconds)
values
    (:'session_id', :'nat_id', 1, '"3"'::jsonb, 'answered', null, 0, 10),
    (:'session_id', :'mcq_id', 2, '[0]'::jsonb, 'answered', null, 0, 20),
    (:'session_id', :'viewed_id', 3, null, 'viewed', null, 0, 5);
-- Empty client payload must still grade everything already in Supabase.
select
    is ((public.submit_test_grading (:'session_id', '[]'::jsonb, 0) ->> 'correct_count')::int,
        2,
        'both answered questions are graded from Supabase rows');
select
    ok ((select is_correct from public.topic_tests_attempts where session_id = :'session_id' and question_id = :'nat_id'),
        'string numerical answer is graded correct');
select
    ok ((select is_correct from public.topic_tests_attempts where session_id = :'session_id' and question_id = :'mcq_id'),
        'MCQ answer is graded correct');
select
    ok ((select is_correct is null from public.topic_tests_attempts where session_id = :'session_id' and question_id = :'viewed_id'),
        'skipped question stays ungraded');
select
    is ((select attempted_count::int from public.topic_tests where id = :'session_id'),
        2,
        'attempted_count counts all graded answers');
-- Re-running is idempotent and preserves the original completion time.
update public.topic_tests
set completed_at = '2026-01-01T00:00:00Z'
where id = :'session_id';
select
    is ((public.submit_test_grading (:'session_id', '[]'::jsonb, 0) ->> 'correct_count')::int,
        2,
        'regrade returns the same result');
select
    is ((select completed_at from public.topic_tests where id = :'session_id'),
        '2026-01-01T00:00:00Z'::timestamptz,
        'regrade preserves completed_at');
end;
