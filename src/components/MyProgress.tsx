import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, Award, BookOpen, CalendarDays, CheckCircle2, Clock3, LoaderCircle, Target, TrendingUp, Trophy } from 'lucide-react'

type AnswerRow = {
  selected_option: number | null
  is_correct: boolean | null
  questions: { subject_id: string; subjects: { name: string } | null } | null
}
type AttemptRow = {
  id: string
  exam_title: string
  exam_type: string
  started_at: string
  submitted_at: string | null
  duration_seconds: number
  total_questions: number
  correct_answers: number
  score: number
  status: string
  attempt_answers: AnswerRow[]
}
type SubjectStat = { name: string; attempted: number; correct: number; accuracy: number }
type PracticeResponse = { id: string; selected_option: number; is_correct: boolean; created_at: string; questions: { topic: string | null; subjects: { name: string } | null } | null }

const dateLabel = (value: string) => new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
const dateKey = (value: string) => {
  const date = new Date(value)
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export default function MyProgress({ client }: { client: any }) {
  const [attempts, setAttempts] = useState<AttemptRow[]>([])
  const [practiceResponses, setPracticeResponses] = useState<PracticeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadProgress = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data: userData, error: userError } = await client.auth.getUser()
    if (userError || !userData.user) {
      setAttempts([])
      setError('Sign in to see your personal learning progress.')
      setLoading(false)
      return
    }
    const { data, error: queryError } = await client
      .from('exam_attempts')
      .select('id, exam_title, exam_type, started_at, submitted_at, duration_seconds, total_questions, correct_answers, score, status, attempt_answers(selected_option, is_correct, questions(subject_id, subjects(name)))')
      .eq('user_id', userData.user.id)
      .in('status', ['submitted', 'expired'])
      .order('submitted_at', { ascending: false })
      .limit(100)
    const { data: practiceData, error: practiceError } = await client.from('practice_responses')
      .select('id,selected_option,is_correct,created_at,questions(topic,subjects(name))')
      .eq('user_id', userData.user.id).order('created_at', { ascending: false }).limit(100)
    if (queryError || practiceError) {
      setError('Your progress could not be loaded right now. Please refresh and try again.')
      setAttempts([])
      setPracticeResponses([])
    } else {
      setAttempts((data || []) as AttemptRow[])
      setPracticeResponses((practiceData || []) as PracticeResponse[])
    }
    setLoading(false)
  }, [client])

  useEffect(() => { void loadProgress() }, [loadProgress])

  const stats = useMemo(() => {
    const answered = attempts.flatMap(attempt => attempt.attempt_answers || []).filter(answer => answer.selected_option !== null)
    const correct = answered.filter(answer => answer.is_correct === true).length + practiceResponses.filter(response => response.is_correct).length
    const totalAnswered = answered.length + practiceResponses.length
    const average = attempts.length ? Math.round(attempts.reduce((sum, attempt) => sum + Number(attempt.score || 0), 0) / attempts.length) : 0
    const studyDays = new Set([...attempts.map(attempt => dateKey(attempt.submitted_at || attempt.started_at)), ...practiceResponses.map(response => dateKey(response.created_at))])
    let streak = 0
    const cursor = new Date()
    cursor.setHours(0, 0, 0, 0)
    if (!studyDays.has(dateKey(cursor.toISOString()))) cursor.setDate(cursor.getDate() - 1)
    while (studyDays.has(dateKey(cursor.toISOString()))) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    }
    return { answered: totalAnswered, correct, accuracy: totalAnswered ? Math.round(correct / totalAnswered * 100) : 0, average, streak }
  }, [attempts, practiceResponses])

  const subjects = useMemo(() => {
    const grouped = new Map<string, { attempted: number; correct: number }>()
    attempts.forEach(attempt => (attempt.attempt_answers || []).forEach(answer => {
      if (answer.selected_option === null) return
      const name = answer.questions?.subjects?.name || 'Other'
      const current = grouped.get(name) || { attempted: 0, correct: 0 }
      current.attempted += 1
      if (answer.is_correct) current.correct += 1
      grouped.set(name, current)
    }))
    practiceResponses.forEach(response => {
      const name = response.questions?.subjects?.name || 'Other'
      const current = grouped.get(name) || { attempted: 0, correct: 0 }
      current.attempted += 1
      if (response.is_correct) current.correct += 1
      grouped.set(name, current)
    })
    return [...grouped.entries()].map(([name, value]) => ({
      name, ...value, accuracy: Math.round(value.correct / value.attempted * 100)
    })).sort((a, b) => b.attempted - a.attempted)
  }, [attempts, practiceResponses])

  const recent = attempts.slice(0, 8)
  const scoreBars = attempts.slice(0, 7).reverse()

  if (loading) return <section className="progress-page"><div className="progress-state"><LoaderCircle className="progress-spin" size={27}/><b>Gathering your learning progress…</b></div></section>

  return (
    <section className="progress-page">
      <div className="progress-heading">
        <div><span className="section-kicker">YOUR LEARNING JOURNEY</span><h1>My Progress</h1><p>See how your practice is turning into measurable improvement.</p></div>
        <button className="progress-refresh" onClick={() => void loadProgress()}><Activity size={15}/> Refresh data</button>
      </div>
      {error ? <div className="progress-state"><BookOpen size={28}/><b>{error}</b></div> : <>
        <div className="progress-stat-grid">
          <article><span><BookOpen size={17}/> Questions answered</span><strong>{stats.answered.toLocaleString()}</strong><small>Questions you selected an answer for</small></article>
          <article><span><Trophy size={17}/> Average exam score</span><strong>{stats.average}%</strong><small>Across {attempts.length} completed exams</small></article>
          <article><span><Target size={17}/> Answer accuracy</span><strong>{stats.accuracy}%</strong><small>{stats.correct} correct answers</small></article>
          <article><span><CalendarDays size={17}/> Study streak</span><strong>{stats.streak} <em>days</em></strong><small>Consecutive days with completed exams</small></article>
        </div>

        <div className="progress-main-grid">
          <article className="progress-panel score-panel">
            <div className="progress-panel-head"><div><span className="section-kicker">EXAM RESULTS</span><h3>Recent score trend</h3></div><TrendingUp size={19}/></div>
            {scoreBars.length ? <div className="score-chart" role="img" aria-label="Scores for the most recent completed exams">
              {scoreBars.map(attempt => <div className="score-bar-wrap" key={attempt.id}><div className="score-value">{Math.round(Number(attempt.score || 0))}%</div><div className="score-bar-track"><span style={{height: Math.max(4, Math.min(100, Number(attempt.score || 0))) + '%'}}/></div><small>{attempt.exam_type}</small></div>)}
            </div> : <div className="progress-empty"><Award size={24}/><b>Your score trend will appear here</b><span>Complete an exam to start building your progress history.</span></div>}
          </article>

          <article className="progress-panel subject-panel">
            <div className="progress-panel-head"><div><span className="section-kicker">SUBJECT BREAKDOWN</span><h3>Performance by subject</h3></div><BookOpen size={19}/></div>
            {subjects.length ? <div className="subject-progress-list">{subjects.slice(0, 8).map((subject: SubjectStat) => <div className="subject-progress-item" key={subject.name}><div><b>{subject.name}</b><strong>{subject.accuracy}%</strong></div><div className="subject-progress-track"><span style={{width: subject.accuracy + '%'}}/></div><small>{subject.correct} correct of {subject.attempted} answered</small></div>)}</div> : <div className="progress-empty"><Target size={24}/><b>No subject data yet</b><span>Subject performance appears after you complete questions in an exam.</span></div>}
          </article>
        </div>

        <article className="progress-panel recent-panel">
          <div className="progress-panel-head"><div><span className="section-kicker">UNTIMED PRACTICE</span><h3>Recent practice answers</h3></div><span className="progress-total">{practiceResponses.length} saved</span></div>
          {practiceResponses.length ? <div className="attempt-history">{practiceResponses.slice(0, 10).map(response => <div className="attempt-history-row" key={response.id}><div className="attempt-history-icon">{response.is_correct ? <CheckCircle2 size={17}/> : <BookOpen size={17}/>}</div><div className="attempt-history-title"><b>{response.questions?.topic || response.questions?.subjects?.name || 'Practice question'}</b><span>{dateLabel(response.created_at)} · {response.is_correct ? 'Correct' : 'Incorrect'}</span></div><div className="attempt-history-score">{response.is_correct ? 'Correct' : 'Review'}</div></div>)}</div> : <div className="progress-empty"><BookOpen size={24}/><b>No individual practice answers yet</b><span>Your untimed practice activity will be saved here.</span></div>}
        </article>

        <article className="progress-panel recent-panel">
          <div className="progress-panel-head"><div><span className="section-kicker">YOUR HISTORY</span><h3>Recent examinations</h3></div><span className="progress-total">{attempts.length} completed</span></div>
          {recent.length ? <div className="attempt-history">
            {recent.map(attempt => <div className="attempt-history-row" key={attempt.id}><div className="attempt-history-icon"><CheckCircle2 size={17}/></div><div className="attempt-history-title"><b>{attempt.exam_title}</b><span>{attempt.exam_type} · {dateLabel(attempt.submitted_at || attempt.started_at)}</span></div><div className="attempt-history-count">{attempt.correct_answers}/{attempt.total_questions}<small>correct</small></div><div className="attempt-history-score">{Math.round(Number(attempt.score || 0))}%</div></div>)}
          </div> : <div className="progress-empty"><Clock3 size={24}/><b>No completed examinations yet</b><span>Your completed exam history and scores will be recorded here automatically.</span></div>}
        </article>
      </>}
    </section>
  )
}
