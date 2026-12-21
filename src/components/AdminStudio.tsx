import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { BookOpen, Plus, RefreshCw, Send, ShieldCheck, Layers3, FileQuestion, Eye, EyeOff } from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'

type Subject = { id: string; name: string; is_active: boolean }
type Exam = { id: string; title: string; exam_type: string; duration_minutes: number; total_questions: number; is_published: boolean };
type AdminQuestion = { id: string; subject_id: string; subject_name: string; exam_type: string; topic: string | null; question_text: string; options: string[]; correct_option: number; explanation: string; difficulty: string; is_published: boolean };
type BankHealth = { subject_id: string; subject_name: string; jamb_unique: number; waec_unique: number; neco_unique: number; post_utme_unique: number };
type AdminUser = { id: string; full_name: string | null; email: string | null; role: string; exam_goal: string | null; created_at: string };
type AdminActivity = { id: string; activity_type: string; label: string; exam_type: string; mode?: string; status: string; score: number | null; total_questions: number; created_at: string; submitted_at: string | null; full_name: string; email: string }
type Props = { client: SupabaseClient; onMessage: (message: string) => void }

const categories = ['JAMB', 'WAEC', 'NECO', 'POST_UTME', 'GENERAL']
const emptyQuestion = { subject_id: '', exam_id: '', exam_type: 'JAMB', topic: '', question_text: '', options: ['', '', '', ''], correct_option: '0', explanation: '', difficulty: 'medium' }

