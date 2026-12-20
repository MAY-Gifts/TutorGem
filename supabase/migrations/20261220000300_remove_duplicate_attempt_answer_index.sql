-- Remove a redundant unique index. The table-level UNIQUE constraint
-- already enforces one answer per question per attempt.
DROP INDEX IF EXISTS public.attempt_answers_attempt_question_uidx;
