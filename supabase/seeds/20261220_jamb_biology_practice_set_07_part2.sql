-- TutorGem JAMB Biology Practice Set 07: questions 121-140.
begin;
with qdata(item_code,subject_name,exam_slug,topic,difficulty,question_text,options,correct_option,explanation) as (values
('TG-JAMB-BIO-121','Biology','jamb-biology-practice-07','Human nutrition','hard','Iron deficiency may lead to anaemia because iron is needed to form',jsonb_build_array('Insulin','Haemoglobin','Bile','Keratin'),1,'0'),
('TG-JAMB-BIO-122','Biology','jamb-biology-practice-07','Dentition','medium','The pointed human teeth used mainly for tearing are the',jsonb_build_array('Canines','Incisors','Premolars','Molars'),0,'0'),
('TG-JAMB-BIO-123','Biology','jamb-biology-practice-07','Blood','easy','Which blood component is chiefly responsible for clot formation?',jsonb_build_array('Red blood cells','Lymphocytes','Plasma water','Platelets'),3,'0'),
('TG-JAMB-BIO-124','Biology','jamb-biology-practice-07','Blood','hard','The main function of haemoglobin is to transport',jsonb_build_array('Urea','Glucose','Oxygen','Antibodies'),2,'0'),
('TG-JAMB-BIO-125','Biology','jamb-biology-practice-07','Plant transport','medium','Translocation in phloem carries',jsonb_build_array('Water only from roots','Assimilates from sources to sinks','Oxygen to root hairs','Mineral salts only'),1,'0'),
('TG-JAMB-BIO-126','Biology','jamb-biology-practice-07','Osmosis','easy','A flaccid plant cell becomes turgid when placed in',jsonb_build_array('Distilled water','Concentrated salt solution','Absolute alcohol','Dry air'),0,'0'),
('TG-JAMB-BIO-127','Biology','jamb-biology-practice-07','Respiration','hard','The respiratory surface of a bony fish is the',jsonb_build_array('Lungs','Spiracles','Moist skin only','Gills'),3,'0'),
('TG-JAMB-BIO-128','Biology','jamb-biology-practice-07','Respiration','medium','In a respirometer, soda lime is used to absorb',jsonb_build_array('Oxygen','Nitrogen','Carbon dioxide','Water vapour only'),2,'0'),
('TG-JAMB-BIO-129','Biology','jamb-biology-practice-07','Excretion','easy','The contractile vacuole in freshwater Amoeba removes',jsonb_build_array('Undigested food','Excess water','Oxygen','Glucose'),1,'0'),
('TG-JAMB-BIO-130','Biology','jamb-biology-practice-07','Excretion','hard','In insects, nitrogenous wastes are collected from haemolymph by',jsonb_build_array('Malpighian tubules','Nephridia','Kidneys','Flame cells'),0,'0'),
('TG-JAMB-BIO-131','Biology','jamb-biology-practice-07','Excretion','medium','Most glucose in normal kidney filtrate is reabsorbed in the',jsonb_build_array('Ureter','Renal pelvis','Bladder','Proximal convoluted tubule'),3,'0'),
('TG-JAMB-BIO-132','Biology','jamb-biology-practice-07','Plant movement','easy','Roots growing towards a source of moisture show',jsonb_build_array('Phototropism','Thigmonasty','Hydrotropism','Chemotaxis'),2,'0'),
('TG-JAMB-BIO-133','Biology','jamb-biology-practice-07','Plant movement','hard','Mimosa leaflets fold after touch mainly because of',jsonb_build_array('Rapid cell division','Changes in cell turgor','Pollination','Photosynthesis'),1,'0'),
('TG-JAMB-BIO-134','Biology','jamb-biology-practice-07','Plant hormones','medium','Which hormone is strongly associated with fruit ripening?',jsonb_build_array('Ethylene','Auxin','Abscisic acid','Gibberellin only'),0,'0'),
('TG-JAMB-BIO-135','Biology','jamb-biology-practice-07','Support','easy','Collenchyma provides flexible support because its cells have',jsonb_build_array('No cell walls','Thick silica shells','Hollow sieve plates','Unevenly thickened primary walls'),3,'0'),
('TG-JAMB-BIO-136','Biology','jamb-biology-practice-07','Skeleton','hard','A ligament connects',jsonb_build_array('Muscle to bone','Muscle to muscle','Bone to bone','Nerve to bone'),2,'0'),
('TG-JAMB-BIO-137','Biology','jamb-biology-practice-07','Plant reproduction','medium','In a flowering plant, the ovary usually develops into the',jsonb_build_array('Seed','Fruit','Pollen grain','Embryo'),1,'0'),
('TG-JAMB-BIO-138','Biology','jamb-biology-practice-07','Plant reproduction','easy','The plumule of a seed embryo develops into the',jsonb_build_array('Shoot','Primary root','Seed coat','Endosperm'),0,'0'),
('TG-JAMB-BIO-139','Biology','jamb-biology-practice-07','Human reproduction','hard','The hormone that maintains the uterine lining during much of pregnancy is',jsonb_build_array('Adrenaline','Insulin','Thyroxine','Progesterone'),3,'0'),
('TG-JAMB-BIO-140','Biology','jamb-biology-practice-07','Growth','medium','The increase in length of a young root occurs mainly through cell division and elongation near the',jsonb_build_array('Mature root hair zone only','Root cap surface','Root tip','Lateral root scars'),2,'0')
), inserted as (
 insert into public.questions(subject_id,exam_type,topic,question_text,options,difficulty,source_year,is_published,created_by)
 select s.id,'JAMB',q.topic,q.question_text,q.options,q.difficulty,null,true,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com'))
 from qdata q join public.subjects s on s.name=q.subject_name
 where not exists(select 1 from private.question_provenance p where p.item_code=q.item_code)
 returning id,question_text
), provenance as (
 insert into private.question_provenance(question_id,item_code,exam_slug,origin,reference_name,reference_url,reference_year,verification_status,editorial_note)
 select i.id,q.item_code,q.exam_slug,'original','TutorGem original practice content; JAMB IBASS Biology syllabus','https://ibass.jamb.gov.ng/assets/uploads/Biology.pdf',null,'answer_key_checked','Original TutorGem-authored question; subject-expert editorial review pending.'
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
where p.item_code between 'TG-JAMB-BIO-121' and 'TG-JAMB-BIO-140'
and not exists(select 1 from public.exam_questions x where x.exam_id=e.id and x.question_id=p.question_id);
update public.exams e set total_questions=(select count(*) from public.exam_questions x where x.exam_id=e.id),duration_minutes=40,is_published=true
where e.slug='jamb-biology-practice-07' and exists(select 1 from public.exam_questions x where x.exam_id=e.id);
commit;