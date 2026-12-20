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
 reference_name text not null, reference_url text, reference_year integer,
 verification_status text not null check (verification_status in ('editorial_review','answer_key_checked','source_verified')),
 editorial_note text not null, created_at timestamptz not null default now()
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
('TG-JAMB-BIO-001','Biology','jamb-biology-practice-01','Cell biology: organelles','easy','Which organelle is the principal site of aerobic respiration in a typical eukaryotic cell?','["Ribosome","Mitochondrion","Golgi apparatus","Lysosome"]'::jsonb,1,'Mitochondria contain the machinery for most stages of aerobic cellular respiration and ATP production in eukaryotic cells.'),
('TG-JAMB-BIO-002','Biology','jamb-biology-practice-01','Nutrition in plants: photosynthesis','easy','Which pair of substances are the raw materials used in photosynthesis?','["Oxygen and glucose","Carbon dioxide and water","Nitrogen and oxygen","Glucose and mineral salts"]'::jsonb,1,'Photosynthesis uses carbon dioxide and water, with light energy captured by chlorophyll, to produce carbohydrates and release oxygen.'),
('TG-JAMB-BIO-003','Biology','jamb-biology-practice-01','Excretion: mammalian kidney','medium','What is the structural and functional unit of the mammalian kidney?','["Neuron","Alveolus","Nephron","Villus"]'::jsonb,2,'The nephron filters blood and selectively reabsorbs useful substances while helping form urine.'),
('TG-JAMB-BIO-004','Biology','jamb-biology-practice-01','Transport in mammals: blood','easy','Which component of blood plays the most direct role in blood clotting?','["Red blood cells","Platelets","Lymphocytes","Plasma water"]'::jsonb,1,'Platelets gather at damaged blood vessels and help initiate the clotting process that reduces blood loss.'),
('TG-JAMB-BIO-005','Biology','jamb-biology-practice-01','Transport in plants: vascular tissues','easy','Which plant tissue transports water and dissolved mineral salts mainly from the roots to the leaves?','["Phloem","Epidermis","Xylem","Cortex"]'::jsonb,2,'Xylem conducts water and mineral ions from the roots towards the stem and leaves. Phloem transports organic products such as sugars.'),
('TG-JAMB-BIO-006','Biology','jamb-biology-practice-01','Disease and pathogens','easy','Malaria in humans is caused by a parasite belonging to which genus?','["Salmonella","Plasmodium","Trypanosoma","Rhizopus"]'::jsonb,1,'Malaria is caused by protozoan parasites of the genus Plasmodium and is transmitted to humans by infected female Anopheles mosquitoes.'),
('TG-JAMB-BIO-007','Biology','jamb-biology-practice-01','Movement of substances: osmosis','medium','Osmosis is the net movement of water molecules across a selectively permeable membrane from a region of _____ water potential to a region of _____ water potential.','["Lower; higher","Higher; lower","Equal; higher","Lower; equal"]'::jsonb,1,'Water moves down a water-potential gradient, from higher water potential to lower water potential, through a selectively permeable membrane.'),
('TG-JAMB-BIO-008','Biology','jamb-biology-practice-01','Enzymes','medium','Why can very high temperatures reduce the activity of many enzymes?','["They permanently increase the enzyme''s substrate supply.","They can alter the enzyme''s three-dimensional structure and active site.","They convert every enzyme into a carbohydrate.","They cause the enzyme to produce more chlorophyll."]'::jsonb,1,'High temperatures can disrupt bonds that maintain an enzyme''s structure. The active site changes shape, reducing the enzyme''s ability to bind its substrate; this is denaturation.'),
('TG-JAMB-BIO-009','Biology','jamb-biology-practice-01','Sexual reproduction in flowering plants','easy','Pollination is the transfer of pollen grains from the _____ to the _____.','["Stigma; anther","Ovary; ovule","Anther; stigma","Filament; style"]'::jsonb,2,'Pollination is the transfer of pollen grains from the anther, where they are produced, to a stigma of a flower of the same species.'),
('TG-JAMB-BIO-010','Biology','jamb-biology-practice-01','Gas exchange in mammals','medium','Which feature of the alveoli makes them efficient surfaces for gas exchange?','["Thick dry walls and a small surface area","A thick layer of cartilage","Thin moist walls and a large surface area","A hard outer covering with no blood supply"]'::jsonb,2,'Alveoli have very thin, moist walls, a large combined surface area and a rich capillary supply, allowing rapid diffusion of oxygen and carbon dioxide.'),
('TG-JAMB-ENG-001','Use of English','jamb-use-of-english-practice-01','Concord','medium','Neither the principal nor the teachers _____ aware of the change in the examination timetable.','["was","were","is","has been"]'::jsonb,1,'With neither...nor, the verb agrees with the nearer subject. ''Teachers'' is plural, so the correct verb is ''were''.'),
('TG-JAMB-ENG-002','Use of English','jamb-use-of-english-practice-01','Conditional sentences','medium','If Amina had revised her notes carefully, she _____ the question correctly.','["will answer","would answer","would have answered","has answered"]'::jsonb,2,'This is a third conditional sentence: if + past perfect (''had revised''), followed by would have + past participle (''would have answered'').'),
('TG-JAMB-ENG-003','Use of English','jamb-use-of-english-practice-01','Vocabulary: synonyms','easy','Choose the option nearest in meaning to the word ''meticulous'' as used in the sentence: The editor was meticulous in checking every reference.','["Careless","Very careful","Impatient","Uncertain"]'::jsonb,1,'Meticulous means showing great attention to detail; ''very careful'' is the closest meaning.'),
('TG-JAMB-ENG-004','Use of English','jamb-use-of-english-practice-01','Idiomatic expressions','easy','To ''hit the nail on the head'' means to _____','["work as a carpenter","make a serious mistake","describe or identify something exactly","finish a difficult task quickly"]'::jsonb,2,'The idiom means to say or identify exactly the right thing about a situation.'),
('TG-JAMB-ENG-005','Use of English','jamb-use-of-english-practice-01','Prepositions','easy','The committee is responsible _____ reviewing the applications before Friday.','["to","for","with","at"]'::jsonb,1,'The standard expression is ''responsible for'' something or for doing something.'),
('TG-JAMB-ENG-006','Use of English','jamb-use-of-english-practice-01','Punctuation','medium','Choose the sentence that is correctly punctuated.','["After the rain stopped the players, returned to the field.","After the rain stopped, the players returned to the field.","After, the rain stopped the players returned to the field.","After the rain, stopped the players returned to the field."]'::jsonb,1,'The introductory dependent clause ''After the rain stopped'' is followed by a comma before the main clause.'),
('TG-JAMB-ENG-007','Use of English','jamb-use-of-english-practice-01','Concord: indefinite pronouns','easy','Each of the applicants _____ submitted the required documents.','["have","are","has","were"]'::jsonb,2,'''Each'' is grammatically singular and takes the singular verb ''has''.'),
('TG-JAMB-ENG-008','Use of English','jamb-use-of-english-practice-01','Active and passive voice','medium','Choose the correct passive form of: ''The committee approved the proposal.''','["The proposal has approved the committee.","The proposal was approved by the committee.","The committee was approved by the proposal.","The proposal is approving the committee."]'::jsonb,1,'In the simple past passive, the object becomes the subject and takes ''was/were + past participle'': ''The proposal was approved...'''),
('TG-JAMB-ENG-009','Use of English','jamb-use-of-english-practice-01','Vocabulary: antonyms','easy','Choose the word opposite in meaning to ''scarce''.','["Rare","Limited","Abundant","Insufficient"]'::jsonb,2,'Scarce means insufficient or in short supply. Abundant means plentiful, so it is the opposite.'),
('TG-JAMB-ENG-010','Use of English','jamb-use-of-english-practice-01','Reading comprehension: inference','medium','Read the passage and answer the question. ''Although the road was flooded, the health workers used a longer route and reached the village before noon. They had left the clinic at dawn.'' What can be inferred about the health workers?','["They cancelled the visit because of the flood.","They changed their route but continued with the visit.","They arrived at the village after sunset.","They waited for the floodwater to disappear."]'::jsonb,1,'The passage states that they used a longer route and still reached the village before noon. This shows that they adapted their route instead of cancelling the visit.'),
('TG-JAMB-MTH-001','Mathematics','jamb-mathematics-practice-01','Algebra: linear equations','easy','If 3x − 7 = 11, what is the value of x?','["4","5","6","7"]'::jsonb,2,'Add 7 to both sides: 3x = 18. Divide by 3 to obtain x = 6.'),
('TG-JAMB-MTH-002','Mathematics','jamb-mathematics-practice-01','Percentages','easy','Calculate 15% of 240.','["24","30","36","40"]'::jsonb,2,'15% of 240 = (15/100) × 240 = 36.'),
('TG-JAMB-MTH-003','Mathematics','jamb-mathematics-practice-01','Ratio and proportion','medium','A sum of 40 is shared in the ratio 2:3. What is the smaller share?','["12","16","20","24"]'::jsonb,1,'Total parts = 2 + 3 = 5. One part = 40 ÷ 5 = 8. The smaller share is 2 × 8 = 16.'),
('TG-JAMB-MTH-004','Mathematics','jamb-mathematics-practice-01','Mensuration: area of a triangle','easy','A triangle has a base of 12 cm and a perpendicular height of 7 cm. Calculate its area.','["19 cm²","38 cm²","42 cm²","84 cm²"]'::jsonb,2,'Area of a triangle = ½ × base × height = ½ × 12 × 7 = 42 cm².'),
('TG-JAMB-MTH-005','Mathematics','jamb-mathematics-practice-01','Algebra: factorisation','medium','Factorise x² − 5x + 6 completely.','["(x − 1)(x − 6)","(x + 2)(x + 3)","(x − 2)(x − 3)","(x + 1)(x − 6)"]'::jsonb,2,'We need two numbers whose product is 6 and sum is −5: −2 and −3. Therefore x² − 5x + 6 = (x − 2)(x − 3).'),
('TG-JAMB-MTH-006','Mathematics','jamb-mathematics-practice-01','Commercial arithmetic: simple interest','medium','Find the simple interest on ₦50,000 at 8% per annum for 2 years.','["₦4,000","₦6,000","₦8,000","₦10,000"]'::jsonb,2,'Simple interest = PRT/100 = 50,000 × 8 × 2 ÷ 100 = ₦8,000.'),
('TG-JAMB-MTH-007','Mathematics','jamb-mathematics-practice-01','Probability','easy','A fair six-sided die is rolled once. What is the probability of obtaining an even number?','["1/6","1/3","1/2","2/3"]'::jsonb,2,'The even outcomes are 2, 4 and 6. There are 3 favourable outcomes out of 6 equally likely outcomes, so the probability is 3/6 = 1/2.'),
('TG-JAMB-MTH-008','Mathematics','jamb-mathematics-practice-01','Simultaneous linear equations','medium','If x + y = 9 and x − y = 3, find x.','["3","4","6","9"]'::jsonb,2,'Add the equations: 2x = 12. Therefore x = 6.'),
('TG-JAMB-MTH-009','Mathematics','jamb-mathematics-practice-01','Statistics: arithmetic mean','easy','Find the arithmetic mean of 4, 6, 8 and 10.','["6","7","8","9"]'::jsonb,1,'Mean = sum of values ÷ number of values = (4 + 6 + 8 + 10) ÷ 4 = 28 ÷ 4 = 7.'),
('TG-JAMB-MTH-010','Mathematics','jamb-mathematics-practice-01','Standard form','medium','Express 0.00056 in standard form.','["5.6 × 10⁻³","5.6 × 10⁻⁴","56 × 10⁻⁴","0.56 × 10⁻⁵"]'::jsonb,1,'Move the decimal point four places to the right to obtain 5.6. Therefore 0.00056 = 5.6 × 10⁻⁴.')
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
 case
  when q.item_code like 'TG-JAMB-ENG-%' then 'TutorGem original practice content; official JAMB IBASS Use of English syllabus; JAMB 2026 UTME Training Manual for format'
  when q.item_code like 'TG-JAMB-BIO-%' then 'TutorGem original practice content; official JAMB IBASS Biology syllabus; JAMB 2026 UTME Training Manual for format'
  else 'TutorGem original practice content; official JAMB IBASS e-syllabus portal; JAMB 2026 UTME Training Manual for format'
 end,
 case
  when q.item_code like 'TG-JAMB-ENG-%' then 'https://ibass.jamb.gov.ng/static/media/Use%20of%20English.d103d53b91e0ef776e71.pdf'
  when q.item_code like 'TG-JAMB-BIO-%' then 'https://ibass.jamb.gov.ng/assets/uploads/Biology.pdf'
  else 'https://ibass.jamb.gov.ng/e-syllabus'
 end,null,'answer_key_checked',
 case
  when q.item_code like 'TG-JAMB-ENG-%' then 'Newly authored TutorGem practice item, not a historical JAMB past question. Set 01 samples selected lexis/structure and a short inference item; the current official syllabus also includes broader comprehension passages, cloze, oral forms and prescribed reading-text coverage. This set is not a complete syllabus representation.'
  when q.item_code like 'TG-JAMB-BIO-%' then 'Newly authored TutorGem practice item, not a historical JAMB past question. Topic is drawn from the subject scope of the official IBASS Biology syllabus. Set 01 is a limited sample, not complete syllabus coverage.'
  else 'Newly authored TutorGem practice item, not a historical JAMB past question. Topic is a standard UTME mathematics area; confirm against the live IBASS syllabus before claiming full topic coverage. Set 01 is a limited sample.'
 end
 from inserted i join qdata q on q.question_text=i.question_text
 returning question_id,item_code
),
keyed as (
 insert into private.question_answer_keys(question_id,correct_option,explanation)
 select p.question_id,q.correct_option,q.explanation
 from provenance p join qdata q on q.item_code=p.item_code
 returning question_id
)
select count(*) from keyed;

insert into public.exam_questions(exam_id,question_id,position)
select e.id,p.question_id,row_number() over(partition by e.id order by p.item_code)::integer
from private.question_provenance p join public.exams e on e.slug=p.exam_slug
where p.item_code like 'TG-JAMB-%'
and not exists(select 1 from public.exam_questions x where x.exam_id=e.id and x.question_id=p.question_id);

update public.exams e set total_questions=(select count(*) from public.exam_questions x where x.exam_id=e.id)
where e.slug in ('jamb-use-of-english-practice-01','jamb-mathematics-practice-01','jamb-biology-practice-01');
commit;
