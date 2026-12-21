import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, FileText, Flag, Folder, FolderOpen, GraduationCap, ListChecks, ShieldCheck, Bookmark, BookmarkCheck, Search, X, XCircle } from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { buildAnswerSheet, countAnsweredAnswers, getRemainingSeconds, getSaveableAnswers, getSafeQuestionIndex, getRemainingSecondsUntil, isCompleteAnswerSheet, mapCanonicalAnswersToDisplay, mapReviewOptionsToDisplay, orderQuestionOptions, orderQuestionsByIds, type QuestionOptionOrder } from '../lib/exam-utils'

type Exam = { id: string; title: string; exam_type: string; description: string | null; duration_minutes: number; total_questions: number; instructions: string | null; subject_names?: string[] }
type Question = { id: string; question_text: string; options: string[]; topic: string | null; difficulty: string; question_image_url?: string | null; source_year?: number | null; subject_id?: string }
type PracticeSubject = { id: string; name: string; questionCount: number }
type Props = { client: SupabaseClient; initialPractice?: boolean; initialQuestionId?: string | null; onClearQuestion?: () => void; onMessage: (message: string) => void }
type Review = { question_id: string; selected_option: number | null; correct_option: number; is_correct: boolean; explanation: string | null }

const examColors: Record<string,string> = { JAMB: 'jamb', WAEC: 'waec', NECO: 'neco', POST_UTME: 'postutme' }
const labels = ['A', 'B', 'C', 'D']
const resultRecoveryStorageKey = 'tutorgem.pending-result-attempt'
const rememberPendingResult = (attemptId: string) => {
  try { window.sessionStorage.setItem(resultRecoveryStorageKey, attemptId) } catch { /* session storage may be unavailable */ }
}
const getPendingResult = () => {
  try { return window.sessionStorage.getItem(resultRecoveryStorageKey) } catch { return null }
}
const clearPendingResult = () => {
  try { window.sessionStorage.removeItem(resultRecoveryStorageKey) } catch { /* session storage may be unavailable */ }
}
const formatTime = (seconds: number) => `${Math.floor(seconds / 3600).toString().padStart(2,'0')}:${Math.floor((seconds % 3600) / 60).toString().padStart(2,'0')}:${(seconds % 60).toString().padStart(2,'0')}`

