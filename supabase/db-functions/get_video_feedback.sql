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
