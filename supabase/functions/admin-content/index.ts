import { createClient } from "npm:@supabase/supabase-js@2.90.1";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), authorization = req.headers.get("Authorization");
  if (!url || !anon || !secret || !authorization) return reply({ error: "Not configured or not signed in." }, 401);
  const auth = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return reply({ error: "Sign in is required." }, 401);
  const admin = createClient(url, secret, { auth: { persistSession: false } });
  const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["admin", "super_admin"].includes(profile.role)) return reply({ error: "Administrator access is required." }, 403);
  let body: any; try { body = await req.json(); } catch { return reply({ error: "Invalid JSON body." }, 400); }
  if (body.action === "create_subject") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 100) return reply({ error: "Enter a subject name of 1–100 characters." }, 400);
    const slug = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const { data, error } = await admin.from("subjects").insert({
      name, slug, description: typeof body.description === "string" ? body.description.trim() || null : null,
      is_active: true, sort_order: 0
    }).select("id,name,slug").single();
    if (error) return reply({ error: error.code === "23505" ? "A subject with this name already exists." : error.message }, 400);
    return reply({ success: true, subject: data });
  }

  if (body.action === "create_exam") {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const type = body.exam_type;
    const duration = Number(body.duration_minutes);
    if (!title || title.length > 160 || !["JAMB", "WAEC", "NECO", "POST_UTME", "GENERAL"].includes(type) || !Number.isInteger(duration) || duration < 1 || duration > 600) {
      return reply({ error: "Provide a valid title, exam category and duration between 1 and 600 minutes." }, 400);
    }
    const slugBase = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 110);
    const { data, error } = await admin.from("exams").insert({
      title, slug: slugBase + "-" + crypto.randomUUID().slice(0, 8), exam_type: type,
      duration_minutes: duration,
      description: typeof body.description === "string" ? body.description.trim() || null : null,
      instructions: typeof body.instructions === "string" ? body.instructions.trim() || null : null,
      total_questions: 0, is_published: false, created_by: user.id
    }).select("id,title,exam_type,duration_minutes,total_questions,is_published").single();
    if (error) return reply({ error: error.message }, 400);
    return reply({ success: true, exam: data });
  }

  if (body.action === "set_exam_published") {
    const examId = typeof body.exam_id === "string" ? body.exam_id : "";
    if (!examId || typeof body.is_published !== "boolean") return reply({ error: "An exam and publication state are required." }, 400);
    const { data: exam, error: examError } = await admin.from("exams").select("id,exam_type").eq("id", examId).maybeSingle();
    if (examError || !exam) return reply({ error: "Exam not found." }, 404);
    if (body.is_published) {
      const { data: links, error: linksError } = await admin.from("exam_questions").select("question_id").eq("exam_id", examId);
      if (linksError) return reply({ error: "Could not validate exam questions." }, 500);
      const ids = (links || []).map((row: { question_id: string }) => row.question_id);
      if (!ids.length) return reply({ error: "Add at least one question before publishing this exam." }, 400);
      const { data: keys, error: keysError } = await admin.schema("private").from("question_answer_keys").select("question_id").in("question_id", ids);
      if (keysError || (keys || []).length !== ids.length) return reply({ error: "Every exam question must have a private answer key before publication." }, 409);
      const { data: linkedQuestions, error: questionCheckError } = await admin.from("questions")
        .select("id,exam_type,is_published").in("id", ids);
      if (questionCheckError || (linkedQuestions || []).length !== ids.length) return reply({ error: "Could not validate all linked questions." }, 500);
      if ((linkedQuestions || []).some((question) => !question.is_published)) return reply({ error: "All linked questions must be published in the question bank." }, 400);
      if ((linkedQuestions || []).some((question) => question.exam_type !== exam.exam_type)) return reply({ error: "All questions must match the exam category." }, 400);
      const { error: publishError } = await admin.from("exams").update({ is_published: true, total_questions: ids.length }).eq("id", examId);
      if (publishError) return reply({ error: publishError.message }, 400);
    } else {
      const { error: unpublishError } = await admin.from("exams").update({ is_published: false }).eq("id", examId);
      if (unpublishError) return reply({ error: unpublishError.message }, 400);
    }
    return reply({ success: true, is_published: body.is_published });
  }

  if (body.action !== "create_question") return reply({ error: "Unsupported action." }, 400);
  const { subject_id, exam_type, topic, question_text, options, correct_option, explanation, difficulty, source_year, exam_id } = body;
  if (!subject_id || !question_text?.trim() || !Array.isArray(options) || options.length !== 4 || options.some((x: unknown) => typeof x !== "string" || !x.trim()) || !Number.isInteger(correct_option) || correct_option < 0 || correct_option > 3 || !["JAMB", "WAEC", "NECO", "POST_UTME", "GENERAL"].includes(exam_type)) return reply({ error: "Complete all required fields and provide four answer options." }, 400);
  if (exam_id) {
    const { data: exam } = await admin.from("exams").select("id,exam_type,is_published").eq("id", exam_id).maybeSingle();
    if (!exam) return reply({ error: "Selected exam does not exist." }, 404);
    if (exam.is_published) return reply({ error: "Unpublish the exam before adding questions." }, 409);
    if (exam.exam_type !== exam_type) return reply({ error: "Question exam category must match the selected exam." }, 400);
  }
  const { data: question, error: insertError } = await admin.from("questions").insert({
    subject_id, exam_type, topic: topic || null, question_text: question_text.trim(), options,
    difficulty: difficulty || "medium", source_year: source_year ? Number(source_year) : null,
    is_published: true, created_by: user.id
  }).select("id").single();
  if (insertError || !question) return reply({ error: insertError?.message || "Question could not be created." }, 400);
  const { error: keyError } = await admin.schema("private").from("question_answer_keys").insert({ question_id: question.id, correct_option, explanation: explanation || null });
  if (keyError) { await admin.from("questions").delete().eq("id", question.id); return reply({ error: "The question could not be securely keyed. No question was saved." }, 500); }
  if (exam_id) {
    const { data: last } = await admin.from("exam_questions").select("position").eq("exam_id", exam_id).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error: linkError } = await admin.from("exam_questions").insert({ exam_id, question_id: question.id, position: (last?.position || 0) + 1 });
    if (linkError) {
      await admin.schema("private").from("question_answer_keys").delete().eq("question_id", question.id);
      await admin.from("questions").delete().eq("id", question.id);
      return reply({ error: "Could not link question to the selected exam." }, 400);
    }
    const { count } = await admin.from("exam_questions").select("*", { count: "exact", head: true }).eq("exam_id", exam_id);
    await admin.from("exams").update({ total_questions: count || 0 }).eq("id", exam_id);
  }
  return reply({ success: true, question_id: question.id });
});