export default function AdminStudio({ client, onMessage }: Props) {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [exams, setExams] = useState<Exam[]>([])
  const [questionRows, setQuestionRows] = useState<AdminQuestion[]>([])
  const [questionSearch, setQuestionSearch] = useState('')
  const [bulkJson, setBulkJson] = useState('')
  const [editingQuestionId, setEditingQuestionId] = useState('')
  const [bankHealth, setBankHealth] = useState<BankHealth[]>([])
  const [userRows, setUserRows] = useState<AdminUser[]>([])
  const [activityRows, setActivityRows] = useState<AdminActivity[]>([])
  const [canManageRoles, setCanManageRoles] = useState(false)
  const [currentUserId, setCurrentUserId] = useState('')
  const [tab, setTab] = useState<'subjects' | 'exams' | 'questions' | 'bank' | 'users' | 'activity'>('subjects')
  const [subjectName, setSubjectName] = useState('')
  const [subjectDescription, setSubjectDescription] = useState('')
  const [exam, setExam] = useState({ title: '', exam_type: 'JAMB', duration_minutes: '120', description: '', instructions: '' })
  const [question, setQuestion] = useState(emptyQuestion)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  async function refresh() {
    setLoading(true)
    const [{ data: subjectRows, error: subjectError }, { data: examRows, error: examError }, { data: questionData, error: questionError }, { data: healthRows, error: healthError }] = await Promise.all([
      client.from('subjects').select('id,name,is_active').order('sort_order').order('name'),
      client.from('exams').select('id,title,exam_type,duration_minutes,total_questions,is_published').order('created_at', { ascending: false }),
      client.functions.invoke('admin-content', { body: { action: 'list_questions', limit: 100 } }),
      client.rpc('get_question_bank_health')
    ])
    if (subjectError || examError || questionError || healthError) onMessage(subjectError?.message || examError?.message || questionError?.message || healthError?.message || 'Could not load content.')
    setSubjects(subjectRows || [])
    setExams(examRows || [])
    setQuestionRows((questionData?.questions || []) as AdminQuestion[])
    setBankHealth((healthRows || []) as BankHealth[])
    setLoading(false)
  }
  useEffect(() => { void refresh() }, [])

  async function invoke(payload: Record<string, unknown>) {
    const { data, error } = await client.functions.invoke('admin-content', { body: payload })
    if (error) throw new Error(error.message)
    if (data?.error) throw new Error(data.error)
    return data
  }
  async function loadUsers() {
    setLoading(true)
    try { const result = await invoke({ action: 'list_users' }); setUserRows(result.users || []); setCanManageRoles(!!result.can_manage_roles); setCurrentUserId(result.current_user_id || '') }
    catch (error) { onMessage(error instanceof Error ? error.message : 'Could not load users.') }
    setLoading(false)
  }
  async function loadActivity() {
    setLoading(true)
    try { const result = await invoke({ action: 'list_activity' }); setActivityRows(result.activity || []) }
    catch (error) { onMessage(error instanceof Error ? error.message : 'Could not load examination activity.') }
    setLoading(false)
  }
  async function changeUserRole(item: AdminUser, role: string) {
    if (!canManageRoles || item.id === currentUserId) return
    if (!window.confirm(`Change ${item.full_name || item.email || 'this account'} to the ${role} role?`)) return
    setBusy(true)
    try { await invoke({ action: 'set_user_role', user_id: item.id, role }); onMessage('User role updated.'); await loadUsers() }
    catch (error) { onMessage(error instanceof Error ? error.message : 'Could not update user role.') }
    setBusy(false)
  }

  async function createSubject(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await invoke({ action: 'create_subject', name: subjectName, description: subjectDescription })
      setSubjectName(''); setSubjectDescription('')
      onMessage('Subject created successfully.')
      await refresh()
    } catch (error) { onMessage(error instanceof Error ? error.message : 'Could not create subject.') }
    setBusy(false)
  }
  async function setSubjectActive(item: Subject) {
    setBusy(true)
    try {
      await invoke({ action: 'set_subject_active', subject_id: item.id, is_active: !item.is_active })
      onMessage(item.is_active ? 'Subject deactivated.' : 'Subject reactivated.')
      await refresh()
    } catch (error) { onMessage(error instanceof Error ? error.message : 'Could not update subject.') }
    setBusy(false)
  }
  async function createExam(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await invoke({ action: 'create_exam', ...exam, duration_minutes: Number(exam.duration_minutes) })
      setExam({ title: '', exam_type: 'JAMB', duration_minutes: '120', description: '', instructions: '' })
      onMessage('Exam created as a draft. Add questions before publishing.')
      await refresh()
    } catch (error) { onMessage(error instanceof Error ? error.message : 'Could not create exam.') }
    setBusy(false)
  }
  async function createQuestion(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await invoke({ ...question, action: editingQuestionId ? 'update_question' : 'create_question', question_id: editingQuestionId || undefined, correct_option: Number(question.correct_option) })
      setQuestion({ ...emptyQuestion, exam_type: question.exam_type, subject_id: question.subject_id })
      setEditingQuestionId('')
      onMessage(editingQuestionId ? 'Question updated. Its verification status has been returned to editorial review.' : 'Question saved with a private answer key and provenance record.')
      await refresh()
    } catch (error) { onMessage(error instanceof Error ? error.message : 'Could not save question.') }
    setBusy(false)
  }
  function startEditing(item: AdminQuestion) {
    setEditingQuestionId(item.id)
    setQuestion({ subject_id: item.subject_id, exam_id: '', exam_type: item.exam_type, topic: item.topic || '', question_text: item.question_text, options: item.options, correct_option: String(item.correct_option), explanation: item.explanation || '', difficulty: item.difficulty })
    setTab('questions')
  }
  async function importQuestions() {
    let items: unknown
    try { items = JSON.parse(bulkJson) } catch { onMessage('The bulk import must be valid JSON.'); return }
    if (!Array.isArray(items) || items.length < 1 || items.length > 100) { onMessage('Paste a JSON array containing 1 to 100 questions.'); return }
    setBusy(true)
    try {
      const result = await invoke({ action: 'bulk_import_questions', items })
      setBulkJson('')
      onMessage(`${result.imported_count} questions imported with private answer keys and provenance.`)
      await refresh()
    } catch (error) { onMessage(error instanceof Error ? error.message : 'Bulk import failed.') }
    setBusy(false)
  }
  async function archiveQuestion(item: AdminQuestion) {
    if (!window.confirm('Archive this question? It will no longer appear in student practice. Existing published exam links must be removed first.')) return
    setBusy(true)
    try { await invoke({ action: 'archive_question', question_id: item.id }); onMessage('Question archived. Its record and provenance have been retained.'); await refresh() }
    catch (error) { onMessage(error instanceof Error ? error.message : 'Could not archive question.') }
    setBusy(false)
  }
  const filteredQuestions = questionRows.filter(item => [item.question_text, item.subject_name, item.exam_type, item.topic || ''].join(' ').toLowerCase().includes(questionSearch.toLowerCase()))

  async function togglePublish(item: Exam) {
    setBusy(true)
    try {
      await invoke({ action: 'set_exam_published', exam_id: item.id, is_published: !item.is_published })
      onMessage(item.is_published ? 'Exam moved back to draft.' : 'Exam published and now available to students.')
      await refresh()
    } catch (error) { onMessage(error instanceof Error ? error.message : 'Could not update exam.') }
    setBusy(false)
  }

  return <section className="admin-studio">
    <div className="admin-heading"><div><span className="section-kicker">CONTENT MANAGEMENT</span><h2>Admin Studio</h2><p>Create your learning library and manage examination content.</p></div><div className="admin-secure"><ShieldCheck size={17}/> Super Admin</div></div>
    <div className="admin-summary">
      <div><span><BookOpen size={17}/></span><small>Subjects</small><b>{subjects.length}</b></div>
      <div><span><Layers3 size={17}/></span><small>Exams</small><b>{exams.length}</b></div>
      <div><span><FileQuestion size={17}/></span><small>Published exams</small><b>{exams.filter(x => x.is_published).length}</b></div>
    </div>
    <div className="admin-tabs">
      <button className={tab === 'subjects' ? 'active' : ''} onClick={() => setTab('subjects')}>Subjects</button>
      <button className={tab === 'exams' ? 'active' : ''} onClick={() => setTab('exams')}>Exams</button>
      <button className={tab === 'questions' ? 'active' : ''} onClick={() => setTab('questions')}>Question bank</button>
      <button className={tab === 'bank' ? 'active' : ''} onClick={() => setTab('bank')}>Bank health</button>
      <button className={tab === 'users' ? 'active' : ''} onClick={() => { setTab('users'); void loadUsers() }}>Users</button>
      <button className={tab === 'activity' ? 'active' : ''} onClick={() => { setTab('activity'); void loadActivity() }}>Activity</button>
      <button className="admin-refresh" onClick={() => tab === 'users' ? void loadUsers() : tab === 'activity' ? void loadActivity() : void refresh()} title="Refresh"><RefreshCw size={15}/></button>
    </div>
    {tab === 'subjects' && <div className="admin-columns">
      <form className="admin-form" onSubmit={createSubject}><h3><Plus size={17}/> Add a subject</h3><label>Subject name<input required value={subjectName} onChange={e => setSubjectName(e.target.value)} placeholder="e.g. Mathematics"/></label><label>Description<textarea value={subjectDescription} onChange={e => setSubjectDescription(e.target.value)} placeholder="Short description (optional)"/></label><button className="hero-cta" disabled={busy}>Create subject <Plus size={15}/></button></form>
      <div className="admin-list"><h3>Subject library <span>{subjects.length}</span></h3>{loading ? <p className="data-empty">Loading subjects…</p> : subjects.length ? subjects.map(s => <div className="admin-list-row" key={s.id}><div className="admin-list-icon"><BookOpen size={17}/></div><b>{s.name}</b><span className={s.is_active ? 'status-live' : 'status-draft'}>{s.is_active ? 'Active' : 'Inactive'}</span><button type="button" className="publish-toggle" disabled={busy} onClick={() => void setSubjectActive(s)}>{s.is_active ? 'Deactivate' : 'Activate'}</button></div>) : <p className="data-empty">No subjects yet. Add your first subject to start building the library.</p>}</div>
    </div>}
    {tab === 'exams' && <div className="admin-columns">
      <form className="admin-form" onSubmit={createExam}><h3><Plus size={17}/> Create an exam</h3><label>Exam title<input required value={exam.title} onChange={e => setExam({ ...exam, title: e.target.value })} placeholder="e.g. JAMB Mathematics Mock 1"/></label><label>Exam category<select value={exam.exam_type} onChange={e => setExam({ ...exam, exam_type: e.target.value })}>{categories.map(x => <option key={x}>{x}</option>)}</select></label><label>Duration (minutes)<input type="number" min="1" max="600" required value={exam.duration_minutes} onChange={e => setExam({ ...exam, duration_minutes: e.target.value })}/></label><label>Description<textarea value={exam.description} onChange={e => setExam({ ...exam, description: e.target.value })} placeholder="What students should expect"/></label><label>Instructions<textarea value={exam.instructions} onChange={e => setExam({ ...exam, instructions: e.target.value })} placeholder="Instructions shown before the exam"/></label><button className="hero-cta" disabled={busy}>Create draft exam <Plus size={15}/></button></form>
      <div className="admin-list"><h3>Examination library <span>{exams.length}</span></h3>{loading ? <p className="data-empty">Loading exams…</p> : exams.length ? exams.map(item => <div className="admin-exam-row" key={item.id}><div className="admin-exam-main"><b>{item.title}</b><small>{item.exam_type} · {item.duration_minutes} min · {item.total_questions} questions</small></div><button className={item.is_published ? 'publish-toggle live' : 'publish-toggle'} disabled={busy} onClick={() => togglePublish(item)}>{item.is_published ? <><Eye size={14}/> Published</> : <><EyeOff size={14}/> Draft</>}</button></div>) : <p className="data-empty">No exams yet. Create your first draft exam.</p>}</div>
    </div>}
    {tab === 'questions' && <div className="admin-columns question-layout">
      <form className="admin-form question-form" onSubmit={createQuestion}><h3><Plus size={17}/> {editingQuestionId ? 'Edit question' : 'Add a multiple-choice question'}</h3><div className="admin-form-grid"><label>Exam category<select disabled={!!editingQuestionId} value={question.exam_type} onChange={e => setQuestion({ ...question, exam_type: e.target.value, exam_id: '' })}>{categories.map(x => <option key={x}>{x}</option>)}</select></label><label>Subject<select disabled={!!editingQuestionId} required value={question.subject_id} onChange={e => setQuestion({ ...question, subject_id: e.target.value })}><option value="">Choose subject</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label></div><label>Attach to exam (optional)<select disabled={!!editingQuestionId} value={question.exam_id} onChange={e => setQuestion({ ...question, exam_id: e.target.value })}><option value="">Save to question bank only</option>{exams.filter(x => !x.is_published && x.exam_type === question.exam_type).map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label><label>Topic<input value={question.topic} onChange={e => setQuestion({ ...question, topic: e.target.value })} placeholder="e.g. Algebra"/></label><label>Question text<textarea required value={question.question_text} onChange={e => setQuestion({ ...question, question_text: e.target.value })} placeholder="Type the question here…"/></label><div className="option-fields">{question.options.map((value, index) => <label key={index}><span>Option {String.fromCharCode(65 + index)}</span><input required value={value} onChange={e => setQuestion({ ...question, options: question.options.map((x, i) => i === index ? e.target.value : x) })} placeholder={`Enter option ${String.fromCharCode(65 + index)}`}/></label>)}</div><div className="admin-form-grid"><label>Correct answer<select value={question.correct_option} onChange={e => setQuestion({ ...question, correct_option: e.target.value })}>{question.options.map((_, i) => <option key={i} value={i}>Option {String.fromCharCode(65 + i)}</option>)}</select></label><label>Difficulty<select value={question.difficulty} onChange={e => setQuestion({ ...question, difficulty: e.target.value })}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label></div><label>Explanation<textarea required value={question.explanation} onChange={e => setQuestion({ ...question, explanation: e.target.value })} placeholder="Explain why the correct option is right"/></label><button className="hero-cta" disabled={busy || !subjects.length}>{busy ? 'Saving…' : editingQuestionId ? 'Save changes' : 'Save question'} <Send size={15}/></button>{editingQuestionId && <button type="button" className="publish-toggle" onClick={() => { setEditingQuestionId(''); setQuestion(emptyQuestion) }}>Cancel editing</button>}<p className="admin-footnote">Correct answers and explanations are stored separately from the student-facing question bank.</p></form>
      <div className="admin-list question-bank-list"><h3>Recent questions <span>{questionRows.length}</span></h3><div className="admin-bulk-import"><div><b>Bulk import</b><small>Paste a JSON array of up to 100 original practice questions. Every item needs a subject_id, exam_type, topic, question_text, four options, correct_option, explanation and difficulty.</small></div><textarea value={bulkJson} onChange={e => setBulkJson(e.target.value)} rows={7} placeholder={'[\n  {"subject_id":"...","exam_type":"JAMB","topic":"Algebra","question_text":"...","options":["A","B","C","D"],"correct_option":0,"explanation":"...","difficulty":"medium"}\n]'}/><button type="button" className="publish-toggle" disabled={busy || !bulkJson.trim()} onClick={() => void importQuestions()}>Import question batch</button></div><input className="admin-question-search" value={questionSearch} onChange={e => setQuestionSearch(e.target.value)} placeholder="Search question, subject or category"/>{loading ? <p className="data-empty">Loading question bank…</p> : filteredQuestions.length ? filteredQuestions.map(item => <div className="admin-question-row" key={item.id}><div className="admin-question-copy"><div><b>{item.subject_name}</b><span>{item.exam_type} · {item.difficulty} · {item.is_published ? 'Published' : 'Archived'}</span></div><p>{item.question_text}</p><small>{item.topic || 'No topic tag'}</small></div><div className="admin-question-actions"><button type="button" className="publish-toggle" disabled={busy || !item.is_published} onClick={() => startEditing(item)}>Edit</button><button type="button" className="publish-toggle" disabled={busy || !item.is_published} onClick={() => void archiveQuestion(item)}>Archive</button></div></div>) : <p className="data-empty">No matching questions in the latest 100 records.</p>}<p className="admin-footnote">Only the latest 100 questions are loaded here. Archived questions remain in the database with their answer keys and provenance.</p></div>
    </div>}
    {tab === 'bank' && <div className="admin-bank-health">
      <div className="admin-bank-health-heading"><div><span className="section-kicker">QUESTION BANK COVERAGE</span><h3>Unique questions by subject and board</h3><p>Counts exclude repeated stems. Biology and Chemistry target 200 JAMB questions; other subjects target 100. WAEC and NECO target 100 each.</p></div><div className="admin-bank-health-total"><b>{bankHealth.reduce((sum, row) => sum + row.jamb_unique + row.waec_unique + row.neco_unique + row.post_utme_unique, 0).toLocaleString()}</b><span>unique subject-board stems</span></div></div>
      {loading ? <p className="data-empty">Loading question-bank coverage…</p> : <div className="admin-bank-health-table"><div className="admin-bank-health-head"><b>Subject</b><b>JAMB</b><b>WAEC</b><b>NECO</b><b>Post-UTME</b></div>{bankHealth.map(row => {
        const jambTarget = ['Biology','Chemistry'].includes(row.subject_name) ? 200 : 100;
        const cell = (count: number, target: number) => <span className={count >= target ? 'coverage-complete' : 'coverage-gap'}>{count} / {target}{count < target && <small>Missing {target-count}</small>}</span>;
        return <div className="admin-bank-health-row" key={row.subject_id}><b>{row.subject_name}</b>{cell(row.jamb_unique,jambTarget)}{cell(row.waec_unique,100)}{cell(row.neco_unique,100)}{cell(row.post_utme_unique,100)}</div>;
      })}</div>}
      <p className="admin-footnote">Coverage is calculated from unique normalized question stems. A passing count does not replace subject-expert review of wording, syllabus alignment or answer accuracy.</p>
    </div>}
    {tab === 'users' && <div className="admin-list admin-users-panel">
      <div className="admin-panel-heading"><div><span className="section-kicker">ACCOUNT MANAGEMENT</span><h3>Registered users</h3><p>Latest 100 profiles. Role changes are restricted to super administrators; self-promotion is blocked.</p></div><b>{userRows.length} accounts</b></div>
      {loading ? <p className="data-empty">Loading users…</p> : userRows.map(item => <div className="admin-user-row" key={item.id}><div className="admin-user-copy"><b>{item.full_name || 'Unnamed student'}</b><small>{item.email || 'No email'} · Joined {new Date(item.created_at).toLocaleDateString()}</small></div><span className={item.role === 'super_admin' ? 'status-live' : 'status-draft'}>{item.role.replace('_',' ')}</span><select value={item.role} disabled={!canManageRoles || item.id === currentUserId || busy} onChange={e => void changeUserRole(item,e.target.value)}><option value="student">Student</option><option value="admin">Admin</option><option value="super_admin">Super Admin</option></select></div>)}
      {!canManageRoles && <p className="admin-footnote">Your administrator role can view users but cannot change roles. Only a super administrator can assign or remove administrator access.</p>}
    </div>}
    {tab === 'activity' && <div className="admin-list admin-activity-panel">
      <div className="admin-panel-heading"><div><span className="section-kicker">PLATFORM MONITORING</span><h3>Recent examination activity</h3><p>Latest completed and in-progress standard CBT attempts and timed practice sessions.</p></div><b>{activityRows.length} events</b></div>
      {loading ? <p className="data-empty">Loading activity…</p> : activityRows.length ? activityRows.map(item => <div className="admin-activity-row" key={item.activity_type + item.id}><div className="admin-activity-kind">{item.activity_type === 'exam_attempt' ? 'CBT EXAM' : 'TIMED PRACTICE'}</div><div className="admin-activity-main"><b>{item.label}</b><small>{item.full_name} · {item.email} · {item.exam_type} · {item.status.replace('_',' ')}</small></div><div className="admin-activity-score"><b>{item.score === null ? '—' : `${Number(item.score).toFixed(1)}%`}</b><small>{item.total_questions} questions</small></div><time>{new Date(item.created_at).toLocaleString()}</time></div>) : <p className="data-empty">No examination activity recorded yet.</p>}
    </div>}
  </section>
}
