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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration is incomplete." }, 500);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Sign in to submit this exam." }, 401);

  const authClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) return json({ error: "Your session is invalid. Please sign in again." }, 401);

  let payload: { attempt_id?: string };
  try { payload = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  if (!payload.attempt_id) return json({ error: "An attempt ID is required." }, 400);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: attempt, error: attemptError } = await admin
    .from("exam_attempts").select("id,user_id,status,started_at,duration_seconds,total_questions,exam_id")
    .eq("id", payload.attempt_id).maybeSingle();

  if (attemptError || !attempt) return json({ error: "Exam attempt was not found." }, 404);
  if (attempt.user_id !== user.id) return json({ error: "You cannot submit another student's attempt." }, 403);
  if (attempt.status !== "in_progress") return json({ error: "This attempt has already been submitted." }, 409);

  const { data: answers, error: answersError } = await admin
    .from("attempt_answers").select("id,question_id,selected_option")
    .eq("attempt_id", attempt.id);
  if (answersError) return json({ error: "Could not load submitted answers." }, 500);

  const questionIds = (answers || []).map((a) => a.question_id);
  if (questionIds.length !== attempt.total_questions) {
    return json({ error: "Your answer sheet is incomplete. Please save every question and try again." }, 400);
  }

  const { data: keys, error: keyError } = await admin.schema("private")
    .from("question_answer_keys").select("question_id,correct_option,explanation")
    .in("question_id", questionIds);
  if (keyError) return json({ error: "The answer key could not be loaded. Please contact support." }, 500);
  const keyMap = new Map((keys || []).map((k) => [k.question_id, k]));
  if (keyMap.size !== questionIds.length) {
    return json({ error: "This exam is not fully configured for marking yet. Please contact the administrator." }, 409);
  }

  let correct = 0;
  const marked = (answers || []).map((answer) => {
    const key = keyMap.get(answer.question_id)!;
    const isCorrect = answer.selected_option !== null && answer.selected_option === key.correct_option;
    if (isCorrect) correct++;
    return { ...answer, is_correct: isCorrect };
  });

  for (const answer of marked) {
    const { error } = await admin.from("attempt_answers")
      .update({ is_correct: answer.is_correct })
      .eq("id", answer.id).eq("attempt_id", attempt.id);
    if (error) return json({ error: "Could not save marking results. Please retry." }, 500);
  }

  const total = questionIds.length;
  const score = total ? Math.round((correct / total) * 10000) / 100 : 0;
  const startedAt = new Date(attempt.started_at).getTime();
  const elapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  const { data: examConfig } = await admin.from("exams").select("duration_minutes").eq("id", attempt.exam_id).maybeSingle();
  const maxDuration = (examConfig?.duration_minutes || 0) * 60;
  const duration = maxDuration > 0 ? Math.min(elapsed, maxDuration) : elapsed;

  const { error: updateError } = await admin.from("exam_attempts").update({
    status: "submitted",
    submitted_at: new Date().toISOString(),
    duration_seconds: duration,
    total_questions: total,
    correct_answers: correct,
    score,
  }).eq("id", attempt.id).eq("status", "in_progress");
  if (updateError) return json({ error: "Your answers were marked but the final result could not be saved. Please contact support." }, 500);

  return json({
    success: true,
    result: { attempt_id: attempt.id, total_questions: total, correct_answers: correct, score },
    review: marked.map((a) => ({
      question_id: a.question_id,
      selected_option: a.selected_option,
      correct_option: keyMap.get(a.question_id)!.correct_option,
      is_correct: a.is_correct,
      explanation: keyMap.get(a.question_id)!.explanation,
    })),
  });
});