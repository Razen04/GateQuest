begin;
select
    plan (10);
\set main_user 'd1000000-0000-4000-8000-000000000001'
-- Deterministic fixtures.
delete from public.study_time_daily
where
    user_id in (:'main_user'::uuid) or user_id::text like 'd2000%';
delete from public.study_time_totals
where
    user_id in (:'main_user'::uuid) or user_id::text like 'd2000%';
delete from public.user_goals
where
    user_id in (:'main_user'::uuid) or user_id::text like 'd2000%';
delete from public.users
where
    id in (:'main_user'::uuid) or id::text like 'd2000%';
delete from auth.users
where
    id in (:'main_user'::uuid) or id::text like 'd2000%';
insert into auth.users (id, email)
values
    (:'main_user', 'study@test.com');
insert into public.users (id, username, name)
values
    (:'main_user', 'studyuser', 'Study User');
insert into public.branches (id, name)
values
    ('st', 'Computer Science')
on conflict
    do nothing;
insert into public.user_goals (user_id, branch_id)
values
    (:'main_user', 'st');
-- 9 peers with 50s today so the group has 10 members including the user.
insert into auth.users (id, email)
select
    format('d2000%s-0000-4000-8000-%s', lpad(i::text, 3, '0'), lpad(i::text, 12, '0'))::uuid,
    format('peer%s@test.com', i)
from generate_series(1, 9) i;
insert into public.users (id, username, name)
select
    format('d2000%s-0000-4000-8000-%s', lpad(i::text, 3, '0'), lpad(i::text, 12, '0'))::uuid,
    format('peer%s', i),
    format('Peer %s', i)
from generate_series(1, 9) i;
insert into public.user_goals (user_id, branch_id)
select
    format('d2000%s-0000-4000-8000-%s', lpad(i::text, 3, '0'), lpad(i::text, 12, '0'))::uuid,
    'st'
from generate_series(1, 9) i;
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'main_user', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'main_user', 'role', 'authenticated')::text, true);
do $$
begin
    perform public.record_study_time ((now () at time zone 'Asia/Kolkata')::date, 'st', 100);
    perform public.record_study_time ((now () at time zone 'Asia/Kolkata')::date - 1, 'st', 60);
    perform public.record_study_time ((now () at time zone 'Asia/Kolkata')::date, 'st', 100);
end;
$$;
-- Test 1: duplicate cumulative flush does not double count.
select
    is ((select seconds from public.study_time_daily where user_id = :'main_user' and day = (now () at time zone 'Asia/Kolkata')::date),
        100,
        'duplicate cumulative value is idempotent');
-- Test 2: lifetime total counts each day's delta once.
select
    is ((select seconds::int from public.study_time_totals where user_id = :'main_user'),
        160,
        'lifetime total adds each delta once');
-- Test 3: peer rows.
reset role;
insert into public.study_time_daily (user_id, day, branch_id, seconds)
select
    format('d2000%s-0000-4000-8000-%s', lpad(i::text, 3, '0'), lpad(i::text, 12, '0'))::uuid,
    (now () at time zone 'Asia/Kolkata')::date,
    'st',
    50
from generate_series(1, 9) i;
set LOCAL role authenticated;
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'main_user', 'role', 'authenticated')::text, true);
-- Test 3: summary values.
select
    is (public.get_study_time_summary () ->> 'today_seconds',
        '100',
        'summary returns today');
-- Test 4: yesterday is returned too.
select
    is (public.get_study_time_summary () ->> 'yesterday_seconds',
        '60',
        'summary returns yesterday');
-- Test 5: the 7-day series contains both recorded days.
select
    is (jsonb_array_length(public.get_study_time_summary () -> 'week'),
        2,
        'week includes recorded days');
-- Test 6: peer aggregates appear at 10 peers.
select
    is (public.get_study_time_summary () ->> 'peer_count',
        '10',
        'peer group includes the user and 9 peers');
select
    is (public.get_study_time_summary () ->> 'peer_today_avg',
        '55',
        'peer average is aggregated');
-- Test 7: percentile is aggregate-only.
select
    is (public.get_study_time_summary () ->> 'percentile',
        '90.0',
        'percentile is computed from peers');
-- Test 8: retention removes old daily rows.
reset role;
insert into public.study_time_daily (user_id, day, branch_id, seconds)
values
    (:'main_user', (now () at time zone 'Asia/Kolkata')::date - 100, 'st', 500);
select
    is (public.prune_study_time_daily (),
        1,
        'retention deletes rows older than 90 days');
-- Test 9: lifetime total survives pruning.
select
    is ((select seconds::int from public.study_time_totals where user_id = :'main_user'),
        160,
        'lifetime total survives daily pruning');
-- Always clean up fixtures, even when a failed assertion aborts the file.
reset role;
delete from public.study_time_daily
where user_id::text like 'd1000000%' or user_id::text like 'd2000%';
delete from public.study_time_totals
where user_id::text like 'd1000000%' or user_id::text like 'd2000%';
delete from public.user_goals
where user_id::text like 'd1000000%' or user_id::text like 'd2000%';
delete from public.users
where id::text like 'd1000000%' or id::text like 'd2000%';
delete from auth.users
where id::text like 'd1000000%' or id::text like 'd2000%';
end;
