# TutorGem question-bank and practice architecture

TutorGem uses one canonical `public.questions` table. Practice modes select from these existing published records; they do not create copies of questions for each interface.

## Current live inventory (verified 2026-12-21)

| Category | Published question records |
| --- | ---: |
| JAMB / UTME | 2,700 |
| WAEC | 2,580 |
| NECO | 2,560 |
| **Total** | **7,840** |

The inventory contains 25 active subjects and 180 published examination sets. The category counts are record counts, not a claim that every stem is unique.

## Practice selection

- JAMB practice filters the canonical bank by `exam_type = 'JAMB'`.
- WAEC practice filters by `exam_type = 'WAEC'`.
- NECO practice filters by `exam_type = 'NECO'`.
- General Practice pools published questions across the available categories.
- Subject selection is applied before sampling. Practice sessions use balanced subject selection and cryptographically shuffled order.
- Answer options are randomized per attempt and stored in `timed_session_questions.option_order`, so grading maps back to canonical option indexes.
- Full JAMB mock mode preserves the 180-question structure (60 Use of English plus three selected subjects).
- WAEC and NECO full subject-paper mode selects an existing published exam set and its existing `exam_questions` links. It uses that set's configured duration and total question count; it does not imply that the current single-subject set is an official complete multi-paper WAEC/NECO examination.

## Session metadata

`public.timed_sessions.exam_type` persists the selected board. `exam_id` is populated for WAEC/NECO subject-paper sessions and null for practice and JAMB mock sessions.

## Known follow-up

Post-UTME currently has no published question inventory and is not offered as a selectable timed practice category. Add verified Post-UTME content before enabling it.

## Duplicate-stem handling

A live structural audit found 2,700 JAMB records representing 2,539 distinct normalized subject stems (161 extra records across 132 repeated-stem groups). WAEC has 2,580 unique subject stems and NECO has 2,560 unique subject stems within their respective board/subject groups.

The session builder now removes repeated normalized stems before sampling, including cross-board repeats in General Practice. The UI uses the same SQL normalization through `count_unique_practice_questions` so the available count reflects unique stems, not raw rows. No question records or exam links are deleted by this safeguard. The repeated JAMB records remain a content-cleanup item and should be rewritten with genuinely distinct syllabus-aligned questions before the bank is described as fully de-duplicated.
