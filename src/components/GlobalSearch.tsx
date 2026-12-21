import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, FileQuestion, GraduationCap, LoaderCircle, Search, X } from 'lucide-react'

type Props = { client: any; onClose: () => void; onNavigate: (section: string) => void; onOpenQuestion: (questionId: string) => void }
type QuestionResult = { id: string; question_text: string; topic: string | null; exam_type: string; subjects: { name: string } | { name: string }[] | null }
type SubjectResult = { id: string; name: string; description: string | null }
type ExamResult = { id: string; title: string; exam_type: string; description: string | null }

export default function GlobalSearch({ client, onClose, onNavigate, onOpenQuestion }: Props) {
  const [term, setTerm] = useState('')
  const [questions, setQuestions] = useState<QuestionResult[]>([])
  const [subjects, setSubjects] = useState<SubjectResult[]>([])
  const [exams, setExams] = useState<ExamResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    const value = term.trim()
    if (value.length < 2) {
      setQuestions([])
      setSubjects([])
      setExams([])
      setError('')
      setLoading(false)
      return
    }

    let active = true
    const timeout = window.setTimeout(async () => {
      setLoading(true)
      setError('')
      const safeValue = value.replace(/[,%()\"]/g, ' ').replace(/\s+/g, ' ').trim()
      const pattern = `%${safeValue}%`
      const [questionResult, subjectResult, examResult] = await Promise.all([
        client.from('questions')
          .select('id,question_text,topic,exam_type,subjects(name)')
          .eq('is_published', true)
          .or(`question_text.ilike.${pattern},topic.ilike.${pattern}`)
          .limit(6),
        client.from('subjects')
          .select('id,name,description')
          .eq('is_active', true)
          .or(`name.ilike.${pattern},description.ilike.${pattern}`)
          .limit(5),
        client.from('exams')
          .select('id,title,exam_type,description')
          .eq('is_published', true)
          .or(`title.ilike.${pattern},description.ilike.${pattern}`)
          .limit(5)
      ])

      if (!active) return
      if (questionResult.error || subjectResult.error || examResult.error) {
        setError('Some search results could not be loaded. Please try again.')
        setQuestions([])
        setSubjects([])
        setExams([])
      } else {
        setQuestions((questionResult.data || []) as QuestionResult[])
        setSubjects((subjectResult.data || []) as SubjectResult[])
        setExams((examResult.data || []) as ExamResult[])
      }
      setLoading(false)
    }, 280)

    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [term, client])

  const navigate = (section: string) => {
    onClose()
    onNavigate(section)
  }

  const hasResults = questions.length + subjects.length + exams.length > 0

  return <div className="global-search-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="global-search-panel" role="dialog" aria-modal="true" aria-label="Search TutorGem">
      <div className="global-search-input-wrap">
        <Search size={20}/>
        <input autoFocus value={term} onChange={event => setTerm(event.target.value)} placeholder="Search questions, subjects or exams…" aria-label="Search questions, subjects or exams"/>
        {loading && <LoaderCircle className="global-search-spin" size={18}/>}
        <button type="button" className="global-search-close" onClick={onClose} aria-label="Close search"><X size={18}/></button>
      </div>
      <div className="global-search-content">
        {term.trim().length < 2 ? <div className="global-search-hint"><Search size={24}/><b>What are you looking for?</b><span>Search by a question phrase, subject name, topic or exam title.</span></div>
          : loading ? <div className="global-search-hint"><LoaderCircle className="global-search-spin" size={25}/><b>Searching TutorGem…</b><span>Checking published learning content.</span></div>
          : error ? <div className="global-search-hint"><b>Search temporarily unavailable</b><span>{error}</span></div>
          : !hasResults ? <div className="global-search-hint"><Search size={24}/><b>No results found</b><span>Try a shorter phrase or a different spelling.</span></div>
          : <div className="global-search-results">
            {subjects.length > 0 && <section className="global-result-group"><div className="global-result-label"><BookOpen size={15}/> SUBJECTS <span>{subjects.length}</span></div>{subjects.map(subject => <button className="global-result" key={subject.id} onClick={() => navigate('Subjects')}><span className="global-result-icon"><BookOpen size={17}/></span><span className="global-result-copy"><b>{subject.name}</b><small>{subject.description || 'Explore subject resources and published questions'}</small></span><ArrowRight size={16}/></button>)}</section>}
            {exams.length > 0 && <section className="global-result-group"><div className="global-result-label"><GraduationCap size={15}/> EXAMINATIONS <span>{exams.length}</span></div>{exams.map(exam => <button className="global-result" key={exam.id} onClick={() => navigate('Exams')}><span className="global-result-icon"><GraduationCap size={17}/></span><span className="global-result-copy"><b>{exam.title}</b><small>{exam.exam_type} · {exam.description || 'Published examination'}</small></span><ArrowRight size={16}/></button>)}</section>}
            {questions.length > 0 && <section className="global-result-group"><div className="global-result-label"><FileQuestion size={15}/> QUESTIONS <span>{questions.length}</span></div>{questions.map(question => { const subject = Array.isArray(question.subjects) ? question.subjects[0]?.name : question.subjects?.name; return <button className="global-result" key={question.id} onClick={() => { onClose(); onOpenQuestion(question.id) }}><span className="global-result-icon"><FileQuestion size={17}/></span><span className="global-result-copy"><b>{question.question_text}</b><small>{[question.exam_type, subject, question.topic].filter(Boolean).join(' · ')}</small></span><ArrowRight size={16}/></button> })}</section>}
          </div>}
      </div>
      <div className="global-search-footer"><span>Searches published TutorGem content only.</span><kbd>ESC</kbd><span>to close</span></div>
    </section>
  </div>
}
