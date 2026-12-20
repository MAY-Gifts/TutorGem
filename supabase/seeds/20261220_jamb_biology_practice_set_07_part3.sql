-- TutorGem JAMB Biology Practice Set 07: questions 141-160.
begin;
with qdata(item_code,subject_name,exam_slug,topic,difficulty,question_text,options,correct_option,explanation) as (values
('TG-JAMB-BIO-141','Biology','jamb-biology-practice-07','Growth','hard','A seed usually requires water during germination because water',jsonb_build_array('Provides all the energy for growth','Supplies chlorophyll','Activates enzymes and softens the seed coat','Replaces oxygen'),2,'0'),
('TG-JAMB-BIO-142','Biology','jamb-biology-practice-07','Growth','medium','A seedling whose cotyledons are carried above the soil during germination shows',jsonb_build_array('Hypogeal germination','Epigeal germination','Vivipary','Dormancy'),1,'0'),
('TG-JAMB-BIO-143','Biology','jamb-biology-practice-07','Nervous coordination','medium','The part of the human brain chiefly responsible for balance and coordination is the',jsonb_build_array('Cerebellum','Medulla oblongata','Hypothalamus','Cerebrum'),0,'0'),
('TG-JAMB-BIO-144','Biology','jamb-biology-practice-07','Nervous coordination','easy','A reflex action is useful because it',jsonb_build_array('Always requires conscious thought','Occurs only during sleep','Is controlled only by hormones','Produces a rapid automatic response'),3,'0'),
('TG-JAMB-BIO-145','Biology','jamb-biology-practice-07','Sense organs','hard','The image formed on the human retina is normally',jsonb_build_array('Virtual and upright','Virtual and inverted','Real and inverted','Real and upright'),2,'0'),
('TG-JAMB-BIO-146','Biology','jamb-biology-practice-07','Endocrine system','medium','Thyroxine production by the thyroid gland requires',jsonb_build_array('Iron','Iodine','Calcium','Sodium chloride'),1,'0'),
('TG-JAMB-BIO-147','Biology','jamb-biology-practice-07','Homeostasis','medium','When blood water content falls, ADH secretion generally',jsonb_build_array('Increases water reabsorption by the kidneys','Stops filtration completely','Increases glucose loss in urine','Prevents sweating permanently'),0,'0'),
('TG-JAMB-BIO-148','Biology','jamb-biology-practice-07','Ecology','easy','Which of the following is an abiotic factor in a habitat?',jsonb_build_array('Predation','Competition','Parasitism','Soil pH'),3,'0'),
('TG-JAMB-BIO-149','Biology','jamb-biology-practice-07','Ecology','hard','A population is best defined as organisms of the same species',jsonb_build_array('Living in different continents','Belonging to different food chains','Living in the same area at the same time','That have identical genotypes'),2,'0'),
('TG-JAMB-BIO-150','Biology','jamb-biology-practice-07','Ecology','medium','The ecological pyramid that is always upright is the pyramid of',jsonb_build_array('Numbers','Energy','Biomass','Population age'),1,'0'),
('TG-JAMB-BIO-151','Biology','jamb-biology-practice-07','Ecology','medium','The organisms that convert dead organic matter into simpler substances are mainly',jsonb_build_array('Decomposers','Primary consumers','Producers','Top carnivores'),0,'0'),
('TG-JAMB-BIO-152','Biology','jamb-biology-practice-07','Ecology','easy','Which ecological interaction benefits one species while the other is neither helped nor harmed?',jsonb_build_array('Mutualism','Commensalism','Parasitism','Competition'),1,'Commensalism is an interaction in which one organism benefits while the other is neither significantly helped nor harmed.'),
('TG-JAMB-BIO-153','Biology','jamb-biology-practice-07','Soil','hard','The soil horizon containing much humus and most biological activity is generally the',jsonb_build_array('C horizon','R horizon','A horizon','Unweathered bedrock'),2,'0'),
('TG-JAMB-BIO-154','Biology','jamb-biology-practice-07','Soil','medium','Terracing on steep farmland helps to reduce',jsonb_build_array('Photosynthesis','Soil erosion by surface runoff','Seed dispersal','Nitrogen fixation'),1,'0'),
('TG-JAMB-BIO-155','Biology','jamb-biology-practice-07','Biomes','medium','The vegetation of the tropical rainforest is commonly characterised by',jsonb_build_array('Tall evergreen trees and layered canopies','Sparse thorn shrubs only','Continuous frozen ground','Short grasses without trees'),0,'0'),
('TG-JAMB-BIO-156','Biology','jamb-biology-practice-07','Conservation','easy','A major advantage of establishing a national park is to',jsonb_build_array('Increase uncontrolled hunting','Replace all natural habitats with farms','Encourage soil erosion','Protect habitats and biodiversity'),3,'0'),
('TG-JAMB-BIO-157','Biology','jamb-biology-practice-07','Genetics','hard','An organism with two identical alleles for a gene is described as',jsonb_build_array('Heterozygous','Hybrid sterile','Homozygous','Polyploid only'),2,'0'),
('TG-JAMB-BIO-158','Biology','jamb-biology-practice-07','Genetics','medium','In a cross between Tt and Tt, where T is dominant, the expected phenotypic ratio is',jsonb_build_array('1 dominant : 1 recessive','3 dominant : 1 recessive','1 : 2 : 1','All recessive'),1,'0'),
('TG-JAMB-BIO-159','Biology','jamb-biology-practice-07','Evolution','medium','Natural selection acts directly on differences in',jsonb_build_array('Phenotypes','The need to evolve','Future intentions','Acquired wishes'),0,'0'),
('TG-JAMB-BIO-160','Biology','jamb-biology-practice-07','Biotechnology','easy','A plasmid is useful in genetic engineering because it can act as a',jsonb_build_array('Source of sunlight','Cell wall digesting enzyme','Mitochondrial membrane','Vector for transferring genes'),3,'0')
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
where p.item_code between 'TG-JAMB-BIO-141' and 'TG-JAMB-BIO-160'
and not exists(select 1 from public.exam_questions x where x.exam_id=e.id and x.question_id=p.question_id);
update public.exams e set total_questions=(select count(*) from public.exam_questions x where x.exam_id=e.id),duration_minutes=60,is_published=true
where e.slug='jamb-biology-practice-07' and exists(select 1 from public.exam_questions x where x.exam_id=e.id);
commit;