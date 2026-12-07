create or replace function public.set_video_feedback (
    p_question_id uuid,
    p_vote smallint
)
    returns jsonb
    language plpgsql
    security definer
    set search_path = public
    as $$
declare
    v_user_id uuid := auth.uid ();
    v_existing public.video_feedback;
    v_downvotes integer;
begin
    if v_user_id is null or p_question_id is null or p_vote not in (-1, 0, 1) then
        return jsonb_build_object('error', 'invalid_feedback');
    end if;

    select * into v_existing
    from public.video_feedback
    where question_id = p_question_id and user_id = v_user_id;

    -- Re-sending the same vote is a no-op even inside the cooldown.
    if found and v_existing.vote = p_vote then
        return public.get_video_feedback (p_question_id);
    end if;

    if found and now() - v_existing.updated_at < interval '10 seconds' then
        return jsonb_build_object('error', 'too_many_updates');
    end if;

    if p_vote = 0 then
        delete from public.video_feedback
        where question_id = p_question_id and user_id = v_user_id;
    else
        insert into public.video_feedback (question_id, user_id, vote)
        values (p_question_id, v_user_id, p_vote)
        on conflict (question_id, user_id)
        do update set
            vote = excluded.vote,
            updated_at = now();
    end if;

    select count(*)::int
    into v_downvotes
    from public.video_feedback
    where question_id = p_question_id and vote = -1;

    if v_downvotes > 10
        and not exists (
            select 1
            from public.question_reports
            where question_id = p_question_id
                and report_type = 'video_downvotes'
        ) then
        insert into public.question_reports (user_id, question_id, report_type, report_text)
        values (
            null,
            p_question_id,
            'video_downvotes',
            format('Video solution crossed %s downvotes.', v_downvotes)
        );
    end if;

    return public.get_video_feedback (p_question_id);
end;
$$;
