import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Activity, ArrowRight, Award, Bell, BookOpen, Bookmark, Brain, CalendarDays, CheckCircle2, ChevronRight, Clock3, GraduationCap, Home, LogOut, Menu, Search, Settings, Sparkles, Target, TrendingUp, Trophy, X } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import AdminStudio from './components/AdminStudio'
import ExamExperience from './components/ExamExperience'
import TimedSessionExperience from './components/TimedSessionExperience'
import SavedQuestions from './components/SavedQuestions'
import MyProgress from './components/MyProgress'
import GlobalSearch from './components/GlobalSearch'
import Subjects from './components/Subjects'
import SettingsPage from './components/SettingsPage'
import NotificationsPage from './components/NotificationsPage'
import PublicHome from './components/PublicHome'

type Profile = { full_name?: string | null; role?: string }
const exams = [
  { name: 'JAMB', full: 'Joint Admissions & Matriculation Board', color: 'jamb', mark: 'JAMB', logo: 'https://thenationonlineng.net/wp-content/uploads/2019/06/2019-UTME.jpg', subjects: 'Science, Arts & Commercial', detail: 'UTME practice' },
  { name: 'WAEC', full: 'West African Examinations Council', color: 'waec', mark: 'WAEC', logo: 'https://waecinternational.org/timetable/images/logo.png', subjects: 'Senior Secondary Certificate', detail: 'WASSCE practice' },
  { name: 'NECO', full: 'National Examinations Council', color: 'neco', mark: 'NECO', logo: 'https://ssceexternal.neco.gov.ng/assets/neco-logo.df6f9256.png', subjects: 'Senior Secondary Certificate', detail: 'SSCE practice' }
]
const statDefinitions = [{ label: 'Questions Practised', icon: BookOpen, trend: 'Completed questions' }, { label: 'Study Streak', icon: Activity, trend: 'Consecutive study days' }, { label: 'Average Score', icon: Trophy, trend: 'Across submitted exams' }, { label: 'Topics Mastered', icon: GraduationCap, trend: 'Based on your progress' }]
export default function App() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [attemptStats, setAttemptStats] = useState({ questions: 0, average: 0, completed: 0, streak: 0, mastered: 0, today: 0 })
  const [examCounts, setExamCounts] = useState<Record<string, number>>({ JAMB: 0, WAEC: 0, NECO: 0 })
  const [subjectRows, setSubjectRows] = useState<{ name: string; score: number; attempted: number; color: string }[]>([])
  const [recentAttempt, setRecentAttempt] = useState<{ title: string; score: number; submittedAt: string } | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [requestedQuestionId, setRequestedQuestionId] = useState<string | null>(null)
  const [active, setActive] = useState('Overview')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const greeting = useMemo(() => new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening', [])
  useEffect(() => {
    if (!supabase) { setAuthReady(true); return }
    let mounted = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) await loadProfile()
      else if (mounted) setProfile(null)
      if (mounted) setAuthReady(true)
    }).catch(() => { if (mounted) setAuthReady(true) })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) void loadProfile()
      else setProfile(null)
    })
    return () => { mounted = false; listener.subscription.unsubscribe() }
  }, [])
  useEffect(() => {
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('/sw.js').catch(error => console.warn('TutorGem service worker registration failed:', error))
    }
    const handlePushNavigation = (event: MessageEvent) => {
      if (event.data?.type === 'TUTORGEM_NAVIGATE' && typeof event.data.path === 'string') {
        setActive(event.data.path)
      }
    }
    if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', handlePushNavigation)
    const requestedPage = new URLSearchParams(window.location.search).get('open')
    const validPages = ['Overview', 'Notifications', 'Exams', 'Subjects', 'Practice', 'Saved Questions', 'My Progress', 'Settings']
    if (requestedPage && validPages.includes(requestedPage)) {
      setActive(requestedPage)
      window.history.replaceState({}, '', window.location.pathname)
    }
    return () => {
      if ('serviceWorker' in navigator) navigator.serviceWorker.removeEventListener('message', handlePushNavigation)
    }
  }, [])
  async function loadProfile() {
    if (!supabase) return
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return
    const { data } = await supabase.from('profiles').select('full_name, role').eq('id', userData.user.id).maybeSingle()
    setProfile(data ?? { full_name: userData.user.email?.split('@')[0] })
    await loadStudentData()
  }
  async function loadStudentData() {
    if (!supabase) return
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return
    const [{ data: attempts }, { data: examRows }, { data: practiceRows }] = await Promise.all([
      supabase.from('exam_attempts').select('id, exam_title, total_questions, score, status, started_at, submitted_at, attempt_answers(selected_option, is_correct, answered_at, questions(topic, subjects(name)))').eq('user_id', userData.user.id),
      supabase.from('exams').select('exam_type').eq('is_published', true),
      supabase.from('practice_responses').select('is_correct, created_at, questions(topic, subjects(name))').eq('user_id', userData.user.id)
    ])
    const allAttempts = attempts ?? []
    const completed = allAttempts.filter(row => row.status === 'submitted' || row.status === 'expired')
    const latestCompleted = [...completed].sort((a, b) => new Date(b.submitted_at || b.started_at).getTime() - new Date(a.submitted_at || a.started_at).getTime())[0]
    setRecentAttempt(latestCompleted ? { title: latestCompleted.exam_title || 'Completed examination', score: Number(latestCompleted.score || 0), submittedAt: latestCompleted.submitted_at || latestCompleted.started_at } : null)
    const answered = allAttempts.flatMap(row => (row.attempt_answers ?? []).filter(answer => answer.selected_option !== null))
    const practiceAnswered = practiceRows ?? []
    const questions = answered.length + practiceAnswered.length
    const average = completed.length ? Math.round(completed.reduce((sum, row) => sum + Number(row.score || 0), 0) / completed.length) : 0
    const todayKey = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
    const today = todayKey(new Date())
    const studyDays = new Set([...answered.filter(answer => answer.answered_at).map(answer => todayKey(new Date(answer.answered_at!))), ...practiceAnswered.map(answer => todayKey(new Date(answer.created_at)))])
    const todayQuestions = answered.filter(answer => answer.answered_at && todayKey(new Date(answer.answered_at)) === today).length + practiceAnswered.filter(answer => todayKey(new Date(answer.created_at)) === today).length
    let streak = 0
    const cursor = new Date()
    if (!studyDays.has(today)) cursor.setDate(cursor.getDate() - 1)
    while (studyDays.has(todayKey(cursor))) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    }
    const subjectTotals = new Map<string, { attempted: number; correct: number }>()
    const topicTotals = new Map<string, { attempted: number; correct: number }>()
    for (const answer of answered) {
      const question = Array.isArray(answer.questions) ? answer.questions[0] : answer.questions
      const subject = question?.subjects
      const subjectName = Array.isArray(subject) ? (subject[0] as { name?: string | null } | undefined)?.name : (subject as { name?: string | null } | null)?.name
      if (subjectName) {
        const total = subjectTotals.get(subjectName) ?? { attempted: 0, correct: 0 }
        total.attempted += 1
        if (answer.is_correct) total.correct += 1
        subjectTotals.set(subjectName, total)
      }
      const topicName = question?.topic?.trim()
      if (topicName) {
        const total = topicTotals.get(topicName) ?? { attempted: 0, correct: 0 }
        total.attempted += 1
        if (answer.is_correct) total.correct += 1
        topicTotals.set(topicName, total)
      }
    }
    for (const answer of practiceAnswered) {
      const question = Array.isArray(answer.questions) ? answer.questions[0] : answer.questions
      const subject = question?.subjects
      const subjectName = Array.isArray(subject) ? (subject[0] as { name?: string | null } | undefined)?.name : (subject as { name?: string | null } | null)?.name
      if (subjectName) { const total = subjectTotals.get(subjectName) ?? { attempted: 0, correct: 0 }; total.attempted += 1; if (answer.is_correct) total.correct += 1; subjectTotals.set(subjectName, total) }
      const topicName = question?.topic?.trim()
      if (topicName) { const total = topicTotals.get(topicName) ?? { attempted: 0, correct: 0 }; total.attempted += 1; if (answer.is_correct) total.correct += 1; topicTotals.set(topicName, total) }
    }
    const mastered = [...topicTotals.values()].filter(topic => topic.attempted >= 5 && topic.correct / topic.attempted >= 0.8).length
    setAttemptStats({ questions, average, completed: completed.length, streak, mastered, today: todayQuestions })
    setExamCounts((examRows ?? []).reduce((counts, row) => ({ ...counts, [row.exam_type]: (counts[row.exam_type] || 0) + 1 }), { JAMB: 0, WAEC: 0, NECO: 0 } as Record<string, number>))
    setSubjectRows([...subjectTotals.entries()].sort((a, b) => b[1].attempted - a[1].attempted).slice(0, 5).map(([name, total], index) => ({ name, attempted: total.attempted, score: Math.round(total.correct / total.attempted * 100), color: ['blue', 'purple', 'green', 'blue', 'purple'][index % 5] })))
  }
  async function signIn(e: FormEvent) {
    e.preventDefault()
    if (!supabase) { setNotice('Supabase is not configured yet. Add your project URL and publishable key to the deployment environment.'); return }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) setNotice(error.message)
    else { setAuthOpen(false); setNotice('Welcome back!') }
  }
  async function signUp(e: FormEvent) {
    e.preventDefault()
    if (!supabase) { setNotice('Supabase is not configured yet. Add your project URL and publishable key to the deployment environment.'); return }
    setLoading(true)
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim() } } })
    setLoading(false)
    setNotice(error ? error.message : 'Account created. Check your email if confirmation is enabled.')
  }
  async function signOut() { await supabase?.auth.signOut(); setProfile(null) }
  const nav = [{ label: 'Overview', icon: Home }, { label: 'Notifications', icon: Bell }, { label: 'Exams', icon: GraduationCap }, { label: 'Subjects', icon: BookOpen }, { label: 'Practice', icon: Brain }, { label: 'Saved Questions', icon: Bookmark }, { label: 'My Progress', icon: TrendingUp }, ...(profile && ['admin', 'super_admin'].includes(profile.role || '') ? [{ label: 'Admin Studio', icon: Settings }] : [])]
  return <div className="app-shell">
    {!authReady ? <div className="app-loading"><div className="brand-mark"><GraduationCap size={24}/></div><strong>TutorGem</strong><span>Preparing your learning space…</span></div> : !profile ? <PublicHome client={supabase} onSignIn={() => { setIsSignUp(false); setAuthOpen(true) }} onSignUp={() => { setIsSignUp(true); setAuthOpen(true) }}/> : <>
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><GraduationCap size={24}/></div><div><strong>TutorGem</strong><small>LEARN • PRACTISE • EXCEL</small></div><button className="close-nav" onClick={() => setMobileNav(false)}><X/></button></div>
      <div className="nav-caption">LEARNING SPACE</div>
      <nav>{nav.map(item => <button key={item.label} className={active === item.label ? 'nav-item selected' : 'nav-item'} onClick={() => { setActive(item.label); setMobileNav(false) }}><item.icon size={18}/><span>{item.label}</span>{item.label === 'Practice' && <span className="nav-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Sparkles size={18}/></div><strong>Ready to level up?</strong><p>Small steps every day lead to big results.</p><button onClick={() => setActive('Practice')}>Start practising <ArrowRight size={14}/></button></div><button className={active === "Settings" ? "nav-item selected" : "nav-item"} onClick={() => { setActive("Settings"); setMobileNav(false) }}><Settings size={18}/> Settings</button><div className="sidebar-foot">A product of KOASTA Technologies</div></div>
    </aside>
    {mobileNav && <button className="scrim" onClick={() => setMobileNav(false)} aria-label="Close menu"/>}
    <main className="main-area">
      <header className="topbar"><button className="menu-button" onClick={() => setMobileNav(true)}><Menu/></button><div className="breadcrumb">Learning space <ChevronRight size={14}/> <b>{active}</b></div><div className="top-actions"><button className="icon-button" aria-label="Notifications" title="Notifications" onClick={() => setActive('Notifications')}><Bell size={19}/></button><button className="icon-button" aria-label="Search" onClick={() => setSearchOpen(true)}><Search size={19}/></button><div className="avatar">{profile?.full_name?.[0]?.toUpperCase() || 'S'}</div><div className="profile-label"><b>{profile?.full_name || 'Student'}</b><small>{profile ? 'Your learning space' : 'Guest account'}</small></div>{profile ? <button className="sign-in-link" onClick={signOut}><LogOut size={16}/> Sign out</button> : <button className="sign-in-link" onClick={() => setAuthOpen(true)}>Sign in</button>}</div></header>
      <div className="content">
        {active === 'Overview' ? <>
          <section className="welcome-row"><div><div className="eyebrow"><span/> YOUR LEARNING JOURNEY</div><h1>{greeting}, {profile?.full_name?.split(' ')[0] || 'Champion'}! <span>👋</span></h1><p>Every question you practise brings you one step closer to your goals.</p></div><button className="date-pill"><CalendarDays size={16}/> {new Intl.DateTimeFormat('en-NG', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date())}</button></section>
          <section className="hero"><div className="hero-copy"><div className="hero-tag"><Sparkles size={14}/> YOUR FUTURE STARTS HERE</div><h2>Prepare smarter.<br/><span>Achieve more.</span></h2><p>Build confidence, master your subjects and walk into every exam ready.</p><button className="hero-cta" onClick={() => setActive('Practice')}>Continue learning <ArrowRight size={17}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="book-stack"><div className="book book-a"/><div className="book book-b"/><div className="book book-c"/><div className="book-cap"><GraduationCap size={58}/></div></div><div className="float-star star-a">✦</div><div className="float-star star-b">✧</div><div className="float-note"><Target size={17}/> Dream big. Study smart.</div></div></section>
          <section className="goal-stats"><article className="goal-card"><div className="card-heading"><div><span className="section-kicker">DAILY FOCUS</span><h3>Today's goal</h3></div><span className="goal-date">20 questions</span></div><div className="goal-body"><div className="progress-ring" style={{'--progress': Math.min(100, Math.round(attemptStats.today / 20 * 100))} as CSSProperties}><div><strong>{Math.min(100, Math.round(attemptStats.today / 20 * 100))}%</strong><small>completed</small></div></div><div className="goal-text"><b>{attemptStats.today >= 20 ? 'Daily goal achieved. Excellent work!' : attemptStats.today > 0 ? "You're making progress today!" : 'Your next study session starts here.'}</b><p>Your goal is 20 answered practice questions each day. Only saved answers count towards this total.</p><div className="goal-track"><span style={{width: Math.min(100, attemptStats.today / 20 * 100) + '%'}}/></div><small>{attemptStats.today} of 20 questions answered today</small></div></div></article><div className="stats-grid">{statDefinitions.map((s, index) => { const values = [attemptStats.questions.toLocaleString(), attemptStats.streak + (attemptStats.streak === 1 ? ' day' : ' days'), attemptStats.completed ? attemptStats.average + '%' : '—', String(attemptStats.mastered)]; return <article className="stat-card" key={s.label}><div className="stat-top"><span>{s.label}</span><div className="stat-icon"><s.icon size={18}/></div></div><strong>{values[index]}</strong><small>{s.trend}</small></article> })}</div></section>
          <section className="section-block"><div className="section-heading"><div><span className="section-kicker">CHOOSE YOUR PATH</span><h3>Explore examinations</h3><p>Focused preparation for the exams that shape your future.</p></div><button className="text-action" onClick={() => setActive('Exams')}>View all exams <ArrowRight size={15}/></button></div><div className="exam-grid">{exams.map(exam => <article className={`exam-card ${exam.color}`} key={exam.name}><div className="exam-top"><div className="exam-logo"><img src={exam.logo} alt={`${exam.name} examination body logo`} loading="lazy" /></div><span className="exam-arrow"><ArrowRight size={17}/></span></div><h4>{exam.name}</h4><p className="exam-full">{exam.full}</p><div className="exam-bottom"><span>{exam.detail} · {examCounts[exam.name] || 0} available</span><span>{exam.subjects}</span></div><button className="exam-hit" onClick={() => setActive('Exams')} aria-label={`Explore ${exam.name}`}/></article>)}</div></section>
          <section className="lower-grid"><article className="panel performance"><div className="panel-heading"><div><span className="section-kicker">YOUR GROWTH</span><h3>Subject performance</h3></div><button className="dots" onClick={() => setActive('My Progress')} aria-label="View full progress">•••</button></div>{subjectRows.length ? subjectRows.map(s => <div className="subject-row" key={s.name}><div className="subject-meta"><b>{s.name}</b><strong>{s.score}% accuracy · {s.attempted} answered</strong></div><div className="subject-track"><span className={s.color} style={{width: s.score + '%'}}/></div></div>) : <p className="data-empty">Answer practice questions to see your subject accuracy here. Your results will appear automatically.</p>}</article><article className="panel tip-panel"><div className="tip-icon"><Brain size={21}/></div><span className="section-kicker">GEM OF THE DAY</span><h3>Learn a little.<br/>Every single day.</h3><p>Consistency beats cramming. A focused 30-minute study session today can make tomorrow's revision much easier.</p><button className="text-action" onClick={() => setActive('Practice')}>Put it into practice <ArrowRight size={15}/></button></article></section>
          <section className="section-block continue"><div className="section-heading"><div><span className="section-kicker">YOUR LEARNING HISTORY</span><h3>Recent examination</h3></div><button className="text-action" onClick={() => setActive('My Progress')}>View progress <ArrowRight size={15}/></button></div>{recentAttempt ? <div className="practice-row"><div className="practice-symbol"><BookOpen/></div><div className="practice-info"><b>{recentAttempt.title}</b><span>Completed {new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(recentAttempt.submittedAt))}</span></div><div className="practice-progress"><span>Last score</span><b>{recentAttempt.score}%</b></div><button className="round-arrow" onClick={() => setActive('My Progress')} aria-label="View examination progress"><ArrowRight/></button></div> : <div className="data-empty">Your completed examinations will appear here. Start a practice paper to build your learning history.</div>}</section>
        </> : active === 'Exams' && supabase ? <ExamExperience client={supabase} onMessage={setNotice}/> : active === 'Practice' && supabase ? (requestedQuestionId ? <ExamExperience client={supabase} initialQuestionId={requestedQuestionId} onClearQuestion={() => setRequestedQuestionId(null)} onMessage={setNotice}/> : <TimedSessionExperience client={supabase} onMessage={setNotice}/>) : active === 'Subjects' && supabase ? <Subjects client={supabase} onExploreExams={() => setActive('Exams')}/> : active === 'Saved Questions' && supabase ? <SavedQuestions client={supabase} onMessage={setNotice}/> : active === 'My Progress' && supabase ? <MyProgress client={supabase}/> : active === 'Admin Studio' && profile && ['admin', 'super_admin'].includes(profile.role || '') && supabase ? <AdminStudio client={supabase} onMessage={setNotice}/> : active === 'Settings' && supabase ? <SettingsPage client={supabase} onMessage={setNotice}/> : active === 'Notifications' && supabase ? <NotificationsPage client={supabase} onMessage={setNotice} onNavigate={setActive}/> : <section className="empty-section"><div className="empty-icon"><BookOpen size={30}/></div><span className="section-kicker">TUTORGEM LEARNING SPACE</span><h2>{active}</h2><p>This learning area is being connected to your examination library and student records.</p><button className="hero-cta" onClick={() => setActive('Overview')}>Back to overview <ArrowRight size={16}/></button></section>}
        <footer className="footer">© {new Date().getFullYear()} TutorGem <span>Made for the next generation of achievers.</span></footer>
      </div>
    </main>
    </>}
    {searchOpen && supabase && <GlobalSearch client={supabase} onClose={() => setSearchOpen(false)} onNavigate={setActive} onOpenQuestion={questionId => { setRequestedQuestionId(questionId); setActive('Practice') }}/>} 
    {authOpen && <div className="modal-backdrop" onClick={() => setAuthOpen(false)}><form className="auth-modal" onSubmit={isSignUp ? signUp : signIn} onClick={e => e.stopPropagation()}><button type="button" className="modal-close" onClick={() => setAuthOpen(false)}><X/></button><div className="brand-mark modal-mark"><GraduationCap/></div><h2>Welcome to TutorGem</h2><p>Sign in and continue your learning journey.</p>{isSignUp && <label className="signup-name">Full name<input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name"/></label>}<label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password"/></label><button className="hero-cta full-button" disabled={loading}>{loading ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'} <ArrowRight size={16}/></button><button type="button" className="text-action signup-link" onClick={() => setIsSignUp(value => !value)}>{isSignUp ? 'Already have an account? Sign in' : 'Create a student account'}</button>{notice && <div className="notice">{notice}</div>}</form></div>}
    {notice && !authOpen && <div className="toast" onClick={() => setNotice('')}>{notice}</div>}
    {!isSupabaseConfigured && <div className="config-hint">Preview mode · Connect Supabase to enable student accounts and live data</div>}
  </div>
}