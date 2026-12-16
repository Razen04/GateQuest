-- ═══════════════════════════════════════════════════════════════════
-- Accept YouTube live links in video suggestions
-- ═══════════════════════════════════════════════════════════════════
-- Live streams use /live/VIDEO_ID instead of /watch?v=VIDEO_ID.
-- Clip params (t/end) remain in the query string and are stored as-is.
-- ═══════════════════════════════════════════════════════════════════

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
    -- Accept watch, youtu.be, embed and live links only.
    if v_url !~* '(youtube\.com/watch\?[^[:space:]]*v=|youtu\.be/|youtube-nocookie\.com/embed/|youtube\.com/embed/|(m\.)?youtube\.com/live/)[a-z0-9_-]{11}' then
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
