import { describe, expect, it } from 'vitest'
import {
  buildAnswerSheet,
  countAnsweredAnswers,
  getRemainingSeconds,
  getRemainingSecondsUntil,
  getSafeQuestionIndex,
  getSaveableAnswers,
  isCompleteAnswerSheet,
  mapCanonicalAnswersToDisplay,
  mapReviewOptionsToDisplay,
  orderQuestionOptions,
  orderQuestionsByIds,
  shuffleQuestions,
  toDisplayOptionIndex,
} from './exam-utils'

const questions = [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }]

describe('CBT answer persistence helpers', () => {
  it('creates a complete answer sheet and represents unanswered questions as null', () => {
    expect(buildAnswerSheet(questions, { q1: 2, q2: null })).toEqual([
      { question_id: 'q1', selected_option: 2 },
      { question_id: 'q2', selected_option: null },
      { question_id: 'q3', selected_option: null },
    ])
  })

  it('autosaves explicitly cleared answers but excludes untouched questions', () => {
    expect(getSaveableAnswers(questions, { q1: 1, q2: null })).toEqual([
      { question_id: 'q1', selected_option: 1 },
      { question_id: 'q2', selected_option: null },
    ])
  })

  it('counts only selected options as answered', () => {
    expect(countAnsweredAnswers({ q1: 0, q2: null, q3: 3, q4: undefined })).toBe(2)
  })

  it('restores the remaining time from the original start timestamp', () => {
    const now = Date.parse('2026-12-20T12:05:30.000Z')
    expect(getRemainingSeconds('2026-12-20T12:00:00.000Z', 30, now)).toBe(1470)
  })

  it('never returns negative time and fails closed for invalid timestamps', () => {
    expect(getRemainingSeconds('2026-12-20T11:00:00.000Z', 30, Date.parse('2026-12-20T12:00:00.000Z'))).toBe(0)
    expect(getRemainingSeconds('not-a-date', 30, Date.now())).toBe(0)
    expect(getRemainingSeconds('2026-12-20T12:00:00.000Z', -5, Date.parse('2026-12-20T12:00:01.000Z'))).toBe(0)
  })

  it('rounds partial elapsed seconds up so resumed exams never gain time', () => {
    const start = Date.parse('2026-12-20T12:00:00.000Z')
    expect(getRemainingSeconds(start, 30, start + 100)).toBe(1799)
    expect(getRemainingSeconds(start, 30, start + 1000)).toBe(1799)
    expect(getRemainingSeconds(start, 30, start - 1000)).toBe(1800)
  })

  it('enforces exact countdown boundaries without granting an extra second', () => {
    const start = Date.parse('2026-12-20T12:00:00.000Z')
    const deadline = start + 30 * 60 * 1000

    expect(getRemainingSeconds(start, 30, deadline - 1)).toBe(0)
    expect(getRemainingSeconds(start, 30, deadline)).toBe(0)
    expect(getRemainingSeconds(start, 30, deadline + 1)).toBe(0)
  })

  it('floors fractional durations to whole seconds consistently', () => {
    const start = Date.parse('2026-12-20T12:00:00.000Z')
    expect(getRemainingSeconds(start, 0.5, start)).toBe(30)
    expect(getRemainingSeconds(start, 0.5, start + 29_001)).toBe(0)
  })

  it('restores a safe question index and clamps stale positions', () => {
    expect(getSafeQuestionIndex(7, 10)).toBe(7)
    expect(getSafeQuestionIndex(99, 10)).toBe(9)
    expect(getSafeQuestionIndex(-4, 10)).toBe(0)
    expect(getSafeQuestionIndex(2.9, 10)).toBe(2)
    expect(getSafeQuestionIndex(Number.NaN, 10)).toBe(0)
    expect(getSafeQuestionIndex(undefined, 10)).toBe(0)
    expect(getSafeQuestionIndex(4, 0)).toBe(0)
    expect(getSafeQuestionIndex(4, -2)).toBe(0)
  })

  it('preserves option zero and the original question order in saved sheets', () => {
    expect(buildAnswerSheet(questions, { q3: 3, q1: 0 })).toEqual([
      { question_id: 'q1', selected_option: 0 },
      { question_id: 'q2', selected_option: null },
      { question_id: 'q3', selected_option: 3 },
    ])
    expect(getSaveableAnswers(questions, { q3: 3, q1: 0 })).toEqual([
      { question_id: 'q1', selected_option: 0 },
      { question_id: 'q3', selected_option: 3 },
    ])
  })

  it('accepts a full answer sheet with unanswered questions', () => {
    expect(isCompleteAnswerSheet(buildAnswerSheet(questions, { q1: 0 }), ['q1', 'q2', 'q3'])).toBe(true)
  })

  it('accepts an empty answer sheet only when the exam has no questions', () => {
    expect(isCompleteAnswerSheet([], [])).toBe(true)
    expect(isCompleteAnswerSheet([], ['q1'])).toBe(false)
  })

  it('rejects missing, duplicate, foreign, and out-of-range answers', () => {
    expect(isCompleteAnswerSheet([{ question_id: 'q1', selected_option: 0 }], ['q1', 'q2'])).toBe(false)
    expect(isCompleteAnswerSheet([
      { question_id: 'q1', selected_option: 0 },
      { question_id: 'q1', selected_option: 1 },
    ], ['q1', 'q2'])).toBe(false)
    expect(isCompleteAnswerSheet([
      { question_id: 'q1', selected_option: 0 },
      { question_id: 'foreign', selected_option: 1 },
    ], ['q1', 'q2'])).toBe(false)
    expect(isCompleteAnswerSheet([
      { question_id: 'q1', selected_option: 4 },
      { question_id: 'q2', selected_option: null },
    ], ['q1', 'q2'])).toBe(false)
    expect(isCompleteAnswerSheet([
      { question_id: 'q1', selected_option: -1 },
      { question_id: 'q2', selected_option: null },
    ], ['q1', 'q2'])).toBe(false)
    expect(isCompleteAnswerSheet([
      { question_id: 'q1', selected_option: 1.5 },
      { question_id: 'q2', selected_option: null },
    ], ['q1', 'q2'])).toBe(false)
    expect(isCompleteAnswerSheet([
      null as any,
      { question_id: 'q2', selected_option: null },
    ], ['q1', 'q2'])).toBe(false)
    expect(isCompleteAnswerSheet([
      { question_id: 'q1', selected_option: null },
      { question_id: 'q2', selected_option: null },
    ], ['q1', 'q1'])).toBe(false)
  })
})


