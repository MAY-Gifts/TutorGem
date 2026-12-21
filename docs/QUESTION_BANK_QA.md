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


## Biology — initial audit

Reference: Official JAMB IBASS Biology syllabus, https://ibass.jamb.gov.ng/assets/uploads/Biology.pdf

### Structural findings

- 100 Biology questions are present.
- All 100 have four options, a private answer key, an explanation, and a provenance record.
- No blank stems or missing keys/explanations were found.
- Difficulty tags: 29 easy, 71 medium, 0 hard.
- Five exact duplicate stems were identified.

### Content coverage gaps

The current bank is heavily concentrated in introductory cell biology, general nutrition, transport, reproduction, genetics, and broad ecology. It needs additional syllabus coverage before it can be considered balanced. Areas that are missing or notably underrepresented include:

- Diversity/classification of organisms, including named groups and life histories.
- Structural, functional and behavioural adaptations.
- Internal anatomy of flowering plants and mammals.
- Mineral requirements and deficiency symptoms; food tests and dietary deficiencies.
- Mammalian teeth and dental formulae.
- Transport mechanisms, lymph, plasmolysis and turgidity.
- Respiratory structures across organisms and experimental interpretation.
- Excretory structures across organisms and plant excretory products.
- Tropic, tactic, nastic and sleep movements; supporting tissues and skeleton functions.
- Asexual reproduction, vegetative propagation, placentation, and reproductive health.
- Growth, seed germination conditions and epigeal/hypogeal germination.
- Sense organs, plant hormones, and salt/water homeostasis.
- Abiotic factors, Nigerian biomes, habitats, soil experiments/conservation, and population calculations.
- Biotechnology and recombinant DNA applications.

### Corrections applied

Five exact duplicates were replaced with original questions that broaden syllabus coverage:

- BIO-044: replaced repeated starch-digestion question with an iodine food-test question.
- BIO-053: replaced repeated ovule-to-seed question with epigeal germination.
- BIO-078: replaced repeated mammal-characteristic question with cactus water-conservation adaptation.
- BIO-088: replaced repeated trophic-energy question with soil particle size and water retention.
- BIO-089: replaced repeated tick-parasitism question with Rhizobium nitrogen fixation.

The corresponding live question records and private answer keys/explanations were updated. The three original seed files were also updated so source control matches the database.

### Verification after fixes

- 100 Biology questions remain.
- 100 have four options.
- 100 have explanations and private answer keys.
- 100 have provenance records.
- Exact duplicate-stem query now returns zero matches.

### Outstanding work

- Continue adding questions in the underrepresented IBASS areas rather than merely rephrasing existing questions.
- Review all existing answer keys and explanations for scientific precision and ambiguous wording.
- Add application, data interpretation, diagram and experimental-design items where syllabus objectives require them.
- Increase challenge gradually after content review; do not manufacture difficulty tags to satisfy a quota.
- Subject-expert review is still required before describing this set as validated.

## Chemistry — expansion to 200

Reference: JAMB IBASS Chemistry e-syllabus, https://ibass.jamb.gov.ng/e-syllabus (official syllabus portal). Current topic coverage was planned against the published Chemistry topic framework; confirm the active syllabus document on IBASS before any year-specific claims.

### Structural and difficulty verification

- 200 Chemistry questions are present and published.
- All 200 have exactly four options, a private answer key, an explanation, and a provenance record.
- No weak/placeholder explanations were found in the final check.
- Exact duplicate-stem audit returned zero duplicate groups.
- Difficulty tags: 35 easy, 117 medium, 48 hard.
- Correct-answer positions were balanced exactly: 50 A, 50 B, 50 C, and 50 D.
- Chemistry Practice Set 02 and Practice Set 03 are published, each with 50 linked questions positioned 1–50.
- All 100 newly added items (CHM-101–CHM-200) are TutorGem-authored original practice questions, not historical JAMB past-paper reproductions.

### Coverage expanded

