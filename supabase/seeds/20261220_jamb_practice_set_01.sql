-- TutorGem JAMB Practice Set 01
-- 30 original TutorGem-authored practice questions, not reproduced past-paper content.
-- Format reference: JAMB 2026 UTME Training Manual.
-- Syllabus reference: https://ibass.jamb.gov.ng/e-syllabus
-- Verify precise subject-topic mapping against the current IBASS syllabus before extending this bank.

begin;

create table if not exists private.question_provenance (
  question_id uuid primary key references public.questions(id) on delete cascade,
  item_code text not null unique,
  exam_slug text not null,
  origin text not null check (origin in ('original','licensed_past_question','public_domain','official_sample','verified_past_paper')),
  reference_name text not null,
  reference_url text,
  reference_year integer,
  verification_status text not null check (verification_status in ('editorial_review','answer_key_checked','source_verified')),
  editorial_note text not null,
  created_at timestamptz not null default now()
);
alter table private.question_provenance enable row level security;
revoke all on private.question_provenance from anon, authenticated;
grant all on private.question_provenance to service_role;

insert into public.subjects(name,slug,description,is_active,sort_order) values
('Use of English','use-of-english','JAMB UTME English language practice: comprehension, lexis, structure and grammar.',true,1),
('Mathematics','mathematics','JAMB UTME mathematics practice across core senior-secondary topics.',true,2),
('Biology','biology','JAMB UTME biology practice across cell biology, ecology, physiology and genetics.',true,3)
on conflict(name) do update set description=excluded.description,is_active=true;

insert into public.exams(title,slug,exam_type,description,duration_minutes,total_questions,instructions,is_published,created_by)
values
('JAMB Use of English — Practice Set 01','jamb-use-of-english-practice-01','JAMB','TutorGem-authored syllabus-oriented practice set. These are original practice questions, not reproduced historical JAMB questions.',10,10,'Choose the best answer for each question. This short practice set is not a full UTME simulation and is not an official JAMB paper.',false,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com'))),
('JAMB Mathematics — Practice Set 01','jamb-mathematics-practice-01','JAMB','TutorGem-authored syllabus-oriented practice set. These are original practice questions, not reproduced historical JAMB questions.',10,10,'Choose the best answer for each question. This short practice set is not a full UTME simulation and is not an official JAMB paper.',false,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com'))),
('JAMB Biology — Practice Set 01','jamb-biology-practice-01','JAMB','TutorGem-authored syllabus-oriented practice set. These are original practice questions, not reproduced historical JAMB questions.',10,10,'Choose the best answer for each question. This short practice set is not a full UTME simulation and is not an official JAMB paper.',false,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com')))
on conflict(slug) do nothing;

with qdata(item_code,subject_name,exam_slug,topic,difficulty,question_text,options,correct_option,explanation) as (
 values
('undefined','undefined','undefined','undefined','undefined','undefined','undefined'::jsonb,undefined,'undefined')
),
inserted as (
 insert into public.questions(subject_id,exam_type,topic,question_text,options,difficulty,source_year,is_published,created_by)
 select s.id,'JAMB',q.topic,q.question_text,q.options,q.difficulty,null,true,
 (select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com'))
 from qdata q join public.subjects s on s.name=q.subject_name
 where not exists(select 1 from private.question_provenance p where p.item_code=q.item_code)
 returning id,question_text
),
provenance as (
 insert into private.question_provenance(question_id,item_code,exam_slug,origin,reference_name,reference_url,reference_year,verification_status,editorial_note)
 select i.id,q.item_code,q.exam_slug,'original',
 'TutorGem original practice content; JAMB format reference: 2026 UTME Training Manual; syllabus reference: official JAMB IBASS e-syllabus portal',
 'https://ibass.jamb.gov.ng/e-syllabus',null,'answer_key_checked',
 'Newly authored TutorGem practice item. Not copied from, endorsed by, or represented as an actual JAMB past question. Answer and explanation reviewed during seed preparation; confirm precise topic mapping against the current IBASS syllabus before treating this as a complete syllabus-coverage item.'
 from inserted i join qdata q on q.question_text=i.question_text
 returning question_id,item_code
),
keyed as (
 insert into private.question_answer_keys(question_id,correct_option,explanation)
 select p.question_id,q.correct_option,q.explanation
 from provenance p join qdata q on q.item_code=p.item_code
 returning question_id
)
select count(*) as answer_keys_added from keyed;

insert into public.exam_questions(exam_id,question_id,position)
select e.id,p.question_id,row_number() over(partition by e.id order by p.item_code)::integer
from private.question_provenance p join public.exams e on e.slug=p.exam_slug
where p.item_code like 'TG-JAMB-%'
and not exists(select 1 from public.exam_questions x where x.exam_id=e.id and x.question_id=p.question_id);

update public.exams e
set total_questions=(select count(*) from public.exam_questions x where x.exam_id=e.id)
where e.slug in ('jamb-use-of-english-practice-01','jamb-mathematics-practice-01','jamb-biology-practice-01');

commit;
