-- ═══════════════════════════════════════════════════════════════════
-- Video solution feedback
-- ═══════════════════════════════════════════════════════════════════
-- Video URLs live in questions.explanation; written explanations stay in
-- answer_text. Votes are one per user and aggregate-only. A question with
-- more than 10 downvotes files one admin report, using the existing report
-- notification webhook.
-- ═══════════════════════════════════════════════════════════════════

create table if not exists public.video_feedback (
    question_id uuid not null references public.questions (id) on delete cascade,
    user_id uuid not null references auth.users (id) on delete cascade,
    vote smallint not null check (vote in (-1, 1)),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    primary key (question_id, user_id)
);

alter table public.video_feedback enable row level security;

drop policy if exists "video_feedback_select_own" on public.video_feedback;
create policy "video_feedback_select_own" on public.video_feedback
    for select to authenticated
    using (user_id = auth.uid ());

create unique index if not exists question_reports_video_downvotes_once
    on public.question_reports (question_id)
    where report_type = 'video_downvotes';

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
    v_downvotes integer;
begin
    if v_user_id is null or p_question_id is null or p_vote not in (-1, 1) then
        return jsonb_build_object('error', 'invalid_feedback');
    end if;

    insert into public.video_feedback (question_id, user_id, vote)
    values (p_question_id, v_user_id, p_vote)
    on conflict (question_id, user_id)
    do update set
        vote = excluded.vote,
        updated_at = now();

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

create or replace function public.get_video_feedback (p_question_id uuid)
    returns jsonb
    language plpgsql
    stable
    security definer
    set search_path = public
    as $$
declare
    v_helpful integer := 0;
    v_not_helpful integer := 0;
    v_my_vote smallint := 0;
begin
    select
        count(*) filter (where vote = 1)::int,
        count(*) filter (where vote = -1)::int,
        coalesce(max(vote) filter (where user_id = auth.uid ()), 0)::smallint
    into v_helpful, v_not_helpful, v_my_vote
    from public.video_feedback
    where question_id = p_question_id;

    return jsonb_build_object(
        'helpful', v_helpful,
        'not_helpful', v_not_helpful,
        'my_vote', v_my_vote
    );
end;
$$;

revoke all on function public.set_video_feedback (uuid, smallint) from public;
grant execute on function public.set_video_feedback (uuid, smallint) to authenticated;
revoke all on function public.get_video_feedback (uuid) from public;
grant execute on function public.get_video_feedback (uuid) to authenticated;
