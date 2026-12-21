import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight, GraduationCap, Lightbulb, Menu, ShieldCheck, Target, Trophy, X } from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'

type Props = { client: SupabaseClient | null; onSignIn: () => void; onSignUp: () => void }
type ExamCount = { type: string; count: number }

const slides = [
  {
    exam: 'JAMB PREPARATION',
    eyebrow: 'YOUR NEXT CHAPTER STARTS HERE',
    title: 'Make your JAMB goal a plan — not just a dream.',
    description: 'Build confidence with focused UTME practice, clear explanations and progress you can actually see.',
    action: 'Explore JAMB practice',
    image: 'https://images.unsplash.com/photo-1728743264687-d96fbda27a88?auto=format&fit=crop&w=1800&q=88',
    alt: 'Two Nigerian schoolboys studying together from an open book',
    tone: 'jamb'
  },
  {
    exam: 'WAEC PREPARATION',
    eyebrow: 'PREPARE WITH PURPOSE',
    title: 'Walk into your next exam feeling ready.',
    description: 'Strengthen your understanding, practise important topics and make every study session count.',
    action: 'Explore WAEC practice',
    image: 'https://images.unsplash.com/photo-1632215863153-0dae7657d0a9?auto=format&fit=crop&w=1800&q=88',
    alt: 'Nigerian students gathered in a classroom',
    tone: 'waec'
  },
  {
    exam: 'NECO PREPARATION',
    eyebrow: 'SMALL STEPS. REAL PROGRESS.',
    title: 'A stronger result begins with better practice.',
    description: 'Build a steady study routine with organised practice questions and a clearer view of your progress.',
    action: 'Explore NECO practice',
    image: 'https://images.unsplash.com/photo-1758270705317-3ef6142d306f?auto=format&fit=crop&w=1800&q=88',
    alt: 'Students collaborating around a laptop in a classroom',
    tone: 'neco'
  },
  {
    exam: 'THE TUTORGEM WAY',
    eyebrow: 'LEARN · PRACTISE · EXCEL',
    title: 'Your effort deserves a smarter study space.',
    description: 'Bring your preparation together with subject practice, helpful feedback and a personal learning journey.',
    action: 'Create your free account',
    image: 'https://images.pexels.com/photos/34162709/pexels-photo-34162709/free-photo-of-group-of-nigerian-schoolchildren-in-classroom.jpeg?auto=compress&dpr=1&h=1200&w=1800',
    alt: 'Nigerian schoolchildren in uniform learning together in a classroom',
    tone: 'platform'
  }
]

const examDetails = [
  { type: 'JAMB', full: 'Joint Admissions and Matriculation Board', subtitle: 'UTME preparation', accent: 'jamb', icon: GraduationCap, note: 'Build confidence for your university entrance examination.' },
  { type: 'WAEC', full: 'West African Examinations Council', subtitle: 'WASSCE preparation', accent: 'waec', icon: BookOpen, note: 'Strengthen your understanding across secondary school subjects.' },
  { type: 'NECO', full: 'National Examinations Council', subtitle: 'SSCE preparation', accent: 'neco', icon: Target, note: 'Prepare steadily for your next academic milestone.' }
]

const benefits = [
  { icon: BookOpen, title: 'Organised practice', copy: 'Find practice questions arranged around your examination and subjects.' },
  { icon: Lightbulb, title: 'Learn from feedback', copy: 'Use explanations to understand the reasoning behind each answer.' },
  { icon: Trophy, title: 'See your progress', copy: 'Keep track of your attempts and identify where to focus next.' },
  { icon: ShieldCheck, title: 'Your own learning space', copy: 'Keep your study activity and saved questions together in one account.' }
]

const studyTips = [
  { number: '01', tag: 'BUILD A ROUTINE', title: 'Make your timetable realistic.', copy: 'Choose a few focused study blocks you can repeat every week. Consistency beats an ambitious plan you cannot maintain.' },
  { number: '02', tag: 'PRACTISE ACTIVELY', title: 'Test what you understand.', copy: 'After reading a topic, answer questions without checking your notes. It helps you find what you truly remember.' },
  { number: '03', tag: 'REVIEW AND IMPROVE', title: 'Spend time on your mistakes.', copy: 'Do not rush past an incorrect answer. Understand why you missed it, revisit the topic and try again.' }
]

