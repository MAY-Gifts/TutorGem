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
