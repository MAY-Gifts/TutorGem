-- TutorGem JAMB subject catalogue.
-- Based on the approved UTME subject list in the JAMB 2026 Manual for Officials.
-- This catalogue is separate from question seeding: zero-count subjects remain visible
-- as catalogue entries while their syllabus-aligned question banks are being authored.

insert into public.subjects (name, slug, description, icon, is_active, sort_order)
values
('Agriculture','agriculture','JAMB UTME Agricultural Science syllabus and practice questions.','sprout',true,1),
('Arabic','arabic','JAMB UTME Arabic language syllabus and practice questions.','languages',true,2),
('Art','art','JAMB UTME Fine Art syllabus and practice questions.','palette',true,3),
('Biology','biology','JAMB UTME Biology syllabus and practice questions.','dna',true,4),
('Chemistry','chemistry','JAMB UTME Chemistry syllabus and practice questions.','flask-conical',true,5),
('Christian Religious Studies','christian-religious-studies','JAMB UTME Christian Religious Studies syllabus and practice questions.','book-open',true,6),
('Commerce','commerce','JAMB UTME Commerce syllabus and practice questions.','store',true,7),
('Economics','economics','JAMB UTME Economics syllabus and practice questions.','chart-no-axes-combined',true,8),
('French','french','JAMB UTME French language syllabus and practice questions.','languages',true,9),
('Geography','geography','JAMB UTME Geography syllabus and practice questions.','globe',true,10),
('Government','government','JAMB UTME Government syllabus and practice questions.','landmark',true,11),
('Hausa','hausa','JAMB UTME Hausa language syllabus and practice questions.','languages',true,12),
('History','history','JAMB UTME History syllabus and practice questions.','scroll-text',true,13),
('Home Economics','home-economics','JAMB UTME Home Economics syllabus and practice questions.','chef-hat',true,14),
('Igbo','igbo','JAMB UTME Igbo language syllabus and practice questions.','languages',true,15),
('Islamic Studies','islamic-studies','JAMB UTME Islamic Studies syllabus and practice questions.','book-open',true,16),
('Literature in English','literature-in-english','JAMB UTME Literature in English syllabus and practice questions.','book-open-text',true,17),
('Mathematics','mathematics','JAMB UTME Mathematics syllabus and practice questions.','calculator',true,18),
('Music','music','JAMB UTME Music syllabus and practice questions.','music',true,19),
('Physics','physics','JAMB UTME Physics syllabus and practice questions.','atom',true,20),
('Principles of Account','principles-of-account','JAMB UTME Principles of Accounts syllabus and practice questions.','calculator',true,21),
('Use of English','use-of-english','JAMB UTME Use of English syllabus and practice questions.','book-open',true,22),
('Yoruba','yoruba','JAMB UTME Yoruba language syllabus and practice questions.','languages',true,23),
('Computer Studies','computer-studies','JAMB UTME Computer Studies syllabus and practice questions.','monitor',true,24),
('Physical and Health Education','physical-and-health-education','JAMB UTME Physical and Health Education syllabus and practice questions.','activity',true,25)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  icon = excluded.icon,
  is_active = true,
  sort_order = excluded.sort_order;
