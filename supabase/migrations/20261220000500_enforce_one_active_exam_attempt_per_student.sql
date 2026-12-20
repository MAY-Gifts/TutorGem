-- A student may have only one unfinished CBT attempt at a time.
-- This prevents duplicate active attempts across tabs/devices and closes the race
-- that a frontend-only check cannot prevent.
create unique index if not exists exam_attempts_one_in_progress_per_user_uidx
  on public.exam_attempts (user_id)
  where status = 'in_progress';
