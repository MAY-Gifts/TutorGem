alter table public.timed_sessions
  drop constraint if exists timed_sessions_exam_type_check,
  drop constraint if exists timed_sessions_exam_selection_check;

alter table public.timed_sessions
  add constraint timed_sessions_exam_type_check
    check (exam_type in ('JAMB','WAEC','NECO','POST_UTME','GENERAL')),
  add constraint timed_sessions_exam_selection_check
    check (
      (mode = 'practice' and exam_id is null and exam_type in ('JAMB','WAEC','NECO','POST_UTME','GENERAL'))
      or
      (mode = 'full_exam' and (
        (exam_type = 'JAMB' and exam_id is null)
        or (exam_type in ('WAEC','NECO','POST_UTME') and exam_id is not null)
      ))
    );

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
    and p_exam_type in ('JAMB','WAEC','NECO','POST_UTME','GENERAL')
    and (p_exam_type = 'GENERAL' or q.exam_type = p_exam_type);
$$;

drop function if exists public.get_question_bank_health();
create function public.get_question_bank_health()
returns table (
  subject_id uuid,
  subject_name text,
  jamb_unique integer,
  waec_unique integer,
  neco_unique integer,
  post_utme_unique integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    s.id,
    s.name,
    count(distinct case when q.exam_type = 'JAMB' then lower(regexp_replace(btrim(q.question_text), '[[:space:]]+', ' ', 'g')) end)::integer,
    count(distinct case when q.exam_type = 'WAEC' then lower(regexp_replace(btrim(q.question_text), '[[:space:]]+', ' ', 'g')) end)::integer,
    count(distinct case when q.exam_type = 'NECO' then lower(regexp_replace(btrim(q.question_text), '[[:space:]]+', ' ', 'g')) end)::integer,
    count(distinct case when q.exam_type = 'POST_UTME' then lower(regexp_replace(btrim(q.question_text), '[[:space:]]+', ' ', 'g')) end)::integer
  from public.subjects s
  left join public.questions q on q.subject_id = s.id and q.is_published = true
  where s.is_active = true
  group by s.id, s.name
  order by s.name;
$$;

revoke all on function public.count_unique_practice_questions(uuid,text) from public, anon;
grant execute on function public.count_unique_practice_questions(uuid,text) to authenticated;
revoke all on function public.get_question_bank_health() from public, anon;
grant execute on function public.get_question_bank_health() to authenticated;
