import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bookmark, BookmarkX, BookOpen, LoaderCircle, Search, Sparkles } from 'lucide-react'

type SavedQuestion = {
  id: string
  created_at: string
  question: {
    id: string
    question_text: string
    topic: string | null
    difficulty: string
    exam_type: string
    subject: { name: string } | null
  } | null
}

type Props = { client: any; onMessage: (message: string) => void }

export default function SavedQuestions({ client, onMessage }: Props) {
  const [rows, setRows] = useState<SavedQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [removing, setRemoving] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  const loadSavedQuestions = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data: userData, error: userError } = await client.auth.getUser()
    if (userError || !userData.user) {
      setRows([])
      setError('Sign in to view the questions you have saved.')
      setLoading(false)
      return
    }

    const { data, error: queryError } = await client
      .from('bookmarks')
      .select('id, created_at, question:questions!bookmarks_question_id_fkey(id, question_text, topic, difficulty, exam_type, subject:subjects!questions_subject_id_fkey(name))')
      .order('created_at', { ascending: false })

    if (queryError) {
      setError('Your saved questions could not be loaded. Please try again.')
      setRows([])
    } else {
      setRows((data || []) as SavedQuestion[])
    }
    setLoading(false)
  }, [client])

  useEffect(() => { void loadSavedQuestions() }, [loadSavedQuestions])

  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return rows
    return rows.filter(({ question }) => question && [
      question.question_text,
      question.topic || '',
      question.exam_type,
      question.subject?.name || ''
    ].join(' ').toLowerCase().includes(term))
  }, [rows, search])

  async function removeBookmark(bookmarkId: string) {
    setRemoving(bookmarkId)
    const { error: deleteError } = await client.from('bookmarks').delete().eq('id', bookmarkId)
    setRemoving(null)
    if (deleteError) {
      onMessage('Could not remove this saved question. Please try again.')
      return
    }
    setRows(current => current.filter(row => row.id !== bookmarkId))
    onMessage('Question removed from your saved list.')
  }

  return (
    <section className="saved-page">
      <div className="saved-heading">
        <div>
          <span className="section-kicker">YOUR PERSONAL QUESTION LIBRARY</span>
          <h1>Saved Questions</h1>
          <p>Keep important questions close and return to them whenever you revise.</p>
        </div>
        <div className="saved-count"><Bookmark size={18}/><strong>{rows.length}</strong><span>saved</span></div>
      </div>

      <div className="saved-toolbar">
        <div className="saved-search"><Search size={17}/><input aria-label="Search saved questions" placeholder="Search questions, subjects or topics…" value={search} onChange={event => setSearch(event.target.value)}/></div>
        <button className="saved-refresh" onClick={() => void loadSavedQuestions()} disabled={loading}><LoaderCircle size={15} className={loading ? 'saved-spin' : ''}/> Refresh</button>
      </div>

      {loading ? (
        <div className="saved-state"><LoaderCircle className="saved-spin" size={26}/><b>Loading your saved questions…</b></div>
      ) : error ? (
        <div className="saved-state"><Bookmark size={30}/><b>{error}</b><span>Once you sign in, your personal question library will appear here.</span></div>
      ) : visibleRows.length === 0 ? (
        <div className="saved-state">
          <div className="saved-empty-icon"><Sparkles size={25}/></div>
          <b>{rows.length ? 'No matching questions' : 'Your saved library is waiting'}</b>
          <span>{rows.length ? 'Try a different search term.' : 'Save questions while practising and they will be collected here for quick revision.'}</span>
          {!rows.length && <div className="saved-empty-note"><BookOpen size={16}/> Your saved questions stay private to your account.</div>}
        </div>
      ) : (
        <div className="saved-list">
          {visibleRows.map(({ id, created_at, question }) => question && (
            <article className="saved-question-card" key={id}>
              <div className="saved-question-top">
                <div className="saved-tags"><span>{question.exam_type}</span><span>{question.subject?.name || 'General'}</span>{question.topic && <span>{question.topic}</span>}</div>
                <button className="saved-remove" onClick={() => void removeBookmark(id)} disabled={removing === id} aria-label="Remove saved question" title="Remove from saved questions">{removing === id ? <LoaderCircle size={17} className="saved-spin"/> : <BookmarkX size={17}/>}</button>
              </div>
              <p className="saved-question-text">{question.question_text}</p>
              <div className="saved-question-foot"><span>{question.difficulty || 'Standard'} difficulty</span><span>Saved {new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(created_at))}</span></div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
