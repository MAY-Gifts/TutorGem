create or replace function public.get_question_bank_health()
returns table (
  subject_id uuid,
  subject_name text,
  jamb_unique integer,
  waec_unique integer,
  neco_unique integer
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
    count(distinct case when q.exam_type = 'NECO' then lower(regexp_replace(btrim(q.question_text), '[[:space:]]+', ' ', 'g')) end)::integer
  from public.subjects s
  left join public.questions q on q.subject_id = s.id and q.is_published = true
  where s.is_active = true
  group by s.id, s.name
  order by s.name;
$$;

revoke all on function public.get_question_bank_health() from public, anon;
grant execute on function public.get_question_bank_health() to authenticated;
