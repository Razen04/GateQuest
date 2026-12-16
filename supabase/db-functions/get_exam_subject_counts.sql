create or replace function public.get_exam_subject_counts (target_exams text[])
    returns table (
        subject_id uuid,
        exam_specific_count bigint
    )
    as $$
declare
    v_branch_id text;
begin
    select
        branch_id
    into
        v_branch_id
    from
        public.user_goals
    where
        user_id = auth.uid ()
        and is_active = true
    limit 1;
    return query
    select
        q.subject_id,
        COUNT(distinct q.id) as exam_specific_count
    from
        questions q
        join subjects s on q.subject_id = s.id
        cross join lateral jsonb_array_elements_text(
            case when jsonb_typeof(q.metadata -> 'exam') = 'array' then
                q.metadata -> 'exam'
            when q.metadata -> 'exam' is not null then
                jsonb_build_array(q.metadata ->> 'exam')
            else
                '["GATE"]'::jsonb
            end) as expanded_tags (tag)
where (
        (public.subject_has_branch_questions (q.subject_id)
            and public.question_in_branch_scope (q.id, v_branch_id))
        or (not public.subject_has_branch_questions (q.subject_id)
            and expanded_tags.tag = any (target_exams))
    )
        and q.verified = true
        and public.question_is_regular (q.id)
        group by
            q.subject_id;
end;
$$
language plpgsql;
