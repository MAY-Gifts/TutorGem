export type ExamAnswer = { question_id: string; selected_option: number | null }

export function buildAnswerSheet(
  questions: Array<{ id: string }>,
  answers: Record<string, number | null | undefined>,
): ExamAnswer[] {
  return questions.map(({ id }) => ({
    question_id: id,
    selected_option: answers[id] ?? null,
  }))
}

export function getSaveableAnswers(
  questions: Array<{ id: string }>,
  answers: Record<string, number | null | undefined>,
): ExamAnswer[] {
  return questions
    .filter(({ id }) => answers[id] !== undefined)
    .map(({ id }) => ({ question_id: id, selected_option: answers[id] ?? null }))
}

export function countAnsweredAnswers(answers: Record<string, number | null | undefined>): number {
  return Object.values(answers).filter(value => value !== null && value !== undefined).length
}

export function getRemainingSeconds(
  startedAt: string | number | Date,
  durationMinutes: number,
  now = Date.now(),
): number {
  const start = startedAt instanceof Date ? startedAt.getTime() : new Date(startedAt).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(now) || !Number.isFinite(durationMinutes)) return 0
  const duration = Math.max(0, Math.floor(durationMinutes * 60))
  // Round elapsed time up so sub-second clock differences never grant extra exam time.
  const elapsed = Math.max(0, Math.ceil((now - start) / 1000))
  return Math.max(0, duration - elapsed)
}

export function isCompleteAnswerSheet(
  answers: ExamAnswer[],
  expectedQuestionIds: string[],
): boolean {
  if (!Array.isArray(answers) || answers.length !== expectedQuestionIds.length) return false
  const expected = new Set(expectedQuestionIds)
  if (expected.size !== expectedQuestionIds.length) return false

  const seen = new Set<string>()
  for (const answer of answers) {
    if (!answer || typeof answer.question_id !== 'string' || !expected.has(answer.question_id)) return false
    if (seen.has(answer.question_id)) return false
    if (!(answer.selected_option === null ||
      (Number.isInteger(answer.selected_option) && answer.selected_option >= 0 && answer.selected_option <= 3))) return false
    seen.add(answer.question_id)
  }
  return seen.size === expected.size
}

export function getSafeQuestionIndex(index: number | null | undefined, questionCount: number): number {
  if (!Number.isFinite(index) || !Number.isFinite(questionCount) || questionCount <= 0) return 0
  return Math.min(Math.max(0, Math.trunc(index as number)), Math.trunc(questionCount) - 1)
}


export function shuffleQuestions<T extends { id: string }>(
  questions: T[],
  random: () => number = Math.random,
): T[] {
  const shuffled = [...questions]
  for (let index = shuffled.length - 1; index > 0; index--) {
    const sample = random()
    const target = Math.min(index, Math.max(0, Math.floor(sample * (index + 1))))
    ;[shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]]
  }
  return shuffled
}

export function orderQuestionsByIds<T extends { id: string }>(
  questions: T[],
  questionOrder: string[] | null | undefined,
): T[] {
  if (!Array.isArray(questionOrder) || questionOrder.length !== questions.length) return questions
  const byId = new Map(questions.map(question => [question.id, question]))
  if (byId.size !== questions.length) return questions
  const ordered = questionOrder.map(id => byId.get(id))
  if (ordered.some(question => !question) || new Set(questionOrder).size !== questions.length) return questions
  return ordered as T[]
}
