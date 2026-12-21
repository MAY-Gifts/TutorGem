import { createClient } from "npm:@supabase/supabase-js@2.90.1";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return json({ error: "Server configuration is incomplete." }, 500);
  const auth = req.headers.get("Authorization");
  if (!auth) return json({ error: "Sign in to save your answer." }, 401);
  const authClient = createClient(url, anon, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) return json({ error: "Your session is invalid." }, 401);
  let body: { session_id?: string; question_id?: string; selected_option?: number };
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  if (!uuid(body.session_id) || !uuid(body.question_id) || !Number.isInteger(body.selected_option) || (body.selected_option ?? -1) < 0 || (body.selected_option ?? 4) > 3) return json({ error: "The selected answer is invalid." }, 400);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("record_timed_session_answer", { p_session_id: body.session_id, p_user_id: user.id, p_question_id: body.question_id, p_display_option: body.selected_option });
  if (error || !data?.[0]) return json({ error: error?.message?.includes("Time is up") ? "Time is up. Your saved answers are ready to submit." : "Your answer could not be saved. Please retry." }, 400);
  const result = data[0];
  return json(result.mode === "practice"
    ? { result: { is_correct: result.is_correct, correct_option: result.correct_option, explanation: result.explanation } }
    : { result: { saved: true } });
});
