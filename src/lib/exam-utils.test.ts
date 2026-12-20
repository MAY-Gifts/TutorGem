import { describe, expect, it } from 'vitest'
import {
  buildAnswerSheet,
  countAnsweredAnswers,
  getRemainingSeconds,
  getSafeQuestionIndex,
  getSaveableAnswers,
  isCompleteAnswerSheet,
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
