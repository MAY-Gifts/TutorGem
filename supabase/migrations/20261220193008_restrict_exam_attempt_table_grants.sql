-- The student client only needs to read its own attempts and create a new one.
-- It must never update/delete attempts or access this table anonymously.
revoke all on table public.exam_attempts from anon;
revoke all on table public.exam_attempts from authenticated;
grant select, insert on table public.exam_attempts to authenticated;
grant all on table public.exam_attempts to service_role;