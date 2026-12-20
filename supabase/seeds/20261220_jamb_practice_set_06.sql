-- TutorGem JAMB Practice Set 06: final 20-question milestone batches for Mathematics and Biology.
-- Original TutorGem-authored practice items; not historical past-paper reproductions.
begin;
insert into public.exams(title,slug,exam_type,description,duration_minutes,total_questions,instructions,is_published,created_by)
values
('JAMB Mathematics — Practice Set 06','jamb-mathematics-practice-06','JAMB','TutorGem-authored 20-question practice set. Not an official JAMB paper.',20,20,'Answer all questions. Original TutorGem practice material; not a historical JAMB paper.',false,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com'))),
('JAMB Biology — Practice Set 06','jamb-biology-practice-06','JAMB','TutorGem-authored 20-question practice set. Not an official JAMB paper.',20,20,'Answer all questions. Original TutorGem practice material; not a historical JAMB paper.',false,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com')))
on conflict(slug) do nothing;
with qdata(item_code,subject_name,exam_slug,topic,difficulty,question_text,options,correct_option,explanation) as (
values
('TG-JAMB-MTH-081','Mathematics','jamb-mathematics-practice-06','Algebra: simultaneous equations','medium','Solve simultaneously: x + y = 9 and x − y = 3. Find x.',jsonb_build_array('3','4','6','9'),2,'Adding the equations gives 2x = 12, so x = 6; substituting gives y = 3.'),
('TG-JAMB-MTH-082','Mathematics','jamb-mathematics-practice-06','Algebra: inequalities','medium','Solve 2x + 5 ≥ 13.',jsonb_build_array('x ≥ 4','x ≤ 4','x ≥ 9','x ≤ 9'),0,'Subtract 5 to get 2x ≥ 8. Dividing by positive 2 gives x ≥ 4.'),
('TG-JAMB-MTH-083','Mathematics','jamb-mathematics-practice-06','Number: logarithms','medium','If log₁₀ x = 2, find x.',jsonb_build_array('10','20','100','1000'),2,'By the definition of logarithms, x = 10² = 100.'),
('TG-JAMB-MTH-084','Mathematics','jamb-mathematics-practice-06','Number: surds','medium','Rationalise the denominator of 3/√3.',jsonb_build_array('√3','3√3','1/√3','√6'),0,'Multiply numerator and denominator by √3: (3√3)/3 = √3.'),
('TG-JAMB-MTH-085','Mathematics','jamb-mathematics-practice-06','Number: approximation','easy','Round 0.006784 to 3 significant figures.',jsonb_build_array('0.00678','0.00679','0.00680','0.00700'),0,'The first three significant digits are 6, 7 and 8. The next digit is 4, so the third digit remains unchanged.'),
('TG-JAMB-MTH-086','Mathematics','jamb-mathematics-practice-06','Commercial mathematics: simple interest','medium','Find the simple interest on ₦12,000 for 2 years at 5% per annum.',jsonb_build_array('₦600','₦1,000','₦1,200','₦2,400'),2,'Simple interest = PRT/100 = 12,000 × 5 × 2 / 100 = ₦1,200.'),
('TG-JAMB-MTH-087','Mathematics','jamb-mathematics-practice-06','Commercial mathematics: compound interest','medium','Find the amount on ₦10,000 invested for 2 years at 10% compound interest per annum.',jsonb_build_array('₦11,000','₦12,000','₦12,100','₦12,200'),2,'Amount = P(1 + r/100)^n = 10,000(1.1)² = ₦12,100.'),
('TG-JAMB-MTH-088','Mathematics','jamb-mathematics-practice-06','Geometry: polygons','medium','Each exterior angle of a regular polygon is 45°. How many sides does it have?',jsonb_build_array('6','8','10','12'),1,'The exterior angles sum to 360°. Number of sides = 360°/45° = 8.'),
('TG-JAMB-MTH-089','Mathematics','jamb-mathematics-practice-06','Geometry: similarity','medium','Two similar triangles have corresponding side lengths in the ratio 2:3. What is the ratio of their areas?',jsonb_build_array('2:3','4:9','8:27','3:2'),1,'For similar shapes, the area ratio is the square of the linear scale ratio: 2²:3² = 4:9.'),
('TG-JAMB-MTH-090','Mathematics','jamb-mathematics-practice-06','Mensuration: prism','medium','A triangular prism has a triangular cross-sectional area of 12 cm² and length 7 cm. Find its volume.',jsonb_build_array('19 cm³','42 cm³','84 cm³','96 cm³'),2,'Volume of a prism = cross-sectional area × length = 12 × 7 = 84 cm³.'),
('TG-JAMB-MTH-091','Mathematics','jamb-mathematics-practice-06','Statistics: mode','easy','Find the mode of 2, 4, 4, 5, 6, 4, 7, 7.',jsonb_build_array('2','4','6','7'),1,'The mode is the value that occurs most frequently. The number 4 occurs three times.'),
('TG-JAMB-MTH-092','Mathematics','jamb-mathematics-practice-06','Statistics: range','easy','Find the range of 13, 7, 18, 4, 11.',jsonb_build_array('7','11','14','18'),2,'Range = largest value − smallest value = 18 − 4 = 14.'),
('TG-JAMB-MTH-093','Mathematics','jamb-mathematics-practice-06','Probability','medium','Two fair coins are tossed. What is the probability of obtaining exactly one head?',jsonb_build_array('1/4','1/2','3/4','1'),1,'The equally likely outcomes are HH, HT, TH and TT. Exactly one head occurs in HT and TH: 2/4 = 1/2.'),
('TG-JAMB-MTH-094','Mathematics','jamb-mathematics-practice-06','Coordinate geometry','medium','Find the equation of a straight line with gradient 2 and y-intercept −3.',jsonb_build_array('y = 2x + 3','y = −2x − 3','y = 2x − 3','y = 3x − 2'),2,'The slope-intercept form is y = mx + c. Substituting m = 2 and c = −3 gives y = 2x − 3.'),
('TG-JAMB-MTH-095','Mathematics','jamb-mathematics-practice-06','Trigonometry','medium','In a right-angled triangle, the opposite side to angle θ is 5 cm and the hypotenuse is 13 cm. Find sin θ.',jsonb_build_array('5/12','5/13','12/13','13/5'),1,'Sine is opposite divided by hypotenuse, so sin θ = 5/13.'),
('TG-JAMB-MTH-096','Mathematics','jamb-mathematics-practice-06','Sequences: arithmetic progression','medium','The first term of an arithmetic progression is 7 and the common difference is 4. Find the sum of the first 10 terms.',jsonb_build_array('200','230','250','270'),2,'Sₙ = n/2[2a + (n−1)d] = 10/2[14 + 36] = 5 × 50 = 250.'),
('TG-JAMB-MTH-097','Mathematics','jamb-mathematics-practice-06','Matrices','medium','If A = [[1, 2], [3, 4]] and B = [[2, 0], [1, 5]], find the top-left entry of A + B.',jsonb_build_array('1','2','3','4'),2,'Matrix addition is element by element. The top-left entry is 1 + 2 = 3.'),
('TG-JAMB-MTH-098','Mathematics','jamb-mathematics-practice-06','Number: modular arithmetic','medium','What is the remainder when 47 is divided by 6?',jsonb_build_array('3','4','5','6'),2,'Since 47 = 6 × 7 + 5, the remainder is 5.'),
('TG-JAMB-MTH-099','Mathematics','jamb-mathematics-practice-06','Geometry: bearings','medium','The bearing of Q from P is 135°. What is the bearing of P from Q?',jsonb_build_array('045°','135°','225°','315°'),3,'The reverse bearing differs by 180°. 135° + 180° = 315°, which is the fourth option.'), 
('TG-JAMB-MTH-100','Mathematics','jamb-mathematics-practice-06','Algebra: functions','medium','If f(x) = 2x² − 1, find f(3).',jsonb_build_array('5','11','17','19'),2,'Substitute x = 3: f(3) = 2(3²) − 1 = 18 − 1 = 17.'),

('TG-JAMB-BIO-081','Biology','jamb-biology-practice-06','Cell biology: organelles','medium','Which organelle is the main site of aerobic ATP production in eukaryotic cells?',jsonb_build_array('Mitochondrion','Ribosome','Golgi apparatus','Vacuole'),0,'Mitochondria contain the machinery for the Krebs cycle and oxidative phosphorylation, which produce most ATP in aerobic cells.'),
('TG-JAMB-BIO-082','Biology','jamb-biology-practice-06','Cell biology: membrane transport','medium','The movement of particles from a region of higher concentration to lower concentration without energy input is',jsonb_build_array('active transport','diffusion','endocytosis','osmosis only'),1,'Diffusion is the net movement of particles down their concentration gradient and does not require cellular energy.'),
('TG-JAMB-BIO-083','Biology','jamb-biology-practice-06','Nutrition: photosynthesis','medium','Which pigment absorbs light energy for photosynthesis in green plants?',jsonb_build_array('Haemoglobin','Chlorophyll','Melanin','Keratin'),1,'Chlorophyll in chloroplasts absorbs light energy that drives the reactions of photosynthesis.'),
('TG-JAMB-BIO-084','Biology','jamb-biology-practice-06','Nutrition: digestion','medium','Bile assists the digestion of fats mainly by',jsonb_build_array('converting fats into amino acids','emulsifying large fat globules into smaller droplets','digesting starch into maltose','breaking peptide bonds'),1,'Bile salts emulsify fats, increasing the surface area available for lipase action; bile is not itself a digestive enzyme.'),
('TG-JAMB-BIO-085','Biology','jamb-biology-practice-06','Transport: blood','medium','Which blood vessel carries oxygenated blood from the lungs to the heart?',jsonb_build_array('Pulmonary artery','Pulmonary vein','Aorta','Vena cava'),1,'The pulmonary veins return oxygenated blood from the lungs to the left atrium of the heart.'),
('TG-JAMB-BIO-086','Biology','jamb-biology-practice-06','Transport in plants','medium','Which tissue transports manufactured sugars from leaves to other parts of a plant?',jsonb_build_array('Xylem','Phloem','Epidermis','Cambium'),1,'Phloem transports organic solutes, especially sucrose, from sources such as leaves to sinks throughout the plant.'),
('TG-JAMB-BIO-087','Biology','jamb-biology-practice-06','Respiration','medium','In human muscle cells during oxygen shortage, pyruvate is converted mainly into',jsonb_build_array('ethanol','lactic acid','glucose','urea'),1,'During anaerobic respiration in human muscle, pyruvate is reduced to lactate, allowing glycolysis to continue.'),
('TG-JAMB-BIO-088','Biology','jamb-biology-practice-06','Soil: properties and water retention','medium','Which soil type generally has the smallest particles and the greatest water-holding capacity?',jsonb_build_array('Gravelly soil','Sandy soil','Clayey soil','Coarse loamy soil'),2,'Clay has very small particles and small pore spaces, so it generally retains more water and drains more slowly than sandy soil.'),
('TG-JAMB-BIO-089','Biology','jamb-biology-practice-06','Ecology: nitrogen cycle','medium','Which process is carried out by Rhizobium bacteria in the root nodules of leguminous plants?',jsonb_build_array('Conversion of nitrates into nitrogen gas','Conversion of atmospheric nitrogen into ammonia compounds','Release of oxygen during photosynthesis','Conversion of glucose into ethanol'),1,'Rhizobium bacteria fix atmospheric nitrogen into ammonia or related compounds that can enter the nitrogen cycle. This association benefits the plant by improving its nitrogen supply.'),
('TG-JAMB-BIO-090','Biology','jamb-biology-practice-06','Genetics: inheritance','medium','A recessive trait is expressed in a diploid organism when the individual has',jsonb_build_array('at least one dominant allele','two recessive alleles for the gene','two different dominant alleles','no alleles'),1,'For a simple autosomal recessive trait, the phenotype is expressed when both alleles are recessive (homozygous recessive).'),
('TG-JAMB-BIO-091','Biology','jamb-biology-practice-06','Genetics: mutation','medium','A permanent change in the nucleotide sequence of genetic material is called',jsonb_build_array('adaptation','mutation','fertilisation','transpiration'),1,'A mutation is a heritable change in the DNA sequence or, in some organisms, other genetic material.'),
('TG-JAMB-BIO-092','Biology','jamb-biology-practice-06','Reproduction in plants','medium','The part of a flower that receives pollen grains is the',jsonb_build_array('anther','stigma','ovary','filament'),1,'The stigma is the receptive surface at the top of the carpel where pollen grains land during pollination.'),
('TG-JAMB-BIO-093','Biology','jamb-biology-practice-06','Human reproduction','medium','Which structure produces sperm cells in the human male reproductive system?',jsonb_build_array('Prostate gland','Seminiferous tubules','Vas deferens','Seminal vesicle'),1,'Spermatogenesis takes place in the seminiferous tubules within the testes.'),
('TG-JAMB-BIO-094','Biology','jamb-biology-practice-06','Excretion','medium','The hormone ADH increases water reabsorption mainly in the',jsonb_build_array('kidney collecting ducts','liver bile ducts','urethra','renal artery'),0,'Antidiuretic hormone increases the water permeability of collecting ducts, helping the kidneys conserve water.'),
('TG-JAMB-BIO-095','Biology','jamb-biology-practice-06','Coordination: nervous system','medium','A reflex action is best described as',jsonb_build_array('a slow voluntary response','a rapid, automatic response to a stimulus','a response that requires conscious planning','a response controlled only by hormones'),1,'A reflex is a rapid, involuntary response mediated through a reflex arc, helping protect the body from harm.'),
('TG-JAMB-BIO-096','Biology','jamb-biology-practice-06','Support and movement','easy','Which structure reduces friction between bones at a movable joint?',jsonb_build_array('Articular cartilage','Tendon','Ligament','Bone marrow'),0,'Articular cartilage covers the ends of bones in synovial joints and provides a smooth, low-friction surface.'),
('TG-JAMB-BIO-097','Biology','jamb-biology-practice-06','Health and disease','medium','Antibiotics are generally effective against',jsonb_build_array('bacteria','viruses','all genetic disorders','vitamin deficiencies'),0,'Antibiotics target bacterial structures or processes. They do not treat viral infections such as influenza.'),
('TG-JAMB-BIO-098','Biology','jamb-biology-practice-06','Classification: plants','medium','Which plant group reproduces by spores and has vascular tissues but does not produce seeds?',jsonb_build_array('Bryophytes','Pteridophytes','Gymnosperms','Angiosperms'),1,'Pteridophytes, such as ferns, possess vascular tissues and reproduce by spores rather than seeds.'),
('TG-JAMB-BIO-099','Biology','jamb-biology-practice-06','Ecology: population','medium','The number of individuals of a species per unit area or volume is its',jsonb_build_array('population density','birth rate','carrying capacity','community size'),0,'Population density is the number of individuals of a species per unit area or volume.'),
('TG-JAMB-BIO-100','Biology','jamb-biology-practice-06','Evolution','medium','The preserved remains or traces of ancient organisms are called',jsonb_build_array('gametes','fossils','enzymes','alleles'),1,'Fossils are preserved remains, impressions or traces of organisms from past geological periods.')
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
 'TutorGem original practice content; JAMB IBASS e-syllabus',
 'https://ibass.jamb.gov.ng/e-syllabus',null,'answer_key_checked',
 'Original TutorGem-authored practice item. Editorially checked for a single best answer and explanation; align topic against the current official subject syllabus before claiming exhaustive coverage.'
 from inserted i join qdata q on q.question_text=i.question_text
 returning question_id,item_code
),
keyed as (
 insert into private.question_answer_keys(question_id,correct_option,explanation)
 select p.question_id,q.correct_option,q.explanation
 from provenance p join qdata q on q.item_code=p.item_code
 returning question_id
)
select count(*) as inserted_answer_keys from keyed;
insert into public.exam_questions(exam_id,question_id,position)
select e.id,p.question_id,row_number() over(partition by e.id order by p.item_code)::integer
from private.question_provenance p join public.exams e on e.slug=p.exam_slug
where (p.item_code between 'TG-JAMB-MTH-081' and 'TG-JAMB-MTH-100'
   or p.item_code between 'TG-JAMB-BIO-081' and 'TG-JAMB-BIO-100')
and not exists(select 1 from public.exam_questions x where x.exam_id=e.id and x.question_id=p.question_id);
update public.exams e
set total_questions=(select count(*) from public.exam_questions x where x.exam_id=e.id),
    is_published=true
where e.slug in ('jamb-mathematics-practice-06','jamb-biology-practice-06')
and exists(select 1 from public.exam_questions x where x.exam_id=e.id);
commit;