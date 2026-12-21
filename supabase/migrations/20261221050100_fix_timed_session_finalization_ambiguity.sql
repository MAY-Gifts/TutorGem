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
      score = round((coalesce(v_correct,0)::numeric / v_session.question_count) * 100, 2),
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