export default function ExamExperience({ client, initialPractice = false, initialQuestionId = null, onClearQuestion, onMessage }: Props) {
  const [exams, setExams] = useState<Exam[]>([])
  const [allSubjectNames, setAllSubjectNames] = useState<string[]>([])
  const [filter, setFilter] = useState('ALL')
  const [openSubjectFolder, setOpenSubjectFolder] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [activeExam, setActiveExam] = useState<Exam | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [savedQuestionIds, setSavedQuestionIds] = useState<Set<string>>(new Set())
  const [bookmarkBusy, setBookmarkBusy] = useState(false)
  const [optionOrders, setOptionOrders] = useState<QuestionOptionOrder>({})
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [answers, setAnswers] = useState<Record<string, number | null>>({})
  const [current, setCurrent] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [checkingAttempt, setCheckingAttempt] = useState(true)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [result, setResult] = useState<{score:number;correct_answers:number;total_questions:number}|null>(null)
  const [review, setReview] = useState<Review[]>([])
  const [showReview, setShowReview] = useState(false)
  const [instructionsOpen, setInstructionsOpen] = useState<Exam | null>(null)
  const [targetedQuestion, setTargetedQuestion] = useState<Question | null>(null)
  const [targetedQuestionLoading, setTargetedQuestionLoading] = useState(false)
  const [practiceSelectedOption, setPracticeSelectedOption] = useState<number | null>(null)
  const [practiceFeedback, setPracticeFeedback] = useState<{is_correct:boolean;correct_option:number;explanation:string|null}|null>(null)
  const [practiceSubmitting, setPracticeSubmitting] = useState(false)
  const [seenPracticeQuestionIds, setSeenPracticeQuestionIds] = useState<Set<string>>(new Set())
  const [practiceSubjects, setPracticeSubjects] = useState<PracticeSubject[]>([])
  const [practiceSubjectId, setPracticeSubjectId] = useState('')
  const [practiceQuestionCount, setPracticeQuestionCount] = useState(10)
  const [practiceSession, setPracticeSession] = useState<Question[]>([])
  const [practiceSessionIndex, setPracticeSessionIndex] = useState(0)
  const [practiceSessionCorrect, setPracticeSessionCorrect] = useState(0)
  const [practiceSessionAnswered, setPracticeSessionAnswered] = useState(0)
  const [practiceSessionComplete, setPracticeSessionComplete] = useState(false)
  const submitRef = useRef<() => void>(() => {})
  const submitLockRef = useRef(false)
  const deadlineRef = useRef<number | null>(null)
  const saveTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const savePromiseRef = useRef<Promise<void> | null>(null)
  const saveSequenceRef = useRef(0)
  const skipNextAutosaveRef = useRef(false)

  async function loadExams() {
    setLoading(true)
    const [{ data, error }, { data: activeSubjects, error: subjectsError }] = await Promise.all([
      client.from('exams').select('id,title,exam_type,description,duration_minutes,total_questions,instructions').eq('is_published', true).order('created_at', { ascending: false }),
      client.from('subjects').select('name').eq('is_active', true).order('name')
    ])
    if (error) { onMessage(error.message); setExams([]); setLoading(false); return }
    if (subjectsError) onMessage('The full subject list could not be loaded. Please refresh.')
    setAllSubjectNames((activeSubjects || []).map((subject: { name: string }) => subject.name))
    const examIds = (data || []).map((exam: { id: string }) => exam.id)
    const subjectByExam = new Map<string, Set<string>>()
    if (examIds.length) {
      const { data: links, error: linksError } = await client.from('exam_questions').select('exam_id,questions(subject_id,subjects(name))').in('exam_id', examIds)
      if (linksError) onMessage('Some subject folders could not be loaded. Please refresh.')
      for (const link of links || []) {
        const question = Array.isArray(link.questions) ? link.questions[0] : link.questions
        const subject = question?.subjects
        const subjectRow = Array.isArray(subject) ? subject[0] : subject
        if (subjectRow?.name) {
          const names = subjectByExam.get(link.exam_id) || new Set<string>()
          names.add(subjectRow.name)
          subjectByExam.set(link.exam_id, names)
        }
      }
    }
    setExams((data || []).map((exam: Exam) => ({ ...exam, subject_names: [...(subjectByExam.get(exam.id) || [])].sort((a, b) => a.localeCompare(b)) })).filter((exam: Exam) => (exam.subject_names || []).length > 0) as Exam[])
    setLoading(false)
  }
  useEffect(() => { void loadExams() }, [])

  useEffect(() => {
    if (!initialPractice) return
    let cancelled = false
    async function loadPracticeSubjects() {
      const { data: subjects, error: subjectError } = await client.from('subjects').select('id,name').eq('is_active', true).order('name')
      if (cancelled) return
      if (subjectError) { onMessage('Could not load practice subjects. Please refresh and try again.'); return }
      const countResults = await Promise.all((subjects || []).map(async (subject: {id:string;name:string}) => {
        const { count, error } = await client.from('questions').select('id', { count: 'exact', head: true })
          .eq('subject_id', subject.id).eq('is_published', true)
        return { id: subject.id, count: count ?? 0, error }
      }))
      if (cancelled) return
      if (countResults.some(row => row.error)) { onMessage('Could not load exact published question counts. Please refresh and try again.'); return }
      const available = (subjects || []).map((subject: {id:string;name:string}) => ({
        ...subject, questionCount: countResults.find(count => count.id === subject.id)?.count ?? 0
      })).filter((subject: PracticeSubject) => subject.questionCount > 0)
      setPracticeSubjects(available)
      if (available.length) setPracticeSubjectId(current => current || available[0].id)
    }
    void loadPracticeSubjects()
    return () => { cancelled = true }
  }, [client, initialPractice, onMessage])

  useEffect(() => {
    let cancelled = false
    async function loadTargetedQuestion() {
      if (!initialQuestionId) { setTargetedQuestion(null); setTargetedQuestionLoading(false); return }
      setTargetedQuestion(null)
      setPracticeSession([])
      setPracticeSessionComplete(false)
      setTargetedQuestionLoading(true)
      const { data, error } = await client.from('questions')
        .select('id,question_text,options,topic,difficulty,question_image_url,source_year,subject_id')
        .eq('id', initialQuestionId)
        .eq('is_published', true)
        .maybeSingle()
      if (cancelled) return
      if (error || !data) {
        onMessage('That question is no longer available. Search again for another published question.')
        onClearQuestion?.()
      } else {
        setTargetedQuestion(data as Question)
        setPracticeSelectedOption(null)
        setPracticeFeedback(null)
        setSeenPracticeQuestionIds(new Set([data.id]))
      }
      setTargetedQuestionLoading(false)
    }
    void loadTargetedQuestion()
    return () => { cancelled = true }
  }, [client, initialQuestionId, onClearQuestion, onMessage])

  useEffect(() => {
    let cancelled = false
    async function loadBookmarks() {
      if (!questions.length) { setSavedQuestionIds(new Set()); return }
      const { data: userData } = await client.auth.getUser()
      if (!userData.user) { setSavedQuestionIds(new Set()); return }
      const { data, error } = await client.from('bookmarks').select('question_id').eq('user_id', userData.user.id).in('question_id', questions.map(question => question.id))
      if (!cancelled && !error) setSavedQuestionIds(new Set((data || []).map((row: { question_id: string }) => row.question_id)))
    }
    void loadBookmarks()
    return () => { cancelled = true }
  }, [client, questions])

  async function toggleCurrentBookmark() {
    const question = questions[current]
    if (!question || bookmarkBusy) return
    setBookmarkBusy(true)
    const { data: userData } = await client.auth.getUser()
    if (!userData.user) { onMessage('Sign in to save questions to your personal library.'); setBookmarkBusy(false); return }
    if (savedQuestionIds.has(question.id)) {
      const { error } = await client.from('bookmarks').delete().eq('user_id', userData.user.id).eq('question_id', question.id)
      if (error) onMessage('Could not remove this saved question.')
      else { setSavedQuestionIds(previous => { const next = new Set(previous); next.delete(question.id); return next }); onMessage('Question removed from your saved list.') }
    } else {
      const { error } = await client.from('bookmarks').insert({ user_id: userData.user.id, question_id: question.id })
      if (error) onMessage(error.code === '23505' ? 'This question is already saved.' : 'Could not save this question.')
      else { setSavedQuestionIds(previous => new Set(previous).add(question.id)); onMessage('Question saved to your library.') }
    }
    setBookmarkBusy(false)
  }


  async function startQuickPractice() {
    if (!practiceSubjectId) { onMessage('Choose a subject before starting practice.'); return }
    setTargetedQuestionLoading(true)
    setPracticeFeedback(null)
    setPracticeSelectedOption(null)
    setPracticeSessionComplete(false)
    let query = client.from('questions')
      .select('id,question_text,options,topic,difficulty,question_image_url,source_year,subject_id')
      .eq('subject_id', practiceSubjectId).eq('is_published', true)
    const { data, error } = await query.limit(500)
    if (error || !data?.length) {
      onMessage(error ? 'Could not load questions for this practice session.' : 'No published questions are currently available for this subject.')
      setTargetedQuestionLoading(false)
      return
    }
    const shuffled = [...data]
    for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]] }
    const session = shuffled.slice(0, Math.min(practiceQuestionCount, shuffled.length)) as Question[]
    setPracticeSession(session)
    setPracticeSessionIndex(0)
    setPracticeSessionCorrect(0)
    setPracticeSessionAnswered(0)
    setTargetedQuestion(session[0])
    setSeenPracticeQuestionIds(new Set(session.map(question => question.id)))
    setPracticeSelectedOption(null)
    setPracticeFeedback(null)
    if (session.length < practiceQuestionCount) onMessage(`Only ${session.length} matching questions are currently available; starting with those.`)
    setTargetedQuestionLoading(false)
  }

  async function submitPracticeAnswer() {
    if (!targetedQuestion || practiceSelectedOption === null || practiceSubmitting || practiceFeedback) return
    setPracticeSubmitting(true)
    const { data, error } = await client.functions.invoke('submit-practice-answer', {
      body: { question_id: targetedQuestion.id, selected_option: practiceSelectedOption, request_id: crypto.randomUUID() }
    })
    if (error || data?.error || !data?.result) {
      onMessage(data?.error || error?.message || 'Your answer could not be checked. Please try again.')
    } else {
      setPracticeFeedback(data.result)
      if (practiceSession.length) {
        setPracticeSessionAnswered(value => value + 1)
        if (data.result.is_correct) setPracticeSessionCorrect(value => value + 1)
      }
    }
    setPracticeSubmitting(false)
  }

  async function loadNextPracticeQuestion() {
    if (!targetedQuestion || targetedQuestionLoading) return
    if (practiceSession.length) {
      const nextIndex = practiceSessionIndex + 1
      if (nextIndex >= practiceSession.length) {
        setTargetedQuestion(null)
        setPracticeSessionComplete(true)
        return
      }
      setPracticeSessionIndex(nextIndex)
      setTargetedQuestion(practiceSession[nextIndex])
      setPracticeSelectedOption(null)
      setPracticeFeedback(null)
      return
    }
    setTargetedQuestionLoading(true)
    const { data: ids, error } = await client.from('questions').select('id')
      .eq('subject_id', targetedQuestion.subject_id).eq('is_published', true)
      .limit(500)
    const candidates = (ids || []).filter((row: {id:string}) => !seenPracticeQuestionIds.has(row.id))
    if (error || !candidates.length) {
      onMessage(error ? 'Could not load the next question.' : 'You have reached the end of this practice set. Start a fresh quick practice to continue.')
      setTargetedQuestionLoading(false)
      return
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)]
    const { data, error: questionError } = await client.from('questions')
      .select('id,question_text,options,topic,difficulty,question_image_url,source_year,subject_id')
      .eq('id', chosen.id).eq('is_published', true).maybeSingle()
    if (questionError || !data) onMessage('Could not load the next question. Please try again.')
    else {
      setTargetedQuestion(data as Question)
      setSeenPracticeQuestionIds(previous => new Set(previous).add(data.id))
      setPracticeSelectedOption(null)
      setPracticeFeedback(null)
    }
    setTargetedQuestionLoading(false)
  }

  async function restoreLatestAttempt() {
    try {
    const { data: userData } = await client.auth.getUser()
    if (!userData.user) return
    const { data: attempt, error } = await client.from('exam_attempts')
      .select('id,exam_id,started_at,total_questions,exam_title,exam_type,current_question_index,question_order,question_option_order')
      .eq('user_id', userData.user.id).eq('status', 'in_progress')
      .order('started_at', { ascending: false }).limit(1).maybeSingle()
    if (error) { onMessage('Could not check for an unfinished examination.'); return }
    if (!attempt?.exam_id) {
      // Recover a just-finalized result if the browser refreshed after the
      // server committed grading but before the result screen appeared.
      const pendingResultAttemptId = getPendingResult()
      if (!pendingResultAttemptId) return
      const { data: completed, error: completedError } = await client.from('exam_attempts')
        .select('id,exam_id,total_questions,duration_seconds,question_order,question_option_order')
        .eq('id', pendingResultAttemptId)
        .eq('user_id', userData.user.id)
        .in('status', ['submitted', 'expired'])
        .maybeSingle()
      if (completedError) return
      if (!completed?.exam_id) { clearPendingResult(); return }

      const [{ data: completedExam, error: completedExamError }, { data: completedLinks, error: completedLinksError }] = await Promise.all([
        client.from('exams').select('id,title,exam_type,description,duration_minutes,total_questions,instructions').eq('id', completed.exam_id).maybeSingle(),
        client.from('exam_questions').select('position, questions(id,question_text,options,topic,difficulty,question_image_url,source_year)').eq('exam_id', completed.exam_id).order('position', { ascending: true }),
      ])
      if (completedExamError || completedLinksError || !completedExam) return
      const completedOptionOrders = (completed.question_option_order || {}) as QuestionOptionOrder
      const completedQuestions = orderQuestionOptions(
        orderQuestionsByIds((completedLinks || []).map((row: any) => row.questions).filter(Boolean) as Question[], completed.question_order),
        completedOptionOrders,
      )
      if (!completedQuestions.length || completedQuestions.length !== completed.total_questions) return

      const { data: restoredResult, error: resultError } = await client.functions.invoke('grade-exam-attempt', {
        body: { attempt_id: completed.id, answers: [] }
      })
      if (resultError || restoredResult?.error || !restoredResult?.result) return

      const restoredAnswers = mapCanonicalAnswersToDisplay(restoredResult.review || [], completedOptionOrders)
      setOptionOrders(completedOptionOrders)
      setQuestions(completedQuestions)
      setActiveExam(completedExam as Exam)
      setAttemptId(completed.id)
      setAnswers(restoredAnswers)
      setCurrent(0)
      setSecondsLeft(Math.max(0, completedExam.duration_minutes * 60 - (completed.duration_seconds || 0)))
      setResult(restoredResult.result)
      setReview(mapReviewOptionsToDisplay(restoredResult.review || [], completedOptionOrders))
      setShowReview(false)
      setSaveState('saved')
      onMessage('Your latest examination result has been restored.')
      return
    }

    const [{ data: exam, error: examError }, { data: links, error: linksError }, { data: savedRows, error: answersError }] = await Promise.all([
      client.from('exams').select('id,title,exam_type,description,duration_minutes,total_questions,instructions').eq('id', attempt.exam_id).maybeSingle(),
      client.from('exam_questions').select('position, questions(id,question_text,options,topic,difficulty,question_image_url,source_year)').eq('exam_id', attempt.exam_id).order('position', { ascending: true }),
      client.from('attempt_answers').select('question_id,selected_option').eq('attempt_id', attempt.id),
    ])
    if (examError || linksError || answersError || !exam) {
      onMessage('Your unfinished examination could not be restored. Please contact support if this continues.')
      return
    }
    const loaded = orderQuestionOptions(
      orderQuestionsByIds((links || []).map((row: any) => row.questions).filter(Boolean) as Question[], attempt.question_order),
      (attempt.question_option_order || {}) as QuestionOptionOrder,
    )
    if (!loaded.length || loaded.length !== attempt.total_questions) {
      onMessage('This unfinished examination is missing questions and cannot be resumed safely.')
      return
    }
    const restored = mapCanonicalAnswersToDisplay(savedRows || [], (attempt.question_option_order || {}) as QuestionOptionOrder)
    const remaining = getRemainingSeconds(attempt.started_at, exam.duration_minutes)
    deadlineRef.current = new Date(attempt.started_at).getTime() + Math.max(0, Math.floor(exam.duration_minutes * 60)) * 1000

    skipNextAutosaveRef.current = true
    setOptionOrders((attempt.question_option_order || {}) as QuestionOptionOrder)
    setQuestions(loaded)
    setActiveExam(exam as Exam)
    setAttemptId(attempt.id)
    setAnswers(restored)
    setCurrent(getSafeQuestionIndex(attempt.current_question_index, loaded.length))
    setSecondsLeft(remaining)
    setResult(null); setReview([]); setShowReview(false)
    setSaveState(Object.keys(restored).length ? 'saved' : 'idle')
    onMessage('Your unfinished examination has been restored. You can continue where you left off.')

    // If the restored attempt is already past its deadline, the absolute
    // countdown effect submits it through the same locked submit path as a
    // normal timer expiry. Avoid a second independent grading request here.
    } finally {
      setCheckingAttempt(false)
    }
  }

  useEffect(() => { void restoreLatestAttempt() }, [])

  async function beginExam(exam: Exam) {
    if (checkingAttempt) { onMessage('Please wait while TutorGem checks for an unfinished examination.'); return }
    setInstructionsOpen(null)
    clearPendingResult()
    const { data: userData } = await client.auth.getUser()
    if (!userData.user) { onMessage('Please sign in before starting an examination.'); return }
    setSubmitting(true)
    const { data: links, error: questionError } = await client.from('exam_questions').select('position, questions(id,question_text,options,topic,difficulty,question_image_url,source_year)').eq('exam_id', exam.id).order('position', { ascending: true })
    if (questionError) { onMessage(questionError.message); setSubmitting(false); return }
    const loaded = (links || []).map((row: any) => row.questions).filter(Boolean) as Question[]
    if (!loaded.length) { onMessage('This exam does not have any available questions yet.'); setSubmitting(false); return }
    const { data: attempt, error: attemptError } = await client.from('exam_attempts').insert({
      user_id: userData.user.id, exam_id: exam.id, exam_title: exam.title, exam_type: exam.exam_type,
      total_questions: loaded.length, status: 'in_progress', score: 0, correct_answers: 0
    }).select('id,started_at,question_order,question_option_order').single()
    if (attemptError || !attempt) {
      setSubmitting(false)
      if (attemptError?.code === '23505') {
        setCheckingAttempt(true)
        await restoreLatestAttempt()
        onMessage('You already have an unfinished examination. We have restored it for you.')
        return
      }
      onMessage(attemptError?.message || 'Could not start this examination.')
      return
    }
    submitLockRef.current = false
    const newOptionOrders = (attempt.question_option_order || {}) as QuestionOptionOrder
    const attemptQuestions = orderQuestionOptions(orderQuestionsByIds(loaded, attempt.question_order), newOptionOrders)
    setOptionOrders(newOptionOrders)
    setQuestions(attemptQuestions)
    setActiveExam(exam)
    setAttemptId(attempt.id)
    setAnswers({})
    setCurrent(0)
    // Anchor the countdown to the database-created attempt timestamp so
    // request/response latency cannot grant extra examination time.
    deadlineRef.current = new Date(attempt.started_at).getTime() + Math.max(0, Math.floor(exam.duration_minutes * 60)) * 1000
    setSecondsLeft(getRemainingSeconds(attempt.started_at, exam.duration_minutes))
    setSaveState('idle')
    setResult(null); setReview([]); setShowReview(false)
    setSubmitting(false)
  }

  async function submitExam() {
    if (!activeExam || !attemptId || submitLockRef.current || submitting || result) return
    submitLockRef.current = true
    setSubmitting(true)
    try {
      // Cancel the debounce and flush the latest local snapshot before grading.
      // This matters most at timer expiry: late finalization intentionally ignores
      // client answers and grades only what the server persisted before the deadline.
      if (saveTimerRef.current) { window.clearTimeout(saveTimerRef.current); saveTimerRef.current = null }
      const saveSequence = ++saveSequenceRef.current
      const pendingAnswers = getSaveableAnswers(questions, answers)
      let progressFlushed = true
      const previousSave = savePromiseRef.current
      if (previousSave) await previousSave.catch(() => {})
      for (let retry = 0; retry < 3; retry++) {
        try {
          const { data: saveData, error: saveError } = await client.functions.invoke('save-exam-progress', {
            body: { attempt_id: attemptId, answers: pendingAnswers, current_question_index: current }
          })
          if (!saveError && !saveData?.error) {
            progressFlushed = true
            if (saveSequence === saveSequenceRef.current) setSaveState('saved')
            break
          }
          progressFlushed = false
          if (retry === 2) {
            const message = saveData?.error || saveError?.message || 'The latest answer changes could not be confirmed as saved.'
            if (saveSequence === saveSequenceRef.current) setSaveState('error')
            onMessage(message)
          }
        } catch (saveError) {
          progressFlushed = false
          if (retry === 2) {
            if (saveSequence === saveSequenceRef.current) setSaveState('error')
            onMessage(saveError instanceof Error ? saveError.message : 'The latest answer changes could not be confirmed as saved.')
          }
        }
        if (retry < 2) await new Promise(resolve => window.setTimeout(resolve, 350 * (retry + 1)))
      }

      const answerSheet = buildAnswerSheet(questions, answers)
      if (!isCompleteAnswerSheet(answerSheet, questions.map(question => question.id))) {
        onMessage('The answer sheet could not be validated. Your saved progress remains available.')
        submitLockRef.current = false
        setSubmitting(false)
        return
      }
      rememberPendingResult(attemptId)
      const { data, error } = await client.functions.invoke('grade-exam-attempt', { body: { attempt_id: attemptId, answers: answerSheet } })
      if (error || data?.error || !data?.result) {
        onMessage(data?.error || error?.message || 'Could not grade this attempt. Your saved progress remains available.')
        submitLockRef.current = false
        setSubmitting(false)
        return
      }
      setResult(data.result)
      setReview(mapReviewOptionsToDisplay(data.review || [], optionOrders))
      setConfirmSubmit(false)
      setSaveState(progressFlushed ? 'saved' : 'error')
      if (!progressFlushed && data.result.expired) {
        onMessage('The connection prevented the latest changes from being saved. The server graded your last successfully saved answers.')
      } else if (!progressFlushed) {
        onMessage('Autosave could not be confirmed, but your submitted answer sheet was sent for grading.')
      }
      setSubmitting(false)
    } catch (error) {
      onMessage(error instanceof Error ? error.message : 'Could not submit this examination. Your saved progress remains available.')
      submitLockRef.current = false
      setSubmitting(false)
    }
  }
  submitRef.current = () => { void submitExam() }

  useEffect(() => {
    if (!activeExam || !attemptId || result) return
    if (skipNextAutosaveRef.current) { skipNextAutosaveRef.current = false; return }
    const pending = getSaveableAnswers(questions, answers)
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
    const sequence = ++saveSequenceRef.current
    setSaveState('saving')
    saveTimerRef.current = window.setTimeout(() => {
      const previousSave = savePromiseRef.current
      const task = (async () => {
        if (previousSave) await previousSave.catch(() => {})
        let lastError: string | null = null
        try {
          for (let retry = 0; retry < 3; retry++) {
            try {
              const { data, error } = await client.functions.invoke('save-exam-progress', {
                body: { attempt_id: attemptId, answers: pending, current_question_index: current }
              })
              if (!error && !data?.error) {
                if (sequence === saveSequenceRef.current) setSaveState('saved')
                return
              }
              lastError = data?.error || error?.message || 'Answer autosave failed.'
            } catch (error) {
              lastError = error instanceof Error ? error.message : 'The connection interrupted answer autosave.'
            }
            if (retry < 2) await new Promise(resolve => window.setTimeout(resolve, 350 * (retry + 1)))
          }
        } catch (error) {
          lastError = error instanceof Error ? error.message : 'Answer autosave failed unexpectedly.'
        }
        if (sequence === saveSequenceRef.current) {
          setSaveState('error')
          onMessage(lastError || 'Answer autosave failed. Please check your connection.')
        }
      })()
      savePromiseRef.current = task
    }, 700)
    return () => {
      if (saveTimerRef.current) { window.clearTimeout(saveTimerRef.current); saveTimerRef.current = null }
    }
  }, [answers, activeExam, attemptId, questions, result, current])

  useEffect(() => {
    if (!activeExam || !attemptId || result || deadlineRef.current === null) return
    // Recalculate from the absolute deadline on every tick. A decrementing
    // interval can drift when a browser tab is backgrounded or suspended.
    const updateCountdown = () => {
      const remaining = getRemainingSecondsUntil(deadlineRef.current as number)
      setSecondsLeft(remaining)
      if (remaining <= 0) {
        window.clearInterval(timer)
        submitRef.current()
      }
    }
    const timer = window.setInterval(updateCountdown, 1000)
    updateCountdown()
    return () => window.clearInterval(timer)
  }, [activeExam, attemptId, result])

  function leaveExam() {
    submitLockRef.current = false
    deadlineRef.current = null
    clearPendingResult()
    if (saveTimerRef.current) { window.clearTimeout(saveTimerRef.current); saveTimerRef.current = null }
    setActiveExam(null); setQuestions([]); setOptionOrders({}); setAttemptId(null); setResult(null); setReview([]); setShowReview(false); setConfirmSubmit(false)
    void loadExams()
  }

  if (result && activeExam) return <section className="cbt-wrap">
    <div className="cbt-result"><div className="result-medal"><GraduationCap size={31}/></div><span className="section-kicker">EXAMINATION COMPLETED</span><h2>Well done. You've finished!</h2><p>{activeExam.title}</p><div className="result-score"><strong>{result.score}%</strong><span>YOUR SCORE</span></div><div className="result-metrics"><div><b>{result.correct_answers}/{result.total_questions}</b><span>Correct answers</span></div><div><b>{result.total_questions-result.correct_answers}</b><span>Incorrect answers</span></div><div><b>{formatTime(activeExam.duration_minutes*60-secondsLeft)}</b><span>Time used</span></div></div><div className="result-actions"><button className="hero-cta" onClick={() => setShowReview(value => !value)}>{showReview ? 'Hide answer review' : 'Review answers'} <ListChecks size={16}/></button><button className="cbt-secondary" onClick={leaveExam}>Back to examinations <ArrowLeft size={16}/></button></div></div>
    {showReview && <div className="review-list"><h3>Answer review</h3>{questions.map((q,index) => { const item=review.find(r=>r.question_id===q.id); return <article className="review-card" key={q.id}><div className="review-q-head"><b>Question {index+1}</b>{item?.is_correct ? <span className="review-correct"><CheckCircle2 size={14}/> Correct</span> : <span className="review-wrong"><XCircle size={14}/> Incorrect</span>}</div><p>{q.question_text}</p><div className="review-options">{q.options.map((option,i)=><div className={i===item?.correct_option?'review-option correct':i===item?.selected_option?'review-option wrong':'review-option'} key={i}><b>{labels[i]}</b><span>{option}</span>{i===item?.correct_option&&<CheckCircle2 size={14}/>}</div>)}</div>{item?.explanation&&<div className="explanation"><b>Explanation</b><p>{item.explanation}</p></div>}</article>})}</div>}
  </section>

  if (activeExam) {
    const q = questions[current]
    const answered = countAnsweredAnswers(answers)
    return <section className="cbt-wrap">
      <div className="cbt-topline"><button className="cbt-back" onClick={()=>setConfirmSubmit(true)}><ArrowLeft size={16}/> Exit exam</button><div className="cbt-exam-title"><b>{activeExam.title}</b><span>{activeExam.exam_type} · Practice examination</span><small className={`cbt-save-status ${saveState}`}>{saveState === "saving" ? "Saving answers…" : saveState === "saved" ? "Answers saved" : saveState === "error" ? "Save failed — check connection" : "Autosave enabled"}</small></div><div className={secondsLeft < 300 ? 'cbt-timer urgent':'cbt-timer'}><Clock3 size={16}/>{formatTime(secondsLeft)}</div></div>
      <div className="cbt-progress"><span style={{width:`${((current+1)/questions.length)*100}%`}}/></div>
      <div className="cbt-layout"><div className="cbt-question-panel"><div className="cbt-question-meta"><span>QUESTION {current+1} OF {questions.length}</span><button className={savedQuestionIds.has(q.id) ? 'cbt-bookmark saved' : 'cbt-bookmark'} onClick={() => void toggleCurrentBookmark()} disabled={bookmarkBusy} aria-pressed={savedQuestionIds.has(q.id)}>{savedQuestionIds.has(q.id) ? <BookmarkCheck size={15}/> : <Bookmark size={15}/>} {savedQuestionIds.has(q.id) ? 'Saved' : 'Save question'}</button></div><h2>{q.question_text}</h2>{q.question_image_url&&<img className="cbt-question-image" src={q.question_image_url} alt="Question illustration"/>}<div className="cbt-options">{(q.options || []).map((option,index)=><button key={index} className={answers[q.id]===index?'cbt-option chosen':'cbt-option'} onClick={()=>setAnswers(old=>({...old,[q.id]:index}))}><span className="option-letter">{labels[index]}</span><span>{option}</span>{answers[q.id]===index&&<CheckCircle2 size={17}/>}</button>)}</div><div className="cbt-controls"><button className="cbt-secondary" disabled={current===0} onClick={()=>setCurrent(v=>v-1)}><ArrowLeft size={15}/> Previous</button><button className="hero-cta" onClick={()=>current===questions.length-1?setConfirmSubmit(true):setCurrent(v=>v+1)}>{current===questions.length-1?'Review & submit':'Next question'} <ArrowRight size={15}/></button></div></div><aside className="cbt-side"><div className="cbt-side-card"><h3>Question navigator</h3><p>Choose a number to jump to a question.</p><div className="question-numbers">{questions.map((item,i)=><button key={item.id} className={`question-number ${current===i?'current':''} ${answers[item.id]!==undefined&&answers[item.id]!==null?'answered':''}`} onClick={()=>setCurrent(i)}>{i+1}</button>)}</div><div className="navigator-legend"><span><i className="legend-current"/>Current</span><span><i className="legend-answered"/>Answered</span><span><i className="legend-empty"/>Unanswered</span></div><div className="navigator-count">{answered} of {questions.length} answered</div><button className="cbt-submit" onClick={()=>setConfirmSubmit(true)}><Flag size={15}/> Submit examination</button></div><div className="cbt-integrity"><ShieldCheck size={16}/><span>Your answers are marked securely when you submit.</span></div></aside></div>
      {confirmSubmit&&<div className="cbt-confirm-backdrop"><div className="cbt-confirm"><button className="cbt-confirm-close" onClick={()=>setConfirmSubmit(false)}><X/></button><h3>{answered===questions.length?'Ready to submit?':'Finish your examination?'}</h3><p>You have answered <b>{answered} of {questions.length}</b> questions. Unanswered questions will be marked incorrect.</p><div className="cbt-confirm-actions"><button className="cbt-secondary" onClick={()=>setConfirmSubmit(false)}>Continue exam</button><button className="hero-cta" disabled={submitting} onClick={()=>void submitExam()}>{submitting?'Submitting…':'Submit now'} <ArrowRight size={15}/></button></div></div></div>}
    </section>
  }

  if (!activeExam && !result && (targetedQuestionLoading || targetedQuestion || practiceSessionComplete)) {
    if (targetedQuestionLoading || checkingAttempt) return <section className="cbt-wrap"><div className="question-preview-loading">Loading the question you selected…</div></section>
    if (practiceSessionComplete) return <section className="cbt-wrap question-preview-wrap"><article className="question-preview-card practice-session-summary"><span className="section-kicker">PRACTICE SESSION COMPLETE</span><h2>Well done. You finished your session!</h2><div className="practice-summary-score"><strong>{practiceSessionCorrect}/{practiceSession.length}</strong><span>correct answers</span></div><p>You answered {practiceSessionAnswered} questions in {practiceSubjects.find(subject => subject.id === practiceSubjectId)?.name || 'your selected subject'}.</p><div className="practice-summary-bar"><span style={{width: `${practiceSession.length ? practiceSessionCorrect / practiceSession.length * 100 : 0}%`}}/></div><p className="practice-summary-percent">{practiceSession.length ? Math.round(practiceSessionCorrect / practiceSession.length * 100) : 0}% session accuracy</p><div className="question-preview-actions"><button className="cbt-secondary" onClick={() => {setPracticeSessionComplete(false);setPracticeSession([]);setTargetedQuestion(null)}}>Back to practice setup</button><button className="hero-cta" onClick={() => void startQuickPractice()}>Practise again <ArrowRight size={15}/></button></div></article></section>
    if (targetedQuestion) return <section className="cbt-wrap question-preview-wrap">
      <div className="question-preview-top"><button className="cbt-back" onClick={() => { setTargetedQuestion(null); setPracticeFeedback(null); onClearQuestion?.() }}><ArrowLeft size={16}/> Back to practice</button><span className="section-kicker">INTERACTIVE PRACTICE · NO TIMER</span>{practiceSession.length > 0 && <span className="practice-session-progress">Question {practiceSessionIndex + 1} of {practiceSession.length}</span>}</div>
      <article className="question-preview-card">
        <div className="question-preview-meta"><span>{targetedQuestion.topic || 'General practice'}</span></div>
        <h2>{targetedQuestion.question_text}</h2>
        {targetedQuestion.question_image_url && <img className="cbt-question-image" src={targetedQuestion.question_image_url} alt="Question illustration"/>}
        <div className="question-preview-options">{(targetedQuestion.options || []).map((option, index) => {
          const isCorrect = practiceFeedback?.correct_option === index
          const isWrongChoice = practiceFeedback && practiceSelectedOption === index && !practiceFeedback.is_correct
          return <button type="button" key={`${targetedQuestion.id}-${index}`} disabled={!!practiceFeedback || practiceSubmitting} onClick={() => setPracticeSelectedOption(index)} className={`question-preview-option ${practiceSelectedOption === index ? 'selected' : ''} ${practiceFeedback && isCorrect ? 'correct' : ''} ${isWrongChoice ? 'incorrect' : ''}`}><b>{labels[index] || String(index + 1)}</b><span>{option}</span>{practiceFeedback && isCorrect && <CheckCircle2 size={17}/ >}{isWrongChoice && <XCircle size={17}/>}</button>
        })}</div>
        {practiceFeedback ? <div className={practiceFeedback.is_correct ? 'practice-feedback correct' : 'practice-feedback incorrect'}><strong>{practiceFeedback.is_correct ? 'Correct! Well done.' : 'Not quite. Keep learning!'}</strong><p>{practiceFeedback.explanation || 'Review the correct option and keep practising.'}</p></div> : <div className="question-preview-note">Choose an answer, then submit to see instant feedback and the explanation.</div>}
        <div className="question-preview-actions">{practiceFeedback ? <button className="hero-cta" onClick={() => void loadNextPracticeQuestion()} disabled={targetedQuestionLoading}> {targetedQuestionLoading ? 'Loading…' : 'Next question'} <ArrowRight size={15}/></button> : <button className="hero-cta" onClick={() => void submitPracticeAnswer()} disabled={practiceSelectedOption === null || practiceSubmitting}>{practiceSubmitting ? 'Checking answer…' : 'Check my answer'} <CheckCircle2 size={15}/></button>}</div>
      </article>
    </section>
  }

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase()
  const visible = exams.filter(exam => (filter === 'ALL' || exam.exam_type === filter) && (!normalizedSearch || [exam.title, exam.description, exam.exam_type, ...(exam.subject_names || [])].some(value => value?.toLocaleLowerCase().includes(normalizedSearch))))
  const folderNames = [...new Set([...allSubjectNames, ...visible.flatMap(exam => exam.subject_names || [])])].filter(name => !normalizedSearch || name.toLocaleLowerCase().includes(normalizedSearch)).sort((a, b) => a.localeCompare(b))
  const categoryCount = (type: string) => type === 'ALL' ? exams.length : exams.filter(exam => exam.exam_type === type).length
  return <section className="exam-library">
    <div className="exam-library-head"><div><span className="section-kicker">{initialPractice?'PRACTICE CENTRE':'EXAMINATION LIBRARY'}</span><h2>{initialPractice?'Choose a practice exam':'Explore examinations'}</h2><p>{initialPractice?'Build speed and confidence with timed CBT practice.':'Select an examination to view available practice papers.'}</p></div><div className="library-count"><FileText size={17}/><b>{exams.length}</b><span>published exams</span></div></div>
    {initialPractice && <article className="quick-practice-card practice-setup-card"><div className="practice-setup-intro"><span className="section-kicker">PERSONALISED PRACTICE</span><h3>Build a focused study session</h3><p>Choose a subject and how many questions to tackle. Each session includes a shuffled mix of questions. Get instant feedback after every answer. No timer and no formal exam attempt.</p></div><div className="practice-setup-controls"><label><span>Subject</span><select value={practiceSubjectId} onChange={event=>setPracticeSubjectId(event.target.value)} disabled={!practiceSubjects.length}><option value="">Choose a subject</option>{practiceSubjects.map(subject=><option key={subject.id} value={subject.id}>{subject.name} · {subject.questionCount} questions</option>)}</select></label><label><span>Questions</span><select value={practiceQuestionCount} onChange={event=>setPracticeQuestionCount(Number(event.target.value))}><option value={5}>5 questions</option><option value={10}>10 questions</option><option value={15}>15 questions</option><option value={20}>20 questions</option><option value={30}>30 questions</option></select></label><button className="hero-cta" onClick={() => void startQuickPractice()} disabled={targetedQuestionLoading || !practiceSubjectId}>{targetedQuestionLoading ? 'Preparing session…' : 'Start practice session'} <ArrowRight size={16}/></button></div></article>}
    <div className="exam-library-tools"><label className="exam-search"><Search size={16}/><input type="search" value={searchQuery} onChange={event=>setSearchQuery(event.target.value)} placeholder="Search exam papers by title or category" aria-label="Search exam papers"/>{searchQuery&&<button type="button" onClick={()=>setSearchQuery('')} aria-label="Clear search"><X size={15}/></button>}</label><span className="exam-results-count">{visible.length} {visible.length===1?'paper':'papers'} found</span></div>
    <div className="exam-filters">{['ALL','JAMB','WAEC','NECO','POST_UTME'].map(type=><button key={type} className={filter===type?'active':''} onClick={()=>setFilter(type)}>{type==='ALL'?'All exams':type.replace('_',' ')} <span>{categoryCount(type)}</span></button>)}</div>
    {checkingAttempt&&!activeExam&&<div className="library-empty">Checking for an unfinished examination…</div>}{loading?<div className="library-empty">Loading examination library…</div>:visible.length?<div className="exam-folder-grid">{folderNames.map(subjectName=>{const subjectExams=visible.filter(exam=>(exam.subject_names || []).includes(subjectName));const expanded=openSubjectFolder===subjectName;return <article className={expanded?'exam-folder-card expanded':'exam-folder-card'} key={subjectName}><button className="exam-folder-heading" onClick={()=>setOpenSubjectFolder(expanded?null:subjectName)} aria-expanded={expanded}><span className="exam-folder-icon">{expanded?<FolderOpen size={23}/>:<Folder size={23}/>}</span><span className="exam-folder-name"><b>{subjectName}</b><small>{subjectExams.length} {subjectExams.length===1?'practice set':'practice sets'} · {subjectExams.reduce((sum,exam)=>sum+exam.total_questions,0)} questions</small></span><span className="exam-folder-chevron">{expanded?'−':'+'}</span></button>{expanded&&(subjectExams.length?<div className="exam-folder-sets">{subjectExams.map(exam=><div className="exam-set-row" key={exam.id}><div className="exam-set-icon"><FileText size={17}/></div><div className="exam-set-copy"><b>{exam.title.replace(/^.*?Practice Set/i,'Practice Set')}</b><small>{exam.exam_type.replace('_',' ')} · {exam.total_questions} questions · {exam.duration_minutes} minutes</small></div><button className="library-start" disabled={checkingAttempt} onClick={()=>setInstructionsOpen(exam)}>{checkingAttempt?'Checking…':'Open set'} <ArrowRight size={14}/></button></div>)}</div>:<div className="exam-folder-sets"><p className="library-empty">No published examination sets for this subject yet. Subject practice remains available in Practice Centre.</p></div>)}</article>})}</div>:<div className="library-empty"><div className="empty-icon"><GraduationCap size={28}/></div><h3>{normalizedSearch || filter !== 'ALL' ? 'No matching exams found' : 'No published exams yet'}</h3><p>{normalizedSearch || filter !== 'ALL' ? 'Try a different search term or choose another examination category.' : 'New practice papers will appear here when they are published by the TutorGem team.'}</p>{(normalizedSearch || filter !== 'ALL')&&<button className="library-reset" onClick={()=>{setSearchQuery('');setFilter('ALL')}}>Clear search and filters</button>}</div>}
    {instructionsOpen&&<div className="cbt-confirm-backdrop"><div className="cbt-confirm exam-instructions"><button className="cbt-confirm-close" onClick={()=>setInstructionsOpen(null)}><X/></button><span className="section-kicker">{instructionsOpen.exam_type} EXAMINATION</span><h3>{instructionsOpen.title}</h3><p>{instructionsOpen.description||'You are about to begin a timed practice examination.'}</p><div className="instruction-metrics"><span><FileText size={15}/>{instructionsOpen.total_questions} questions</span><span><Clock3 size={15}/>{instructionsOpen.duration_minutes} minutes</span></div>{instructionsOpen.instructions&&<div className="instruction-text"><b>Instructions</b><p>{instructionsOpen.instructions}</p></div>}<div className="cbt-confirm-actions"><button className="cbt-secondary" onClick={()=>setInstructionsOpen(null)}>Not now</button><button className="hero-cta" onClick={()=>void beginExam(instructionsOpen)}>Start examination <ArrowRight size={15}/></button></div></div></div>}
  </section>
}