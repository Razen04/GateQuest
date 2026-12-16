-- ═══════════════════════════════════════════════════════════════════
-- Include daily study time in the activity heatmap
-- ═══════════════════════════════════════════════════════════════════
-- Each heatmap day now carries both questions solved and seconds studied.
-- Days older than the 90-day daily-row retention window report a NULL
-- seconds value, which the UI renders as "NA" rather than zero.
-- Study time is per user/day (not subject-specific), so it is joined
-- without a branch filter.
-- ═══════════════════════════════════════════════════════════════════

create or replace function internal_calc_user_heatmap(
    p_user_id uuid,
    p_version_number int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_today_ist date := (now() at time zone 'Asia/Kolkata')::date;
    v_start_ist date;
    v_end_ist date;
    v_heatmap jsonb;
begin
    -- Current academic year boundaries (Feb 8 → Feb 6)
    if extract(month from v_today_ist) > 2
       or (
           extract(month from v_today_ist) = 2
           and extract(day from v_today_ist) >= 8
       ) then

        v_start_ist := make_date(
            extract(year from v_today_ist)::int,
            2,
            8
        );

        v_end_ist := make_date(
            extract(year from v_today_ist)::int + 1,
            2,
            6
        );

    else

        v_start_ist := make_date(
            extract(year from v_today_ist)::int - 1,
            2,
            8
        );

        v_end_ist := make_date(
            extract(year from v_today_ist)::int,
            2,
            6
        );

    end if;

    with question_days as (
        select
            (uqa.attempted_at at time zone 'Asia/Kolkata')::date as day,
            count(*)::int as questions
        from public.user_question_activity uqa
        join public.questions q
            on q.id = uqa.question_id
        join internal_get_user_goal_subjects(p_user_id) goal_subjects
            on goal_subjects.subject_id = q.subject_id
        where uqa.user_id = p_user_id
          and uqa.user_version_number = p_version_number
          and (uqa.attempted_at at time zone 'Asia/Kolkata')::date >= v_start_ist
          and (uqa.attempted_at at time zone 'Asia/Kolkata')::date <= v_end_ist
        group by 1
    ),
    time_days as (
        select
            day,
            seconds::int as seconds
        from public.study_time_daily
        where user_id = p_user_id
          and day >= v_start_ist
          and day <= v_end_ist
    ),
    all_days as (
        select day from question_days
        union
        select day from time_days
    )
    select coalesce(
        jsonb_object_agg(
            d.day::text,
            jsonb_build_object(
                'questions', coalesce(q.questions, 0),
                'seconds', case
                    when t.seconds is not null then t.seconds
                    when d.day >= v_today_ist - 90 then 0
                    else null
                end
            )
        ),
        '{}'::jsonb
    )
    into v_heatmap
    from all_days d
    left join question_days q on q.day = d.day
    left join time_days t on t.day = d.day;

    return jsonb_build_object(
        'data', v_heatmap,
        'from_date', v_start_ist,
        'to_date', v_end_ist
    );
end;
$$;
