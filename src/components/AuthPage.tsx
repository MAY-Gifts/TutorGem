import { ArrowRight, BookOpen, CheckCircle2, Eye, EyeOff, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

type Props = {
  mode: 'login' | 'signup'
  email: string
  password: string
  fullName: string
  loading: boolean
  notice: string
  onEmail: (value: string) => void
  onPassword: (value: string) => void
  onFullName: (value: string) => void
  onSubmit: (event: FormEvent) => void
  onSwitch: (mode: 'login' | 'signup') => void
  onHome: () => void
}

export default function AuthPage({ mode, email, password, fullName, loading, notice, onEmail, onPassword, onFullName, onSubmit, onSwitch, onHome }: Props) {
  const [showPassword, setShowPassword] = useState(false)
  const signup = mode === 'signup'
  return <main className="tg-auth-page">
    <div className="tg-auth-orb tg-auth-orb-one"/><div className="tg-auth-orb tg-auth-orb-two"/>
    <section className="tg-auth-brand-panel">
      <button className="tg-auth-brand" onClick={onHome}><img src="/tutorgem-logo.svg" alt=""/><span><b>TutorGem</b><small>LEARN · PRACTISE · EXCEL</small></span></button>
      <div className="tg-auth-brand-content">
        <span className="tg-auth-eyebrow"><Sparkles size={15}/> YOUR NEXT CHAPTER STARTS HERE</span>
        <h1>{signup ? 'Give your goals a place to grow.' : 'Good to have you back.'}</h1>
        <p>{signup ? 'Build a stronger study routine, practise with purpose and keep your progress in view.' : 'Pick up where you left off. Your next breakthrough could be one practice session away.'}</p>
        <div className="tg-auth-feature-list">
          <span><CheckCircle2/> Focused JAMB, WAEC and NECO practice</span>
          <span><CheckCircle2/> Progress that helps you study smarter</span>
          <span><CheckCircle2/> A personal space for your learning journey</span>
        </div>
      </div>
      <div className="tg-auth-brand-foot"><span>Small steps. Stronger results.</span><span>© {new Date().getFullYear()} TutorGem</span></div>
      <div className="tg-auth-decoration"><div className="tg-auth-book"><BookOpen size={68}/></div><span className="tg-auth-float tg-auth-float-a">✦</span><span className="tg-auth-float tg-auth-float-b">✧</span><i/><i/><i/></div>
    </section>
    <section className="tg-auth-form-panel">
      <div className="tg-auth-form-wrap">
        <button className="tg-auth-mobile-brand" onClick={onHome}><img src="/tutorgem-logo.svg" alt=""/> TutorGem</button>
        <div className="tg-auth-form-heading"><span>{signup ? 'CREATE YOUR ACCOUNT' : 'STUDENT SIGN IN'}</span><h2>{signup ? 'Start your journey.' : 'Welcome back.'}</h2><p>{signup ? 'A few details and you’re ready to begin.' : 'Sign in to continue to your learning space.'}</p></div>
        <form className="tg-auth-form" onSubmit={onSubmit}>
          {signup && <label>Full name<input autoComplete="name" value={fullName} onChange={e => onFullName(e.target.value)} placeholder="Enter your full name" required/></label>}
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={e => onEmail(e.target.value)} placeholder="you@example.com" required/></label>
          <label>Password<div className="tg-auth-password"><input type={showPassword ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} minLength={6} value={password} onChange={e => onPassword(e.target.value)} placeholder="At least 6 characters" required/><button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff/> : <Eye/>}</button></div></label>
          <button className="tg-auth-submit" disabled={loading}>{loading ? 'Please wait…' : signup ? 'Create student account' : 'Sign in to TutorGem'} <ArrowRight size={18}/></button>
          {notice && <div className={notice.toLowerCase().includes('created') ? 'tg-auth-notice success' : 'tg-auth-notice'}>{notice}</div>}
        </form>
        <div className="tg-auth-switch">{signup ? 'Already have an account?' : 'New to TutorGem?'} <button onClick={() => onSwitch(signup ? 'login' : 'signup')}>{signup ? 'Sign in' : 'Create an account'}</button></div>
        <button className="tg-auth-back" onClick={onHome}>← Back to TutorGem home</button>
        <div className="tg-auth-secure">Your learning space, built around your goals.</div>
      </div>
    </section>
  </main>
}