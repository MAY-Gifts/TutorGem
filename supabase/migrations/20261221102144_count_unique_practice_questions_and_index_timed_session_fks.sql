create or replace function public.count_unique_practice_questions(p_subject_id uuid, p_exam_type text)
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select count(distinct lower(regexp_replace(btrim(q.question_text), '[[:space:]]+', ' ', 'g')))::integer
  from public.questions q
  where q.subject_id = p_subject_id
    and q.is_published = true
    and p_exam_type in ('JAMB','WAEC','NECO','GENERAL')
    and (p_exam_type = 'GENERAL' or q.exam_type = p_exam_type);
$$;

revoke all on function public.count_unique_practice_questions(uuid,text) from public, anon;
grant execute on function public.count_unique_practice_questions(uuid,text) to authenticated;

create index if not exists timed_session_questions_question_id_idx
  on public.timed_session_questions(question_id);
create index if not exists timed_session_questions_subject_id_idx
  on public.timed_session_questions(subject_id);