describe('per-attempt question ordering', () => {
  it('shuffles a copy without mutating the published exam order', () => {
    const original = [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }, { id: 'q4' }]
    const values = [0, 0, 0]
    let cursor = 0
    const shuffled = shuffleQuestions(original, () => values[cursor++])

    expect(shuffled.map(question => question.id)).toEqual(['q2', 'q3', 'q4', 'q1'])
    expect(original.map(question => question.id)).toEqual(['q1', 'q2', 'q3', 'q4'])
    expect(new Set(shuffled.map(question => question.id)).size).toBe(original.length)
  })

  it('restores the exact saved order after a refresh', () => {
    const loaded = [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }]
    expect(orderQuestionsByIds(loaded, ['q3', 'q1', 'q2']).map(question => question.id))
      .toEqual(['q3', 'q1', 'q2'])
  })

  it('falls back safely for missing, duplicate, or foreign saved IDs', () => {
    const loaded = [{ id: 'q1' }, { id: 'q2' }]
    expect(orderQuestionsByIds(loaded, null)).toEqual(loaded)
    expect(orderQuestionsByIds(loaded, ['q1'])).toEqual(loaded)
    expect(orderQuestionsByIds(loaded, ['q1', 'q1'])).toEqual(loaded)
    expect(orderQuestionsByIds(loaded, ['q1', 'foreign'])).toEqual(loaded)
  })

  it('keeps independent shuffled orders as independent sequences', () => {
    const original = [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }, { id: 'q4' }]
    const first = shuffleQuestions(original, () => 0)
    const second = shuffleQuestions(original, () => 0.99)
    expect(first.map(question => question.id)).not.toEqual(second.map(question => question.id))
  })
})


describe('per-attempt answer-option ordering', () => {
  const optionOrders = {
    q1: [2, 0, 3, 1],
    q2: [1, 3, 0, 2],
  }

  it('renders options in the saved per-attempt order without mutating source questions', () => {
    const original = [
      { id: 'q1', options: ['A0', 'A1', 'A2', 'A3'] },
      { id: 'q2', options: ['B0', 'B1', 'B2', 'B3'] },
    ]
    const displayed = orderQuestionOptions(original, optionOrders)

    expect(displayed[0].options).toEqual(['A2', 'A0', 'A3', 'A1'])
    expect(displayed[1].options).toEqual(['B1', 'B3', 'B0', 'B2'])
    expect(original[0].options).toEqual(['A0', 'A1', 'A2', 'A3'])
  })

  it('maps canonical answer indexes back to the displayed option positions', () => {
    expect(toDisplayOptionIndex('q1', 2, optionOrders)).toBe(0)
    expect(toDisplayOptionIndex('q1', 0, optionOrders)).toBe(1)
    expect(toDisplayOptionIndex('q1', null, optionOrders)).toBeNull()
    expect(mapCanonicalAnswersToDisplay([
      { question_id: 'q1', selected_option: 2 },
      { question_id: 'q2', selected_option: 0 },
    ], optionOrders)).toEqual({ q1: 0, q2: 2 })
  })

  it('maps both selected and correct answers for review display', () => {
    expect(mapReviewOptionsToDisplay([{
      question_id: 'q1',
      selected_option: 2,
      correct_option: 1,
      is_correct: false,
      explanation: 'Test explanation',
    }], optionOrders)).toEqual([{
      question_id: 'q1',
      selected_option: 0,
      correct_option: 3,
      is_correct: false,
      explanation: 'Test explanation',
    }])
  })

  it('falls back to canonical ordering for missing or malformed maps', () => {
    const questions = [{ id: 'q1', options: ['A', 'B', 'C', 'D'] }]
    expect(orderQuestionOptions(questions, null)).toEqual(questions)
    expect(orderQuestionOptions(questions, { q1: [0, 0, 2, 3] })).toEqual(questions)
    expect(toDisplayOptionIndex('q1', 2, { q1: [0, 0, 2, 3] })).toBe(2)
  })
})

describe('absolute CBT deadline countdown', () => {
  it('uses the absolute deadline after delayed browser timer callbacks', () => {
    const deadline = new Date('2026-12-20T12:10:00.000Z')
    expect(getRemainingSecondsUntil(deadline, new Date('2026-12-20T12:09:58.500Z').getTime())).toBe(2)
    // A suspended tab must report expiry on its first resumed tick.
    expect(getRemainingSecondsUntil(deadline, new Date('2026-12-20T12:13:00.000Z').getTime())).toBe(0)
  })

  it('never returns a negative or non-finite countdown', () => {
    expect(getRemainingSecondsUntil(1000, 2000)).toBe(0)
    expect(getRemainingSecondsUntil('not-a-date', 2000)).toBe(0)
    expect(getRemainingSecondsUntil(5000, Number.NaN)).toBe(0)
  })
})
