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

  let payload: { attempt_id?: string; answers?: SubmittedAnswer[]; current_question_index?: number };
  try { payload = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }

  if (typeof payload.attempt_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.attempt_id)) {
    return json({ error: "A valid attempt ID is required." }, 400);
  }
  if (!Array.isArray(payload.answers) || payload.answers.length > 500) {
    return json({ error: "A valid answer list is required." }, 400);
  }
  if (!Number.isInteger(payload.current_question_index) || (payload.current_question_index ?? -1) < 0) {
    return json({ error: "A valid current question position is required." }, 400);
  }

  const seen = new Set<string>();
  for (const answer of payload.answers) {
    if (!answer || typeof answer.question_id !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(answer.question_id) ||
        !(answer.selected_option === null ||
          (Number.isInteger(answer.selected_option) && answer.selected_option >= 0 && answer.selected_option <= 3)) ||
        seen.has(answer.question_id)) {
      return json({ error: "One or more answers are malformed." }, 400);
    }
    seen.add(answer.question_id);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.rpc("save_exam_progress", {
    p_attempt_id: payload.attempt_id,
    p_user_id: user.id,
    p_answers: payload.answers,
    p_current_question_index: payload.current_question_index,
  });
  if (error) return json({ error: "Your answers could not be saved. Please retry." }, 500);

  const status = Number(data?.status) || 200;
  return json(data, status);
});
