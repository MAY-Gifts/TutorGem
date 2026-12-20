-- Reposition correct options across TutorGem JAMB practice sets 27-29.
-- The original authoring data placed the correct option first; this deterministic
-- rotation preserves each correct answer while avoiding a positional answer pattern.
begin;
with target as materialized (
  select q.id, (get_byte(decode(md5(q.id::text),'hex'),0) % 4)::integer as new_correct_option
  from public.questions q
  join private.question_provenance p on p.question_id=q.id
  where p.exam_slug like '%practice-27'
     or p.exam_slug like '%practice-28'
     or p.exam_slug like '%practice-29'
), reordered as (
  update public.questions q
  set options = (
    select jsonb_agg(opt.value order by mod((opt.ordinality - 1 + t.new_correct_option),4))
    from jsonb_array_elements(q.options) with ordinality as opt(value,ordinality)
  )
  from target t
  where q.id=t.id
  returning q.id
)
update private.question_answer_keys k
set correct_option=t.new_correct_option
from target t
where k.question_id=t.id;
commit;