The additional 100 items extend coverage across chemical combination and stoichiometry, gas laws and kinetic theory, atomic structure and periodicity, bonding, nuclear chemistry, solubility, air and water, environmental pollution, acids/bases/buffers/titration, redox, electrolysis and Faraday calculations, energy changes, reaction rates and equilibrium, non-metals, metals and extraction, organic chemistry, chemistry and industry, and Earth/astronomical chemistry.

### Quality corrections

- Replaced 10 exact/repetitive stems in the initial Chemistry bank with distinct questions.
- Corrected a calorimetry item's numerical answer and keyed option after checking the calculation.
- Reordered options across the 200-item bank without changing the correct answer text, producing an even A–D answer-position distribution.
- Added a final idempotent SQL seed to reproduce the answer-position balancing after content seeds.

### Outstanding work

- Perform a full item-by-item subject-expert review of all 200 Chemistry questions, including calculations, distractor quality, and syllabus mapping.
- Expand any thin syllabus subtopics and add more data interpretation, laboratory-method and multi-step application items where appropriate.
- Difficulty labels are editorial estimates; calibrate them against candidate performance after CBT usage.
- Do not describe the bank as officially endorsed or as historical JAMB past questions.

## Audit status

| Subject | Initial structural check | Syllabus/content review |
|---|---|---|
| Use of English | Passed with targeted fixes applied | In progress |
| Biology | Passed with five duplicate replacements | In progress |
| Chemistry | 200 questions; structural checks passed; 48 hard; answer positions balanced | Subject-expert review pending |
| Remaining 22 JAMB subjects | Baseline integrity check passed | Not yet audited |

## CBT reliability — implementation and verification

### Deadline clock regression hardening

- The student countdown is derived from the attempt's absolute database-created deadline on each tick, rather than decrementing based on interval callback count.
- If a browser tab is backgrounded or suspended, the next timer tick recalculates elapsed time and immediately triggers expiry when the deadline has passed.
- Regression tests cover delayed callbacks, expired deadlines, invalid timestamps, and non-finite clock values.
- Expired attempts restored after refresh now flow through the same submission lock and finalization path as ordinary timer expiry, avoiding a competing grading request.
- This client-side countdown is a usability and reliability control; the server-side finalizer remains authoritative for deadline enforcement and late-answer handling.

### Implemented

- Student answers autosave through the authenticated `save-exam-progress` Edge Function.
- The server validates attempt ownership, active status, exam membership, and option values before writing answers.
- Autosave and finalization lock the same examination-attempt row in short database transactions. This prevents a late autosave that began before submission from overwriting the graded answer sheet after submission.
- Autosave retries transient failures and serializes overlapping saves to avoid older answers overwriting newer ones.
- CBT answer-sheet construction, partial autosave selection, answered-question counting, remaining-time restoration, and answer-sheet validation are extracted into pure helpers with automated Vitest regression coverage.
- Interrupted attempts restore their saved answers, original remaining time, and the last visited question position from the database.
- A partial unique index allows only one `in_progress` attempt per student, including across tabs and devices.
- If a concurrent start is rejected by that index, the client reloads the existing attempt instead of creating another.
- Final grading runs inside a database transaction and locks the attempt row, preventing two concurrent submissions from racing or changing the marked answer sheet.
- A recently finalized result can be safely fetched again after a browser refresh or lost response; the database returns the stored result and review without grading or changing answers again. Recovery is tied to the pending attempt marker in the current browser session, so an unrelated older result is not automatically reopened.
- The finalization RPC is executable only by the Supabase service role; `anon` and `authenticated` execution were verified as denied.
- If a student returns after the deadline, the grader ignores new client-supplied answers and marks only the last persisted answer sheet. The autosave endpoint does not prematurely close an expired attempt.

### Live backend status

