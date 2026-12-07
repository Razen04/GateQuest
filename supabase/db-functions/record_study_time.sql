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
