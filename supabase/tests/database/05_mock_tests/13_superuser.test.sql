begin;
select
    plan (5);
\set admin_user 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1'
\set normal_user 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
\set mock_id    'mock-superuser-preview'
-- Deterministic even if a previous failed run left a practiced session.
delete from public.topic_tests
where
    user_id = :'admin_user'
    and (paper_id = :'mock_id' or paper_id like :'mock_id' || '-%');
insert into auth.users (id, email)
values
    (:'admin_user', 'superuser@test.com'),
    (:'normal_user', 'normaluser@test.com')
on conflict
    do nothing;
insert into public.users (id, username, name, notification_tags)
values
    (:'admin_user', 'superadmin', 'Super Admin', array['role:superuser']),
    (:'normal_user', 'normaluser', 'Normal User', array[]::text[])
on conflict (id)
    do update set notification_tags = EXCLUDED.notification_tags;
insert into public.mocks (id, label, branch, starts_at, duration_seconds, post_min_tier, status)
values
    (:'mock_id', 'Preview Mock', 'cs', now () + interval '2 hours', 3600, 3, 'scheduled')
on conflict (id)
    do update set
        starts_at = EXCLUDED.starts_at,
        post_min_tier = 3,
        status = EXCLUDED.status;
-- Normal user: still embargoed.
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'normal_user', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'normal_user', 'role', 'authenticated')::text, true);
select
    is (public.get_mock_leaderboard (:'mock_id') ->> 'error',
        'embargoed',
        'normal user is still gated');
select
    is (public.is_superuser (), false, 'normal user is not a superuser');
-- Superuser: preview allowed and visibly flagged.
select
    set_config('request.jwt.claim.sub', :'admin_user', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'admin_user', 'role', 'authenticated')::text, true);
select
    is (public.is_superuser (), true, 'superuser tag is recognised');
select
    is ((public.get_mock_leaderboard (:'mock_id') ->> 'admin_preview')::boolean,
        true,
        'superuser gets a flagged preview');
-- Once the superuser has practiced the mock, it is a regular view.
reset role;
insert into public.topic_tests (user_id, topics, total_questions, remaining_time_seconds, status, total_marks, branch_id, paper_id, record_activity)
values
    (:'admin_user', array['X'], 1, 0, 'completed', 1, 'cs', :'mock_id' || '-practice-123', false);
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'admin_user', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'admin_user', 'role', 'authenticated')::text, true);
select
    is ((public.get_mock_leaderboard (:'mock_id') ->> 'admin_preview')::boolean,
        false,
        'practiced mocks are not marked as admin preview');
end;
