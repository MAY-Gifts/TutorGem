import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, FolderOpen, GraduationCap, Leaf, Menu, Search, Sparkles, Target, Trophy, X } from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'

type Props = { client: SupabaseClient | null; onSignIn: () => void; onSignUp: () => void }
type ExamCount = { type: string; count: number }

export default function PublicHome({ client, onSignIn, onSignUp }: Props) {
  const [subjects, setSubjects] = useState<string[]>([])
  const [questionCount, setQuestionCount] = useState<number | null>(null)
  const [catalogueError, setCatalogueError] = useState(false)
  const [examCounts, setExamCounts] = useState<ExamCount[]>([])
  const [subjectSearch, setSubjectSearch] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    if (!client) return
    const dbClient = client as SupabaseClient
    let cancelled = false
    async function loadPublicCatalogue() {
      const [{ data: subjectRows, error: subjectError }, { count: questions, error: questionError }, ...examResults] = await Promise.all([
        dbClient.from('subjects').select('name').eq('is_active', true).order('name'),
        dbClient.from('questions').select('id', { count: 'exact', head: true }).eq('is_published', true).eq('exam_type', 'JAMB'),
        ...['JAMB', 'WAEC', 'NECO'].map((type) => dbClient.from('exams').select('id', { count: 'exact', head: true }).eq('is_published', true).eq('exam_type', type))
      ])
      if (cancelled) return
      setSubjects((subjectRows || []).map((row: { name: string }) => row.name))
      setCatalogueError(Boolean(subjectError || questionError))
      setQuestionCount(questionError ? null : (questions ?? 0))
      setExamCounts(['JAMB', 'WAEC', 'NECO'].map((type, index) => ({ type, count: examResults[index]?.count ?? 0 })))
    }
    void loadPublicCatalogue()
    return () => { cancelled = true }
  }, [client])

  const filteredSubjects = subjects.filter((name) => name.toLocaleLowerCase().includes(subjectSearch.trim().toLocaleLowerCase()))
  const jumpTo = (id: string) => { document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); setMobileOpen(false) }

  return <div className="public-home">
    <header className="public-nav">
      <a className="public-brand" href="#home" aria-label="TutorGem home"><span className="public-brand-mark"><GraduationCap size={23}/></span><span><b>TutorGem</b><small>LEARN · PRACTISE · EXCEL</small></span></a>
      <button className="public-mobile-toggle" onClick={() => setMobileOpen((value) => !value)} aria-label="Toggle navigation">{mobileOpen ? <X/> : <Menu/>}</button>
      <nav className={mobileOpen ? 'public-links open' : 'public-links'}>
        <button onClick={() => jumpTo('home')}>Home</button>
        <button onClick={() => jumpTo('examinations')}>Examinations</button>
        <button onClick={() => jumpTo('subjects')}>Subjects</button>
        <button onClick={() => jumpTo('how-it-works')}>How it works</button>
        <button className="public-nav-signin" onClick={onSignIn}>Sign in</button>
        <button className="public-nav-cta" onClick={onSignUp}>Get started <ArrowRight size={15}/></button>
      </nav>
    </header>

    <main id="home">
      <section className="public-hero">
        <div className="public-hero-copy">
          <span className="public-eyebrow"><Leaf size={14}/> YOUR GOALS. YOUR PACE. YOUR FUTURE.</span>
          <h1>Big dreams deserve <em>better preparation.</em></h1>
          <p>Build confidence one question at a time. Practise for your exams, understand your mistakes and see your progress grow with TutorGem.</p>
          <div className="public-hero-actions"><button className="public-primary-btn" onClick={onSignUp}>Start learning for free <ArrowRight size={17}/></button><button className="public-text-btn" onClick={() => jumpTo('examinations')}>Explore examinations <ChevronRight size={16}/></button></div>
          <div className="public-proof"><span><CheckCircle2 size={15}/> Subject-based practice</span><span><CheckCircle2 size={15}/> Instant explanations</span></div>
        </div>
        <div className="public-hero-art" aria-label="Illustration of study materials">
          <div className="public-art-sun"/>
          <div className="public-art-leaf leaf-one">✦</div><div className="public-art-leaf leaf-two">✧</div>
          <div className="public-book book-back"><span/></div><div className="public-book book-mid"><span/></div><div className="public-book book-front"><span/></div>
          <div className="public-study-note"><span className="public-note-icon"><Target size={17}/></span><span><b>One question at a time</b><small>Progress adds up.</small></span></div>
          <div className="public-art-label"><Sparkles size={14}/> STUDY WITH PURPOSE</div>
        </div>
        <div className="public-hero-bottom"><span>MADE FOR NIGERIAN STUDENTS</span><span>JAMB · WAEC · NECO PREPARATION</span></div>
      </section>

      <section className="public-stats" aria-label="TutorGem learning catalogue">
        <div><strong>{questionCount === null ? '—' : questionCount > 0 ? questionCount.toLocaleString('en-NG') + '+' : '0'}</strong><span>{catalogueError ? 'Question count temporarily unavailable' : 'Published JAMB practice questions'}</span></div>
        <div><strong>{subjects.length || '—'}</strong><span>Active subjects</span></div>
        <div><strong>Anytime</strong><span>Learn at your own pace</span></div>
      </section>

      <section className="public-section" id="examinations">
        <div className="public-section-heading"><div><span className="public-eyebrow">CHOOSE YOUR NEXT MILESTONE</span><h2>Prepare for the exam ahead.</h2><p>Start with the examination you're working towards.</p></div><span className="public-heading-mark"><GraduationCap size={25}/></span></div>
        <div className="public-exam-grid">
          {[
            { type: 'JAMB', full: 'Unified Tertiary Matriculation Examination', desc: 'Build your UTME confidence with organised subject practice and timed CBT sessions.', tone: 'jamb' },
            { type: 'WAEC', full: 'West African Senior School Certificate', desc: 'A dedicated space for secondary school examination preparation.', tone: 'waec' },
            { type: 'NECO', full: 'National Examinations Council', desc: 'Prepare steadily with a clear path to your next academic step.', tone: 'neco' }
          ].map((exam) => {
            const count = examCounts.find((item) => item.type === exam.type)?.count ?? 0
            return <article className={`public-exam-card ${exam.tone}`} key={exam.type}>
              <div className="public-exam-mark"><img src={exam.type === 'JAMB' ? 'https://thenationonlineng.net/wp-content/uploads/2019/06/2019-UTME.jpg' : exam.type === 'WAEC' ? 'https://waecinternational.org/timetable/images/logo.png' : 'https://ssceexternal.neco.gov.ng/assets/neco-logo.df6f9256.png'} alt={`${exam.type} examination body logo`} loading="lazy" /></div>
              <span className="public-exam-state">{count > 0 ? `${count} papers available` : 'Coming soon'}</span>
              <h3>{exam.type}</h3><b>{exam.full}</b><p>{exam.desc}</p>
              <button onClick={onSignUp}>{count > 0 ? 'Explore practice' : 'Join TutorGem'} <ArrowRight size={15}/></button>
            </article>
          })}
        </div>
      </section>

      <section className="public-section public-subject-section" id="subjects">
        <div className="public-section-heading"><div><span className="public-eyebrow">FIND YOUR SUBJECT</span><h2>Your subjects, neatly organised.</h2><p>Explore the subjects available in the TutorGem learning catalogue.</p></div></div>
        <label className="public-subject-search"><Search size={17}/><input value={subjectSearch} onChange={(event) => setSubjectSearch(event.target.value)} placeholder="Search subjects…" aria-label="Search subjects"/></label>
        <div className="public-subject-list">{filteredSubjects.slice(0, 25).map((subject) => <button key={subject} onClick={onSignUp}><FolderOpen size={17}/><span>{subject}</span><ChevronRight size={15}/></button>)}</div>
        {!filteredSubjects.length && <p className="public-no-subjects">No subjects match that search.</p>}
        <p className="public-subject-footnote">Sign in to open practice sets, answer questions and save your learning progress.</p>
      </section>

      <section className="public-how" id="how-it-works">
        <div className="public-section-heading"><div><span className="public-eyebrow">A SIMPLE WAY TO GET BETTER</span><h2>Learn. Practise. Improve.</h2><p>Everything you need to make your study time count.</p></div></div>
        <div className="public-steps">
          <article><span>01</span><div><BookOpen size={22}/></div><h3>Choose a subject</h3><p>Find the subject you want to strengthen and open its practice sets.</p></article>
          <article><span>02</span><div><CheckCircle2 size={22}/></div><h3>Practise with purpose</h3><p>Answer carefully, get feedback and learn why an option is correct.</p></article>
          <article><span>03</span><div><Trophy size={22}/></div><h3>Track your growth</h3><p>Build a steady routine and use your progress to guide what comes next.</p></article>
        </div>
      </section>

      <section className="public-final-cta"><div><span className="public-eyebrow"><Sparkles size={14}/> YOUR NEXT CHAPTER STARTS HERE</span><h2>Make every study session count.</h2><p>Create your free account and take the next step towards your goal.</p></div><button className="public-primary-btn" onClick={onSignUp}>Create your free account <ArrowRight size={17}/></button></section>
    </main>
    <footer className="public-footer"><a className="public-brand" href="#home"><span className="public-brand-mark"><GraduationCap size={21}/></span><span><b>TutorGem</b><small>LEARN · PRACTISE · EXCEL</small></span></a><span>© {new Date().getFullYear()} TutorGem · A product of KOASTA Technologies</span><button onClick={onSignIn}>Student sign in</button></footer>
  </div>
}