- `save-exam-progress`: deployed, version 4; writes answers and the current question position through the serialized `save_exam_progress` database function.
- `grade-exam-attempt`: deployed, version 7; delegates finalization to the atomic database function.
- `finalize_exam_attempt`: live database function; missing-attempt path and execute privileges verified.
- `exam_attempts_one_in_progress_per_user_uidx`: created and verified on the live database.
- At the time of this check, the live database had no student exam attempts or answer rows. Therefore, the complete student journey has not yet been exercised against a real authenticated attempt.
- Transactional database tests were run inside rolled-back transactions: a 50-question normal submission with all correct answers returned 50/50 (100%); an expired attempt with only one correct saved answer returned 1/50 (2%) even when the test request supplied a fully correct late answer sheet; and a retry after finalization returned the original 100% result without regrading. This confirms late answers are ignored and committed results are idempotently recoverable. Test rows were rolled back and verified absent.
- Autosave database tests confirmed a valid two-answer save persists both rows; an autosave attempted after finalization returns HTTP-style status 409 from the database function. All test attempts and answer rows were run in rolled-back transactions.
- A rolled-back resume-position test saved question index 7 through the database function and verified that the attempt row retained index 7. The CBT clamps restored indexes to the current question-list bounds.
- RLS regression checks simulated an unpublished exam with unpublished linked questions. A student with an active attempt could read the exam, all 50 links, and all 50 questions; a different student and anonymous role saw zero rows. Once the attempt was marked submitted, the student again saw zero rows. All test data and publication changes were rolled back.
- The active-attempt condition was consolidated into the three existing SELECT policies rather than left as additional permissive policies. A post-consolidation check confirms exactly one SELECT policy remains on each of `exams`, `exam_questions`, and `questions`; the student resume simulation still returns 1 exam, 50 links, and 50 questions. All test data and publication changes were rolled back.

### Automated regression coverage

- `npm run test` runs the CBT persistence helper regression suite.
- GitHub Actions now runs the regression suite before the production build on pushes and pull requests to `main`.
- These tests cover answer-sheet completeness, cleared answers, unanswered counts, resumed timers, expired timers, malformed timestamps, duplicate/foreign question IDs, and invalid option indexes. They complement—but do not replace—authenticated browser testing.

### Required end-to-end checks before release

1. Start a practice exam as a student, answer several questions, wait for the saved indicator, and refresh.
2. Confirm the same attempt resumes with the same answers and remaining time.
3. Simulate a brief network interruption; confirm failed saves retry and later persist.
4. Open a second tab and try to start another exam; confirm the existing attempt is restored and no second active attempt is created.
5. Leave an attempt past its deadline; confirm the last saved answers are graded and late client changes are ignored.
6. Submit an active attempt and verify score, correct-answer count, and answer review.
7. Attempt duplicate submission and confirm the server rejects the second finalization.

Do not mark CBT reliability fully verified until these checks pass with a real test-student account.

### Recent reliability regression hardening — 20 December 2026

- Remaining-time calculation rounds elapsed fractional seconds up, so restoring an attempt cannot grant extra time after a refresh.
- Automated tests cover fractional-second boundaries, future start timestamps, invalid timestamps, and zero/negative duration handling.
- Answer-sheet utility tests cover option A (index zero), stable question ordering, cleared answers, unanswered questions, duplicate IDs, foreign IDs, invalid option values, and safe navigation-index clamping.
- Submission uses a synchronous lock to prevent rapid repeated clicks and timer/manual-submit overlap from issuing duplicate grading requests. The lock is released on recoverable failures so the student can retry.
- The countdown now invokes automatic submission from an effect callback rather than performing a side effect inside a React state updater.
- The latest submission-lock and timer regression commits passed GitHub Actions build-and-test checks. The latest timer-effect refactor is awaiting its own CI run.
- These automated checks do not replace the required real authenticated student browser journey below.

- Autosave now retries both returned Supabase errors and thrown network exceptions, with bounded retries and a visible failure state rather than leaving the UI stuck in “Saving answers…”.
- Each new answer/navigation change immediately invalidates older save-status responses. Saves remain serialized, so an older in-flight request finishes before the newest answer snapshot is sent; a stale response cannot incorrectly show the latest work as saved.
- CI for these latest autosave hardening changes is pending at the time of this update.

### Timer-expiry answer flush — 20 December 2026

