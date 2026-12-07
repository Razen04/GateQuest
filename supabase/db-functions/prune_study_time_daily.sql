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
