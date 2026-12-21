import { useCallback, useEffect, useState } from 'react'
import { Bell, BellOff, Check, CheckCheck, Clock3, LoaderCircle, RefreshCw, Save, Trash2, Smartphone } from 'lucide-react'
import { disableWebPush, enableWebPush, getWebPushState } from '../lib/web-push'

type NotificationRow = {
  id: string
  type: string
  title: string
  message: string
  action_label: string | null
  action_path: string | null
  read_at: string | null
  created_at: string
}

type ReminderPrefs = {
  enabled: boolean
  reminder_days: number[]
  reminder_time: string
  daily_goal: number
  daily_goal_reminders: boolean
}

const defaultPrefs: ReminderPrefs = {
  enabled: false,
  reminder_days: [1, 2, 3, 4, 5, 6, 7],
  reminder_time: '18:00',
  daily_goal: 20,
  daily_goal_reminders: true
}
const weekdays = [{ value: 1, label: 'Mon' }, { value: 2, label: 'Tue' }, { value: 3, label: 'Wed' }, { value: 4, label: 'Thu' }, { value: 5, label: 'Fri' }, { value: 6, label: 'Sat' }, { value: 7, label: 'Sun' }]
const relativeDate = (value: string) => {
  const date = new Date(value)
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return date.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' })
  return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
}