- Submission now cancels the pending autosave debounce, waits for any in-flight save, and explicitly sends the latest local answer snapshot and question position through `save-exam-progress` before calling the grader.
- The immediate flush retries transient returned errors and thrown network exceptions up to three times. A successful retry is correctly treated as a successful flush.
- If the flush cannot be confirmed, grading still proceeds. For an on-time attempt, the atomic finalizer can use the complete submitted answer sheet. For an expired attempt beyond the server grace period, the finalizer continues to ignore client-supplied changes and grades only persisted answers.
- The UI reports when the latest changes could not be confirmed as saved, and distinguishes an expired result based on the last successfully persisted answer sheet.
- This closes a debounce race where the timer could reach zero, cancel a not-yet-fired autosave, and submit before the latest answer snapshot had been persisted.
- CI and authenticated browser verification are still required; do not mark CBT reliability complete until the real student journey passes.

### Server-anchored initial countdown — 20 December 2026

- New attempts now return the database-generated `started_at` timestamp to the client.
- The initial countdown is calculated from that server timestamp with the same elapsed-time rounding used during resume, rather than starting a fresh full-duration countdown after the insert request returns.
- This prevents database/network response latency from giving a student extra time at the beginning of an examination.
- The browser countdown remains a display/trigger; the database finalizer remains authoritative for the deadline and its documented 30-second submission grace.

### Countdown boundary regression tests — 20 December 2026

- Added explicit tests at one millisecond before, exactly at, and one millisecond after the configured deadline.
- Added a fractional-minute duration test to verify conversion to whole seconds is consistent.
- These tests protect the client countdown from accidentally granting an extra second or drifting at the exact deadline.

### Finalized-attempt result recovery RLS — 20 December 2026

- Fixed a result-recovery edge case: when an administrator unpublishes an exam after a student completes it, the student can still load the exam, its linked questions, and answer-review content for their own `submitted` or `expired` attempt.
- The consolidated SELECT policies on `exams`, `exam_questions`, and `questions` now allow access only when the authenticated user owns an attempt for that exam in `in_progress`, `submitted`, or `expired` status. Published content and admin access retain their existing behavior.
- Live RLS verification with a transaction-scoped synthetic completed attempt returned 1 own exam, 50 own exam links, and 50 own questions while the exam was unpublished.
- A second transaction using a different authenticated user returned 0 exams, 0 links, and 0 questions.
- Both verification transactions were rolled back; no synthetic attempts or publication changes were retained.
- Live migration version: `20261220192507`; matching migration file is committed in `supabase/migrations/`.
- Browser-level result recovery still requires a real authenticated student journey.

### Per-attempt randomized question order — 20 December 2026

- Every newly created exam attempt now receives its own server-generated randomized question sequence.
- A database trigger shuffles the linked question IDs with PostgreSQL `ORDER BY random()` at attempt creation and stores the complete sequence in `exam_attempts.question_order`. The trigger verifies that the linked question count matches the attempt's declared total before allowing the attempt to start.
- The sequence is generated independently for each attempt, not once per exam paper. Four students starting the same exam therefore receive separately generated orders.
- The CBT loads questions in the saved sequence. The sequence is restored for active attempts after refresh and for completed-result recovery; older attempts without a saved sequence fall back to the original published order.
- Answer storage and grading remain keyed by question UUID, not by displayed position. This means shuffling cannot attach a response to the wrong question or answer key.
- Added utility tests for non-mutating shuffle, exact order restoration, malformed saved-order fallback, and independent sequences.
- Live database test used an authenticated student-role simulation to create a 50-question attempt. The trigger stored 50 question IDs with 50 unique IDs. The test ran in a transaction and was rolled back.
- Real multi-student browser verification remains outstanding. Different sequences are independently randomized; a coincidentally identical order is statistically possible, though very unlikely for a full paper.

### Exam-attempt table privilege hardening — 20 December 2026

- Auditing the new per-attempt question-order column exposed broader table grants than the student client requires.
- Applied live migration `20261220193008`: anonymous access to `exam_attempts` is fully revoked; authenticated students retain only SELECT and INSERT; UPDATE, DELETE, and TRUNCATE are unavailable to authenticated students; `service_role` retains full backend access for grading and progress workflows.
- Verified live privileges with `has_table_privilege`: anon has no SELECT/INSERT/UPDATE/DELETE/TRUNCATE; authenticated has SELECT and INSERT only; service_role retains backend privileges.
- This also prevents students from altering their saved `question_order` or changing attempt status/results through direct table writes.
- After applying the privilege restriction, repeated the authenticated student-role insert test: the student could still create an attempt and the trigger generated 50 unique question IDs. The transaction was rolled back.

