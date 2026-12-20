import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, BookOpen, BookText, Calculator, FlaskConical, Globe2, Languages, LoaderCircle, Search, RefreshCw, Atom, Dna, Landmark } from 'lucide-react'

type SubjectRow = { id: string; name: string; description: string | null; icon: string | null; sort_order: number | null }
type SubjectCard = SubjectRow & { questionCount: number | null; examTypes: string[] }
type Props = { client: any; onExploreExams: () => void }

const examTypes = ['ALL', 'JAMB', 'WAEC', 'NECO']
const subjectIcons = [BookOpen, Calculator, FlaskConical, Atom, Dna, Globe2, Languages, BookText, Landmark]

function iconForSubject(name: string) {
  const value = name.toLowerCase()
  if (value.includes('math')) return Calculator
  if (value.includes('chem')) return FlaskConical
  if (value.includes('phys')) return Atom
  if (value.includes('bio')) return Dna
  if (value.includes('english') || value.includes('literature')) return Languages
  if (value.includes('government') || value.includes('history')) return Landmark
  if (value.includes('geography')) return Globe2
  return subjectIcons[name.length % subjectIcons.length]
}

export default function Subjects({ client, onExploreExams }: Props) {
  const [subjects, setSubjects] = useState<SubjectCard[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadSubjects = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data, error: subjectError } = await client
      .from('subjects')
      .select('id,name,description,icon,sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })

    if (subjectError) {
      setError('We could not load the subject library. Please refresh and try again.')
      setSubjects([])
      setLoading(false)
      return
    }

    const rows = (data || []) as SubjectRow[]
    const cards = await Promise.all(rows.map(async subject => {
      const [{ count, error: questionError }, { data: links, error: examError }] = await Promise.all([
        client.from('questions').select('id', { count: 'exact', head: true }).eq('subject_id', subject.id).eq('is_published', true),
        client.from('exam_subjects').select('exam:exams!inner(exam_type,is_published)').eq('subject_id', subject.id).eq('exam.is_published', true)
      ])
      const examRows = examError ? [] : (links || [])
      const types = [...new Set(examRows.map((row: any) => {
        const exam = Array.isArray(row.exam) ? row.exam[0] : row.exam
        return exam?.exam_type as string | undefined
      }).filter((type): type is string => Boolean(type) && ['JAMB', 'WAEC', 'NECO'].includes(type as string)))]
      return { ...subject, questionCount: questionError ? null : (count || 0), examTypes: types }
    }))
    setSubjects(cards)
    setLoading(false)
  }, [client])

  useEffect(() => { void loadSubjects() }, [loadSubjects])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return subjects.filter(subject => {
      const matchesSearch = !term || [subject.name, subject.description || ''].join(' ').toLowerCase().includes(term)
      const matchesFilter = filter === 'ALL' || subject.examTypes.includes(filter)
      return matchesSearch && matchesFilter
    })
  }, [subjects, search, filter])

  const totalQuestions = subjects.reduce((sum, subject) => sum + (subject.questionCount || 0), 0)

  return <section className="subjects-page">
    <div className="subjects-heading">
      <div><span className="section-kicker">BUILD YOUR KNOWLEDGE</span><h1>Explore subjects</h1><p>Find your subject, explore the available question bank and choose your next exam.</p></div>
      <div className="subjects-total"><BookOpen size={19}/><strong>{subjects.length}</strong><span>active subjects</span></div>
    </div>
    <div className="subjects-summary">
      <div><span>Active subjects</span><b>{subjects.length}</b></div>
      <div><span>Published questions</span><b>{totalQuestions.toLocaleString()}</b></div>
      <div><span>Exam categories</span><b>{['JAMB','WAEC','NECO'].filter(type => subjects.some(subject => subject.examTypes.includes(type))).length}</b></div>
    </div>
    <div className="subjects-toolbar">
      <label className="subjects-search"><Search size={17}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search subjects…" aria-label="Search subjects"/></label>
      <div className="subjects-filters">{examTypes.map(type => <button key={type} className={filter === type ? 'active' : ''} onClick={() => setFilter(type)}>{type === 'ALL' ? 'All subjects' : type}</button>)}</div>
      <button className="subjects-refresh" onClick={() => void loadSubjects()} disabled={loading} aria-label="Refresh subjects"><RefreshCw size={16} className={loading ? 'subjects-spin' : ''}/> Refresh</button>
    </div>
    {loading ? <div className="subjects-state"><LoaderCircle className="subjects-spin" size={27}/><b>Loading your subject library…</b><span>Checking published questions and available examinations.</span></div>
      : error ? <div className="subjects-state"><BookOpen size={28}/><b>{error}</b><button className="hero-cta" onClick={() => void loadSubjects()}>Try again <RefreshCw size={15}/></button></div>
      : visible.length ? <div className="subjects-grid">{visible.map((subject, index) => {
        const Icon = iconForSubject(subject.name)
        return <article className="subject-card" key={subject.id}>
          <div className={`subject-card-icon subject-tone-${index % 5}`}><Icon size={21}/></div>
          <div className="subject-card-title"><h3>{subject.name}</h3><span>{subject.examTypes.length ? subject.examTypes.join(' · ') : 'Question bank'}</span></div>
          <p>{subject.description || `Build confidence in ${subject.name} with focused practice and exam preparation.`}</p>
          <div className="subject-card-stats"><span><BookText size={14}/>{subject.questionCount === null ? 'Count unavailable' : `${subject.questionCount.toLocaleString()} published questions`}</span><span>{subject.examTypes.length ? `${subject.examTypes.length} exam type${subject.examTypes.length === 1 ? '' : 's'}` : 'No linked published exam yet'}</span></div>
          <button className="subject-card-action" onClick={onExploreExams}>Explore examinations <ArrowRight size={15}/></button>
        </article>
      })}</div> : <div className="subjects-state"><Search size={27}/><b>{subjects.length ? 'No subjects match your search' : 'No active subjects yet'}</b><span>{subjects.length ? 'Try another subject name or exam filter.' : 'Active subjects will appear here when they are added to TutorGem.'}</span>{subjects.length > 0 && <button className="text-action" onClick={() => { setSearch(''); setFilter('ALL') }}>Clear filters</button>}</div>}
  </section>
}
