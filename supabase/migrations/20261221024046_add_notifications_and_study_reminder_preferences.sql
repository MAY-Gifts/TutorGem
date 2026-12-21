create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('exam_completed','study_reminder','goal_reminder','system')),
  title text not null check (char_length(title) between 1 and 160),
  message text not null check (char_length(message) between 1 and 1000),
  action_label text,
  action_path text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_user_unread_idx on public.notifications (user_id, created_at desc) where read_at is null;

alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;

create policy "Students read their own notifications" on public.notifications
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students update their own notifications" on public.notifications
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Students delete their own notifications" on public.notifications
  for delete to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.study_reminder_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  reminder_days smallint[] not null default array[1,2,3,4,5,6,7]::smallint[],
  reminder_time time not null default '18:00',
  timezone text not null default 'Africa/Lagos',
  daily_goal integer not null default 20 check (daily_goal between 1 and 200),
  daily_goal_reminders boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint reminder_days_valid check (cardinality(reminder_days) between 1 and 7 and reminder_days <@ array[1,2,3,4,5,6,7]::smallint[])
);

alter table public.study_reminder_preferences enable row level security;
revoke all on public.study_reminder_preferences from anon, authenticated;
grant select, insert, update, delete on public.study_reminder_preferences to authenticated;
grant all on public.study_reminder_preferences to service_role;

create policy "Students manage their own reminder preferences" on public.study_reminder_preferences
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function private.notify_exam_completion()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status in ('submitted', 'expired') and old.status = 'in_progress' then
    insert into public.notifications (user_id, type, title, message, action_label, action_path)
    values (new.user_id, 'exam_completed', 'Exam results are ready',
      'Your exam attempt has been completed. Open My Progress to review your performance.',
      'View progress', 'My Progress');
  end if;
  return new;
end;
$$;

revoke all on function private.notify_exam_completion() from public, anon, authenticated;
drop trigger if exists on_exam_attempt_completed_notify on public.exam_attempts;
create trigger on_exam_attempt_completed_notify after update of status on public.exam_attempts
  for each row when (old.status = 'in_progress' and new.status in ('submitted', 'expired'))
  execute function private.notify_exam_completion();
