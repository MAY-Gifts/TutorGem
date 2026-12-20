create or replace function public.finalize_exam_attempt(
  p_attempt_id uuid,
  p_user_id uuid,
  p_answers jsonb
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
  v_expired boolean;
  v_question_ids uuid[];
  v_total integer;
  v_key_count integer;
  v_correct integer;
  v_score numeric(5,2);
  v_review jsonb;
begin
  select * into v_attempt
  from public.exam_attempts
  where id = p_attempt_id
  for update;

  if not found then
    return jsonb_build_object('error', 'Exam attempt was not found.', 'status', 404);
  end if;
  if v_attempt.user_id <> p_user_id then
    return jsonb_build_object('error', 'You cannot submit another student''s attempt.', 'status', 403);
  end if;

  -- Idempotently return an already-finalized result. This recovers the result
  -- if the browser refreshed or lost its connection after the DB commit.
  if v_attempt.status in ('submitted', 'expired') then
    select jsonb_agg(
      jsonb_build_object(
        'question_id', aa.question_id,
        'selected_option', aa.selected_option,
        'correct_option', ak.correct_option,
        'is_correct', aa.is_correct,
        'explanation', ak.explanation
      ) order by eq.position
    )
    into v_review
    from public.attempt_answers aa
    join private.question_answer_keys ak on ak.question_id = aa.question_id
    join public.exam_questions eq on eq.exam_id = v_attempt.exam_id and eq.question_id = aa.question_id
    where aa.attempt_id = p_attempt_id;

    return jsonb_build_object(
      'success', true,
      'result', jsonb_build_object(
        'attempt_id', p_attempt_id,
        'total_questions', v_attempt.total_questions,
        'correct_answers', v_attempt.correct_answers,
        'score', v_attempt.score,
        'expired', v_attempt.status = 'expired'
      ),
      'review', coalesce(v_review, '[]'::jsonb)
    );
  end if;

  if v_attempt.status <> 'in_progress' then
    return jsonb_build_object('error', 'This examination cannot be finalized.', 'status', 409);
  end if;

  select coalesce(duration_minutes, 0) into v_duration_minutes
  from public.exams
  where id = v_attempt.exam_id;

  v_max_duration := greatest(coalesce(v_duration_minutes, 0), 0) * 60;
  v_elapsed := greatest(0, floor(extract(epoch from (now() - v_attempt.started_at)))::integer);
  v_expired := v_max_duration > 0 and v_elapsed > v_max_duration + 30;

  select array_agg(question_id order by position)
  into v_question_ids
  from public.exam_questions
  where exam_id = v_attempt.exam_id;

  v_total := coalesce(array_length(v_question_ids, 1), 0);
  if v_total <> v_attempt.total_questions then
    return jsonb_build_object('error', 'The examination question list is incomplete.', 'status', 409);
  end if;

  if not v_expired then
    if p_answers is null or jsonb_typeof(p_answers) <> 'array'
       or jsonb_array_length(p_answers) <> v_total then
      return jsonb_build_object('error', 'The submitted answer sheet is incomplete.', 'status', 400);
    end if;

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
      return jsonb_build_object('error', 'One or more submitted answers are malformed.', 'status', 400);
    end if;

    if (
      select count(distinct (item->>'question_id'))
      from jsonb_array_elements(p_answers) as items(item)
    ) <> v_total then
      return jsonb_build_object('error', 'The submitted answer sheet contains duplicate questions.', 'status', 400);
    end if;

    if exists (
      select 1
      from jsonb_array_elements(p_answers) as items(item)
      where not ((item->>'question_id')::uuid = any(v_question_ids))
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

  insert into public.attempt_answers (
    attempt_id, question_id, selected_option, is_correct, answered_at
  )
  select p_attempt_id, question_ids.qid, null, null, null
  from unnest(v_question_ids) as question_ids(qid)
  on conflict (attempt_id, question_id) do nothing;

  select count(*) into v_key_count
  from private.question_answer_keys
  where question_id = any(v_question_ids);

  if v_key_count <> v_total then
    return jsonb_build_object('error', 'This examination is not fully configured for marking.', 'status', 409);
  end if;

  update public.attempt_answers as aa
  set is_correct = (aa.selected_option is not null and aa.selected_option = ak.correct_option)
  from private.question_answer_keys as ak
  where aa.attempt_id = p_attempt_id
    and ak.question_id = aa.question_id;

  select count(*) filter (where aa.is_correct)
  into v_correct
  from public.attempt_answers as aa
  where aa.attempt_id = p_attempt_id;

  v_score := case when v_total > 0 then round((v_correct::numeric / v_total) * 100, 2) else 0 end;

  select jsonb_agg(
    jsonb_build_object(
      'question_id', aa.question_id,
      'selected_option', aa.selected_option,
      'correct_option', ak.correct_option,
      'is_correct', aa.is_correct,
      'explanation', ak.explanation
    ) order by eq.position
  )
  into v_review
  from public.attempt_answers as aa
  join private.question_answer_keys as ak on ak.question_id = aa.question_id
  join public.exam_questions as eq on eq.exam_id = v_attempt.exam_id and eq.question_id = aa.question_id
  where aa.attempt_id = p_attempt_id;

  update public.exam_attempts
  set status = case when v_expired then 'expired' else 'submitted' end,
      submitted_at = now(),
      duration_seconds = case
        when v_expired then v_max_duration
        when v_max_duration > 0 then least(v_elapsed, v_max_duration)
        else v_elapsed
      end,
      total_questions = v_total,
      correct_answers = v_correct,
      score = v_score
  where id = p_attempt_id and status = 'in_progress';

  return jsonb_build_object(
    'success', true,
    'result', jsonb_build_object(
      'attempt_id', p_attempt_id,
      'total_questions', v_total,
      'correct_answers', v_correct,
      'score', v_score,
      'expired', v_expired
    ),
    'review', coalesce(v_review, '[]'::jsonb)
  );
end;
$function$;

revoke all on function public.finalize_exam_attempt(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.finalize_exam_attempt(uuid, uuid, jsonb) to service_role;
