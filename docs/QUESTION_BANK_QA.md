# TutorGem Question Bank Quality Assurance

Updated: 20 December 2026

## Scope and status

- Question bank baseline: 2,500 original TutorGem-authored questions across 25 JAMB subjects (100 per subject).
- The baseline database integrity check found 100 questions per subject, four options per question, matching provenance and private answer-key records, and no blank stems.
- These checks establish structural completeness only. They do not establish subject-expert validation, syllabus completeness, or official past-question status.
- All TutorGem-authored items must remain clearly labelled as original practice questions unless an authorised historical source is supplied and verified.

## Audit sequence

For each subject:
1. Map every item to the current official JAMB syllabus and its learning objectives.
2. Check factual/technical correctness and answer-key accuracy.
3. Check that exactly one option is defensibly correct.
4. Review distractor quality, ambiguity, grammar, spelling, and explanations.
5. Identify duplicated or near-duplicated questions.
6. Check topic coverage and difficulty balance.
7. Test display and answer review in the student CBT experience.
8. Record fixes and re-run database/build checks.

## Use of English — initial audit

Reference: JAMB IBASS Use of English syllabus, https://ibass.jamb.gov.ng/assets/uploads/Use-of-English.pdf

### Findings

- The first structural/topic pass identified gaps requiring content expansion or replacement: prescribed reading-text questions, summary/synthesis, homonyms, and explicit spelling/mechanics.
- Current difficulty tags: 20 easy, 80 medium, 0 hard.
- The current 100-item bank is a practice bank, not a 60-question exam blueprint. Full mock-exam assembly must separately respect the official structure.
- A duplicated vowel-sound stem was found in items TG-JAMB-ENG-026 and TG-JAMB-ENG-078.
- Items TG-JAMB-ENG-011 through TG-JAMB-ENG-025 contained literal backslash-n sequences in passage text instead of actual line breaks.
- All content remains TutorGem-authored; no item is represented as an official historical JAMB question.

### Fixes applied

- Replaced literal backslash-n sequences with real line breaks in TG-JAMB-ENG-011 through TG-JAMB-ENG-025.
- Replaced duplicate TG-JAMB-ENG-078 with a new vowel-sound item contrasting /ɜː/ in “bird” and “heard”; updated its private answer key and explanation.
- Updated the corresponding seed SQL files so the repository remains aligned with the live database.

### Outstanding work

- Confirm the currently prescribed 2027 reading text from an authoritative JAMB notice before writing novel-specific questions. Do not rely on third-party syllabus mirrors.
- Add well-written questions for summary/synthesis, homonyms, spelling/mechanics, and other underrepresented objectives.
- Review every existing answer and explanation manually; the current pass is an initial structural/content-gap audit, not full subject-expert sign-off.
- Rebalance difficulty after reviewing actual cognitive demand; do not force hard labels merely to meet a quota.
- Build a representative 60-question mock blueprint only after the bank has sufficient syllabus coverage.

## Audit status

| Subject | Initial structural check | Syllabus/content review |
|---|---|---|
| Use of English | Passed with targeted fixes applied | In progress |
| Remaining 24 JAMB subjects | Baseline integrity check passed | Not yet audited |