export default function PublicHome({ client, onSignIn, onSignUp }: Props) {
  const [examCounts, setExamCounts] = useState<ExamCount[]>([
    { type: 'JAMB', count: 2700 }, { type: 'WAEC', count: 2580 }, { type: 'NECO', count: 2560 }
  ])
  const [questionTotal, setQuestionTotal] = useState(7840)
  const [subjectTotal, setSubjectTotal] = useState(0)
  const [activeSlide, setActiveSlide] = useState(0)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [carouselPaused, setCarouselPaused] = useState(false)
  const [page, setPage] = useState<'home' | 'examinations' | 'why' | 'advice'>('home')

  useEffect(() => {
    const syncPage = () => {
      const route = window.location.hash.replace('#', '')
      if (route === 'home' || route === 'examinations' || route === 'why' || route === 'advice') setPage(route)
    }
    syncPage()
    window.addEventListener('hashchange', syncPage)
    return () => window.removeEventListener('hashchange', syncPage)
  }, [])

  useEffect(() => {
    if (!client) return
    const db = client as SupabaseClient
    let cancelled = false
    async function loadPublicStats() {
      const [totalResult, subjectResult, ...examResults] = await Promise.all([
        db.from('questions').select('id', { count: 'exact', head: true }).eq('is_published', true),
        db.from('subjects').select('id', { count: 'exact', head: true }).eq('is_active', true),
        ...['JAMB', 'WAEC', 'NECO'].map((type) => db.from('questions').select('id', { count: 'exact', head: true }).eq('is_published', true).eq('exam_type', type))
      ])
      if (cancelled) return
      if (typeof totalResult.count === 'number') setQuestionTotal(totalResult.count)
      if (typeof subjectResult.count === 'number') setSubjectTotal(subjectResult.count)
      setExamCounts((current) => ['JAMB', 'WAEC', 'NECO'].map((type, index) => {
        const liveCount = examResults[index]?.count
        return { type, count: typeof liveCount === 'number' ? liveCount : current.find((item) => item.type === type)?.count ?? 0 }
      }))
    }
    void loadPublicStats()
    return () => { cancelled = true }
  }, [client])

  useEffect(() => {
    if (carouselPaused || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % slides.length), 6500)
    return () => window.clearInterval(timer)
  }, [carouselPaused])

  const currentSlide = slides[activeSlide]
  const navigate = (next: 'home' | 'examinations' | 'why' | 'advice') => { setPage(next); setMobileOpen(false); window.history.pushState(null, '', `#${next}`); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const jumpTo = (_id: string) => navigate('examinations')
  const moveSlide = (direction: number) => setActiveSlide((current) => (current + direction + slides.length) % slides.length)

  return <div className="public-home premium-home">
    <header className="public-nav premium-nav">
      <a className="public-brand" href="#home" aria-label="TutorGem home">
        <span className="public-brand-mark"><img src="/tutorgem-logo.svg" alt=""/></span>
        <span><b>TutorGem</b><small>LEARN · PRACTISE · EXCEL</small></span>
      </a>
      <button className="public-mobile-toggle" onClick={() => setMobileOpen((value) => !value)} aria-label="Toggle navigation">{mobileOpen ? <X/> : <Menu/>}</button>
      <nav className={mobileOpen ? 'public-links open' : 'public-links'}>
        <button onClick={() => navigate('home')}>Home</button>
        <button onClick={() => navigate('examinations')}>Examinations</button>
        <button onClick={() => navigate('why')}>Why TutorGem</button>
        <button onClick={() => navigate('advice')}>Study advice</button>
        <button className="public-nav-signin" onClick={() => { setMobileOpen(false); onSignIn() }}>Sign in</button>
        <button className="public-nav-cta" onClick={() => { setMobileOpen(false); onSignUp() }}>Get started <ArrowUpRight size={15}/></button>
      </nav>
    </header>

    <main id="home">
      {page === 'home' && <>
      <section className={`premium-hero premium-hero-${currentSlide.tone}`} aria-roledescription="carousel" aria-label="TutorGem examination highlights" onMouseEnter={() => setCarouselPaused(true)} onMouseLeave={() => setCarouselPaused(false)} onFocus={() => setCarouselPaused(true)} onBlur={() => setCarouselPaused(false)}>
        <div className="premium-hero-photo" key={currentSlide.image}>
          <img src={currentSlide.image} alt={currentSlide.alt} fetchPriority="high" decoding="async"/>
          <div className="premium-photo-overlay"/>
        </div>
        <div className="premium-hero-inner">
          <div className="premium-hero-copy">
            <span className="premium-hero-kicker">{currentSlide.eyebrow}</span>
            <span className="premium-slide-label">{currentSlide.exam}</span>
            <h1 key={currentSlide.title}>{currentSlide.title}</h1>
            <p>{currentSlide.description}</p>
            <div className="premium-hero-actions">
              <button className="premium-primary" onClick={onSignUp}>{currentSlide.action} <ArrowRight size={17}/></button>
              <button className="premium-secondary" onClick={() => jumpTo('examinations')}>View examinations <ChevronRight size={16}/></button>
            </div>
            <div className="premium-trust-row"><span><Check size={14}/> Structured practice</span><span><Check size={14}/> Progress tracking</span></div>
          </div>
          <div className="premium-hero-side">
            <div className="premium-side-card">
              <span className="premium-side-icon"><BookOpen size={19}/></span>
              <div><strong>{questionTotal.toLocaleString('en-NG')}+</strong><small>published practice questions</small></div>
            </div>
            <div className="premium-side-note"><span className="premium-note-dot"/><span>One question at a time.<br/><b>One step closer to your goal.</b></span></div>
          </div>
        </div>
        <div className="premium-hero-controls">
          <div className="premium-slide-dots" role="tablist" aria-label="Choose homepage slide">
            {slides.map((slide, index) => <button key={slide.exam} type="button" className={index === activeSlide ? 'active' : ''} onClick={() => setActiveSlide(index)} aria-label={`Show ${slide.exam} slide`} aria-pressed={index === activeSlide}/>)}
          </div>
          <div className="premium-slide-count"><span>0{activeSlide + 1}</span><i/>0{slides.length}</div>
          <div className="premium-slide-arrows">
            <button onClick={() => moveSlide(-1)} aria-label="Previous slide"><ArrowLeft size={16}/></button>
            <button onClick={() => moveSlide(1)} aria-label="Next slide"><ArrowRight size={16}/></button>
          </div>
        </div>
      </section>

      <div className="premium-exam-ribbon"><span>PREPARATION FOR YOUR NEXT STEP</span><div className="premium-exam-tabs"><span className="premium-exam-tab"><img src="https://thenationonlineng.net/wp-content/uploads/2019/06/2019-UTME.jpg" alt="JAMB logo"/>JAMB</span><span className="premium-exam-tab"><img src="https://waecinternational.org/timetable/images/logo.png" alt="WAEC logo"/>WAEC</span><span className="premium-exam-tab"><img src="https://ssceexternal.neco.gov.ng/assets/neco-logo.df6f9256.png" alt="NECO logo"/>NECO</span><span className="premium-exam-tab premium-post-utme">POST-UTME</span></div></div>

      <section className="premium-stats" aria-label="TutorGem platform statistics">
        <div className="premium-stat-lead"><span className="premium-stat-icon"><BookOpen size={20}/></span><div><strong>{questionTotal.toLocaleString('en-NG')}+</strong><span>Published practice questions</span></div></div>
        <div><strong>{subjectTotal || '—'}</strong><span>Active subjects</span></div>
        <div><strong>3</strong><span>Examination pathways</span></div>
        <div><strong>Anytime</strong><span>Learn at your own pace</span></div>
      </section>

      </>}
      {page === 'examinations' && <section className="premium-section premium-page-section" id="examinations">
        <div className="premium-section-heading">
          <div><span className="premium-overline">CHOOSE YOUR EXAMINATION</span><h2>Start with the goal you're working towards.</h2><p>Explore a preparation pathway and find practice questions for your next milestone.</p></div>
          
        </div>
        <div className="premium-exam-grid">
          {examDetails.map((exam) => {
            const count = examCounts.find((item) => item.type === exam.type)?.count ?? 0
            const Icon = exam.icon
            return <article className={`premium-exam-card ${exam.accent}`} key={exam.type}>
              <div className="premium-exam-top"><span className="premium-exam-icon"><Icon size={22}/></span><span className="premium-exam-count">{count.toLocaleString('en-NG')} questions</span></div>
              <span className="premium-exam-subtitle">{exam.subtitle}</span>
              <h3>{exam.type}</h3><strong>{exam.full}</strong><p>{exam.note}</p>
              <button onClick={onSignUp}>Explore preparation <ArrowUpRight size={16}/></button>
            </article>
          })}
        </div>
      </section>}

      {page === 'why' && <section className="premium-why premium-page-section" id="why-tutorgem">
        <div className="premium-section-heading">
          <div><span className="premium-overline">A BETTER WAY TO PREPARE</span><h2>More than answering questions.</h2><p>A focused learning space designed to help you make your preparation count.</p></div>
        </div>
        <div className="premium-benefit-grid">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon
            return <article key={benefit.title}><span className="premium-benefit-index">0{index + 1}</span><div className="premium-benefit-icon"><Icon size={21}/></div><h3>{benefit.title}</h3><p>{benefit.copy}</p></article>
          })}
        </div>
      </section>}

      {page === 'advice' && <section className="premium-study premium-page-section" id="study-advice">
        <div className="premium-section-heading">
          <div><span className="premium-overline">A LITTLE GUIDANCE GOES A LONG WAY</span><h2>Study smarter, one habit at a time.</h2><p>Simple preparation advice you can put into practice today.</p></div>
          <span className="premium-heading-stamp"><Lightbulb size={23}/></span>
        </div>
        <div className="premium-tip-grid">
          {studyTips.map((tip) => <article key={tip.number}><div><span>{tip.number}</span><small>{tip.tag}</small></div><h3>{tip.title}</h3><p>{tip.copy}</p></article>)}
        </div>
      </section>}

      {page === 'home' && <>
      <section className="premium-how">
        <div className="premium-how-copy"><span className="premium-overline">YOUR LEARNING JOURNEY</span><h2>Small steps make a big difference.</h2><p>Start with a subject, practise consistently and use your progress to guide what you do next.</p><button className="premium-primary" onClick={onSignUp}>Start your journey <ArrowRight size={16}/></button></div>
        <div className="premium-how-steps">
          <article><span>01</span><div className="premium-step-icon"><BookOpen size={19}/></div><div><h3>Choose a subject</h3><p>Find a subject and open a practice set.</p></div></article>
          <article><span>02</span><div className="premium-step-icon"><Target size={19}/></div><div><h3>Practise with purpose</h3><p>Answer questions and learn from feedback.</p></div></article>
          <article><span>03</span><div className="premium-step-icon"><Trophy size={19}/></div><div><h3>Track your growth</h3><p>Review your progress and keep improving.</p></div></article>
        </div>
      </section>

      <section className="premium-final-cta">
        <div><span className="premium-overline">YOUR NEXT CHAPTER STARTS HERE</span><h2>Give your goals the preparation they deserve.</h2><p>Create your free TutorGem account and make your next study session count.</p></div>
        <button className="premium-primary" onClick={onSignUp}>Create your free account <ArrowRight size={17}/></button>
      </section>
      </>}
    </main>

    <footer className="premium-footer">
      <a className="public-brand" href="#home" onClick={(event) => { event.preventDefault(); navigate("home") }}><span className="public-brand-mark"><GraduationCap size={21}/></span><span><b>TutorGem</b><small>LEARN · PRACTISE · EXCEL</small></span></a>
      <nav className="premium-footer-links" aria-label="Footer navigation"><button onClick={() => navigate("home")}>Home</button><button onClick={() => navigate("examinations")}>Examinations</button><button onClick={() => navigate("why")}>Why TutorGem</button><button onClick={() => navigate("advice")}>Study Advice</button><button onClick={onSignIn}>Student sign in</button></nav>
      <div className="premium-copyright">© {new Date().getFullYear()} TutorGem · A product of KOASTA Technologies</div>
    </footer>
  </div>
}
