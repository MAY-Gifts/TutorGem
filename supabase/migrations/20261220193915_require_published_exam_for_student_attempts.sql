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
  and exists (
    select 1
    from public.exams e
    where e.id = exam_attempts.exam_id
      and e.is_published = true
      and e.total_questions = exam_attempts.total_questions
  )
);