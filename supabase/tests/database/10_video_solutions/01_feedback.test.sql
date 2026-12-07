begin;
select
    plan (6);
\set qid 'a0000000-0000-0000-0000-000000000001'
-- Deterministic fixtures.
delete from public.video_feedback
where question_id = :'qid'::uuid;
delete from public.question_reports
where question_id = :'qid'::uuid and report_type = 'video_downvotes';

insert into auth.users (id, email)
select
    format('e3000%s-0000-4000-8000-%s', lpad(i::text, 3, '0'), lpad(i::text, 12, '0'))::uuid,
    format('video%s@test.com', i)
from generate_series(1, 12) i
on conflict
    do nothing;
insert into public.users (id, username, name)
select
    format('e3000%s-0000-4000-8000-%s', lpad(i::text, 3, '0'), lpad(i::text, 12, '0'))::uuid,
    format('voter%s', i),
    format('Voter %s', i)
from generate_series(1, 12) i
on conflict (id)
    do nothing;

-- First voter: helpful, then change to not helpful.
do $$
declare
    v_user uuid := 'e3000001-0000-4000-8000-000000000001'::uuid;
begin
    perform set_config('request.jwt.claim.sub', v_user::text, true);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_user, 'role', 'authenticated')::text, true);
    perform public.set_video_feedback('a0000000-0000-0000-0000-000000000001'::uuid, 1::smallint);
end;
$$;
-- Test 1: helpful vote is stored.
select
    is ((select vote from public.video_feedback where question_id = :'qid'::uuid and user_id = 'e3000001-0000-4000-8000-000000000001'::uuid)::int,
        1,
        'helpful vote is stored');
-- Age the row to get past the 10-second cooldown.
reset role;
update public.video_feedback
set updated_at = now () - interval '11 seconds'
where
    question_id = :'qid'::uuid
    and user_id = 'e3000001-0000-4000-8000-000000000001'::uuid;
set LOCAL role authenticated;
do $$
declare
    v_user uuid := 'e3000001-0000-4000-8000-000000000001'::uuid;
begin
    perform set_config('request.jwt.claim.sub', v_user::text, true);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_user, 'role', 'authenticated')::text, true);
    perform public.set_video_feedback('a0000000-0000-0000-0000-000000000001'::uuid, -1::smallint);
end;
$$;
-- Test 2: a voter can change their vote.
select
    is ((select vote from public.video_feedback where question_id = :'qid'::uuid and user_id = 'e3000001-0000-4000-8000-000000000001'::uuid)::int,
        -1,
        'vote can be changed');

-- Reach 11 downvotes (threshold crossed) then one more.
do $$
declare
    v_user uuid;
begin
    for i in 2..12 loop
        v_user := format('e3000%s-0000-4000-8000-%s', lpad(i::text, 3, '0'), lpad(i::text, 12, '0'))::uuid;
        perform set_config('request.jwt.claim.sub', v_user::text, true);
        perform set_config('request.jwt.claims', jsonb_build_object('sub', v_user, 'role', 'authenticated')::text, true);
        perform public.set_video_feedback('a0000000-0000-0000-0000-000000000001'::uuid, -1::smallint);
    end loop;
end;
$$;
-- RLS limits authenticated users to their own feedback rows; inspect as admin.
reset role;
-- Test 3: all downvotes counted.
select
    is ((select count(*)::int from public.video_feedback where question_id = :'qid'::uuid and vote = -1),
        12,
        'all downvotes are counted');
-- Test 4: exactly one admin report was filed.
select
    is ((select count(*)::int from public.question_reports where question_id = :'qid'::uuid and report_type = 'video_downvotes'),
        1,
        'exactly one admin report is filed');
-- Test 5: report text is aggregate-only.
select
    ok ((select report_text from public.question_reports where question_id = :'qid'::uuid and report_type = 'video_downvotes') like 'Video solution crossed%',
        'report contains only aggregate information');
-- Test 6: feedback RPC returns aggregates.
select
    is ((public.get_video_feedback (:'qid'::uuid) ->> 'not_helpful')::int,
        12,
        'feedback RPC returns aggregate counts');

-- Cleanup.
reset role;
delete from public.video_feedback
where question_id = :'qid'::uuid;
delete from public.question_reports
where question_id = :'qid'::uuid and report_type = 'video_downvotes';
delete from public.users
where id::text like 'e3000%';
delete from auth.users
where id::text like 'e3000%';
end;
