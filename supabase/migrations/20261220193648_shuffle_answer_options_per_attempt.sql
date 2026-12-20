alter table public.exam_attempts
  add column if not exists question_option_order jsonb;

create or replace function public.assign_exam_attempt_question_order()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_question_order uuid[];
  v_option_order jsonb;
begin
  select
    coalesce(array_agg(eq.question_id order by random()), array[]::uuid[]),
    coalesce(jsonb_object_agg(eq.question_id::text, to_jsonb(option_shuffle.ordering)), '{}'::jsonb)
  into v_question_order, v_option_order
  from public.exam_questions eq
  cross join lateral (
    select array_agg(option_index order by random()) as ordering
    from generate_series(0, 3) as option_index
    where eq.question_id is not null
  ) as option_shuffle
  where eq.exam_id = new.exam_id;

  if cardinality(v_question_order) = 0
     or cardinality(v_question_order) <> new.total_questions then
    raise exception 'The exam question list changed or is incomplete. Please reload the examination.';
  end if;

  new.question_order := v_question_order;
  new.question_option_order := v_option_order;
  return new;
end;
$function$;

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
  select * into v_attempt from public.exam_attempts where id = p_attempt_id for update;
  if not found then return jsonb_build_object('error', 'Exam attempt was not found.', 'status', 404); end if;
  if v_attempt.user_id <> p_user_id then return jsonb_build_object('error', 'You cannot save another student''s attempt.', 'status', 403); end if;
  if v_attempt.status <> 'in_progress' then return jsonb_build_object('error', 'This examination is no longer in progress.', 'status', 409); end if;

  select coalesce(duration_minutes, 0) into v_duration_minutes from public.exams where id = v_attempt.exam_id;
  v_max_duration := greatest(coalesce(v_duration_minutes, 0), 0) * 60;
  v_elapsed := greatest(0, floor(extract(epoch from (now() - v_attempt.started_at)))::integer);
  if v_max_duration > 0 and v_elapsed > v_max_duration + 30 then
    return jsonb_build_object('error', 'Time has expired. Your last saved answers will be marked.', 'status', 409);
  end if;

  if p_current_question_index is null or p_current_question_index < 0 or p_current_question_index >= v_attempt.total_questions then
    return jsonb_build_object('error', 'The current question position is invalid.', 'status', 400);
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then return jsonb_build_object('error', 'A valid answer list is required.', 'status', 400); end if;
  if jsonb_array_length(p_answers) > 500 then return jsonb_build_object('error', 'The answer list is too large.', 'status', 400); end if;

  v_count := jsonb_array_length(p_answers);
  if v_count > 0 then
    if exists (
      select 1 from jsonb_array_elements(p_answers) as items(item)
      where coalesce(jsonb_typeof(item->'question_id') <> 'string', true)
         or coalesce((item->>'question_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', true)
         or not (coalesce(jsonb_typeof(item->'selected_option') = 'null', false)
           or coalesce(jsonb_typeof(item->'selected_option') = 'number' and (item->>'selected_option') ~ '^[0-3]$', false))
    ) then return jsonb_build_object('error', 'One or more answers are malformed.', 'status', 400); end if;

    if (select count(distinct (item->>'question_id')) from jsonb_array_elements(p_answers) as items(item)) <> v_count then
      return jsonb_build_object('error', 'Duplicate questions were found in the answer list.', 'status', 400);
    end if;

    if exists (
      select 1 from jsonb_array_elements(p_answers) as items(item)
      where not exists (
        select 1 from public.exam_questions eq
        where eq.exam_id = v_attempt.exam_id and eq.question_id = (item->>'question_id')::uuid
      )
    ) then return jsonb_build_object('error', 'One or more answers do not belong to this examination.', 'status', 400); end if;

    if v_attempt.question_option_order is not null and exists (
      select 1 from jsonb_array_elements(p_answers) as items(item)
      where item->'selected_option' <> 'null'::jsonb
        and (
          jsonb_typeof(v_attempt.question_option_order -> (item->>'question_id')) <> 'array'
          or jsonb_array_length(v_attempt.question_option_order -> (item->>'question_id')) <> 4
          or coalesce((v_attempt.question_option_order -> (item->>'question_id') ->> ((item->>'selected_option')::integer)) !~ '^[0-3]$', true)
        )
    ) then return jsonb_build_object('error', 'The saved answer-option order is invalid. Please contact support.', 'status', 409); end if;

    insert into public.attempt_answers (attempt_id, question_id, selected_option, is_correct, answered_at)
    select p_attempt_id, x.question_id,
      case when x.selected_option is null then null
           when v_attempt.question_option_order is null then x.selected_option
           else (v_attempt.question_option_order -> x.question_id::text ->> x.selected_option)::integer end,
      null, case when x.selected_option is null then null else now() end
    from jsonb_to_recordset(p_answers) as x(question_id uuid, selected_option integer)
    on conflict (attempt_id, question_id) do update
      set selected_option = excluded.selected_option, is_correct = null, answered_at = excluded.answered_at;
  end if;

  update public.exam_attempts set current_question_index = p_current_question_index where id = p_attempt_id;
  return jsonb_build_object('success', true, 'saved', v_count, 'current_question_index', p_current_question_index, 'saved_at', now());
end;
$function$;

create or replace function public.finalize_exam_attempt(p_attempt_id uuid, p_user_id uuid, p_answers jsonb)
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
  v_expired boolean;
  v_question_ids uuid[];
  v_total integer;
  v_key_count integer;
  v_correct integer;
  v_score numeric(5,2);
  v_review jsonb;
begin
  select * into v_attempt from public.exam_attempts where id = p_attempt_id for update;
  if not found then return jsonb_build_object('error', 'Exam attempt was not found.', 'status', 404); end if;
  if v_attempt.user_id <> p_user_id then return jsonb_build_object('error', 'You cannot submit another student''s attempt.', 'status', 403); end if;

  if v_attempt.status in ('submitted', 'expired') then
    select jsonb_agg(jsonb_build_object(
      'question_id', aa.question_id, 'selected_option', aa.selected_option,
      'correct_option', ak.correct_option, 'is_correct', aa.is_correct, 'explanation', ak.explanation
    ) order by eq.position)
    into v_review
    from public.attempt_answers aa
    join private.question_answer_keys ak on ak.question_id = aa.question_id
    join public.exam_questions eq on eq.exam_id = v_attempt.exam_id and eq.question_id = aa.question_id
    where aa.attempt_id = p_attempt_id;

    return jsonb_build_object(
      'success', true,
      'result', jsonb_build_object('attempt_id', p_attempt_id, 'total_questions', v_attempt.total_questions,
        'correct_answers', v_attempt.correct_answers, 'score', v_attempt.score, 'expired', v_attempt.status = 'expired'),
      'review', coalesce(v_review, '[]'::jsonb)
    );
  end if;
  if v_attempt.status <> 'in_progress' then return jsonb_build_object('error', 'This examination cannot be finalized.', 'status', 409); end if;

  select coalesce(duration_minutes, 0) into v_duration_minutes from public.exams where id = v_attempt.exam_id;
  v_max_duration := greatest(coalesce(v_duration_minutes, 0), 0) * 60;
  v_elapsed := greatest(0, floor(extract(epoch from (now() - v_attempt.started_at)))::integer);
  v_expired := v_max_duration > 0 and v_elapsed > v_max_duration + 30;

  select array_agg(question_id order by position) into v_question_ids from public.exam_questions where exam_id = v_attempt.exam_id;
  v_total := coalesce(array_length(v_question_ids, 1), 0);
  if v_total <> v_attempt.total_questions then return jsonb_build_object('error', 'The examination question list is incomplete.', 'status', 409); end if;

  if not v_expired then
    if p_answers is null or jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) <> v_total then
      return jsonb_build_object('error', 'The submitted answer sheet is incomplete.', 'status', 400);
    end if;
    if exists (
      select 1 from jsonb_array_elements(p_answers) as items(item)
      where coalesce(jsonb_typeof(item->'question_id') <> 'string', true)
         or coalesce((item->>'question_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', true)
         or not (coalesce(jsonb_typeof(item->'selected_option') = 'null', false)
           or coalesce(jsonb_typeof(item->'selected_option') = 'number' and (item->>'selected_option') ~ '^[0-3]$', false))
    ) then return jsonb_build_object('error', 'One or more submitted answers are malformed.', 'status', 400); end if;
    if (select count(distinct (item->>'question_id')) from jsonb_array_elements(p_answers) as items(item)) <> v_total then
      return jsonb_build_object('error', 'The submitted answer sheet contains duplicate questions.', 'status', 400);
    end if;
    if exists (
      select 1 from jsonb_array_elements(p_answers) as items(item)
      where not ((item->>'question_id')::uuid = any(v_question_ids))
    ) then return jsonb_build_object('error', 'One or more answers do not belong to this examination.', 'status', 400); end if;

    if v_attempt.question_option_order is not null and exists (
      select 1 from jsonb_array_elements(p_answers) as items(item)
      where item->'selected_option' <> 'null'::jsonb
        and (
          jsonb_typeof(v_attempt.question_option_order -> (item->>'question_id')) <> 'array'
          or jsonb_array_length(v_attempt.question_option_order -> (item->>'question_id')) <> 4
          or coalesce((v_attempt.question_option_order -> (item->>'question_id') ->> ((item->>'selected_option')::integer)) !~ '^[0-3]$', true)
        )
    ) then return jsonb_build_object('error', 'The saved answer-option order is invalid. Please contact support.', 'status', 409); end if;

    insert into public.attempt_answers (attempt_id, question_id, selected_option, is_correct, answered_at)
    select p_attempt_id, x.question_id,
      case when x.selected_option is null then null
           when v_attempt.question_option_order is null then x.selected_option
           else (v_attempt.question_option_order -> x.question_id::text ->> x.selected_option)::integer end,
      null, case when x.selected_option is null then null else now() end
    from jsonb_to_recordset(p_answers) as x(question_id uuid, selected_option integer)
    on conflict (attempt_id, question_id) do update
      set selected_option = excluded.selected_option, is_correct = null, answered_at = excluded.answered_at;
  end if;

  insert into public.attempt_answers (attempt_id, question_id, selected_option, is_correct, answered_at)
  select p_attempt_id, question_ids.qid, null, null, null
  from unnest(v_question_ids) as question_ids(qid)
  on conflict (attempt_id, question_id) do nothing;

  select count(*) into v_key_count from private.question_answer_keys where question_id = any(v_question_ids);
  if v_key_count <> v_total then return jsonb_build_object('error', 'This examination is not fully configured for marking.', 'status', 409); end if;

  update public.attempt_answers aa
  set is_correct = (aa.selected_option is not null and aa.selected_option = ak.correct_option)
  from private.question_answer_keys ak
  where aa.attempt_id = p_attempt_id and ak.question_id = aa.question_id;

  select count(*) filter (where aa.is_correct) into v_correct
  from public.attempt_answers aa where aa.attempt_id = p_attempt_id;
  v_score := case when v_total > 0 then round((v_correct::numeric / v_total) * 100, 2) else 0 end;

  select jsonb_agg(jsonb_build_object(
    'question_id', aa.question_id, 'selected_option', aa.selected_option,
    'correct_option', ak.correct_option, 'is_correct', aa.is_correct, 'explanation', ak.explanation
  ) order by eq.position)
  into v_review
  from public.attempt_answers aa
  join private.question_answer_keys ak on ak.question_id = aa.question_id
  join public.exam_questions eq on eq.exam_id = v_attempt.exam_id and eq.question_id = aa.question_id
  where aa.attempt_id = p_attempt_id;

  update public.exam_attempts
  set status = case when v_expired then 'expired' else 'submitted' end,
      submitted_at = now(),
      duration_seconds = case when v_expired then v_max_duration when v_max_duration > 0 then least(v_elapsed, v_max_duration) else v_elapsed end,
      total_questions = v_total, correct_answers = v_correct, score = v_score
  where id = p_attempt_id and status = 'in_progress';

  return jsonb_build_object(
    'success', true,
    'result', jsonb_build_object('attempt_id', p_attempt_id, 'total_questions', v_total,
      'correct_answers', v_correct, 'score', v_score, 'expired', v_expired),
    'review', coalesce(v_review, '[]'::jsonb)
  );
end;
$function$;

revoke all on function public.save_exam_progress(uuid, uuid, jsonb, integer) from public, anon, authenticated;
grant execute on function public.save_exam_progress(uuid, uuid, jsonb, integer) to service_role;
revoke all on function public.finalize_exam_attempt(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.finalize_exam_attempt(uuid, uuid, jsonb) to service_role;
