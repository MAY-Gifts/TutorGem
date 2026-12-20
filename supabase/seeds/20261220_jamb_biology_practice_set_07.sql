-- TutorGem JAMB Biology Practice Set 07: first 20 original questions (101-120).
-- All questions are original syllabus-aligned practice material, not historical JAMB questions.
begin;
insert into public.exams(title,slug,exam_type,description,duration_minutes,total_questions,instructions,is_published,created_by)
values ('JAMB Biology — Practice Set 07','jamb-biology-practice-07','JAMB','TutorGem-authored Biology practice set; original syllabus-aligned practice material.',20,20,'Answer all questions. Original TutorGem practice material.',false,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com')))
on conflict(slug) do nothing;
with qdata(item_code,subject_name,exam_slug,topic,difficulty,question_text,options,correct_option,explanation) as (values
('TG-JAMB-BIO-101','Biology','jamb-biology-practice-07','Plant anatomy','easy','In a dicot root, the pericycle is located immediately inside the',jsonb_build_array('Endodermis','Epidermis','Cortex','Root cap'),0,'0'),
('TG-JAMB-BIO-102','Biology','jamb-biology-practice-07','Plant anatomy','medium','The palisade mesophyll is especially efficient at photosynthesis because its cells',jsonb_build_array('Have no vacuoles','Are dead at maturity','Contain haemoglobin','Contain many chloroplasts'),3,'0'),
('TG-JAMB-BIO-103','Biology','jamb-biology-practice-07','Plant anatomy','hard','The main function of xylem vessels is to transport',jsonb_build_array('Sucrose from leaves','Hormones only','Water and mineral salts','Oxygen to flowers'),2,'0'),
('TG-JAMB-BIO-104','Biology','jamb-biology-practice-07','Plant anatomy','medium','Guard cells regulate the opening of',jsonb_build_array('Lenticels','Stomata','Root hairs','Hydathodes'),1,'0'),
('TG-JAMB-BIO-105','Biology','jamb-biology-practice-07','Mineral nutrition','easy','Magnesium deficiency commonly causes chlorosis because magnesium is needed to form',jsonb_build_array('Chlorophyll','Cellulose','Starch','Cutin'),0,'0'),
('TG-JAMB-BIO-106','Biology','jamb-biology-practice-07','Mineral nutrition','medium','Nitrate ions are needed by plants mainly for the synthesis of',jsonb_build_array('Cellulose only','Waxes','Fats only','Amino acids and proteins'),3,'0'),
('TG-JAMB-BIO-107','Biology','jamb-biology-practice-07','Food tests','hard','A violet colour with Biuret reagent indicates the presence of',jsonb_build_array('Starch','Reducing sugar','Protein','Fat'),2,'0'),
('TG-JAMB-BIO-108','Biology','jamb-biology-practice-07','Food tests','medium','A brick-red precipitate with heated Benedict''s solution indicates',jsonb_build_array('Protein','Reducing sugar','Starch','Vitamin D'),1,'0'),
('TG-JAMB-BIO-109','Biology','jamb-biology-practice-07','Human nutrition','easy','Deficiency of vitamin C may cause',jsonb_build_array('Scurvy','Rickets','Beriberi','Goitre'),0,'0'),
('TG-JAMB-BIO-110','Biology','jamb-biology-practice-07','Dentition','medium','The main function of premolars and molars is',jsonb_build_array('Cutting','Tearing','Injecting saliva','Grinding and crushing'),3,'0'),
('TG-JAMB-BIO-111','Biology','jamb-biology-practice-07','Transport','hard','The lymphatic system helps to',jsonb_build_array('Produce bile','Transport urine','Return excess tissue fluid to blood','Digest proteins'),2,'0'),
('TG-JAMB-BIO-112','Biology','jamb-biology-practice-07','Transport in plants','medium','The upward pull of water through xylem is strongly aided by',jsonb_build_array('Phloem loading','Transpiration pull','Fermentation','Root digestion'),1,'0'),
('TG-JAMB-BIO-113','Biology','jamb-biology-practice-07','Osmosis','easy','A plant cell placed in concentrated salt solution may become plasmolysed because',jsonb_build_array('Water leaves by osmosis','Water enters by osmosis','The cell wall dissolves','Chlorophyll is destroyed'),0,'0'),
('TG-JAMB-BIO-114','Biology','jamb-biology-practice-07','Respiration','medium','Insects exchange gases through a system of',jsonb_build_array('Alveoli','Gills','Nephridia','Tracheae and tracheoles'),3,'0'),
('TG-JAMB-BIO-115','Biology','jamb-biology-practice-07','Excretion','hard','The excretory structures of earthworms are called',jsonb_build_array('Malpighian tubules','Kidneys','Nephridia','Flame cells'),2,'0'),
('TG-JAMB-BIO-116','Biology','jamb-biology-practice-07','Plant movement','medium','A shoot growing towards light shows',jsonb_build_array('Hydrotropism','Positive phototropism','Thigmotropism','Chemotaxis'),1,'0'),
('TG-JAMB-BIO-117','Biology','jamb-biology-practice-07','Plant hormones','easy','The hormone most closely associated with shoot phototropism is',jsonb_build_array('Auxin','Ethylene','Insulin','Adrenaline'),0,'0'),
('TG-JAMB-BIO-118','Biology','jamb-biology-practice-07','Plant reproduction','medium','The arrangement of ovules within an ovary is called',jsonb_build_array('Pollination','Germination','Transpiration','Placentation'),3,'0'),
('TG-JAMB-BIO-119','Biology','jamb-biology-practice-07','Homeostasis','hard','Insulin lowers blood glucose partly by promoting',jsonb_build_array('Glycogen breakdown','Urea production','Glucose uptake and glycogen formation','Bile secretion'),2,'0'),
('TG-JAMB-BIO-120','Biology','jamb-biology-practice-07','Ecology','medium','A quadrat is most suitable for sampling',jsonb_build_array('Flying birds','Plants in a grassland','Fish in deep water','Migrating antelope'),1,'0')
), inserted as (
 insert into public.questions(subject_id,exam_type,topic,question_text,options,difficulty,source_year,is_published,created_by)
 select s.id,'JAMB',q.topic,q.question_text,q.options,q.difficulty,null,true,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com'))
 from qdata q join public.subjects s on s.name=q.subject_name
 where not exists(select 1 from private.question_provenance p where p.item_code=q.item_code)
 returning id,question_text
), provenance as (
 insert into private.question_provenance(question_id,item_code,exam_slug,origin,reference_name,reference_url,reference_year,verification_status,editorial_note)
 select i.id,q.item_code,q.exam_slug,'original','TutorGem original practice content; JAMB IBASS Biology syllabus','https://ibass.jamb.gov.ng/assets/uploads/Biology.pdf',null,'answer_key_checked','Original TutorGem-authored question; editorial subject-expert review still required.'
 from inserted i join qdata q on q.question_text=i.question_text
 returning question_id,item_code
), keyed as (
 insert into private.question_answer_keys(question_id,correct_option,explanation)
 select p.question_id,q.correct_option,q.explanation from provenance p join qdata q on q.item_code=p.item_code
 returning question_id
)
select count(*) as inserted_answer_keys from keyed;
insert into public.exam_questions(exam_id,question_id,position)
select e.id,p.question_id,substring(p.item_code from 13)::integer-100
from private.question_provenance p join public.exams e on e.slug=p.exam_slug
where p.item_code between 'TG-JAMB-BIO-101' and 'TG-JAMB-BIO-120'
and not exists(select 1 from public.exam_questions x where x.exam_id=e.id and x.question_id=p.question_id);
update public.exams e set total_questions=(select count(*) from public.exam_questions x where x.exam_id=e.id),duration_minutes=20,is_published=true
where e.slug='jamb-biology-practice-07' and exists(select 1 from public.exam_questions x where x.exam_id=e.id);
commit;