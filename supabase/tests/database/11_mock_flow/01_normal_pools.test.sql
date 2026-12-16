begin;
select
    plan (3);
\set user_id    'd5000001-0000-4000-8000-000000000001'
\set subject_id 'd5000002-0000-4000-8000-000000000002'
\set beta_mock  'mock-beta-normal'
\set tier_mock  'mock-tier-normal'
\set beta_q     'd5000003-0000-4000-8000-000000000003'
\set tier_q     'd5000004-0000-4000-8000-000000000004'
-- Deterministic fixtures.
delete from public.mock_questions where mock_id in (:'beta_mock', :'tier_mock');
delete from public.topic_tests where user_id = :'user_id'::uuid;
delete from public.mocks where id in (:'beta_mock', :'tier_mock');
delete from public.questions where id in (:'beta_q'::uuid, :'tier_q'::uuid);
delete from public.subjects where id = :'subject_id'::uuid;
delete from public.users where id = :'user_id'::uuid;
delete from auth.users where id = :'user_id'::uuid;

insert into auth.users (id, email)
values
    (:'user_id', 'mock-flow@test.com');
insert into public.users (id, username, name, notification_tags)
values
    (:'user_id', 'mockflow', 'Mock Flow', array['role:donor', 'donor:tier-1']);
insert into public.subjects (id, name, slug, is_universal)
values
    (:'subject_id', 'Flow Test', 'flow-test', false);
insert into public.mocks (id, label, branch, starts_at, duration_seconds, attempt_min_tier, post_min_tier, status)
values
    (:'beta_mock', 'Beta Mock', 'cs', now() - interval '2 hours', 3600, 0, 0, 'live'),
    (:'tier_mock', 'Tier Mock', 'cs', now() - interval '2 hours', 3600, 0, 1, 'live');
insert into public.questions (id, year, question_number, subject, subject_id, topic, question_type, question, options, correct_answer, marks, difficulty, explanation, source, added_by, verified, metadata)
values
    (:'beta_q', 2026, 1, 'Flow Test', :'subject_id', 'T', 'multiple-choice', 'Beta?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{"paperType":"mock"}'::jsonb),
    (:'tier_q', 2026, 2, 'Flow Test', :'subject_id', 'T', 'multiple-choice', 'Tier?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{"paperType":"mock"}'::jsonb);
insert into public.mock_questions (mock_id, question_id, position)
values
    (:'beta_mock', :'beta_q', 1),
    (:'tier_mock', :'tier_q', 1);
-- A completed donor session previously unlocked the tier question; it must
-- still stay out of the normal practice pool.
insert into public.topic_tests (user_id, topics, total_questions, remaining_time_seconds, status, total_marks, branch_id, paper_id, record_activity)
values
    (:'user_id', array['T'], 1, 0, 'completed', 1, 'cs', :'tier_mock', false);

set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'user_id', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'user_id'::uuid, 'role', 'authenticated')::text, true);
-- Test 1: beta mock questions remain in the normal pool.
select
    is ((select count(*)::int from public.fetch_practice_questions (:'subject_id'::uuid, null) where id = :'beta_q'::uuid),
        1,
        'beta mock question is available in practice');
-- Test 2: tier-gated mock questions are excluded even for a completed donor.
select
    is ((select count(*)::int from public.fetch_practice_questions (:'subject_id'::uuid, null) where id = :'tier_q'::uuid),
        0,
        'tier-gated mock question is excluded from practice');
-- Test 3: beta detection itself is correct.
select
    is (public.mock_is_beta (:'beta_mock'),
        true,
        'beta mock is recognised');
-- Cleanup.
reset role;
delete from public.mock_questions where mock_id in (:'beta_mock', :'tier_mock');
delete from public.topic_tests where user_id = :'user_id'::uuid;
delete from public.mocks where id in (:'beta_mock', :'tier_mock');
delete from public.questions where id in (:'beta_q'::uuid, :'tier_q'::uuid);
delete from public.subjects where id = :'subject_id'::uuid;
delete from public.users where id = :'user_id'::uuid;
delete from auth.users where id = :'user_id'::uuid;
end;
