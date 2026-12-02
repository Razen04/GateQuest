-- ═══════════════════════════════════════════════════════════════════
-- Server-authoritative, re-runnable test grading
-- ═══════════════════════════════════════════════════════════════════
-- Attempt rows are written to Supabase continuously by the heartbeat,
-- before submit. Grading used to trust the client-supplied attempt array,
-- so an incomplete payload left many rows with is_correct = NULL. Now the
-- RPC grades every stored attempt row for the session and is safe to re-run.
-- ═══════════════════════════════════════════════════════════════════
create or replace function public.submit_test_grading (
    p_session_id uuid,
    p_payload jsonb,
    p_remaining_time_seconds int
)
    returns jsonb
    language plpgsql
    security definer
    set search_path = public
    as $$
declare
    v_attempt record;
    v_user_ans jsonb;
    v_correct_ans jsonb;
    v_ans_type text;
    v_q_marks float;
    v_q_type text;
    v_is_correct boolean;
    v_score float;
    v_total_score float := 0;
    v_correct_count int := 0;
    v_incorrect_count int := 0;
    v_attempted_count int := 0;
begin
    if not exists (
        select 1 from public.topic_tests where id = p_session_id
    ) then
        return jsonb_build_object('error', 'session_not_found');
    end if;

    -- p_payload is kept for API compatibility only. Correctness comes from
    -- the attempt rows already in Supabase.
    for v_attempt in
        select
            a.question_id,
            a.user_answer
        from public.topic_tests_attempts a
        where a.session_id = p_session_id
        order by a.attempt_order
    loop
        v_user_ans := v_attempt.user_answer;
        if jsonb_typeof(v_user_ans) = 'null' then
            v_user_ans := null;
        end if;

        select
            q.correct_answer,
            q.marks,
            q.question_type
        into
            v_correct_ans,
            v_q_marks,
            v_q_type
        from public.questions q
        where q.id = v_attempt.question_id;
        if not FOUND then
            continue;
        end if;

        v_is_correct := null;
        v_score := 0;

        if v_user_ans is not null then
            v_attempted_count := v_attempted_count + 1;

            if v_q_type = 'numerical' then
                if jsonb_typeof(v_user_ans) in ('array', 'object') then
                    v_is_correct := false;
                else
                    v_ans_type := v_correct_ans ->> 'type';
                    case v_ans_type
                    when 'exact' then
                        v_is_correct := ((v_user_ans #>> '{}')::float = (v_correct_ans ->> 'value')::float);
                    when 'multiple' then
                        v_is_correct := exists (
                            select 1
                            from jsonb_array_elements(
                                case when jsonb_typeof(v_correct_ans -> 'values') = 'array' then
                                    v_correct_ans -> 'values'
                                else
                                    jsonb_build_array(v_correct_ans -> 'values')
                                end) val
                            where (val #>> '{}')::float = (v_user_ans #>> '{}')::float);
                    when 'range' then
                        if coalesce((v_correct_ans ->> 'inclusive')::boolean, true) then
                            v_is_correct := ((v_user_ans #>> '{}')::float >= (v_correct_ans ->> 'min')::float
                                and (v_user_ans #>> '{}')::float <= (v_correct_ans ->> 'max')::float);
                        else
                            v_is_correct := ((v_user_ans #>> '{}')::float > (v_correct_ans ->> 'min')::float
                                and (v_user_ans #>> '{}')::float < (v_correct_ans ->> 'max')::float);
                        end if;
                    when 'tolerance' then
                        v_is_correct := (abs((v_user_ans #>> '{}')::float - (v_correct_ans ->> 'value')::float) <= (v_correct_ans ->> 'tolerance')::float);
                    else
                        v_is_correct := false;
                    end case;
                end if;
            else
                if (
                    select jsonb_agg(x order by x)
                    from jsonb_array_elements(
                        case when jsonb_typeof(v_user_ans) = 'array' then
                            v_user_ans
                        else
                            jsonb_build_array(v_user_ans)
                        end) x) = (
                    select jsonb_agg(y order by y)
                    from jsonb_array_elements(
                        case when jsonb_typeof(v_correct_ans) = 'array' then
                            v_correct_ans
                        else
                            jsonb_build_array(v_correct_ans)
                        end) y) then
                    v_is_correct := true;
                else
                    v_is_correct := false;
                end if;
            end if;

            if v_is_correct then
                v_score := coalesce(v_q_marks, 1);
                v_correct_count := v_correct_count + 1;
            else
                v_incorrect_count := v_incorrect_count + 1;
                if v_q_type = 'multiple-choice' then
                    v_score := - (coalesce(v_q_marks, 1) / 3.0);
                end if;
            end if;
            v_total_score := v_total_score + v_score;
        end if;

        update public.topic_tests_attempts
        set
            is_correct = v_is_correct,
            score = v_score
        where
            session_id = p_session_id
            and question_id = v_attempt.question_id;
    end loop;

    update public.topic_tests
    set
        status = 'completed',
        score = v_total_score,
        correct_count = v_correct_count,
        attempted_count = v_attempted_count,
        remaining_time_seconds = p_remaining_time_seconds,
        -- Regrades must not rewrite the original submission time.
        completed_at = coalesce(completed_at, now()),
        accuracy = case when v_attempted_count > 0 then
            (v_correct_count::float / v_attempted_count::float) * 100
        else
            0
        end
    where id = p_session_id;

    return jsonb_build_object(
        'total_score', v_total_score,
        'correct_count', v_correct_count,
        'incorrect_count', v_incorrect_count
    );
end;
$$;

-- Backfill historical sessions whose heartbeat rows were never graded.
do $$
declare
    v_session record;
begin
    for v_session in
        select
            t.id,
            t.remaining_time_seconds
        from public.topic_tests t
        where t.status = 'completed'
            and exists (
                select 1
                from public.topic_tests_attempts a
                where a.session_id = t.id
                    and a.is_correct is null
                    and a.user_answer is not null
            )
    loop
        perform public.submit_test_grading(
            v_session.id,
            '[]'::jsonb,
            coalesce(v_session.remaining_time_seconds, 0)
        );
    end loop;
end;
$$;
