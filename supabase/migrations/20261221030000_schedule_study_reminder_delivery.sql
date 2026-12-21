create extension if not exists pg_cron with schema pg_catalog;

alter table public.study_reminder_preferences
  add column if not exists last_reminder_sent_on date;

create or replace function private.generate_due_study_reminders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  pref record;
  local_now timestamp without time zone;
  answered_today integer;
  inserted_count integer := 0;
  reminder_title text;
  reminder_message text;
  reminder_type text;
begin
  for pref in
    select user_id, enabled, reminder_days, reminder_time, timezone,
           daily_goal, daily_goal_reminders, last_reminder_sent_on
    from public.study_reminder_preferences
    where enabled = true
  loop
    begin
      local_now := now() at time zone pref.timezone;
    exception when others then
      continue;
    end;

    if extract(isodow from local_now)::smallint = any(pref.reminder_days)
       and local_now::time >= pref.reminder_time
       and local_now::time < pref.reminder_time + interval '5 minutes'
       and pref.last_reminder_sent_on is distinct from local_now::date then

      select count(distinct aa.question_id)::integer
        into answered_today
      from public.attempt_answers aa
      join public.exam_attempts ea on ea.id = aa.attempt_id
      where ea.user_id = pref.user_id
        and aa.selected_option is not null
        and (aa.answered_at at time zone pref.timezone)::date = local_now::date;

      if pref.daily_goal_reminders and answered_today < pref.daily_goal then
        reminder_type := 'goal_reminder';
        reminder_title := 'Your daily study goal is waiting';
        reminder_message := format(
          'You have answered %s of %s questions today. A short practice session can help you reach your goal.',
          answered_today, pref.daily_goal
        );
      else
        reminder_type := 'study_reminder';
        reminder_title := 'Time for your study session';
        reminder_message := 'Your scheduled study time is here. Keep your preparation moving with a focused practice session.';
      end if;

      insert into public.notifications (user_id, type, title, message, action_label, action_path)
      values (pref.user_id, reminder_type, reminder_title, reminder_message, 'Start practising', 'Practice');

      update public.study_reminder_preferences
      set last_reminder_sent_on = local_now::date,
          updated_at = now()
      where user_id = pref.user_id;

      inserted_count := inserted_count + 1;
    end if;
  end loop;

  return inserted_count;
end;
$$;

revoke all on function private.generate_due_study_reminders() from public, anon, authenticated;

do $$
declare
  existing_job bigint;
begin
  select jobid into existing_job
  from cron.job
  where jobname = 'tutorgem-study-reminders'
  limit 1;

  if existing_job is not null then
    perform cron.unschedule(existing_job);
  end if;

  perform cron.schedule(
    'tutorgem-study-reminders',
    '*/5 * * * *',
    'select private.generate_due_study_reminders();'
  );
end;
$$;
