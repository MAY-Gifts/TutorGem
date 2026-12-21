import { createClient } from "npm:@supabase/supabase-js@2.90.1";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const shuffle = <T,>(items: T[]): T[] => { const out = [...items]; for (let i = out.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [out[i], out[j]] = [out[j], out[i]]; } return out; };
const balancedPick = (rows: any[], subjectIds: string[], count: number) => {
  const pools = subjectIds.map(id => shuffle(rows.filter(row => row.subject_id === id)));
  const chosen: any[] = [];
  let cursor = 0;
  while (chosen.length < count) {
    let added = false;
    for (const pool of pools) {
      if (pool[cursor]) { chosen.push(pool[cursor]); added = true; if (chosen.length === count) break; }
    }
    if (!added) break;
    cursor++;
  }
  return shuffle(chosen);
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return json({ error: "Server configuration is incomplete." }, 500);
  const auth = req.headers.get("Authorization");
  if (!auth) return json({ error: "Sign in to start a timed session." }, 401);
  const authClient = createClient(url, anon, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) return json({ error: "Your session is invalid. Sign in again." }, 401);
  let body: { mode?: string; question_count?: number; subject_ids?: string[] };
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  const mode = body.mode;
  const count = body.question_count;
  const subjectIds = Array.isArray(body.subject_ids) ? [...new Set(body.subject_ids)] : [];
  if (mode === "practice") {
    if (![40,80,120].includes(count as number) || subjectIds.length < 1 || subjectIds.some(id => !uuid(id))) return json({ error: "Choose a valid practice size and at least one subject." }, 400);
  } else if (mode === "full_exam") {
    if (count !== 180 || subjectIds.length !== 3 || subjectIds.some(id => !uuid(id))) return json({ error: "A JAMB mock requires exactly three additional subjects." }, 400);
  } else return json({ error: "Choose Practice Mode or Full Exam Mode." }, 400);

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: active } = await admin.from("timed_sessions").select("id,expires_at").eq("user_id", user.id).eq("status", "in_progress").maybeSingle();
  if (active?.id) {
    if (new Date(active.expires_at).getTime() > Date.now()) return json({ error: "You already have an unfinished timed session. Resume it before starting another." }, 409);
    await admin.rpc("finalize_timed_session", { p_session_id: active.id, p_user_id: user.id });
  }

  const { data: subjects, error: subjectError } = await admin.from("subjects").select("id,name,is_active").in("id", mode === "full_exam" ? subjectIds : subjectIds).eq("is_active", true);
  if (subjectError || !subjects || subjects.length !== subjectIds.length) return json({ error: "One or more selected subjects are unavailable." }, 400);
  const english = await admin.from("subjects").select("id,name").eq("is_active", true).ilike("name", "Use of English").maybeSingle();
  if (mode === "full_exam" && (!english.data || subjectIds.includes(english.data.id))) return json({ error: "Use of English is compulsory and cannot be selected as one of the three additional subjects." }, 400);
  const allSubjectIds = mode === "full_exam" ? [english.data!.id, ...subjectIds] : subjectIds;
  const { data: questionRows, error: questionError } = await admin.from("questions").select("id,subject_id,options").in("subject_id", allSubjectIds).eq("is_published", true).limit(5000);
  if (questionError || !questionRows) return json({ error: "Could not load the question bank." }, 500);

  let selected: any[] = [];
  if (mode === "practice") {
    if (questionRows.length < count) return json({ error: "There are not enough published questions across those subjects for this session. Choose more subjects or a smaller session." }, 400);
    selected = balancedPick(questionRows, subjectIds, count);
  } else {
    const englishPool = shuffle(questionRows.filter(q => q.subject_id === english.data!.id));
    if (englishPool.length < 60) return json({ error: "The Use of English question bank needs at least 60 published questions before a full JAMB mock can start." }, 400);
    selected = englishPool.slice(0,60);
    for (const subjectId of subjectIds) {
      const pool = shuffle(questionRows.filter(q => q.subject_id === subjectId));
      if (pool.length < 40) return json({ error: "Each selected subject needs at least 40 published questions." }, 400);
      selected.push(...pool.slice(0,40));
    }
    // Keep JAMB subject sections in order: English first, then the three selected subjects.
    // Questions are shuffled within each subject pool rather than interleaved across subjects.
  }
  const duration = mode === "full_exam" ? 7200 : count === 40 ? 1500 : count === 80 ? 2400 : 4200;
  const { data: session, error: sessionError } = await admin.from("timed_sessions").insert({
    user_id: user.id, mode, subject_ids: allSubjectIds, question_count: count, duration_seconds: duration,
    expires_at: new Date(Date.now() + duration * 1000).toISOString()
  }).select("id,mode,question_count,duration_seconds,started_at,expires_at").single();
  if (sessionError || !session) return json({ error: sessionError?.code === "23505" ? "You already have an unfinished timed session." : "Could not create your timed session." }, 409);

  const links = selected.map((q, index) => {
    const optionCount = Array.isArray(q.options) ? q.options.length : 4;
    return { session_id: session.id, question_id: q.id, subject_id: q.subject_id, position: index, option_order: shuffle(Array.from({length: optionCount}, (_, i) => i)) };
  });
  const { error: linkError } = await admin.from("timed_session_questions").insert(links);
  if (linkError) {
    await admin.from("timed_sessions").delete().eq("id", session.id);
    return json({ error: "Could not prepare the selected questions. Please retry." }, 500);
  }
  return json({ session, subjects: subjects.map(s => ({ id: s.id, name: s.name })), question_count: selected.length });
});
