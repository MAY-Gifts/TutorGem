-- Reproducible answer-option balancing for the 200 original Chemistry items.
-- The correct answer text is preserved; only option order and answer index change.
with ordered as (
  select p.item_code,q.id,q.options,k.correct_option,
         ((row_number() over(order by p.item_code)-1) % 4)::integer as target_correct
  from public.questions q
  join public.subjects s on s.id=q.subject_id
  join private.question_provenance p on p.question_id=q.id
  join private.question_answer_keys k on k.question_id=q.id
  where s.name='Chemistry'
),
permuted as (
  select o.item_code,o.id,o.target_correct,
         e.value as option_value,
         row_number() over (
           partition by o.id
           order by case when e.ordinality-1=o.correct_option then 0 else 1 end,
                    md5(o.item_code || ':' || e.ordinality::text)
         ) as new_position
  from ordered o
  cross join lateral jsonb_array_elements_text(o.options) with ordinality as e(value,ordinality)
),
rebuilt as (
  select item_code,id,target_correct,
         jsonb_agg(option_value order by new_position) as new_options
  from permuted
  group by item_code,id,target_correct
),
update_questions as (
  update public.questions q
  set options=r.new_options
  from rebuilt r
  where q.id=r.id
  returning q.id
)
update private.question_answer_keys k
set correct_option=r.target_correct
from rebuilt r
where k.question_id=r.id;
