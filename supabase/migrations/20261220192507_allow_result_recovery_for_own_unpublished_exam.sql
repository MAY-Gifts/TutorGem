-- Preserve access to exam content for the owner of an unfinished OR finalized attempt.
-- This lets a student recover their result and answer review if the exam is
-- unpublished after submission, without granting access to unrelated students.

drop policy if exists "Read published exams or admin" on public.exams;
create policy "Read published exams or admin"
on public.exams
for select
to anon, authenticated
using (
  is_published
  or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = any (array['admin'::text, 'super_admin'::text])
  )
  or exists (
    select 1 from public.exam_attempts a
    where a.exam_id = exams.id
      and a.user_id = (select auth.uid())
      and a.status in ('in_progress', 'submitted', 'expired')
  )
);

drop policy if exists "Read published exam questions or admin" on public.exam_questions;
create policy "Read published exam questions or admin"
on public.exam_questions
for select
to anon, authenticated
using (
  exists (
    select 1 from public.exams e
    where e.id = exam_questions.exam_id
      and e.is_published
  )
  or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = any (array['admin'::text, 'super_admin'::text])
  )
  or exists (
    select 1 from public.exam_attempts a
    where a.exam_id = exam_questions.exam_id
      and a.user_id = (select auth.uid())
      and a.status in ('in_progress', 'submitted', 'expired')
  )
);

drop policy if exists "Read published questions or admin" on public.questions;
create policy "Read published questions or admin"
on public.questions
for select
to anon, authenticated
using (
  is_published
  or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = any (array['admin'::text, 'super_admin'::text])
  )
  or exists (
    select 1
    from public.exam_questions eq
    join public.exam_attempts a on a.exam_id = eq.exam_id
    where eq.question_id = questions.id
      and a.user_id = (select auth.uid())
      and a.status in ('in_progress', 'submitted', 'expired')
  )
);