create or replace function private.can_start_exam(p_exam_id uuid, p_total_questions integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select auth.uid() is not null and exists (
    select 1
    from public.exams e
    where e.id = p_exam_id
      and e.is_published = true
      and e.total_questions = p_total_questions
  );
$function$;

revoke all on function private.can_start_exam(uuid, integer) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.can_start_exam(uuid, integer) to authenticated;

drop policy if exists "Students create own published exam attempts" on public.exam_attempts;
drop policy if exists "Students create own attempts" on public.exam_attempts;

create policy "Students create own published exam attempts"
on public.exam_attempts
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and status = 'in_progress'
  and score = 0
  and correct_answers = 0
  and submitted_at is null
  and (select private.can_start_exam(exam_id, total_questions))
);