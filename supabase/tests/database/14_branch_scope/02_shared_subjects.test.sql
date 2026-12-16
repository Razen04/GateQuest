begin;
select
    plan (16);
-- ─── Fixtures ─────────────────────────────────────────────────────
-- Only the branch-split subjects carry mixed-branch questions. The
-- subject flag is deliberately not the source of truth.
update public.subjects
set
    is_universal = false
where
    slug in ('aptitude', 'eng-maths');
select
    id as apt_id
from
    public.subjects
where
    slug = 'aptitude' \gset
select
    id as math_id
from
    public.subjects
where
    slug = 'eng-maths' \gset
\set core_id   'b5000001-0000-4000-8000-000000000001'
\set scope_user 'b5000010-0000-4000-8000-000000000010'
\set xl_user   'b5000011-0000-4000-8000-000000000011'
\set q_apt_cs  'b5000002-0000-4000-8000-000000000002'
\set q_apt_ee  'b5000003-0000-4000-8000-000000000003'
\set q_math_cs 'b5000004-0000-4000-8000-000000000004'
\set q_math_ee 'b5000005-0000-4000-8000-000000000005'
\set q_core    'b5000006-0000-4000-8000-000000000006'
insert into public.exams (id, name, short_name)
values
    ('gate', 'GATE', 'GATE')
on conflict
    do nothing;
insert into public.branches (id, name)
values
    ('cs', 'Computer Science'),
    ('ee', 'Electrical Engineering'),
    ('xl', 'Chemical Engineering')
on conflict
    do nothing;
insert into public.subjects (id, name, slug, is_universal)
values
    (:'core_id', 'Branch Scope Core Subject', 'branch-scope-core-test', false)
on conflict (id)
    do update set
        is_universal = false;
insert into public.exams_subjects (exams_id, subject_id)
values
    ('gate', :'apt_id'),
    ('gate', :'math_id'),
    ('gate', :'core_id')
on conflict
    do nothing;
insert into public.branch_subjects (branch_id, subject_id)
select
    b.id,
    s.id
from
    (
        values ('cs'),
            ('ee')) as b (id)
    cross join public.subjects s
where
    s.slug in ('aptitude', 'eng-maths')
    or s.id = :'core_id'
on conflict
    do nothing;
insert into public.questions (id, year, question_number, subject, subject_id, topic, question_type, question, options, correct_answer, marks, difficulty, explanation, source, added_by, verified, metadata)
values
    (:'q_apt_cs', 2026, 1, 'Aptitude', :'apt_id', 'branch-scope-topic', 'multiple-choice', 'APT CS?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{"set":"CS","exam":["GATE"]}'::jsonb),
    (:'q_apt_ee', 2026, 2, 'Aptitude', :'apt_id', 'branch-scope-topic', 'multiple-choice', 'APT EE?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{"set":"EE","exam":["GATE"]}'::jsonb),
    (:'q_math_cs', 2026, 3, 'Engineering Mathematics', :'math_id', 'T', 'multiple-choice', 'MATH CS?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{"set":"CS","exam":["GATE"]}'::jsonb),
    (:'q_math_ee', 2026, 4, 'Engineering Mathematics', :'math_id', 'T', 'multiple-choice', 'MATH EE?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{"set":"EE","exam":["GATE"]}'::jsonb),
    (:'q_core', 2026, 5, 'Core', :'core_id', 'T', 'multiple-choice', 'CORE?', array['A'], '[0]'::jsonb, 1, 'Easy', 'E', 'Test', 'test', true, '{"set":"1","exam":["GATE"]}'::jsonb);
insert into auth.users (id, email)
values
    (:'scope_user', 'shared-scope@test.com'),
    (:'xl_user', 'shared-scope-xl@test.com')
on conflict
    do nothing;
insert into public.users (id, email, username, name, settings)
values
    (:'scope_user', 'shared-scope@test.com', 'sharedscope', 'Shared Scope', '{}'::jsonb),
    (:'xl_user', 'shared-scope-xl@test.com', 'sharedscopexl', 'Shared Scope XL', '{}'::jsonb)
on conflict
    do nothing;
