-- ═══════════════════════════════════════════════════════════════════
-- Study time tracking
-- ═══════════════════════════════════════════════════════════════════
-- One row per user per day. Clients send a cumulative daily total, so
-- retries and multiple tabs never double count. Lifetime time lives in a
-- separate total that survives the 90-day daily-row retention window.
-- Peer data is aggregate-only and hidden below 10 peers.
-- ═══════════════════════════════════════════════════════════════════

create table if not exists public.study_time_daily (
    user_id uuid not null references auth.users (id) on delete cascade,
    day date not null,
    branch_id text,
    seconds integer not null default 0 check (seconds >= 0),
    updated_at timestamptz not null default now(),
    primary key (user_id, day)
);

create table if not exists public.study_time_totals (
    user_id uuid primary key references auth.users (id) on delete cascade,
    seconds bigint not null default 0 check (seconds >= 0),
    updated_at timestamptz not null default now()
);

create index if not exists study_time_daily_day_branch_idx
    on public.study_time_daily (day, branch_id);

alter table public.study_time_daily enable row level security;
alter table public.study_time_totals enable row level security;

drop policy if exists "study_time_daily_select_own" on public.study_time_daily;
create policy "study_time_daily_select_own" on public.study_time_daily
    for select to authenticated
    using (user_id = auth.uid ());

drop policy if exists "study_time_totals_select_own" on public.study_time_totals;
create policy "study_time_totals_select_own" on public.study_time_totals
    for select to authenticated
    using (user_id = auth.uid ());

-- ── Write RPC ─────────────────────────────────────────────────────
create or replace function public.record_study_time (
    p_day date,
    p_branch_id text,
    p_seconds integer
)
    returns void
    language plpgsql
    security definer
    set search_path = public
    as $$
declare
    v_user_id uuid := auth.uid ();
    v_old integer;
    v_new integer;
begin
    if v_user_id is null or p_seconds is null or p_seconds <= 0 then
        return;
    end if;
    p_seconds := least(p_seconds, 86400);

    select seconds into v_old
    from public.study_time_daily
    where user_id = v_user_id and day = p_day;

    v_new := greatest(coalesce(v_old, 0), p_seconds);
    if v_new <= coalesce(v_old, 0) then
        return;
    end if;

    insert into public.study_time_daily (user_id, day, branch_id, seconds)
    values (v_user_id, p_day, p_branch_id, v_new)
    on conflict (user_id, day)
    do update set
        seconds = excluded.seconds,
        branch_id = excluded.branch_id,
        updated_at = now();

    insert into public.study_time_totals (user_id, seconds)
    values (v_user_id, v_new - coalesce(v_old, 0))
    on conflict (user_id)
    do update set
        seconds = public.study_time_totals.seconds + (v_new - coalesce(v_old, 0)),
        updated_at = now();
end;
$$;

revoke all on function public.record_study_time (date, text, integer) from public;
grant execute on function public.record_study_time (date, text, integer) to authenticated;

-- ── Read RPC ──────────────────────────────────────────────────────
create or replace function public.get_study_time_summary ()
    returns jsonb
    language plpgsql
    stable
    security definer
    set search_path = public
    as $$
declare
    v_user_id uuid := auth.uid ();
    v_today date := (now () at time zone 'Asia/Kolkata')::date;
    v_branch text;
    v_today_seconds integer := 0;
    v_yesterday_seconds integer := 0;
    v_lifetime_seconds bigint := 0;
    v_week jsonb := '[]'::jsonb;
    v_peer_count integer := 0;
    v_peer_today_avg numeric := 0;
    v_peer_increase_avg numeric := 0;
    v_percentile numeric := 0;
begin
    if v_user_id is null then
        return jsonb_build_object(
            'today_seconds', 0,
            'yesterday_seconds', 0,
            'lifetime_seconds', 0,
            'week', '[]'::jsonb,
            'peer_count', 0,
            'peer_today_avg', 0,
            'peer_increase_avg', 0,
            'percentile', 0
        );
    end if;

    select lower(ug.branch_id) into v_branch
    from public.user_goals ug
    where ug.user_id = v_user_id and ug.is_active = true
    limit 1;

    select coalesce(sum(d.seconds), 0) into v_today_seconds
    from public.study_time_daily d
    where d.user_id = v_user_id and d.day = v_today;
    select coalesce(sum(d.seconds), 0) into v_yesterday_seconds
    from public.study_time_daily d
    where d.user_id = v_user_id and d.day = v_today - 1;
    select coalesce(max(t.seconds), 0) into v_lifetime_seconds
    from public.study_time_totals t
    where t.user_id = v_user_id;

    select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'seconds', d.seconds) order by d.day), '[]'::jsonb)
    into v_week
    from public.study_time_daily d
    where d.user_id = v_user_id
        and d.day between v_today - 6 and v_today;

    if v_branch is not null then
        with peers as (
            select
                u.id as user_id,
                coalesce(today.seconds, 0) as today_seconds,
                coalesce(yesterday.seconds, 0) as yesterday_seconds
            from public.users u
            join public.user_goals ug on ug.user_id = u.id and ug.is_active = true
            left join public.study_time_daily today on today.user_id = u.id and today.day = v_today
            left join public.study_time_daily yesterday on yesterday.user_id = u.id and yesterday.day = v_today - 1
            where lower(ug.branch_id) = v_branch
                and u.deleted_at is null
        ),
        active_peers as (
            select * from peers where today_seconds > 0
        )
        select
            count(*)::int,
            coalesce(round(avg(today_seconds), 0), 0),
            coalesce(round(avg(today_seconds - yesterday_seconds), 0), 0),
            case when count(*) > 0 then
                round(100.0 * (select count(*) from active_peers p2 where p2.today_seconds < v_today_seconds)::numeric / count(*), 1)
            else 0 end
        into v_peer_count, v_peer_today_avg, v_peer_increase_avg, v_percentile
        from active_peers;
    end if;

    -- Privacy floor: never expose peer aggregates from tiny groups.
    if v_peer_count < 10 then
        v_peer_count := 0;
        v_peer_today_avg := 0;
        v_peer_increase_avg := 0;
        v_percentile := 0;
    end if;

    return jsonb_build_object(
        'today_seconds', v_today_seconds,
        'yesterday_seconds', v_yesterday_seconds,
        'lifetime_seconds', v_lifetime_seconds,
        'week', v_week,
        'peer_count', v_peer_count,
        'peer_today_avg', v_peer_today_avg,
        'peer_increase_avg', v_peer_increase_avg,
        'percentile', v_percentile
    );
end;
$$;

revoke all on function public.get_study_time_summary () from public;
grant execute on function public.get_study_time_summary () to authenticated;

-- ── Retention ─────────────────────────────────────────────────────
create or replace function public.prune_study_time_daily ()
    returns integer
    language plpgsql
    security definer
    set search_path = public
    as $$
declare
    v_deleted integer;
begin
    delete from public.study_time_daily
    where day < (now () at time zone 'Asia/Kolkata')::date - 90;
    get diagnostics v_deleted = row_count;
    return v_deleted;
end;
$$;

revoke all on function public.prune_study_time_daily () from public;
grant execute on function public.prune_study_time_daily () to service_role;

do $$
begin
    begin
        perform cron.unschedule ('prune-study-time');
    exception
        when others then
            null;
    end;
    perform cron.schedule ('prune-study-time', '0 3 * * 0', 'SELECT public.prune_study_time_daily();');
end;
$$;
