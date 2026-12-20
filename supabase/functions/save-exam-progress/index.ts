import { createClient } from "npm:@supabase/supabase-js@2.90.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

type SubmittedAnswer = { question_id: string; selected_option: number | null };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration is incomplete." }, 500);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Sign in to save exam progress." }, 401);

  const authClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) return json({ error: "Your session is invalid. Please sign in again." }, 401);

  let payload: { attempt_id?: string; answers?: SubmittedAnswer[] };
  try { payload = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  if (!payload.attempt_id || !Array.isArray(payload.answers) || payload.answers.length > 500) {
    return json({ error: "An attempt ID and a valid answer list are required." }, 400);
  }
  if (payload.answers.length === 0) return json({ success: true, saved: 0 });

  const seen = new Set<string>();
  for (const answer of payload.answers) {
    if (!answer || typeof answer.question_id !== "string" || !answer.question_id ||
      !(answer.selected_option === null ||
        (Number.isInteger(answer.selected_option) && answer.selected_option >= 0 && answer.selected_option <= 3)) ||
      seen.has(answer.question_id)) {
      return json({ error: "One or more answers are malformed." }, 400);
    }
    seen.add(answer.question_id);
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: attempt, error: attemptError } = await admin
    .from("exam_attempts")
    .select("id,user_id,status,started_at,total_questions,exam_id")
    .eq("id", payload.attempt_id)
    .maybeSingle();

  if (attemptError || !attempt) return json({ error: "Exam attempt was not found." }, 404);
  if (attempt.user_id !== user.id) return json({ error: "You cannot save another student's attempt." }, 403);
  if (attempt.status !== "in_progress") return json({ error: "This examination is no longer in progress." }, 409);

  const { data: exam, error: examError } = await admin.from("exams")
    .select("duration_minutes").eq("id", attempt.exam_id).maybeSingle();
  if (examError || !exam) return json({ error: "The examination settings could not be verified." }, 500);

  const maxDuration = Math.max(0, Number(exam.duration_minutes || 0) * 60);
  const startedAt = new Date(attempt.started_at).getTime();
  const elapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  if (maxDuration > 0 && elapsed > maxDuration + 30) {
    await admin.from("exam_attempts").update({
      status: "expired",
      submitted_at: new Date().toISOString(),
      duration_seconds: maxDuration,
      correct_answers: 0,
      score: 0,
    }).eq("id", attempt.id).eq("status", "in_progress");
    return json({ error: "Time has expired. This examination can no longer be changed." }, 409);
  }

  const { data: links, error: linksError } = await admin.from("exam_questions")
    .select("question_id").eq("exam_id", attempt.exam_id);
  if (linksError) return json({ error: "Could not validate the examination question list." }, 500);
  const allowedIds = new Set((links || []).map((row) => row.question_id));
  if (allowedIds.size !== attempt.total_questions ||
      payload.answers.some((answer) => !allowedIds.has(answer.question_id))) {
    return json({ error: "One or more answers do not belong to this examination." }, 400);
  }

  const now = new Date().toISOString();
  const rows = payload.answers.map((answer) => ({
    attempt_id: attempt.id,
    question_id: answer.question_id,
    selected_option: answer.selected_option,
    is_correct: null,
    answered_at: answer.selected_option === null ? null : now,
  }));

  const { error: saveError } = await admin.from("attempt_answers")
    .upsert(rows, { onConflict: "attempt_id,question_id" });
  if (saveError) return json({ error: "Your answers could not be saved. Please retry." }, 500);

  return json({ success: true, saved: rows.length, saved_at: now });
});
