begin;
select
    plan (9);
\set qid 'a0000000-0000-0000-0000-000000000001'
\set voter 'e4000001-0000-4000-8000-000000000001'
delete from public.video_feedback
where question_id = :'qid'::uuid and user_id = :'voter'::uuid;
delete from public.question_reports
where
    question_id = :'qid'::uuid
    and user_id = :'voter'::uuid
    and report_type = 'Error in explanation'
    and report_text like 'Suggested video:%';
insert into auth.users (id, email)
values
    (:'voter', 'video-toggle@test.com')
on conflict
    do nothing;
insert into public.users (id, username, name)
values
    (:'voter', 'videotoggle', 'Video Voter')
on conflict
    do nothing;

set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'voter', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'voter'::uuid, 'role', 'authenticated')::text, true);
-- Test 1: helpful vote is stored.
select
    is ((public.set_video_feedback (:'qid'::uuid, 1::smallint) ->> 'my_vote')::int,
        1,
        'helpful vote is stored');
-- Test 2: immediate change is rejected by the cooldown.
select
    is (public.set_video_feedback (:'qid'::uuid, -1::smallint) ->> 'error',
        'too_many_updates',
        'rapid vote change is rejected');
-- Age the row so the next change is allowed.
reset role;
update public.video_feedback
set updated_at = now () - interval '11 seconds'
where question_id = :'qid'::uuid and user_id = :'voter'::uuid;
set LOCAL role authenticated;
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'voter'::uuid, 'role', 'authenticated')::text, true);
-- Test 3: vote 0 clears the stored vote.
select
    is ((public.set_video_feedback (:'qid'::uuid, 0::smallint) ->> 'my_vote')::int,
        0,
        'vote 0 clears the vote');
-- Test 4: the feedback row is removed.
select
    ok ((select count(*) = 0 from public.video_feedback where question_id = :'qid'::uuid and user_id = :'voter'::uuid),
        'vote row is deleted');
-- Test 5: invalid URLs are rejected.
select
    is (public.suggest_video (:'qid'::uuid, 'random nonsense') ->> 'error',
        'invalid_url',
        'non-YouTube text is rejected');
-- Test 6: a valid YouTube link is accepted.
select
    is (public.suggest_video (:'qid'::uuid, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ') ->> 'status',
        'ok',
        'valid suggestion is accepted');
-- Test 7: duplicate suggestion is rejected.
select
    is (public.suggest_video (:'qid'::uuid, 'https://youtu.be/dQw4w9WgXcQ') ->> 'error',
        'already_suggested',
        'duplicate suggestion is rejected');
-- Test 8: the report stores the submitted link (check as admin: RLS has no
-- SELECT policy for authenticated users on question_reports).
reset role;
select
    ok ((select count(*) = 1
         from public.question_reports
         where question_id = :'qid'::uuid
             and user_id = :'voter'::uuid
             and report_type = 'Error in explanation'
             and report_text like 'Suggested video:%'),
        'suggestion report stores the YouTube link');

-- Test 9: YouTube live links with clip params are accepted. Clear the
-- previous report first so this is a fresh suggestion.
reset role;
delete from public.question_reports
where question_id = :'qid'::uuid and user_id = :'voter'::uuid;
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'voter', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'voter'::uuid, 'role', 'authenticated')::text, true);
select
    is (public.suggest_video (:'qid'::uuid, 'https://www.youtube.com/live/XtNpXnRyldk?t=4366&end=8153') ->> 'status',
        'ok',
        'YouTube live link with clip times is accepted');

-- Cleanup.
reset role;
delete from public.video_feedback
where question_id = :'qid'::uuid and user_id = :'voter'::uuid;
delete from public.question_reports
where
    question_id = :'qid'::uuid
    and user_id = :'voter'::uuid
    and report_type = 'Error in explanation'
    and report_text like 'Suggested video:%';
delete from public.users where id = :'voter'::uuid;
delete from auth.users where id = :'voter'::uuid;
end;