### Per-attempt randomized answer-option order — 20 December 2026

- Every new exam attempt now receives an independently generated A–D option order for every question. The database stores the canonical option-index permutation in `exam_attempts.question_option_order`, keyed by question UUID.
- The existing attempt-creation trigger now generates both the question sequence and the per-question option permutations. Students can read their own mapping to render the paper, but the restricted `exam_attempts` table grants prevent them from changing it.
- The CBT renders each question's options in the saved attempt-specific order. Refresh/resume restores that exact order; completed-result recovery restores it as well.
- Browser selections are sent as displayed option positions. The trusted database autosave and finalization functions translate those positions back to canonical option indexes before writing `attempt_answers` and grading against the private answer keys.
- Review data is translated back into the displayed order, so the selected answer and correct answer are highlighted against the exact options the student saw.
- Existing attempts with a null option-order map retain the original A–D order and remain compatible.
- Live database regression test created a synthetic 50-question attempt in a transaction, verified that all 50 question mappings contain four unique indexes in the range 0–3, verified autosave translated displayed option A into its canonical index, and submitted the displayed position of each known correct answer. The database finalizer returned 100%. The transaction was rolled back.
- Automated frontend tests cover option rendering, non-mutating transformations, canonical/display index conversion, answer restoration, review conversion, and safe fallback for malformed maps.
- Real authenticated browser testing—including refresh during an exam and review after submission—remains required before CBT reliability can be marked complete.
- The internal attempt-order trigger function is also restricted from direct execution by `PUBLIC`, `anon`, and `authenticated`; only the backend service role retains explicit EXECUTE. A post-restriction authenticated insert test still invoked the trigger successfully and generated 50 question IDs plus 50 option-order mappings. The test transaction was rolled back.
### Published-exam attempt creation boundary — 20 December 2026

- Tightened the student INSERT policy on `exam_attempts`: students may create an attempt only for an exam that is published and whose published total-question count matches the requested attempt.
- The first direct policy expression introduced an RLS recursion because the exam SELECT policy also checks attempt ownership. It was immediately replaced with a narrowly scoped `private.can_start_exam(uuid, integer)` SECURITY DEFINER predicate. The helper returns only a boolean, checks the authenticated context, uses an empty search path, and is executable only by authenticated users; the `private` schema is not part of the exposed Data API schemas.
- Transactional regression test temporarily unpublished a known exam and confirmed a student insert was rejected; after restoring publication inside the same transaction, the student could insert an attempt and the trigger generated its 50-question sequence. The transaction was rolled back, so the exam remained published and no test attempt persisted.
- Additional late-submission regression: the test saved one correctly selected shuffled option, moved the attempt beyond its deadline, then submitted a deliberately different full client answer sheet. Finalization returned an expired result of 1/50 (2%), proving the late payload was ignored and the previously saved canonical answer was graded. The transaction was rolled back.


## Live cross-board inventory and duplicate-stem audit — 21 December 2026

- Published question records: JAMB 2,700; WAEC 2,580; NECO 2,560; total 7,840.
- Distinct normalized subject stems: JAMB 2,539; WAEC 2,580; NECO 2,560.
- JAMB currently contains 132 repeated-stem groups (161 extra records) across its subject banks. WAEC and NECO have no repeated normalized stems within the same board and subject in this scan.
- Several basic stems also appear across different boards. General Practice now de-duplicates by subject and normalized stem at session assembly so the same stem cannot be selected twice in one session.
- The database records and exam links have not been deleted or rewritten by this safeguard. The 161 extra JAMB records remain a content-review backlog: replace them with distinct, syllabus-aligned questions while preserving the 100+ unique-question minimum per subject and all exam-set relationships.
- The practice UI now displays unique question availability using the `count_unique_practice_questions` SQL function. The server-side session creator independently de-duplicates before sampling.
- This is a structural duplicate check only; it does not establish subject-expert validation.
