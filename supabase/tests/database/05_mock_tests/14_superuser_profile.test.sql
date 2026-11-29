begin;
select
    plan (4);
\set admin_user   'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2'
\set private_user 'b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2'
\set viewer_user  'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2'
insert into auth.users (id, email)
values
    (:'admin_user', 'su-profile@test.com'),
    (:'private_user', 'hidden-profile@test.com'),
    (:'viewer_user', 'viewer-profile@test.com')
on conflict
    do nothing;
insert into public.users (id, username, name, is_public, show_name, notification_tags, settings)
values
    (:'admin_user', 'suprofile', 'Super User', true, true, array['role:superuser'], '{}'::jsonb),
    (:'private_user', 'hiddenprofile', 'Hidden Real Name', false, false, array[]::text[], '{}'::jsonb),
    (:'viewer_user', 'viewprofile', 'Viewer', true, true, array[]::text[], '{}'::jsonb)
on conflict (id)
    do update set
        is_public = EXCLUDED.is_public,
        show_name = EXCLUDED.show_name,
        notification_tags = EXCLUDED.notification_tags;
-- Normal user cannot view or find the private profile.
set LOCAL role authenticated;
select
    set_config('request.jwt.claim.sub', :'viewer_user', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'viewer_user', 'role', 'authenticated')::text, true);
select
    throws_ok ($$select public.get_public_profile('hiddenprofile')$$, 'This profile is private.');
select
    is ((select count(*)::int from public.search_users('hiddenprofile')),
        0,
        'private profile is not searchable by normal users');
-- Superuser can view the real name and find the profile.
select
    set_config('request.jwt.claim.sub', :'admin_user', true);
select
    set_config('request.jwt.claims', jsonb_build_object('sub', :'admin_user', 'role', 'authenticated')::text, true);
select
    is (public.get_public_profile('hiddenprofile') -> 'profile' ->> 'name',
        'Hidden Real Name',
        'superuser sees the private profile with its real name');
select
    is ((select count(*)::int from public.search_users('hiddenprofile')),
        1,
        'superuser finds the private profile in search');
end;
