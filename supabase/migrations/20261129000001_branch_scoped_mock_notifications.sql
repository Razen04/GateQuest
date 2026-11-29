-- ═══════════════════════════════════════════════════════════════════
-- Scope mock notifications to the user's branch
-- ═══════════════════════════════════════════════════════════════════
-- A goal is required to use the app, and refresh_user_goal_tags() keeps a
-- `branch:<id>` tag on users. Target notifications by that tag instead of
-- broadcasting every branch's mocks to everyone.
-- ═══════════════════════════════════════════════════════════════════

create or replace function public.resolve_notification_target (p_target jsonb)
    returns uuid[]
    language plpgsql
    security definer
    set search_path = public
    as $$
declare
    v_type text := p_target ->> 'type';
    v_result uuid[];
begin
    if v_type is null then
        raise exception 'Notification target is missing a "type" field';
    end if;
    case v_type
    when 'broadcast' then
        return null;
    when 'user' then
        if p_target ->> 'user_id' is null then
            raise exception 'target.type=user requires user_id';
        end if;
        return array[(p_target ->> 'user_id')::uuid];
    when 'users' then
        select
            array_agg((t.value)::uuid order by t.ord)
        into
            v_result
        from
            jsonb_array_elements_text(p_target -> 'user_ids')
        with ordinality as t (value, ord);
        return coalesce(v_result, array[]::uuid[]);
    when 'tag' then
        if p_target ->> 'tag' is null then
            raise exception 'target.type=tag requires tag';
        end if;
        select
            array_agg(u.id)
        into
            v_result
        from
            public.users u
        where
            u.deleted_at is null
            and exists (
                select 1
                from unnest(coalesce(u.notification_tags, array[]::text[])) as t (tag)
                where lower(t.tag) = lower(p_target ->> 'tag')
            );
        return coalesce(v_result, array[]::uuid[]);
    when 'segment' then
        return public.resolve_segment (p_target);
    else
        raise exception 'Unknown notification target type: %', v_type;
    end case;
end;
$$;

create or replace function public.notify_mocks ()
    returns integer
    language plpgsql
    security definer
    set search_path = 'public'
    as $$
declare
    v_mock record;
    v_branch_name text;
    v_branch_tag text;
    v_when text;
    v_count integer := 0;
begin
    -- 1) Newly scheduled mocks. A mock created less than a minute
    -- before it starts skips straight to the reminder branch so the
    -- audience is not pinged twice in a row.
    for v_mock in
    select
        *
    from
        public.mocks m
    where
        m.status in ('scheduled', 'live')
        and m.schedule_notified_at is null
        and m.starts_at > now() + interval '1 minute'
    order by
        m.starts_at
    for update
        skip locked
    loop
        select
            coalesce(b.name, upper(v_mock.branch))
        into
            v_branch_name
        from
            public.branches b
        where
            b.id = lower(v_mock.branch);
        if v_branch_name is null then
            v_branch_name := upper(v_mock.branch);
        end if;
        v_branch_tag := 'branch:' || lower(v_mock.branch);
        v_when := to_char(v_mock.starts_at at time zone 'Asia/Kolkata', 'Dy, DD Mon · HH12:MI AM');

        begin
            insert into public.notifications (title, message, link, type, target)
            values (
                '📅 New mock scheduled',
                format('%s · %s · starts %s IST.', v_mock.label, v_branch_name, v_when),
                '/topic-test-generate?tab=mocks',
                'update',
                jsonb_build_object('type', 'tag', 'tag', v_branch_tag)
            );

            update public.mocks
            set schedule_notified_at = now()
            where id = v_mock.id;

            v_count := v_count + 1;
        exception
            when others then
                raise WARNING 'notify_mocks schedule notification failed for %: %', v_mock.id, SQLERRM;
        end;
    end loop;

    -- 2) Mocks starting within the next ~90 seconds. Same branch audience.
    for v_mock in
    select
        *
    from
        public.mocks m
    where
        m.status in ('scheduled', 'live')
        and m.start_reminder_sent_at is null
        and m.starts_at > now()
        and m.starts_at <= now() + interval '90 seconds'
    order by
        m.starts_at
    for update
        skip locked
    loop
        v_branch_tag := 'branch:' || lower(v_mock.branch);
        v_when := to_char(v_mock.starts_at at time zone 'Asia/Kolkata', 'HH12:MI AM');

        begin
            insert into public.notifications (title, message, link, type, target)
            values (
                '⏰ Mock starts in 1 minute',
                format('%s begins at %s IST. Open the mock now.', v_mock.label, v_when),
                '/topic-test-generate?tab=mocks',
                'reminder',
                jsonb_build_object('type', 'tag', 'tag', v_branch_tag)
            );

            update public.mocks
            set start_reminder_sent_at = now()
            where id = v_mock.id;

            v_count := v_count + 1;
        exception
            when others then
                raise WARNING 'notify_mocks reminder notification failed for %: %', v_mock.id, SQLERRM;
        end;
    end loop;

    return v_count;
end;
$$;

comment on function public.notify_mocks () is
    'Notifies users whose branch tag matches the mock branch, exactly once per mock. Cron-only.';
