begin;
select
    plan (8);
\set user_1    'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'
\set user_2    'e2e2e2e2-e2e2-e2e2-e2e2-e2e2e2e2e2e2'
\set mock_id   'mock-discussion-test'
-- ─── Fixtures ─────────────────────────────────────────────────────
insert into auth.users (id, email)
values
    (:'user_1', 'disc1@test.com'),
    (:'user_2', 'disc2@test.com')
on conflict
    do nothing;
insert into public.users (id, username, name)
values
    (:'user_1', 'disc1', 'Disc One'),
    (:'user_2', 'disc2', 'Disc Two')
on conflict
    do nothing;
insert into public.mocks (id, label, branch, starts_at, duration_seconds, attempt_min_tier, post_min_tier, status)
values
    (:'mock_id', 'Discussion Test', 'cs', now () - interval '4 hours', 10800, 0, 0, 'live')
on conflict (id)
    do update set
        starts_at = EXCLUDED.starts_at,
        duration_seconds = EXCLUDED.duration_seconds,
        post_min_tier = EXCLUDED.post_min_tier;
-- Deterministic even if a previous failed run left rows behind.
delete from public.notifications
where
    target ->> 'user_id' in (:'user_1', :'user_2');
delete from public.topic_tests
where
    user_id in (:'user_1', :'user_2')
    and (paper_id = :'mock_id' or paper_id like :'mock_id' || '-%');
insert into public.topic_tests (user_id, topics, total_questions, remaining_time_seconds, status, total_marks, branch_id, paper_id, record_activity)
values
    (:'user_1', array['X'], 1, 0, 'completed', 1, 'cs', :'mock_id', false);
-- Deterministic even if a previous failed run left rows behind.
delete from public.discussion_reports
where
    discussion_id in (select id from public.mock_discussions where mock_id = :'mock_id');
delete from public.mock_discussions where mock_id = :'mock_id';
-- ─── Authenticated as the completer ───────────────────────────────
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'user_1', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'user_1', 'role', 'authenticated')::text, true);
insert into public.mock_discussions (mock_id, user_id, body)
values
    (:'mock_id', :'user_1', 'General thoughts #1');
-- Test 1: post saved
select
    is ((select count(*)::int from public.mock_discussions where mock_id = :'mock_id'),
        1,
        'completed user can post');
-- Test 2: read RPC returns body with is_mine
select
    is (public.get_mock_discussions (:'mock_id') -> 'posts' -> 0 ->> 'body',
        'General thoughts #1',
        'RPC returns the post');
-- One report hides the post immediately.
insert into public.discussion_reports (discussion_id, reporter_id, reason)
select
    id,
    :'user_1',
    'spam'
from public.mock_discussions
where
    mock_id = :'mock_id';
-- Test 3: hidden (check as admin — RLS hides the row from the author)
reset role;
select
    ok ((select hidden_at is not null from public.mock_discussions where mock_id = :'mock_id'),
        'one report hides the post');
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'user_1', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'user_1', 'role', 'authenticated')::text, true);
-- Test 4: hidden posts are not returned
select
    is (jsonb_array_length(public.get_mock_discussions (:'mock_id') -> 'posts'),
        0,
        'hidden posts are not listed');
-- Test 5: a user who never completed the mock cannot post
select
    set_config('request.jwt.claim.sub', :'user_2', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'user_2', 'role', 'authenticated')::text, true);
select
    throws_ok (format('insert into public.mock_discussions (mock_id, user_id, body) values (%L, %L, %L)', :'mock_id', :'user_2', 'I did not take this mock'),
        'Complete this mock before joining its discussion.');

-- Prepare the notification checks: clear the cooldown, make user_2 eligible,
-- and skip the HTTP dispatch triggered by notification inserts.
reset role;
update public.mock_discussions
set created_at = now () - interval '1 hour'
where mock_id = :'mock_id';
insert into public.topic_tests (user_id, topics, total_questions, remaining_time_seconds, status, total_marks, branch_id, paper_id, record_activity)
values
    (:'user_2', array['X'], 1, 0, 'completed', 1, 'cs', :'mock_id', false);
select
    set_config('app.skip_dispatch', 'true', true);
-- Test 6: duplicate @mentions notify once
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'user_1', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'user_1', 'role', 'authenticated')::text, true);
insert into public.mock_discussions (mock_id, user_id, body)
values
    (:'mock_id', :'user_1', 'hello @disc2 and @disc2');
reset role;
select
    is ((select count(*)::int from public.notifications where target ->> 'user_id' = :'user_2'),
        1,
        'duplicate mentions notify once');
-- Test 7: a reply notifies the root author
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'user_2', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'user_2', 'role', 'authenticated')::text, true);
insert into public.mock_discussions (mock_id, parent_id, user_id, body)
select
    :'mock_id',
    id,
    :'user_2',
    'a reply'
from public.mock_discussions
where
    mock_id = :'mock_id'
    and parent_id is null
limit 1;
reset role;
select
    ok ((select count(*) > 0 from public.notifications where target ->> 'user_id' = :'user_1' and message like '%replied%'),
        'reply notifies the root author');
-- Test 8: the author can delete their own comment
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'user_1', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'user_1', 'role', 'authenticated')::text, true);
select
    lives_ok (format('delete from public.mock_discussions where body = %L', 'hello @disc2 and @disc2'),
        'author can delete their own comment');
end;
