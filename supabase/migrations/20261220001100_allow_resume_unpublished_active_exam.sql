-- Keep an unpublished exam readable only to students who already have an active attempt.
create policy "Students read exams with own active attempt"
on public.exams
for select
to authenticated
using (
  exists (
    select 1
    from public.exam_attempts a
    where a.exam_id = exams.id
      and a.user_id = (select auth.uid())
      and a.status = 'in_progress'
  )
);

-- Preserve the question links for an active attempt if the exam is unpublished.
create policy "Students read exam links for own active attempt"
on public.exam_questions
for select
to authenticated
using (
  exists (
    select 1
    from public.exam_attempts a
    where a.exam_id = exam_questions.exam_id
      and a.user_id = (select auth.uid())
      and a.status = 'in_progress'
  )
);

-- Preserve question content only when it is part of that student's own active attempt.
create policy "Students read questions in own active attempt"
on public.questions
for select
to authenticated
using (
  exists (
    select 1
    from public.exam_questions eq
    join public.exam_attempts a on a.exam_id = eq.exam_id
    where eq.question_id = questions.id
      and a.user_id = (select auth.uid())
      and a.status = 'in_progress'
  )
);
