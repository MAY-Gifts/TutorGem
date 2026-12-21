import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Flag, GraduationCap, LoaderCircle, ShieldCheck, XCircle } from 'lucide-react';
import type { SupabaseClient } from '@supabase/supabase-js';

type Subject = { id: string; name: string; questionCount: number };
type Question = { id: string; question_text: string; options: string[]; topic: string | null; question_image_url: string | null; source_year: number | null; subject_id: string };
type SessionQuestion = { question_id: string; subject_id: string; position: number; option_order: number[]; questions: Question | Question[] | null };
type Session = { id: string; mode: 'practice' | 'full_exam'; exam_type: 'JAMB' | 'WAEC' | 'NECO' | 'POST_UTME' | 'GENERAL'; exam_id: string | null; question_count: number; duration_seconds: number; started_at: string; expires_at: string; status: string; subject_ids: string[] };
type ExamSet = { id: string; title: string; exam_type: 'WAEC' | 'NECO' | 'POST_UTME'; duration_minutes: number; total_questions: number };
type Feedback = { is_correct: boolean; correct_option: number; explanation: string | null };
type Outcome = { session_id: string; status: string; question_count: number; answered_count: number; correct_answers: number; score: number; duration_seconds: number };
type Props = { client: SupabaseClient; onMessage: (message: string) => void };
const englishName = 'Use of English';
const presets = [{ count: 40, seconds: 1500, label: '25 minutes' }, { count: 80, seconds: 2400, label: '40 minutes' }, { count: 120, seconds: 4200, label: '1 hour 10 minutes' }];
const letters = ['A', 'B', 'C', 'D'];
const shuffleLabels = (value: number[]) => value.map((n) => n);
const formatTime = (seconds: number) => `${Math.floor(seconds / 3600).toString().padStart(2, '0')}:${Math.floor((seconds % 3600) / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;

export default function TimedSessionExperience({ client, onMessage }: Props) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [examType, setExamType] = useState<'JAMB' | 'WAEC' | 'NECO' | 'POST_UTME' | 'GENERAL'>('JAMB');
  const [examSets, setExamSets] = useState<ExamSet[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [mode, setMode] = useState<'practice' | 'full_exam'>('practice');
  const [practiceCount, setPracticeCount] = useState(40);
  const [practiceSubjectIds, setPracticeSubjectIds] = useState<string[]>([]);
  const [examSubjectIds, setExamSubjectIds] = useState<string[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<SessionQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [savedAnswerIds, setSavedAnswerIds] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  const [current, setCurrent] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [restoreMessage, setRestoreMessage] = useState('');
  const finishLock = useRef(false);
  const questionRows = useMemo(() => sessionQuestions.map((row) => {
    const question = Array.isArray(row.questions) ? row.questions[0] : row.questions;
    return question ? { ...question, option_order: shuffleLabels(row.option_order || []) } : null;
  }).filter(Boolean) as (Question & { option_order: number[] })[], [sessionQuestions]);
  const currentQuestion = questionRows[current] || null;
  const currentSubjectName = currentQuestion ? subjects.find((subject) => subject.id === currentQuestion.subject_id)?.name : undefined;
  const english = subjects.find((subject) => subject.name.toLocaleLowerCase() === englishName.toLocaleLowerCase());
  const selectedPracticeTotal = subjects.filter((subject) => practiceSubjectIds.includes(subject.id)).reduce((sum, subject) => sum + subject.questionCount, 0);
  const selectedExamSubjects = subjects.filter((subject) => examSubjectIds.includes(subject.id));
  const selectedExamSet = examSets.find((item) => item.id === selectedExamId) || null;
  const canStart = mode === 'practice'
    ? practiceSubjectIds.length > 0 && selectedPracticeTotal >= practiceCount
    : examType === 'JAMB'
      ? examSubjectIds.length === 3 && !!english && english.questionCount >= 60 && selectedExamSubjects.every((subject) => subject.questionCount >= 40)
      : (examType === 'WAEC' || examType === 'NECO' || examType === 'POST_UTME') && !!selectedExamSet;

  const loadSession = useCallback(async (active: Session, restore = false) => {
    const [{ data: links, error: linksError }, { data: saved, error: savedError }] = await Promise.all([
      client.from('timed_session_questions').select('question_id,subject_id,position,option_order,questions(id,question_text,options,topic,question_image_url,source_year,subject_id)').eq('session_id', active.id).order('position'),
      client.from('timed_session_answers').select('question_id,selected_option,is_correct').eq('session_id', active.id),
    ]);
    if (linksError || savedError || !links?.length) {
      onMessage('We could not restore the timed session. Please refresh and try again.');
      return false;
    }
    const mapped = (links as SessionQuestion[]).map((row) => ({ ...row, questions: Array.isArray(row.questions) ? row.questions[0] : row.questions }));
    setSessionQuestions(mapped);
    const restored: Record<string, number> = {};
    (saved || []).forEach((answer: { question_id: string; selected_option: number }) => {
      const link = mapped.find((row) => row.question_id === answer.question_id);
      const displayIndex = link?.option_order?.indexOf(answer.selected_option) ?? -1;
      if (displayIndex >= 0) restored[answer.question_id] = displayIndex;
    });
    setAnswers(restored);
    setSavedAnswerIds(new Set((saved || []).map((answer: { question_id: string }) => answer.question_id)));
    setSession(active);
    const firstUnanswered = mapped.findIndex((row) => restored[row.question_id] === undefined);
    setCurrent(firstUnanswered >= 0 ? firstUnanswered : 0);
    setSecondsLeft(Math.max(0, Math.ceil((new Date(active.expires_at).getTime() - Date.now()) / 1000)));
    if (restore) setRestoreMessage('Your unfinished session has been restored. Your saved answers are ready.');
    return true;
  }, [client, onMessage]);

  const finalize = useCallback(async (sessionId: string) => {
    if (finishLock.current) return;
    finishLock.current = true;
    setFinishing(true);
    const { data, error } = await client.functions.invoke('finalize-timed-session', { body: { session_id: sessionId } });
    if (error || data?.error || !data?.result) {
      finishLock.current = false;
      setFinishing(false);
      onMessage(data?.error || error?.message || 'The session could not be finalized. Please retry.');
      return;
    }
    setOutcome(data.result as Outcome);
    setSession((previous) => previous ? { ...previous, status: data.result.status } : previous);
    setFinishing(false);
  }, [client, onMessage]);

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      setLoading(true);
      const [{ data: subjectRows, error: subjectError }, { data: userData }] = await Promise.all([
        client.from('subjects').select('id,name').eq('is_active', true).order('name'),
        client.auth.getUser(),
      ]);
      if (cancelled) return;
      if (subjectError) { onMessage('Could not load available subjects.'); setLoading(false); return; }
      const [countResults, examSetResult] = await Promise.all([
        Promise.all((subjectRows || []).map(async (row: { id: string; name: string }) => {
          const { data, error } = await client.rpc('count_unique_practice_questions', { p_subject_id: row.id, p_exam_type: examType });
          return { id: row.id, count: data ?? 0, error };
        })),
        examType === 'WAEC' || examType === 'NECO' || examType === 'POST_UTME'
          ? client.from('exams').select('id,title,exam_type,duration_minutes,total_questions').eq('is_published', true).eq('exam_type', examType).order('title')
          : Promise.resolve({ data: [] as ExamSet[], error: null }),
      ]);
      if (cancelled) return;
      if (examSetResult.error) { onMessage('Could not load published examination papers.'); setLoading(false); return; }
      const nextExamSets = (examSetResult.data || []) as ExamSet[];
      setExamSets(nextExamSets);
      setSelectedExamId((previous) => nextExamSets.some((item) => item.id === previous) ? previous : (nextExamSets[0]?.id || ''));
      setExamSubjectIds([]);
      if (countResults.some((row) => row.error)) {
        onMessage(`Could not load exact unique ${examType} question counts. Please refresh and try again.`);
        setLoading(false);
        return;
      }
      const available = (subjectRows || []).map((row: { id: string; name: string }) => ({
        ...row, questionCount: countResults.find((count) => count.id === row.id)?.count ?? 0,
      })).filter((row: Subject) => row.questionCount > 0);
      setSubjects(available);
      const first = available.find((row: Subject) => row.name.toLowerCase() !== englishName.toLowerCase());
      if (first) setPracticeSubjectIds([first.id]);
      if (userData.user) {
        const { data: active } = await client.from('timed_sessions').select('id,mode,exam_type,exam_id,question_count,duration_seconds,started_at,expires_at,status,subject_ids').eq('user_id', userData.user.id).eq('status', 'in_progress').order('started_at', { ascending: false }).limit(1).maybeSingle();
        if (!cancelled && active) {
          if (active.exam_type && active.exam_type !== examType) setExamType(active.exam_type as 'JAMB' | 'WAEC' | 'NECO' | 'POST_UTME' | 'GENERAL');
          if (new Date(active.expires_at).getTime() <= Date.now()) {
            await loadSession(active as Session);
            await finalize(active.id);
          } else {
            await loadSession(active as Session, true);
          }
        }
      }
      if (!cancelled) setLoading(false);
    }
    void initialize();
    return () => { cancelled = true; };
  }, [client, finalize, loadSession, onMessage, examType]);

  useEffect(() => {
    if (!session || outcome) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((new Date(session.expires_at).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) void finalize(session.id);
    };
    const timer = window.setInterval(tick, 1000);
    tick();
    return () => window.clearInterval(timer);
  }, [session, outcome, finalize]);

  async function startSession() {
    if (!canStart || starting) return;
    setStarting(true);
    const subjectIds = mode === 'practice' ? practiceSubjectIds : examSubjectIds;
    const requestedCount = mode === 'practice' ? practiceCount : examType === 'JAMB' ? 180 : (selectedExamSet?.total_questions || 0);
    const { data, error } = await client.functions.invoke('start-timed-session', {
      body: { mode, exam_type: examType, exam_id: mode === 'full_exam' && examType !== 'JAMB' ? selectedExamId : null, question_count: requestedCount, subject_ids: mode === 'practice' ? subjectIds : examType === 'JAMB' ? subjectIds : [] },
    });
    if (error || data?.error || !data?.session) {
      onMessage(data?.error || error?.message || 'Could not start this session.');
      setStarting(false);
      return;
    }
    const loaded = await loadSession(data.session as Session);
    if (!loaded) {
      setStarting(false);
      return;
    }
    setOutcome(null);
    setFeedback({});
    setRestoreMessage('');
    setStarting(false);
  }

  async function saveAnswer(displayOption: number) {
    if (!session || !currentQuestion || saving || outcome) return;
    setSaving(true);
    const { data, error } = await client.functions.invoke('submit-timed-session-answer', {
      body: { session_id: session.id, question_id: currentQuestion.id, selected_option: displayOption },
    });
    if (error || data?.error || !data?.result) {
      onMessage(data?.error || error?.message || 'Your answer could not be saved. Please retry.');
      setSaving(false);
      return;
    }
    setAnswers((previous) => ({ ...previous, [currentQuestion.id]: displayOption }));
    setSavedAnswerIds((previous) => new Set(previous).add(currentQuestion.id));
    if (session.mode === 'practice') {
      const canonicalCorrect = Number(data.result.correct_option);
      const correctDisplay = currentQuestion.option_order.indexOf(canonicalCorrect);
      setFeedback((previous) => ({ ...previous, [currentQuestion.id]: { is_correct: !!data.result.is_correct, correct_option: correctDisplay, explanation: data.result.explanation || null } }));
    }
    setSaving(false);
  }

  function resetToSetup() {
    finishLock.current = false;
    setSession(null);
    setSessionQuestions([]);
    setAnswers({});
    setSavedAnswerIds(new Set());
    setFeedback({});
    setCurrent(0);
    setOutcome(null);
    setRestoreMessage('');
    setSecondsLeft(0);
  }

  if (loading) return <section className="exam-library"><div className="library-empty">Preparing your timed practice centre…</div></section>;

  if (outcome && session) return <section className="cbt-wrap question-preview-wrap">
    <article className="question-preview-card practice-session-summary">
      <span className="section-kicker">{outcome.status === 'expired' ? 'TIME EXPIRED' : 'SESSION COMPLETED'}</span>
      <div className="result-medal"><GraduationCap size={30}/></div>
      <h2>{session.mode === 'full_exam' ? `${session.exam_type} subject examination completed` : `${session.exam_type} practice completed`}</h2>
      <div className="practice-summary-score"><strong>{outcome.score}%</strong><span>YOUR SCORE</span></div>
      <div className="result-metrics"><div><b>{outcome.correct_answers}/{outcome.question_count}</b><span>Correct answers</span></div><div><b>{outcome.answered_count}</b><span>Answered</span></div><div><b>{formatTime(outcome.duration_seconds)}</b><span>Time used</span></div></div>
      <p>{session.mode === 'full_exam' ? 'Your answers were kept private until submission, just like a real CBT examination.' : 'You can review what you learned and start another timed practice session.'}</p>
      <div className="question-preview-actions"><button className="hero-cta" onClick={resetToSetup}>Back to practice centre <ArrowRight size={15}/></button></div>
    </article>
  </section>;

  if (session && currentQuestion) {
    const selected = answers[currentQuestion.id];
    const currentFeedback = feedback[currentQuestion.id];
    const answeredCount = savedAnswerIds.size;
    const displayedOptions = currentQuestion.option_order.map((index) => currentQuestion.options[index]);
    return <section className="cbt-wrap">
      <div className="cbt-topline"><button className="cbt-back" onClick={() => onMessage('Your timed session is saved. You can leave this page and resume it later.') }><ArrowLeft size={16}/> Session saved</button><div className="cbt-exam-title"><b>{session.mode === 'full_exam' ? `${session.exam_type} Full Exam Mode` : `${session.exam_type} Timed Practice`}</b><span>{session.question_count} questions · {session.mode === 'full_exam' ? (session.exam_type === 'JAMB' ? 'JAMB format' : 'Published subject paper') : (session.exam_type === 'GENERAL' ? 'Mixed examination categories' : `${session.exam_type} questions`)}</span><small className="cbt-save-status saved">Progress saved to your account</small></div><div className={secondsLeft < 300 ? 'cbt-timer urgent' : 'cbt-timer'}><Clock3 size={16}/>{formatTime(secondsLeft)}</div></div>
      <div className="cbt-progress"><span style={{ width: `${((current + 1) / questionRows.length) * 100}%` }}/></div>
      <div className="cbt-layout"><div className="cbt-question-panel">
        <div className="cbt-question-meta"><span>QUESTION {current + 1} OF {questionRows.length} · {currentSubjectName || 'JAMB CBT'}</span><span className="practice-session-progress">{answeredCount} answered</span></div>
        <h2>{currentQuestion.question_text}</h2>
        {currentQuestion.question_image_url && <img className="cbt-question-image" src={currentQuestion.question_image_url} alt="Question illustration"/>}
        <div className="cbt-options">{displayedOptions.map((option, index) => {
          const correct = currentFeedback?.correct_option === index;
          const wrong = currentFeedback && selected === index && !currentFeedback.is_correct;
          return <button key={index} className={`cbt-option ${selected === index ? 'chosen' : ''} ${correct ? 'correct' : ''} ${wrong ? 'incorrect' : ''}`} disabled={!!currentFeedback || saving} onClick={() => { setAnswers((previous) => ({ ...previous, [currentQuestion.id]: index })); if (session.mode === 'full_exam') { setSavedAnswerIds((previous) => { const next = new Set(previous); next.delete(currentQuestion.id); return next; }); void saveAnswer(index); } }}><span className="option-letter">{letters[index]}</span><span>{option}</span>{correct && <CheckCircle2 size={17}/ >}{wrong && <XCircle size={17}/>}</button>;
        })}</div>
        {currentFeedback && <div className={currentFeedback.is_correct ? 'practice-feedback correct' : 'practice-feedback incorrect'}><strong>{currentFeedback.is_correct ? 'Correct! Well done.' : 'Not quite.'}</strong><p>{currentFeedback.explanation || 'Keep going. You can review this topic after your session.'}</p></div>}
        <div className="cbt-controls">
          <button className="cbt-secondary" disabled={current === 0} onClick={() => setCurrent((value) => value - 1)}>Previous</button>
          {session.mode === 'practice' && !currentFeedback && <button className="hero-cta" disabled={selected === undefined || saving} onClick={() => { if (selected !== undefined) void saveAnswer(selected); }}>{saving ? 'Checking…' : 'Check answer'} <CheckCircle2 size={15}/></button>}
          {session.mode === 'full_exam' && selected !== undefined && !savedAnswerIds.has(currentQuestion.id) && <button className="hero-cta" disabled={saving} onClick={() => void saveAnswer(selected)}>{saving ? 'Saving…' : 'Retry save'} <CheckCircle2 size={15}/></button>}
          <button className="cbt-secondary" disabled={current === questionRows.length - 1} onClick={() => setCurrent((value) => value + 1)}>Next <ArrowRight size={15}/></button>
        </div>
      </div><aside className="cbt-side"><div className="cbt-side-card"><h3>Question navigator</h3><p>Choose a question number to move through the paper.</p><div className="question-numbers">{questionRows.map((question, index) => <button key={question.id} className={`question-number ${current === index ? 'current' : ''} ${savedAnswerIds.has(question.id) ? 'answered' : ''}`} onClick={() => setCurrent(index)}>{index + 1}</button>)}</div><div className="navigator-count">{answeredCount} of {questionRows.length} answered</div><button className="cbt-submit" disabled={finishing} onClick={() => void finalize(session.id)}><Flag size={15}/>{finishing ? 'Submitting…' : 'Submit session'}</button></div><div className="cbt-integrity"><ShieldCheck size={16}/><span>{session.mode === 'full_exam' ? 'Correct answers and explanations stay hidden until the session is submitted.' : 'Your answers are checked securely and the timer is enforced by the server.'}</span></div></aside></div>
    </section>;
  }

  return <section className="exam-library timed-mode-centre">
    <div className="exam-library-head"><div><span className="section-kicker">TUTORGEM CBT CENTRE</span><h2>Choose your examination mode</h2><p>Practise from the central question bank across JAMB, WAEC, NECO, Post-UTME or all available categories.</p></div><div className="library-count"><GraduationCap size={18}/><b>{subjects.length}</b><span>available subjects</span></div></div>
    {restoreMessage && <div className="reminder-disclosure"><ShieldCheck size={16}/><span>{restoreMessage}</span></div>}
    <div className="board-selector" role="group" aria-label="Choose examination category">{(['JAMB','WAEC','NECO','POST_UTME','GENERAL'] as const).map((board) => <button key={board} type="button" className={examType === board ? 'active' : ''} onClick={() => { setExamType(board); setPracticeSubjectIds([]); setExamSubjectIds([]); setSelectedExamId(''); if (board === 'GENERAL') setMode('practice'); }}>{board === 'GENERAL' ? 'General Practice' : board === 'JAMB' ? 'JAMB / UTME' : board === 'POST_UTME' ? 'Post-UTME' : board}</button>)}</div>
    <div className="timed-mode-tabs"><button className={mode === 'practice' ? 'active' : ''} onClick={() => setMode('practice')}>Practice Mode</button><button className={mode === 'full_exam' ? 'active' : ''} disabled={examType === 'GENERAL'} onClick={() => setMode('full_exam')}>Full Exam Mode</button></div>
    {mode === 'practice' ? <article className="practice-setup-card timed-setup-card">
      <div className="practice-setup-intro"><span className="section-kicker">TIMED, {examType} PRACTICE</span><h3>Choose your session size</h3><p>Select one or more subjects. TutorGem will draw from the central question bank, filter by your selected examination category and shuffle each session.</p></div>
      <div className="timed-preset-grid">{presets.map((preset) => <button key={preset.count} className={practiceCount === preset.count ? 'timed-preset selected' : 'timed-preset'} onClick={() => setPracticeCount(preset.count)}><strong>{preset.count}</strong><span>Questions</span><b><Clock3 size={14}/>{preset.label}</b></button>)}</div>
      <div className="timed-subject-heading"><b>Select subjects</b><span>{practiceSubjectIds.length} selected · {selectedPracticeTotal.toLocaleString()} {examType === 'GENERAL' ? 'questions across all categories' : `${examType} questions`} available</span></div>
      {examType === 'POST_UTME' && subjects.length === 0 && <p className="post-utme-empty">The Post-UTME question bank is not populated yet. Add verified Post-UTME questions in Admin Studio to activate practice.</p>}<div className="timed-subject-grid">{subjects.map((subject) => <label key={subject.id} className={practiceSubjectIds.includes(subject.id) ? 'timed-subject selected' : 'timed-subject'}><input type="checkbox" checked={practiceSubjectIds.includes(subject.id)} onChange={(event) => setPracticeSubjectIds((previous) => event.target.checked ? [...previous, subject.id] : previous.filter((id) => id !== subject.id))}/><span><b>{subject.name}</b><small>{subject.questionCount.toLocaleString()} unique questions</small></span><CheckCircle2 size={16}/></label>)}</div>
      {selectedPracticeTotal < practiceCount && <p className="timed-validation">Select more subjects to reach the {practiceCount}-question session requirement.</p>}
      <button className="hero-cta timed-start" disabled={!canStart || starting} onClick={() => void startSession()}>{starting ? <><LoaderCircle className="notifications-spin" size={16}/> Preparing session…</> : <>Start {practiceCount}-question practice <ArrowRight size={16}/></>}</button>
    </article> : <article className="practice-setup-card timed-setup-card">
      {examType === 'JAMB' ? <><div className="practice-setup-intro"><span className="section-kicker">JAMB-STYLE COMPUTER BASED TEST</span><h3>Full UTME mock examination</h3><p>One compulsory Use of English paper and three additional subjects of your choice. Questions are shuffled; answers and explanations remain hidden until submission.</p></div>
      <div className="jamb-structure"><div><strong>180</strong><span>Total questions</span></div><div><strong>2:00:00</strong><span>Time allowed</span></div><div><strong>60</strong><span>Use of English</span></div><div><strong>40 × 3</strong><span>Other subjects</span></div></div>
      {english && <div className="english-compulsory"><span><b>Compulsory subject</b><strong>{english.name}</strong><small>{english.questionCount} available · 60 questions selected automatically</small></span><CheckCircle2 size={19}/></div>}
      <div className="timed-subject-heading"><b>Choose three other subjects</b><span>{examSubjectIds.length} of 3 selected</span></div>
      <div className="timed-subject-grid">{subjects.filter((subject) => subject.name.toLowerCase() !== englishName.toLowerCase()).map((subject) => <label key={subject.id} className={examSubjectIds.includes(subject.id) ? 'timed-subject selected' : 'timed-subject'}><input type="checkbox" checked={examSubjectIds.includes(subject.id)} disabled={!examSubjectIds.includes(subject.id) && examSubjectIds.length >= 3} onChange={(event) => setExamSubjectIds((previous) => event.target.checked ? [...previous, subject.id] : previous.filter((id) => id !== subject.id))}/><span><b>{subject.name}</b><small>{subject.questionCount} unique questions · 40 required</small></span><CheckCircle2 size={16}/></label>)}</div>
      {!canStart && <p className="timed-validation">Choose exactly three additional subjects. Each needs at least 40 published questions.</p>}
      <button className="hero-cta timed-start" disabled={!canStart || starting} onClick={() => void startSession()}>{starting ? <><LoaderCircle className="notifications-spin" size={16}/> Preparing JAMB mock…</> : <>Start full JAMB mock <ArrowRight size={16}/></>}</button></> : <><div className="practice-setup-intro"><span className="section-kicker">{examType} SUBJECT PAPER</span><h3>Choose a published subject paper</h3><p>Use the existing published {examType} question set. TutorGem will randomise the question order and answer options for this attempt.</p></div>{examSets.length === 0 && <p className="post-utme-empty">No published {examType} subject papers are available yet. Add verified questions and publish a subject paper in Admin Studio to activate this mode.</p>}<label className="board-paper-select"><span>Published {examType} paper</span><select value={selectedExamId} onChange={(event) => setSelectedExamId(event.target.value)}><option value="">Choose a subject paper</option>{examSets.map((item) => <option key={item.id} value={item.id}>{item.title} · {item.total_questions} questions</option>)}</select></label>{selectedExamSet && <div className="board-paper-summary"><strong>{selectedExamSet.total_questions} questions</strong><span>{selectedExamSet.duration_minutes} minutes · {selectedExamSet.exam_type}</span></div>}<button className="hero-cta timed-start" disabled={!canStart || starting} onClick={() => void startSession()}>{starting ? 'Preparing subject paper…' : `Start ${examType} subject paper`} <ArrowRight size={16}/></button></>}
    </article>}
  </section>;
}