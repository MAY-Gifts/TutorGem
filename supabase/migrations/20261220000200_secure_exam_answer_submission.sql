-- Students cannot write or alter answer rows directly.
-- The authenticated grading Edge Function validates ownership and writes via service role.
create unique index if not exists attempt_answers_attempt_question_uidx
  on public.attempt_answers (attempt_id, question_id);

drop policy if exists "Students save own attempt answers" on public.attempt_answers;
revoke insert, update, delete on public.attempt_answers from anon, authenticated;
