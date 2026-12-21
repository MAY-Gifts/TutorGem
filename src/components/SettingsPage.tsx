import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, KeyRound, LoaderCircle, LockKeyhole, Mail, RefreshCw, Save, ShieldCheck, UserRound } from 'lucide-react'

type ProfileRow = { full_name: string; role: string; exam_goal: string | null }

export default function SettingsPage({ client, onMessage }: { client: any; onMessage: (message: string) => void }) {
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('undecided')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [error, setError] = useState('')

  const loadSettings = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data: authData, error: authError } = await client.auth.getUser()
    if (authError || !authData.user) {
      setError('Sign in to manage your account settings.')
      setLoading(false)
      return
    }
    setEmail(authData.user.email || '')
    const { data, error: profileError } = await client.from('profiles').select('full_name, role, exam_goal').eq('id', authData.user.id).maybeSingle()
    if (profileError || !data) {
      setError('Your account profile could not be loaded. Please try again.')
      setLoading(false)
      return
    }
    const row = data as ProfileRow
    setProfile(row)
    setName(row.full_name || '')
    setGoal(row.exam_goal || 'undecided')
    setLoading(false)
  }, [client])

  useEffect(() => { void loadSettings() }, [loadSettings])

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile) return
    const cleanName = name.trim()
    if (cleanName.length < 2) { onMessage('Please enter a name with at least 2 characters.'); return }
    setSavingProfile(true)
    const { data: userData, error: userError } = await client.auth.getUser()
    if (userError || !userData.user) {
      onMessage('Your session has expired. Please sign in again.')
      setSavingProfile(false)
      return
    }
    const { error: updateError } = await client.from('profiles').update({ full_name: cleanName, exam_goal: goal === 'undecided' ? null : goal, updated_at: new Date().toISOString() }).eq('id', userData.user.id)
    setSavingProfile(false)
    if (updateError) { onMessage(updateError.message); return }
    setName(cleanName)
    setProfile({ ...profile, full_name: cleanName, exam_goal: goal === 'undecided' ? null : goal })
    onMessage('Your profile settings have been saved.')
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (newPassword.length < 8) { onMessage('Use a password with at least 8 characters.'); return }
    if (newPassword !== confirmPassword) { onMessage('The new passwords do not match.'); return }
    setSavingPassword(true)
    const payload: { password: string; current_password?: string } = { password: newPassword }
    if (currentPassword) payload.current_password = currentPassword
    const { error: updateError } = await client.auth.updateUser(payload)
    setSavingPassword(false)
    if (updateError) { onMessage(updateError.message); return }
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    onMessage('Your password has been updated successfully.')
  }

  if (loading) return <section className="settings-state"><LoaderCircle className="settings-spin" size={25}/><b>Loading your settings…</b></section>
  if (error) return <section className="settings-state"><ShieldCheck size={27}/><b>{error}</b><button className="settings-refresh" onClick={() => void loadSettings()}><RefreshCw size={14}/> Try again</button></section>

  return <section className="settings-page">
    <div className="settings-heading"><div><span className="section-kicker">YOUR ACCOUNT</span><h1>Settings</h1><p>Keep your profile and sign-in details up to date.</p></div><button className="settings-refresh" onClick={() => void loadSettings()}><RefreshCw size={14}/> Refresh</button></div>
    <div className="settings-grid">
      <form className="settings-card" onSubmit={saveProfile}>
        <div className="settings-card-head"><div className="settings-icon"><UserRound size={19}/></div><div><h3>Student profile</h3><p>Personalise your learning profile.</p></div></div>
        <label className="settings-field">Full name<input value={name} onChange={event => setName(event.target.value)} maxLength={100} required placeholder="Your full name"/></label>
        <label className="settings-field">Exam goal<select value={goal} onChange={event => setGoal(event.target.value)}><option value="undecided">Not decided yet</option><option value="JAMB">JAMB</option><option value="WAEC">WAEC</option><option value="NECO">NECO</option></select></label>
        <div className="settings-note"><CheckCircle2 size={15}/> Your goal helps TutorGem tailor your learning experience.</div>
        <button className="settings-primary" disabled={savingProfile}>{savingProfile ? <LoaderCircle className="settings-spin" size={16}/> : <Save size={16}/>} Save profile</button>
      </form>
      <div className="settings-card">
        <div className="settings-card-head"><div className="settings-icon"><ShieldCheck size={19}/></div><div><h3>Account details</h3><p>These details identify your TutorGem account.</p></div></div>
        <div className="settings-readonly"><Mail size={16}/><div><small>Email address</small><b>{email || 'Not available'}</b></div></div>
        <div className="settings-readonly"><LockKeyhole size={16}/><div><small>Account role</small><b>{profile?.role === 'super_admin' ? 'Super Admin' : profile?.role === 'admin' ? 'Administrator' : 'Student'}</b></div></div>
        <div className="settings-note"><ShieldCheck size={15}/> Account role is protected and cannot be changed here.</div>
      </div>
      <form className="settings-card settings-password-card" onSubmit={changePassword}>
        <div className="settings-card-head"><div className="settings-icon"><KeyRound size={19}/></div><div><h3>Change password</h3><p>Choose a strong password you don't use elsewhere.</p></div></div>
        <label className="settings-field">Current password <span className="settings-optional">if required by your account</span><input type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} placeholder="Current password"/></label>
        <label className="settings-field">New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={event => setNewPassword(event.target.value)} required placeholder="At least 8 characters"/></label>
        <label className="settings-field">Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required placeholder="Enter the new password again"/></label>
        <div className="settings-note"><LockKeyhole size={15}/> Password changes are handled securely by Supabase Auth.</div>
        <button className="settings-primary" disabled={savingPassword}>{savingPassword ? <LoaderCircle className="settings-spin" size={16}/> : <KeyRound size={16}/>} Update password</button>
      </form>
    </div>
  </section>
}
