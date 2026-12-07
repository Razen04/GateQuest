-- ═══════════════════════════════════════════════════════════════════
-- Video solution feedback improvements
-- ═══════════════════════════════════════════════════════════════════
-- Votes can be toggled/cleared with a 10-second server cooldown.
-- Video suggestions are validated server-side and limited to one per user
-- per question, while still using the existing question_reports flow.
-- ═══════════════════════════════════════════════════════════════════

create unique index if not exists question_reports_video_suggestion_once
    on public.question_reports (user_id, question_id)
    where
        report_type = 'Error in explanation'
        and report_text like 'Suggested video:%';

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

create or replace function public.suggest_video (
    p_question_id uuid,
    p_url text
)
    returns jsonb
    language plpgsql
    security definer
    set search_path = public
    as $$
declare
    v_user_id uuid := auth.uid ();
    v_url text := btrim(coalesce(p_url, ''));
begin
    if v_user_id is null then
        return jsonb_build_object('error', 'not_authenticated');
    end if;
    if p_question_id is null then
        return jsonb_build_object('error', 'invalid_question');
    end if;
    if v_url = '' or length(v_url) > 500 then
        return jsonb_build_object('error', 'invalid_url');
    end if;
    -- Accept normal YouTube watch/youtu.be links and embed forms only.
    if v_url !~* '(youtube\.com/watch\?[^[:space:]]*v=|youtu\.be/|youtube-nocookie\.com/embed/|youtube\.com/embed/)[a-z0-9_-]{11}' then
        return jsonb_build_object('error', 'invalid_url');
    end if;
    if not exists (select 1 from public.questions where id = p_question_id) then
        return jsonb_build_object('error', 'invalid_question');
    end if;
    if exists (
        select 1
        from public.question_reports
        where
            user_id = v_user_id
            and question_id = p_question_id
            and report_type = 'Error in explanation'
            and report_text like 'Suggested video:%'
    ) then
        return jsonb_build_object('error', 'already_suggested');
    end if;

    insert into public.question_reports (user_id, question_id, report_type, report_text)
    values (
        v_user_id,
        p_question_id,
        'Error in explanation',
        'Suggested video: ' || v_url
    );

    return jsonb_build_object('status', 'ok');
end;
$$;

revoke all on function public.set_video_feedback (uuid, smallint) from public;
grant execute on function public.set_video_feedback (uuid, smallint) to authenticated;
revoke all on function public.suggest_video (uuid, text) from public;
grant execute on function public.suggest_video (uuid, text) to authenticated;