export default function NotificationsPage({ client, onMessage, onNavigate }: { client: any; onMessage: (message: string) => void; onNavigate: (page: string) => void }) {
  const [items, setItems] = useState<NotificationRow[]>([])
  const [prefs, setPrefs] = useState<ReminderPrefs>(defaultPrefs)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [pushSupported, setPushSupported] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushPermission, setPushPermission] = useState<string>('default')
  const [pushBusy, setPushBusy] = useState(false)
  const unread = items.filter(item => !item.read_at).length

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data: auth, error: authError } = await client.auth.getUser()
    if (authError || !auth.user) {
      setError('Sign in to view notifications and manage study reminders.')
      setLoading(false)
      return
    }
    try {
      const pushState = await getWebPushState()
      setPushSupported(pushState.supported)
      setPushEnabled(pushState.enabled)
      setPushPermission(pushState.permission)
    } catch {
      setPushSupported(false)
      setPushEnabled(false)
    }
    const [notificationResult, preferenceResult] = await Promise.all([
      client.from('notifications').select('id,type,title,message,action_label,action_path,read_at,created_at').order('created_at', { ascending: false }).limit(50),
      client.from('study_reminder_preferences').select('enabled,reminder_days,reminder_time,daily_goal,daily_goal_reminders').eq('user_id', auth.user.id).maybeSingle()
    ])
    if (notificationResult.error) {
      setError('Your notification centre could not be loaded. Please refresh and try again.')
    } else {
      setItems((notificationResult.data || []) as NotificationRow[])
    }
    if (preferenceResult.error) {
      setError('Your reminder settings could not be loaded. Please refresh and try again.')
    } else if (preferenceResult.data) {
      const row = preferenceResult.data
      setPrefs({ enabled: row.enabled, reminder_days: row.reminder_days || defaultPrefs.reminder_days, reminder_time: String(row.reminder_time || '18:00').slice(0, 5), daily_goal: row.daily_goal || 20, daily_goal_reminders: row.daily_goal_reminders })
    }
    setLoading(false)
  }, [client])

  useEffect(() => { void load() }, [load])

  async function savePreferences(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { data: auth, error: authError } = await client.auth.getUser()
    if (authError || !auth.user) { onMessage('Your session has expired. Please sign in again.'); return }
    if (prefs.reminder_days.length === 0) { onMessage('Choose at least one day for your study schedule.'); return }
    setSaving(true)
    const { error: saveError } = await client.from('study_reminder_preferences').upsert({
      user_id: auth.user.id,
      enabled: prefs.enabled,
      reminder_days: prefs.reminder_days,
      reminder_time: prefs.reminder_time,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Lagos',
      daily_goal: prefs.daily_goal,
      daily_goal_reminders: prefs.daily_goal_reminders,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' })
    setSaving(false)
    if (saveError) { onMessage('Could not save reminder preferences: ' + saveError.message); return }
    onMessage('Your study reminder preferences have been saved.')
  }

  async function toggleDevicePush() {
    setPushBusy(true)
    try {
      if (pushEnabled) {
        await disableWebPush(client)
        setPushEnabled(false)
        onMessage('Device notifications have been disabled on this browser.')
      } else {
        await enableWebPush(client)
        setPushEnabled(true)
        setPushPermission('granted')
        onMessage('This device is now subscribed to TutorGem notifications.')
      }
    } catch (pushError) {
      onMessage(pushError instanceof Error ? pushError.message : 'Could not update device notification settings.')
    } finally {
      setPushBusy(false)
    }
  }

  async function markRead(item: NotificationRow) {
    if (item.read_at) return
    const now = new Date().toISOString()
    const { error: updateError } = await client.from('notifications').update({ read_at: now }).eq('id', item.id)
    if (updateError) { onMessage('Could not update this notification.'); return }
    setItems(current => current.map(row => row.id === item.id ? { ...row, read_at: now } : row))
  }

  async function markAllRead() {
    const { error: updateError } = await client.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null)
    if (updateError) { onMessage('Could not mark notifications as read.'); return }
    setItems(current => current.map(row => ({ ...row, read_at: row.read_at || new Date().toISOString() })))
  }

  async function removeNotification(id: string) {
    const { error: deleteError } = await client.from('notifications').delete().eq('id', id)
    if (deleteError) { onMessage('Could not delete this notification.'); return }
    setItems(current => current.filter(row => row.id !== id))
  }

  if (loading) return <section className="notifications-page"><div className="notifications-state"><LoaderCircle className="notifications-spin" size={26}/><b>Loading your notifications…</b></div></section>

  return <section className="notifications-page">
    <div className="notifications-heading"><div><span className="section-kicker">STAY ON TRACK</span><h1>Notifications</h1><p>Your exam updates and personal study reminders, all in one place.</p></div><button className="notifications-refresh" onClick={() => void load()}><RefreshCw size={14}/> Refresh</button></div>
    {error && <div className="notifications-error">{error}</div>}
    <div className="notifications-layout">
      <article className="notifications-card inbox-card">
        <div className="notifications-card-head"><div><span className="section-kicker">YOUR INBOX</span><h3>Recent activity <span className="notification-count">{unread} unread</span></h3></div>{unread > 0 && <button className="notifications-text-action" onClick={() => void markAllRead()}><CheckCheck size={15}/> Mark all read</button>}</div>
        {items.length ? <div className="notification-list">{items.map(item => <div className={item.read_at ? 'notification-item' : 'notification-item unread'} key={item.id}><div className="notification-symbol">{item.type === 'exam_completed' ? <Check size={17}/> : <Bell size={17}/>}</div><div className="notification-copy"><div className="notification-title-row"><b>{item.title}</b><time>{relativeDate(item.created_at)}</time></div><p>{item.message}</p><div className="notification-actions">{item.action_path && <button onClick={() => { void markRead(item); onNavigate(item.action_path || 'Overview') }}>{item.action_label || 'Open'} <span>→</span></button>}{!item.read_at && <button onClick={() => void markRead(item)}>Mark read</button>}</div></div><button className="notification-delete" aria-label="Delete notification" onClick={() => void removeNotification(item.id)}><Trash2 size={15}/></button></div>)}</div> : <div className="notifications-empty"><div><BellOff size={24}/></div><b>You're all caught up</b><span>Important exam updates will appear here automatically.</span></div>}
      </article>

      <form className="notifications-card reminder-card" onSubmit={savePreferences}>
        <div className="notifications-card-head"><div><span className="section-kicker">BUILD CONSISTENCY</span><h3>Study reminders</h3></div><div className="reminder-icon"><Clock3 size={19}/></div></div>
        <p className="reminder-intro">Choose when TutorGem should remind you to return to your studies.</p>
        <label className="reminder-toggle"><span><b>Study reminders</b><small>Enable your weekly study schedule</small></span><input type="checkbox" checked={prefs.enabled} onChange={event => setPrefs(value => ({ ...value, enabled: event.target.checked }))}/></label>
        <div className="reminder-field"><span>Reminder days</span><div className="weekday-picker">{weekdays.map(day => <button type="button" key={day.value} className={prefs.reminder_days.includes(day.value) ? 'weekday selected' : 'weekday'} onClick={() => setPrefs(value => ({ ...value, reminder_days: value.reminder_days.includes(day.value) ? value.reminder_days.filter(dayValue => dayValue !== day.value) : [...value.reminder_days, day.value].sort((a,b) => a-b) }))}>{day.label}</button>)}</div></div>
        <label className="reminder-field">Preferred time<input type="time" value={prefs.reminder_time} onChange={event => setPrefs(value => ({ ...value, reminder_time: event.target.value }))}/></label>
        <label className="reminder-field">Daily question goal<input type="number" min="1" max="200" required value={prefs.daily_goal} onChange={event => setPrefs(value => ({ ...value, daily_goal: Number(event.target.value) }))}/></label>
        <label className="reminder-toggle goal-toggle"><span><b>Daily goal nudges</b><small>Include your daily target in reminder planning</small></span><input type="checkbox" checked={prefs.daily_goal_reminders} onChange={event => setPrefs(value => ({ ...value, daily_goal_reminders: event.target.checked }))}/></label>
        <div className="reminder-disclosure"><Bell size={15}/><span>TutorGem checks your saved schedule every five minutes and adds due reminders to your in-app inbox. Alerts while the browser is closed still require the separate push-notification setup.</span></div>
        <div className="push-device-panel">
          <div className="push-device-copy"><div className="push-device-icon"><Smartphone size={17}/></div><div><b>Device notifications</b><small>{!pushSupported ? 'This browser does not support web push.' : pushEnabled ? 'This device is subscribed to TutorGem alerts.' : pushPermission === 'denied' ? 'Notifications are blocked in browser settings.' : 'Get exam results and study reminders even when TutorGem is closed.'}</small></div></div>
          {pushSupported && <button type="button" className={pushEnabled ? 'push-device-button enabled' : 'push-device-button'} disabled={pushBusy || (!pushEnabled && pushPermission === 'denied')} onClick={() => void toggleDevicePush()}>{pushBusy ? <LoaderCircle className="notifications-spin" size={14}/> : <Bell size={14}/>} {pushBusy ? 'Please wait…' : pushEnabled ? 'Disable on this device' : 'Enable device notifications'}</button>}
        </div>
        <button className="notifications-save" disabled={saving}>{saving ? <LoaderCircle className="notifications-spin" size={15}/> : <Save size={15}/>} Save reminder settings</button>
      </form>
    </div>
  </section>
}
