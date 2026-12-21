create table if not exists public.practice_responses (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option integer not null check (selected_option between 0 and 3),
  is_correct boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists practice_responses_user_created_idx
  on public.practice_responses (user_id, created_at desc);
create index if not exists practice_responses_question_idx
  on public.practice_responses (question_id);

alter table public.practice_responses enable row level security;
revoke all on public.practice_responses from anon, authenticated;
grant select on public.practice_responses to authenticated;
grant all on public.practice_responses to service_role;

drop policy if exists "Students read own practice responses" on public.practice_responses;
create policy "Students read own practice responses"
  on public.practice_responses for select to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.record_practice_response(
  p_user_id uuid,
  p_question_id uuid,
  p_selected_option integer,
  p_request_id uuid
)
returns table(is_correct boolean, correct_option integer, explanation text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_options jsonb;
  v_correct_option integer;
  v_explanation text;
  v_existing public.practice_responses%rowtype;
begin
  if p_user_id is null or p_question_id is null or p_request_id is null then
    raise exception 'A user, question and request ID are required';
  end if;

  select q.options, k.correct_option,
         coalesce(nullif(btrim(k.explanation), ''), nullif(btrim(q.explanation), ''))
    into v_options, v_correct_option, v_explanation
  from public.questions q
  join private.question_answer_keys k on k.question_id = q.id
  where q.id = p_question_id and q.is_published = true;

  if not found then
    raise exception 'This published question is not available';
  end if;
  if p_selected_option is null or p_selected_option < 0
     or p_selected_option >= jsonb_array_length(v_options) then
    raise exception 'Selected option is invalid';
  end if;

  select * into v_existing from public.practice_responses where request_id = p_request_id;
  if found then
    if v_existing.user_id <> p_user_id or v_existing.question_id <> p_question_id
       or v_existing.selected_option <> p_selected_option then
      raise exception 'Request ID has already been used';
    end if;
    return query select v_existing.is_correct, v_correct_option, v_explanation;
    return;
  end if;

  insert into public.practice_responses(request_id, user_id, question_id, selected_option, is_correct)
  values (p_request_id, p_user_id, p_question_id, p_selected_option, p_selected_option = v_correct_option)
  on conflict (request_id) do nothing;

  select * into v_existing from public.practice_responses where request_id = p_request_id;
  if not found or v_existing.user_id <> p_user_id or v_existing.question_id <> p_question_id
     or v_existing.selected_option <> p_selected_option then
    raise exception 'Could not save this practice response';
  end if;

  return query select v_existing.is_correct, v_correct_option, v_explanation;
end;
$$;

revoke all on function public.record_practice_response(uuid, uuid, integer, uuid) from public, anon, authenticated;
grant execute on function public.record_practice_response(uuid, uuid, integer, uuid) to service_role;