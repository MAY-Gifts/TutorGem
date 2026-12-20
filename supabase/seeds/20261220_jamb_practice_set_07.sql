-- TutorGem JAMB Practice Set 07: Chemistry and Physics foundations.
-- Original TutorGem-authored practice items; not historical past-paper reproductions.
begin;
insert into public.exams(title,slug,exam_type,description,duration_minutes,total_questions,instructions,is_published,created_by)
values
('JAMB Chemistry — Practice Set 07','jamb-chemistry-practice-07','JAMB','TutorGem-authored 20-question Chemistry practice set. Not an official JAMB paper.',20,20,'Answer all questions. Original TutorGem practice material; not a historical JAMB paper.',false,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com'))),
('JAMB Physics — Practice Set 07','jamb-physics-practice-07','JAMB','TutorGem-authored 20-question Physics practice set. Not an official JAMB paper.',20,20,'Answer all questions. Original TutorGem practice material; not a historical JAMB paper.',false,(select id from public.profiles where lower(email)=lower('oghenetegaumunadi@gmail.com')))
on conflict(slug) do nothing;
with qdata(item_code,subject_name,exam_slug,topic,difficulty,question_text,options,correct_option,explanation) as (
values
('TG-JAMB-CHM-001','Chemistry','jamb-chemistry-practice-07','Atomic structure','easy','The atomic number of an element is equal to the number of',jsonb_build_array('neutrons','protons','protons and neutrons','electrons and neutrons'),1,'The atomic number is the number of protons in the nucleus. In a neutral atom it also equals the number of electrons.'),
('TG-JAMB-CHM-002','Chemistry','jamb-chemistry-practice-07','Atomic structure: isotopes','medium','Atoms of the same element are isotopes if they have the same number of',jsonb_build_array('neutrons but different protons','protons but different neutrons','electrons but different protons','nucleons and different electrons'),1,'Isotopes have the same proton number but different neutron numbers, so their mass numbers differ.'),
('TG-JAMB-CHM-003','Chemistry','jamb-chemistry-practice-07','Chemical bonding','easy','A covalent bond is formed when atoms',jsonb_build_array('share electron pairs','transfer protons','share neutrons','lose their nuclei'),0,'A covalent bond forms when atoms share one or more pairs of electrons.'),
('TG-JAMB-CHM-004','Chemistry','jamb-chemistry-practice-07','Chemical bonding','medium','An ionic bond is formed mainly by',jsonb_build_array('equal sharing of electrons','transfer of electrons followed by electrostatic attraction','sharing of neutrons','fusion of atomic nuclei'),1,'Electron transfer forms oppositely charged ions, which are held together by electrostatic attraction.'),
('TG-JAMB-CHM-005','Chemistry','jamb-chemistry-practice-07','Mole concept','medium','What is the relative formula mass of sodium chloride, NaCl? (Na = 23, Cl = 35.5)',jsonb_build_array('35.5','46.0','58.5','60.0'),2,'Relative formula mass = 23 + 35.5 = 58.5.'),
('TG-JAMB-CHM-006','Chemistry','jamb-chemistry-practice-07','Mole concept','easy','One mole of any substance contains approximately',jsonb_build_array('6.02 × 10²³ entities','3.00 × 10⁸ entities','9.81 × 10² entities','1.00 × 10³ entities'),0,'The Avogadro constant is approximately 6.02 × 10²³ entities per mole.'),
('TG-JAMB-CHM-007','Chemistry','jamb-chemistry-practice-07','Acids, bases and salts','easy','At 25°C, an aqueous solution with pH 3 is',jsonb_build_array('alkaline','neutral','acidic','always saturated'),2,'A solution with pH below 7 at 25°C is acidic.'),
('TG-JAMB-CHM-008','Chemistry','jamb-chemistry-practice-07','Acids, bases and salts','easy','The products of a typical reaction between an acid and a base are',jsonb_build_array('salt and water','oxygen and hydrogen','metal and carbon dioxide','two acids'),0,'Neutralisation between an acid and a base typically produces a salt and water.'),
('TG-JAMB-CHM-009','Chemistry','jamb-chemistry-practice-07','Redox reactions','medium','Oxidation, in terms of electron transfer, is the',jsonb_build_array('gain of electrons','loss of electrons','gain of neutrons','loss of protons'),1,'Oxidation is loss of electrons; reduction is gain of electrons.'),
('TG-JAMB-CHM-010','Chemistry','jamb-chemistry-practice-07','Rates of reaction','medium','A catalyst increases reaction rate by',jsonb_build_array('increasing the mass of reactants','providing an alternative pathway with lower activation energy','raising the enthalpy of products','being permanently consumed'),1,'A catalyst provides an alternative reaction pathway with lower activation energy and is regenerated overall.'),
('TG-JAMB-CHM-011','Chemistry','jamb-chemistry-practice-07','Organic chemistry: alkanes','easy','What is the general formula of an open-chain alkane?',jsonb_build_array('CₙH₂ₙ','CₙH₂ₙ₊₂','CₙH₂ₙ₋₂','CₙHₙ'),1,'Acyclic saturated hydrocarbons (alkanes) have the general formula CₙH₂ₙ₊₂.'),
('TG-JAMB-CHM-012','Chemistry','jamb-chemistry-practice-07','Organic chemistry: alkenes','medium','Ethene decolourises bromine water because it',jsonb_build_array('is an alkane','contains a carbon-carbon double bond that undergoes addition','is an ionic compound','contains no carbon-hydrogen bonds'),1,'Ethene is unsaturated; bromine adds across its C=C bond, removing the orange-brown colour.'),
('TG-JAMB-CHM-013','Chemistry','jamb-chemistry-practice-07','Separation techniques','medium','Fractional distillation separates miscible liquids mainly because they have different',jsonb_build_array('colours','boiling points','densities only','particle charges'),1,'The components vaporise and condense at different temperatures because their boiling points differ.'),
('TG-JAMB-CHM-014','Chemistry','jamb-chemistry-practice-07','Electrolysis','medium','During electrolysis of molten sodium chloride, sodium is produced at the',jsonb_build_array('anode','cathode','salt bridge','electrolyte surface only'),1,'Na⁺ ions move to the negative cathode and gain electrons to form sodium metal.'),
('TG-JAMB-CHM-015','Chemistry','jamb-chemistry-practice-07','Periodic table','medium','For many main-group elements, the group number indicates the number of',jsonb_build_array('occupied shells','valence electrons','neutrons','isotopes'),1,'For representative main-group elements, the group gives the number of outer-shell (valence) electrons, with helium as a special case.'),
('TG-JAMB-CHM-016','Chemistry','jamb-chemistry-practice-07','Industrial chemistry','medium','The Haber process is used industrially to manufacture',jsonb_build_array('sulphuric acid','ammonia','ethanol','sodium hydroxide'),1,'The Haber process combines nitrogen and hydrogen under suitable conditions to produce ammonia.'),
('TG-JAMB-CHM-017','Chemistry','jamb-chemistry-practice-07','Solutions: concentration','medium','A solution contains 0.5 mol of solute in 2.0 dm³. What is its concentration?',jsonb_build_array('0.10 mol dm⁻³','0.25 mol dm⁻³','1.0 mol dm⁻³','2.5 mol dm⁻³'),1,'Concentration = amount ÷ volume = 0.5 ÷ 2.0 = 0.25 mol dm⁻³.'),
('TG-JAMB-CHM-018','Chemistry','jamb-chemistry-practice-07','Gas laws','medium','At constant temperature, the volume of a fixed mass of gas is inversely proportional to its pressure. This is',jsonb_build_array('Charles’ law','Boyle’s law','Avogadro’s law','Graham’s law'),1,'Boyle’s law states that pressure is inversely proportional to volume at constant temperature for a fixed amount of gas.'),
('TG-JAMB-CHM-019','Chemistry','jamb-chemistry-practice-07','Water','medium','Temporary hardness of water is commonly caused by dissolved',jsonb_build_array('calcium and magnesium hydrogencarbonates','sodium chloride','potassium nitrate','sugar'),0,'Temporary hardness is mainly due to dissolved calcium and magnesium hydrogencarbonates and can be removed by boiling.'),
('TG-JAMB-CHM-020','Chemistry','jamb-chemistry-practice-07','Qualitative analysis','easy','When carbon dioxide is bubbled through limewater, the limewater turns milky due to formation of',jsonb_build_array('calcium carbonate','calcium chloride','sodium carbonate','calcium sulphate'),0,'Carbon dioxide reacts with calcium hydroxide to form insoluble calcium carbonate, which makes limewater appear milky.'),

('TG-JAMB-PHY-001','Physics','jamb-physics-practice-07','Measurement and units','easy','The SI unit of force is the',jsonb_build_array('joule','newton','watt','pascal'),1,'Force is measured in newtons (N), equivalent to kg m s⁻².'),
('TG-JAMB-PHY-002','Physics','jamb-physics-practice-07','Motion: speed and velocity','easy','A runner covers 20 m in 4 s at constant speed. What is the speed?',jsonb_build_array('4 m s⁻¹','5 m s⁻¹','8 m s⁻¹','16 m s⁻¹'),1,'Speed = distance ÷ time = 20 ÷ 4 = 5 m s⁻¹.'),
('TG-JAMB-PHY-003','Physics','jamb-physics-practice-07','Motion: acceleration','medium','A car accelerates uniformly from rest to 20 m s⁻¹ in 5 s. Find its acceleration.',jsonb_build_array('2 m s⁻²','4 m s⁻²','5 m s⁻²','10 m s⁻²'),1,'Acceleration = change in velocity ÷ time = (20 − 0)/5 = 4 m s⁻².'),
('TG-JAMB-PHY-004','Physics','jamb-physics-practice-07','Dynamics: Newton’s second law','easy','What force is required to accelerate a 2 kg body at 3 m s⁻²?',jsonb_build_array('1.5 N','5 N','6 N','9 N'),2,'Newton’s second law gives F = ma = 2 × 3 = 6 N.'),
('TG-JAMB-PHY-005','Physics','jamb-physics-practice-07','Work and energy','easy','A force of 10 N moves an object 4 m in the direction of the force. How much work is done?',jsonb_build_array('2.5 J','14 J','40 J','400 J'),2,'Work = force × displacement in the direction of the force = 10 × 4 = 40 J.'),
('TG-JAMB-PHY-006','Physics','jamb-physics-practice-07','Power','easy','A machine does 100 J of work in 5 s. Find its average power.',jsonb_build_array('5 W','20 W','50 W','500 W'),1,'Power = work ÷ time = 100 ÷ 5 = 20 W.'),
('TG-JAMB-PHY-007','Physics','jamb-physics-practice-07','Energy: kinetic energy','medium','Find the kinetic energy of a 2 kg object moving at 3 m s⁻¹.',jsonb_build_array('3 J','6 J','9 J','18 J'),2,'Kinetic energy = ½mv² = ½ × 2 × 3² = 9 J.'),
('TG-JAMB-PHY-008','Physics','jamb-physics-practice-07','Pressure','easy','A force of 200 N acts normally on an area of 4 m². Find the pressure.',jsonb_build_array('25 Pa','50 Pa','100 Pa','800 Pa'),1,'Pressure = force ÷ area = 200 ÷ 4 = 50 Pa.'),
('TG-JAMB-PHY-009','Physics','jamb-physics-practice-07','Density','easy','A substance has mass 200 g and volume 50 cm³. Find its density.',jsonb_build_array('2 g cm⁻³','4 g cm⁻³','10 g cm⁻³','250 g cm⁻³'),1,'Density = mass ÷ volume = 200 ÷ 50 = 4 g cm⁻³.'),
('TG-JAMB-PHY-010','Physics','jamb-physics-practice-07','Waves','medium','A wave has frequency 5 Hz and wavelength 2 m. Find its speed.',jsonb_build_array('2.5 m s⁻¹','7 m s⁻¹','10 m s⁻¹','25 m s⁻¹'),2,'Wave speed = frequency × wavelength = 5 × 2 = 10 m s⁻¹.'),
('TG-JAMB-PHY-011','Physics','jamb-physics-practice-07','Sound','easy','Sound cannot travel through a',jsonb_build_array('solid','liquid','gas','vacuum'),3,'Sound is a mechanical wave and requires a material medium; it cannot propagate through a vacuum.'),
('TG-JAMB-PHY-012','Physics','jamb-physics-practice-07','Light: reflection','medium','According to the law of reflection, the angle of incidence is',jsonb_build_array('greater than the angle of reflection','equal to the angle of reflection','twice the angle of reflection','always 90°'),1,'The law of reflection states that the angle of incidence equals the angle of reflection, measured from the normal.'),
('TG-JAMB-PHY-013','Physics','jamb-physics-practice-07','Light: lenses','easy','Which lens is thicker at the centre than at the edges and can converge parallel rays?',jsonb_build_array('Concave lens','Convex lens','Plane mirror','Prism'),1,'A convex lens is converging and is generally thicker at the centre than at the edges.'),
('TG-JAMB-PHY-014','Physics','jamb-physics-practice-07','Electricity: current','easy','A charge of 10 C passes a point in 2 s. Find the current.',jsonb_build_array('2 A','5 A','10 A','20 A'),1,'Current = charge ÷ time = 10 ÷ 2 = 5 A.'),
('TG-JAMB-PHY-015','Physics','jamb-physics-practice-07','Electricity: Ohm’s law','easy','A resistor of 3 Ω is connected across a 12 V supply. Find the current.',jsonb_build_array('0.25 A','3 A','4 A','36 A'),2,'By Ohm’s law, I = V/R = 12/3 = 4 A.'),
('TG-JAMB-PHY-016','Physics','jamb-physics-practice-07','Electricity: resistance','medium','Two resistors of 2 Ω and 3 Ω are connected in series. What is their total resistance?',jsonb_build_array('1 Ω','2.5 Ω','5 Ω','6 Ω'),2,'Resistances in series add directly: 2 + 3 = 5 Ω.'),
('TG-JAMB-PHY-017','Physics','jamb-physics-practice-07','Electricity: power','medium','An appliance operates at 12 V and draws a current of 2 A. Find its electrical power.',jsonb_build_array('6 W','14 W','24 W','48 W'),2,'Electrical power P = VI = 12 × 2 = 24 W.'),
('TG-JAMB-PHY-018','Physics','jamb-physics-practice-07','Electromagnetism: transformers','medium','A transformer with more turns on its secondary coil than on its primary coil is a',jsonb_build_array('step-down transformer','step-up transformer','rectifier','generator'),1,'A greater number of secondary turns produces a higher secondary voltage in an ideal transformer.'),
('TG-JAMB-PHY-019','Physics','jamb-physics-practice-07','Electromagnetism: magnetic fields','medium','The direction of the magnetic field around a straight current-carrying wire can be found using the',jsonb_build_array('left-hand rule for motors only','right-hand grip rule','law of conservation of mass','principle of moments'),1,'The right-hand grip rule relates the thumb pointing in the conventional current direction to the curled fingers showing magnetic field direction.'),
('TG-JAMB-PHY-020','Physics','jamb-physics-practice-07','Heat transfer','easy','Which mode of heat transfer can occur through a vacuum?',jsonb_build_array('Conduction','Convection','Radiation','All three equally'),2,'Radiation transfers energy by electromagnetic waves and does not require a material medium.')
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
where (p.item_code between 'TG-JAMB-CHM-001' and 'TG-JAMB-CHM-020'
   or p.item_code between 'TG-JAMB-PHY-001' and 'TG-JAMB-PHY-020')
and not exists(select 1 from public.exam_questions x where x.exam_id=e.id and x.question_id=p.question_id);
update public.exams e
set total_questions=(select count(*) from public.exam_questions x where x.exam_id=e.id),
    is_published=true
where e.slug in ('jamb-chemistry-practice-07','jamb-physics-practice-07')
and exists(select 1 from public.exam_questions x where x.exam_id=e.id);
commit;