-- The user keeps a stale, inactive goal for another branch. The active
-- goal must win; `limit 1` used to pick either row.
insert into public.user_goals (user_id, branch_id, target_exams, is_active)
values
    (:'scope_user', 'ee', '["gate"]'::jsonb, false),
    (:'scope_user', 'cs', '["gate"]'::jsonb, true),
    (:'xl_user', 'xl', '["gate"]'::jsonb, true);
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'scope_user', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'scope_user'::uuid, 'role', 'authenticated')::text, true);
-- ─── Toggle off (default) ────────────────────────────────────────
select
    is (public.user_all_branch_questions (), false, 'missing setting defaults to off');
select
    is (public.question_in_branch_scope (:'q_apt_cs'::uuid, 'cs'), true, 'own-branch aptitude question is in scope');
select
    is (public.question_in_branch_scope (:'q_apt_ee'::uuid, 'cs'), false, 'other-branch aptitude question is out of scope');
select
    is (public.question_in_branch_scope (:'q_math_cs'::uuid, 'cs'), true, 'own-branch engineering maths question is in scope');
select
    is (public.question_in_branch_scope (:'q_math_ee'::uuid, 'cs'), false, 'engineering maths is scoped even when is_universal is false');
select
    is (public.question_in_branch_scope (:'q_core'::uuid, 'cs'), true, 'core questions are never branch-filtered');
select
    is ((select count(*)::int
         from public.fetch_practice_questions (:'apt_id'::uuid, null)
         where id in (:'q_apt_cs'::uuid, :'q_apt_ee'::uuid)),
        1,
        'practice RPC uses the active branch for aptitude');
select
    is ((select count(*)::int
         from public.fetch_practice_questions (:'math_id'::uuid, null)
         where id in (:'q_math_cs'::uuid, :'q_math_ee'::uuid)),
        1,
        'practice RPC uses the active branch for engineering maths');
select
    is ((select question_count::int
         from public.get_topic_counts (:'apt_id'::uuid)
         where topic = 'branch-scope-topic'),
        1,
        'topic counts follow the same branch scope');
select
    is ((select count(*)::int
         from public.fetch_practice_questions (:'core_id'::uuid, null)
         where id = :'q_core'::uuid),
        1,
        'practice RPC keeps core subject questions');
select
    is ((select exam_specific_count::int
         from public.get_exam_subject_counts (array['GATE'])
         where subject_id = :'core_id'::uuid),
        1,
        'subject counts keep core subject questions');
-- ─── Flag is not the source of truth ─────────────────────────────
reset role;
update public.subjects
set
    is_universal = true
where
    slug = 'eng-maths';
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'scope_user', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'scope_user'::uuid, 'role', 'authenticated')::text, true);
select
    is (public.question_in_branch_scope (:'q_math_ee'::uuid, 'cs'), false, 'engineering maths stays scoped when is_universal is true');
select
    is ((select count(*)::int
         from public.fetch_practice_questions (:'math_id'::uuid, null)
         where id in (:'q_math_cs'::uuid, :'q_math_ee'::uuid)),
        1,
        'practice RPC still scopes engineering maths');
-- ─── Toggle on ───────────────────────────────────────────────────
reset role;
update public.users
set
    settings = '{"allBranchQuestions":true}'::jsonb
where
    id = :'scope_user';
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'scope_user', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'scope_user'::uuid, 'role', 'authenticated')::text, true);
select
    is (public.question_in_branch_scope (:'q_math_ee'::uuid, 'cs'), true, 'toggle includes other-branch engineering maths');
select
    is ((select count(*)::int
         from public.fetch_practice_questions (:'math_id'::uuid, null)
         where id in (:'q_math_cs'::uuid, :'q_math_ee'::uuid)),
        2,
        'practice RPC returns both branches when enabled');
-- ─── XL stays untouched ──────────────────────────────────────────
reset role;
select
    is ((select count(*)::int
         from public.internal_get_user_goal_subjects (:'xl_user'::uuid)
         where subject_id = :'math_id'::uuid),
        0,
        'XL goals still exclude engineering maths');
rollback;
