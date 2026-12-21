alter table public.timed_sessions
  add column if not exists exam_type text not null default 'JAMB',
  add column if not exists exam_id uuid references public.exams(id) on delete set null;

alter table public.timed_sessions
  drop constraint if exists timed_sessions_check,
  drop constraint if exists timed_sessions_duration_seconds_check,
  drop constraint if exists timed_sessions_question_count_check;

alter table public.timed_sessions
  add constraint timed_sessions_exam_type_check
    check (exam_type in ('JAMB','WAEC','NECO','GENERAL')),
  add constraint timed_sessions_question_count_check
    check (question_count between 1 and 300),
  add constraint timed_sessions_duration_seconds_check
    check (duration_seconds between 300 and 43200),
  add constraint timed_sessions_check
    check (
      (mode = 'practice' and exam_id is null and (
        (question_count = 40 and duration_seconds = 1500) or
        (question_count = 80 and duration_seconds = 2400) or
        (question_count = 120 and duration_seconds = 4200)
      ))
      or
      (mode = 'full_exam' and question_count between 1 and 300 and duration_seconds between 300 and 43200)
    ),
  add constraint timed_sessions_exam_selection_check
    check (
      (mode = 'practice' and exam_id is null and exam_type in ('JAMB','WAEC','NECO','GENERAL'))
      or
      (mode = 'full_exam' and (
        (exam_type = 'JAMB' and exam_id is null)
        or (exam_type in ('WAEC','NECO') and exam_id is not null)
      ))
    );

create index if not exists timed_sessions_exam_id_idx on public.timed_sessions(exam_id) where exam_id is not null;
