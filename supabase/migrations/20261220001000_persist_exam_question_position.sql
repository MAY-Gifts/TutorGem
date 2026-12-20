alter table public.exam_attempts
  add column if not exists current_question_index integer not null default 0;

do $block$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.exam_attempts'::regclass
      and conname = 'exam_attempts_current_question_index_check'
  ) then
    alter table public.exam_attempts
      add constraint exam_attempts_current_question_index_check
      check (current_question_index >= 0);
  end if;
end;
$block$;

drop function if exists public.save_exam_progress(uuid, uuid, jsonb);

create or replace function public.save_exam_progress(
  p_attempt_id uuid,
  p_user_id uuid,
  p_answers jsonb,
  p_current_question_index integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_attempt public.exam_attempts%rowtype;
  v_duration_minutes integer;
  v_max_duration integer;
  v_elapsed integer;
  v_count integer;
begin
  select * into v_attempt
  from public.exam_attempts
  where id = p_attempt_id
  for update;

  if not found then
    return jsonb_build_object('error', 'Exam attempt was not found.', 'status', 404);
  end if;
  if v_attempt.user_id <> p_user_id then
    return jsonb_build_object('error', 'You cannot save another student''s attempt.', 'status', 403);
  end if;
  if v_attempt.status <> 'in_progress' then
    return jsonb_build_object('error', 'This examination is no longer in progress.', 'status', 409);
  end if;

  select coalesce(duration_minutes, 0) into v_duration_minutes
  from public.exams
  where id = v_attempt.exam_id;

  v_max_duration := greatest(coalesce(v_duration_minutes, 0), 0) * 60;
  v_elapsed := greatest(0, floor(extract(epoch from (now() - v_attempt.started_at)))::integer);
  if v_max_duration > 0 and v_elapsed > v_max_duration + 30 then
    return jsonb_build_object('error', 'Time has expired. Your last saved answers will be marked.', 'status', 409);
  end if;

  if p_current_question_index is null
     or p_current_question_index < 0
     or p_current_question_index >= v_attempt.total_questions then
    return jsonb_build_object('error', 'The current question position is invalid.', 'status', 400);
  end if;

  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    return jsonb_build_object('error', 'A valid answer list is required.', 'status', 400);
  end if;
  if jsonb_array_length(p_answers) > 500 then
    return jsonb_build_object('error', 'The answer list is too large.', 'status', 400);
  end if;

  v_count := jsonb_array_length(p_answers);
  if v_count > 0 then
    if exists (
      select 1
      from jsonb_array_elements(p_answers) as items(item)
      where coalesce(jsonb_typeof(item->'question_id') <> 'string', true)
         or coalesce((item->>'question_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', true)
         or not (
           coalesce(jsonb_typeof(item->'selected_option') = 'null', false)
           or coalesce(
             jsonb_typeof(item->'selected_option') = 'number'
             and (item->>'selected_option') ~ '^[0-3]$',
             false
           )
         )
    ) then
      return jsonb_build_object('error', 'One or more answers are malformed.', 'status', 400);
    end if;

    if (
      select count(distinct (item->>'question_id'))
      from jsonb_array_elements(p_answers) as items(item)
    ) <> v_count then
      return jsonb_build_object('error', 'Duplicate questions were found in the answer list.', 'status', 400);
    end if;

    if exists (
      select 1
      from jsonb_array_elements(p_answers) as items(item)
      where not exists (
        select 1
        from public.exam_questions eq
        where eq.exam_id = v_attempt.exam_id
          and eq.question_id = (item->>'question_id')::uuid
      )
    ) then
      return jsonb_build_object('error', 'One or more answers do not belong to this examination.', 'status', 400);
    end if;

    insert into public.attempt_answers (
      attempt_id, question_id, selected_option, is_correct, answered_at
    )
    select
      p_attempt_id,
      x.question_id,
      x.selected_option,
      null,
      case when x.selected_option is null then null else now() end
    from jsonb_to_recordset(p_answers) as x(question_id uuid, selected_option integer)
    on conflict (attempt_id, question_id) do update
      set selected_option = excluded.selected_option,
          is_correct = null,
          answered_at = excluded.answered_at;
  end if;

  update public.exam_attempts
  set current_question_index = p_current_question_index
  where id = p_attempt_id;

  return jsonb_build_object(
    'success', true,
    'saved', v_count,
    'current_question_index', p_current_question_index,
    'saved_at', now()
  );
end;
$function$;

revoke all on function public.save_exam_progress(uuid, uuid, jsonb, integer) from public, anon, authenticated;
grant execute on function public.save_exam_progress(uuid, uuid, jsonb, integer) to service_role;
