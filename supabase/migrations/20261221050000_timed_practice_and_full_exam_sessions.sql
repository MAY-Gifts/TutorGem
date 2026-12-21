create table if not exists public.timed_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('practice','full_exam')),
  subject_ids uuid[] not null,
  question_count integer not null check (question_count in (40,80,120,180)),
  duration_seconds integer not null check (duration_seconds in (1500,2400,4200,7200)),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','expired')),
  current_question_index integer not null default 0 check (current_question_index >= 0),
  correct_answers integer not null default 0,
  score numeric(5,2) not null default 0,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  check ((mode = 'full_exam' and question_count = 180 and duration_seconds = 7200)
      or (mode = 'practice' and
        ((question_count = 40 and duration_seconds = 1500)
         or (question_count = 80 and duration_seconds = 2400)
         or (question_count = 120 and duration_seconds = 4200))))
);

create table if not exists public.timed_session_questions (
  session_id uuid not null references public.timed_sessions(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  position integer not null check (position >= 0),
  option_order integer[] not null,
  primary key (session_id, question_id),
  unique (session_id, position)
);

create table if not exists public.timed_session_answers (
  session_id uuid not null,
  question_id uuid not null,
  selected_option integer not null check (selected_option between 0 and 3),
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  primary key (session_id, question_id),
  foreign key (session_id, question_id)
    references public.timed_session_questions(session_id, question_id) on delete cascade
);

create index if not exists timed_sessions_user_status_idx
  on public.timed_sessions(user_id, status, started_at desc);
create index if not exists timed_sessions_expiry_idx
  on public.timed_sessions(expires_at) where status = 'in_progress';
create index if not exists timed_session_questions_position_idx
  on public.timed_session_questions(session_id, position);

create unique index if not exists timed_sessions_one_active_per_user_uidx
  on public.timed_sessions(user_id) where status = 'in_progress';

alter table public.timed_sessions enable row level security;
alter table public.timed_session_questions enable row level security;
alter table public.timed_session_answers enable row level security;

revoke all on public.timed_sessions, public.timed_session_questions, public.timed_session_answers from anon, authenticated;
grant select on public.timed_sessions, public.timed_session_questions, public.timed_session_answers to authenticated;
grant all on public.timed_sessions, public.timed_session_questions, public.timed_session_answers to service_role;

drop policy if exists "Students read own timed sessions" on public.timed_sessions;
create policy "Students read own timed sessions" on public.timed_sessions
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Students read own timed session questions" on public.timed_session_questions;
create policy "Students read own timed session questions" on public.timed_session_questions
  for select to authenticated using (
    exists (select 1 from public.timed_sessions s
      where s.id = session_id and s.user_id = (select auth.uid()))
  );

drop policy if exists "Students read own timed session answers" on public.timed_session_answers;
create policy "Students read own timed session answers" on public.timed_session_answers
  for select to authenticated using (
    exists (select 1 from public.timed_sessions s
      where s.id = session_id and s.user_id = (select auth.uid()))
  );

create or replace function public.record_timed_session_answer(
  p_session_id uuid,
  p_user_id uuid,
  p_question_id uuid,
  p_display_option integer
)
returns table(is_correct boolean, correct_option integer, explanation text, mode text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.timed_sessions%rowtype;
  v_option_order integer[];
  v_canonical_option integer;
  v_correct_option integer;
  v_explanation text;
  v_is_correct boolean;
begin
  select * into v_session
  from public.timed_sessions
  where id = p_session_id and user_id = p_user_id
  for update;

  if not found then raise exception 'Timed session not found'; end if;
  if v_session.status <> 'in_progress' then raise exception 'This session is already closed'; end if;
  if now() >= v_session.expires_at then raise exception 'Time is up. Submit your session to see the result'; end if;

  select option_order into v_option_order
  from public.timed_session_questions
  where session_id = p_session_id and question_id = p_question_id;
  if not found then raise exception 'Question does not belong to this session'; end if;
  if p_display_option is null or p_display_option < 0 or p_display_option >= cardinality(v_option_order) then
    raise exception 'Selected option is invalid';
  end if;

  v_canonical_option := v_option_order[p_display_option + 1];
  select k.correct_option,
         coalesce(nullif(btrim(k.explanation), ''), nullif(btrim(q.explanation), ''))
    into v_correct_option, v_explanation
  from public.questions q
  join private.question_answer_keys k on k.question_id = q.id
  where q.id = p_question_id and q.is_published = true;

  if not found then raise exception 'Question answer key is unavailable'; end if;
  v_is_correct := v_canonical_option = v_correct_option;

  insert into public.timed_session_answers(session_id, question_id, selected_option, is_correct, answered_at)
  values (p_session_id, p_question_id, v_canonical_option, v_is_correct, now())
  on conflict (session_id, question_id) do update
    set selected_option = excluded.selected_option,
        is_correct = excluded.is_correct,
        answered_at = excluded.answered_at;

  return query select v_is_correct, v_correct_option, v_explanation, v_session.mode;
end;
$$;

revoke all on function public.record_timed_session_answer(uuid,uuid,uuid,integer) from public, anon, authenticated;
grant execute on function public.record_timed_session_answer(uuid,uuid,uuid,integer) to service_role;

create or replace function public.finalize_timed_session(
  p_session_id uuid,
  p_user_id uuid
)
returns table(session_id uuid, status text, question_count integer, answered_count integer, correct_answers integer, score numeric, duration_seconds integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.timed_sessions%rowtype;
  v_correct integer;
  v_answered integer;
  v_final_status text;
  v_duration integer;
begin
  select * into v_session
  from public.timed_sessions
  where id = p_session_id and user_id = p_user_id
  for update;

  if not found then raise exception 'Timed session not found'; end if;

  if v_session.status in ('submitted','expired') then
    return query select v_session.id, v_session.status, v_session.question_count,
      (select count(*)::integer from public.timed_session_answers a where a.session_id = v_session.id),
      v_session.correct_answers, v_session.score,
      greatest(0, floor(extract(epoch from (coalesce(v_session.submitted_at, now()) - v_session.started_at)))::integer);
    return;
  end if;

  select count(*)::integer,
         count(*) filter (where a.is_correct)::integer
    into v_answered, v_correct
  from public.timed_session_answers a
  where a.session_id = p_session_id;

  v_final_status := case when now() >= v_session.expires_at then 'expired' else 'submitted' end;
  v_duration := greatest(0, least(v_session.duration_seconds,
    floor(extract(epoch from (now() - v_session.started_at)))::integer));

  update public.timed_sessions
  set status = v_final_status,
      correct_answers = coalesce(v_correct,0),
      score = round((coalesce(v_correct,0)::numeric / question_count) * 100, 2),
      submitted_at = now()
  where id = p_session_id;

  return query select p_session_id, v_final_status, v_session.question_count,
    coalesce(v_answered,0), coalesce(v_correct,0),
    round((coalesce(v_correct,0)::numeric / v_session.question_count) * 100, 2),
    v_duration;
end;
$$;

revoke all on function public.finalize_timed_session(uuid,uuid) from public, anon, authenticated;
grant execute on function public.finalize_timed_session(uuid,uuid) to service_role;
