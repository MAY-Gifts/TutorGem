alter table public.exam_attempts
  add column if not exists question_order uuid[];

create or replace function public.assign_exam_attempt_question_order()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_question_order uuid[];
begin
  select coalesce(
    array_agg(eq.question_id order by random()),
    array[]::uuid[]
  )
  into v_question_order
  from public.exam_questions eq
  where eq.exam_id = new.exam_id;

  if cardinality(v_question_order) = 0
     or cardinality(v_question_order) <> new.total_questions then
    raise exception 'The exam question list changed or is incomplete. Please reload the examination.';
  end if;

  new.question_order := v_question_order;
  return new;
end;
$$;

revoke all on function public.assign_exam_attempt_question_order() from public;
revoke all on function public.assign_exam_attempt_question_order() from anon;
revoke all on function public.assign_exam_attempt_question_order() from authenticated;
grant execute on function public.assign_exam_attempt_question_order() to authenticated;

drop trigger if exists assign_exam_attempt_question_order on public.exam_attempts;
create trigger assign_exam_attempt_question_order
before insert on public.exam_attempts
for each row
execute function public.assign_exam_attempt_question_order();