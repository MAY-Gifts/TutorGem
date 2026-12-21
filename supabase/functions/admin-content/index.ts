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
  if (body.action === "list_users") {
    const { data: users, error } = await admin.from("profiles")
      .select("id,full_name,email,role,exam_goal,created_at")
      .order("created_at", { ascending: false }).limit(100);
    if (error) return reply({ error: "Could not load user accounts." }, 500);
    return reply({ success: true, users: users || [], can_manage_roles: profile.role === "super_admin", current_user_id: user.id });
  }

  if (body.action === "set_user_role") {
    if (profile.role !== "super_admin") return reply({ error: "Only a super administrator can change account roles." }, 403);
    const targetId = typeof body.user_id === "string" ? body.user_id : "";
    const role = body.role;
    if (!/^[0-9a-f-]{36}$/i.test(targetId) || !["student", "admin", "super_admin"].includes(role)) return reply({ error: "Choose a valid user and role." }, 400);
    if (targetId === user.id) return reply({ error: "You cannot change your own administrator role here." }, 409);
    const { data: target, error: targetError } = await admin.from("profiles").select("id,role").eq("id", targetId).maybeSingle();
    if (targetError || !target) return reply({ error: "User account not found." }, 404);
    if (target.role === "super_admin" && role !== "super_admin") {
      const { count, error: countError } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "super_admin");
      if (countError) return reply({ error: "Could not verify super administrator safeguards." }, 500);
      if ((count || 0) <= 1) return reply({ error: "The last super administrator cannot be demoted." }, 409);
    }
    const { error } = await admin.from("profiles").update({ role }).eq("id", targetId);
    if (error) return reply({ error: "The account role could not be updated." }, 400);
    return reply({ success: true, user_id: targetId, role });
  }

  if (body.action === "list_activity") {
    const [{ data: attempts, error: attemptError }, { data: sessions, error: sessionError }] = await Promise.all([
      admin.from("exam_attempts").select("id,user_id,exam_title,exam_type,status,score,total_questions,created_at,submitted_at").order("created_at", { ascending: false }).limit(50),
      admin.from("timed_sessions").select("id,user_id,mode,exam_type,status,score,question_count,created_at,submitted_at").order("created_at", { ascending: false }).limit(50)
    ]);
    if (attemptError || sessionError) return reply({ error: "Could not load examination activity." }, 500);
    const rows = [
      ...(attempts || []).map((row: any) => ({ ...row, activity_type: "exam_attempt", label: row.exam_title, total_questions: row.total_questions })),
      ...(sessions || []).map((row: any) => ({ ...row, activity_type: "timed_session", label: row.exam_type + " " + (row.mode === "full_exam" ? "subject paper" : "practice"), total_questions: row.question_count }))
    ];
    const userIds = [...new Set(rows.map((row: any) => row.user_id))];
    const { data: profiles } = userIds.length ? await admin.from("profiles").select("id,full_name,email").in("id", userIds) : { data: [] as any[] };
    const profileMap = new Map((profiles || []).map((row: any) => [row.id, row]));
    const activity = rows.map((row: any) => ({
      ...row, full_name: profileMap.get(row.user_id)?.full_name || "Student",
      email: profileMap.get(row.user_id)?.email || ""
    })).sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 100);
    return reply({ success: true, activity });
  }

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

  if (body.action === "set_subject_active") {
    const subjectId = typeof body.subject_id === "string" ? body.subject_id : "";
    if (!/^[0-9a-f-]{36}$/i.test(subjectId) || typeof body.is_active !== "boolean") return reply({ error: "Choose a valid subject and active state." }, 400);
    if (!body.is_active) {
      const { data: questions, error: questionError } = await admin.from("questions").select("id").eq("subject_id", subjectId);
      if (questionError) return reply({ error: "Could not check linked exam content." }, 500);
      const ids = (questions || []).map((row: any) => row.id);
      if (ids.length) {
        const { data: links, error: linksError } = await admin.from("exam_questions").select("exam_id,exams(is_published)").in("question_id", ids);
        if (linksError) return reply({ error: "Could not check published examination links." }, 500);
        if ((links || []).some((row: any) => {
          const exam = Array.isArray(row.exams) ? row.exams[0] : row.exams;
          return exam?.is_published === true;
        })) return reply({ error: "Unpublish examinations containing this subject before deactivating it." }, 409);
      }
    }
    const { error } = await admin.from("subjects").update({ is_active: body.is_active }).eq("id", subjectId);
    if (error) return reply({ error: error.message }, 400);
    return reply({ success: true, is_active: body.is_active });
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
      const { data: provenance, error: provenanceError } = await admin.schema("private").from("question_provenance").select("question_id").in("question_id", ids);
      if (provenanceError || (provenance || []).length !== ids.length) return reply({ error: "Every exam question must have a provenance record before publication." }, 409);
      const { data: linkedQuestions, error: questionCheckError } = await admin.from("questions")
        .select("id,exam_type,is_published,subject_id").in("id", ids);
      if (questionCheckError || (linkedQuestions || []).length !== ids.length) return reply({ error: "Could not validate all linked questions." }, 500);
      if ((linkedQuestions || []).some((question) => !question.is_published)) return reply({ error: "All linked questions must be published in the question bank." }, 400);
      if ((linkedQuestions || []).some((question) => question.exam_type !== exam.exam_type)) return reply({ error: "All questions must match the exam category." }, 400);
      const linkedSubjectIds = [...new Set((linkedQuestions || []).map((question: any) => question.subject_id))];
      const { data: linkedSubjects, error: linkedSubjectError } = await admin.from("subjects").select("id,is_active").in("id", linkedSubjectIds);
      if (linkedSubjectError || (linkedSubjects || []).length !== linkedSubjectIds.length) return reply({ error: "Could not validate linked subjects." }, 500);
      if ((linkedSubjects || []).some((subject: any) => !subject.is_active)) return reply({ error: "Reactivate every linked subject before publishing this examination." }, 409);
      const { error: publishError } = await admin.from("exams").update({ is_published: true, total_questions: ids.length }).eq("id", examId);
      if (publishError) return reply({ error: publishError.message }, 400);
    } else {
      const { error: unpublishError } = await admin.from("exams").update({ is_published: false }).eq("id", examId);
      if (unpublishError) return reply({ error: unpublishError.message }, 400);
    }
    return reply({ success: true, is_published: body.is_published });
  }

  const normalizeStem = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");
  const validQuestion = (payload: any) =>
    typeof payload.question_text === "string" && payload.question_text.trim().length > 0 && payload.question_text.trim().length <= 3000 &&
    Array.isArray(payload.options) && payload.options.length === 4 &&
    payload.options.every((value: unknown) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= 500) &&
    new Set(payload.options.map((value: string) => value.trim().toLowerCase())).size === 4 &&
    Number.isInteger(payload.correct_option) && payload.correct_option >= 0 && payload.correct_option <= 3 &&
    typeof payload.explanation === "string" && payload.explanation.trim().length >= 10 && payload.explanation.trim().length <= 3000 &&
    ["easy", "medium", "hard"].includes(payload.difficulty || "medium");

  if (body.action === "list_questions") {
    const limit = Math.min(200, Math.max(1, Number(body.limit) || 100));
    const { data: rows, error } = await admin.from("questions")
      .select("id,subject_id,exam_type,topic,question_text,options,difficulty,is_published,created_at,subjects(name)")
      .order("created_at", { ascending: false }).limit(limit);
    if (error) return reply({ error: "Could not load the question bank." }, 500);
    const ids = (rows || []).map((row: any) => row.id);
    if (!ids.length) return reply({ success: true, questions: [] });
    const [{ data: keys, error: keyError }, { data: sources, error: sourceError }] = await Promise.all([
      admin.schema("private").from("question_answer_keys").select("question_id,correct_option,explanation").in("question_id", ids),
      admin.schema("private").from("question_provenance").select("question_id,item_code,origin,verification_status,reference_name").in("question_id", ids)
    ]);
    if (keyError || sourceError) return reply({ error: "Could not load secure question metadata." }, 500);
    const keyMap = new Map((keys || []).map((row: any) => [row.question_id, row]));
    const sourceMap = new Map((sources || []).map((row: any) => [row.question_id, row]));
    return reply({ success: true, questions: (rows || []).map((row: any) => ({
      ...row, subject_name: Array.isArray(row.subjects) ? row.subjects[0]?.name : row.subjects?.name,
      correct_option: keyMap.get(row.id)?.correct_option ?? 0,
      explanation: keyMap.get(row.id)?.explanation ?? "",
      provenance: sourceMap.get(row.id) ?? null
    })) });
  }

  if (body.action === "update_question") {
    const questionId = typeof body.question_id === "string" ? body.question_id : "";
    if (!/^[0-9a-f-]{36}$/i.test(questionId) || !validQuestion(body)) return reply({ error: "Provide a valid question ID, four options, a correct answer and an explanation." }, 400);
    const { data: existing, error: existingError } = await admin.from("questions")
      .select("id,subject_id,exam_type,topic,question_text,options,difficulty").eq("id", questionId).maybeSingle();
    if (existingError || !existing) return reply({ error: "Question not found." }, 404);
    const { data: existingKey, error: existingKeyError } = await admin.schema("private").from("question_answer_keys").select("question_id").eq("question_id", questionId).maybeSingle();
    if (existingKeyError || !existingKey) return reply({ error: "This question has no private answer key and cannot be edited safely." }, 409);
    const { data: linked } = await admin.from("exam_questions").select("exam_id,exams(is_published)").eq("question_id", questionId);
    if ((linked || []).some((row: any) => {
      const exam = Array.isArray(row.exams) ? row.exams[0] : row.exams;
      return exam?.is_published === true;
    })) return reply({ error: "Unpublish every linked examination before editing this question." }, 409);
    const { data: siblings, error: duplicateError } = await admin.from("questions")
      .select("id,question_text").eq("subject_id", existing.subject_id).eq("exam_type", existing.exam_type).neq("id", questionId);
    if (duplicateError) return reply({ error: "Could not check for duplicate question stems." }, 500);
    const stem = normalizeStem(body.question_text);
    if ((siblings || []).some((row: any) => normalizeStem(row.question_text) === stem)) return reply({ error: "This question stem already exists in the same subject and examination category." }, 409);
    const { error: updateError } = await admin.from("questions").update({
      topic: typeof body.topic === "string" ? body.topic.trim() || null : null,
      question_text: body.question_text.trim(),
      options: body.options.map((value: string) => value.trim()),
      difficulty: body.difficulty || "medium"
    }).eq("id", questionId);
    if (updateError) return reply({ error: updateError.message }, 400);
    const { error: keyUpdateError } = await admin.schema("private").from("question_answer_keys").update({
      correct_option: body.correct_option, explanation: body.explanation.trim()
    }).eq("question_id", questionId);
    if (keyUpdateError) {
      await admin.from("questions").update({
        topic: existing.topic, question_text: existing.question_text, options: existing.options, difficulty: existing.difficulty
      }).eq("id", questionId);
      return reply({ error: "The answer key update failed. The original question text was restored." }, 500);
    }
    await admin.schema("private").from("question_provenance").update({
      verification_status: "editorial_review",
      editorial_note: "Question edited by an administrator. Re-check the answer key and syllabus alignment before relying on it."
    }).eq("question_id", questionId);
    return reply({ success: true, question_id: questionId });
  }

  if (body.action === "archive_question") {
    const questionId = typeof body.question_id === "string" ? body.question_id : "";
    if (!/^[0-9a-f-]{36}$/i.test(questionId)) return reply({ error: "A valid question ID is required." }, 400);
    const { data: linked } = await admin.from("exam_questions").select("exam_id,exams(is_published)").eq("question_id", questionId);
    if ((linked || []).length) return reply({ error: "Remove this question from every draft or published exam set before archiving it." }, 409);
    const { error } = await admin.from("questions").update({ is_published: false }).eq("id", questionId);
    if (error) return reply({ error: error.message }, 400);
    return reply({ success: true, archived: true });
  }

  if (body.action === "bulk_import_questions") {
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length < 1 || items.length > 100) return reply({ error: "Import between 1 and 100 questions per batch." }, 400);
    if (items.some((item: any) =>
      !/^[0-9a-f-]{36}$/i.test(String(item.subject_id || "")) ||
      !["JAMB", "WAEC", "NECO", "POST_UTME", "GENERAL"].includes(item.exam_type) ||
      !validQuestion(item)
    )) return reply({ error: "Every item must include an active subject, supported category, four options, a valid correct-option index and an explanation of at least 10 characters." }, 400);

    const subjectIds = [...new Set(items.map((item: any) => item.subject_id))];
    const { data: subjectRows, error: subjectError } = await admin.from("subjects").select("id,slug,is_active").in("id", subjectIds);
    if (subjectError || (subjectRows || []).length !== subjectIds.length || (subjectRows || []).some((row: any) => !row.is_active)) {
      return reply({ error: "Every imported question must reference an active subject." }, 400);
    }
    const subjectMap = new Map((subjectRows || []).map((row: any) => [row.id, row]));
    const keyFor = (item: any) => item.subject_id + "|" + item.exam_type + "|" + normalizeStem(item.question_text);
    const batchKeys = items.map(keyFor);
    if (new Set(batchKeys).size !== batchKeys.length) return reply({ error: "The import contains duplicate question stems for the same subject and category." }, 409);

    const { data: existingRows, error: existingError } = await admin.from("questions")
      .select("subject_id,exam_type,question_text").in("subject_id", subjectIds);
    if (existingError) return reply({ error: "Could not validate existing question stems." }, 500);
    const existingKeys = new Set((existingRows || []).map((row: any) => keyFor(row)));
    if (batchKeys.some(key => existingKeys.has(key))) return reply({ error: "At least one imported question already exists in the same subject and category." }, 409);

    const questionPayloads = items.map((item: any) => ({
      subject_id: item.subject_id, exam_type: item.exam_type,
      topic: typeof item.topic === "string" ? item.topic.trim() || null : null,
      question_text: item.question_text.trim(), options: item.options.map((value: string) => value.trim()),
      difficulty: item.difficulty || "medium", source_year: null, is_published: true, created_by: user.id
    }));
    const { data: inserted, error: insertError } = await admin.from("questions").insert(questionPayloads)
      .select("id,subject_id,exam_type,question_text");
    if (insertError || !inserted || inserted.length !== items.length) return reply({ error: insertError?.message || "The question batch could not be inserted." }, 400);

    const inputMap = new Map(items.map((item: any) => [keyFor(item), item]));
    const insertedIds = inserted.map((row: any) => row.id);
    const keyRows = inserted.map((row: any) => {
      const item = inputMap.get(keyFor(row)) as any;
      return { question_id: row.id, correct_option: item.correct_option, explanation: item.explanation.trim() };
    });
    const provenanceRows = inserted.map((row: any) => {
      const subject = subjectMap.get(row.subject_id) as any;
      const itemCode = `TG-${row.exam_type}-${subject.slug}-${crypto.randomUUID().toUpperCase()}`;
      return {
        question_id: row.id, item_code: itemCode,
        exam_slug: `${String(row.exam_type).toLowerCase()}-${subject.slug}-practice-bank`,
        origin: "original", verification_status: "editorial_review",
        reference_name: "TutorGem original practice material", reference_url: null, reference_year: null,
        editorial_note: "Original TutorGem practice question imported by an administrator. Not represented as an official past-paper item; editorial review is required."
      };
    });
    const [keyInsert, provenanceInsert] = await Promise.all([
      admin.schema("private").from("question_answer_keys").insert(keyRows),
      admin.schema("private").from("question_provenance").insert(provenanceRows)
    ]);
    if (keyInsert.error || provenanceInsert.error) {
      await Promise.all([
        admin.schema("private").from("question_answer_keys").delete().in("question_id", insertedIds),
        admin.schema("private").from("question_provenance").delete().in("question_id", insertedIds)
      ]);
      await admin.from("questions").delete().in("id", insertedIds);
      return reply({ error: "The question batch could not be saved with complete answer keys and provenance. No imported questions were retained." }, 500);
    }
    return reply({ success: true, imported_count: inserted.length, question_ids: insertedIds });
  }

  if (body.action !== "create_question") return reply({ error: "Unsupported action." }, 400);
  const { subject_id, exam_type, topic, question_text, options, correct_option, explanation, difficulty, exam_id } = body;
  if (!/^[0-9a-f-]{36}$/i.test(String(subject_id || "")) || !validQuestion(body) || !["JAMB", "WAEC", "NECO", "POST_UTME", "GENERAL"].includes(exam_type)) {
    return reply({ error: "Complete the question, provide four answer options and an explanation of at least 10 characters." }, 400);
  }
  const { data: subject, error: subjectError } = await admin.from("subjects").select("id,slug,is_active").eq("id", subject_id).maybeSingle();
  if (subjectError || !subject || !subject.is_active) return reply({ error: "Choose an active subject." }, 400);
  const { data: siblings, error: duplicateError } = await admin.from("questions").select("question_text")
    .eq("subject_id", subject_id).eq("exam_type", exam_type);
  if (duplicateError) return reply({ error: "Could not check for duplicate question stems." }, 500);
  const stem = normalizeStem(question_text);
  if ((siblings || []).some((row: any) => normalizeStem(row.question_text) === stem)) return reply({ error: "This question stem already exists in the same subject and examination category." }, 409);
  let exam: any = null;
  if (exam_id) {
    const { data, error: examError } = await admin.from("exams").select("id,slug,exam_type,is_published").eq("id", exam_id).maybeSingle();
    if (examError || !data) return reply({ error: "Selected exam does not exist." }, 404);
    if (data.is_published) return reply({ error: "Unpublish the exam before adding questions." }, 409);
    if (data.exam_type !== exam_type) return reply({ error: "Question exam category must match the selected exam." }, 400);
    exam = data;
  }
  const { data: question, error: insertError } = await admin.from("questions").insert({
    subject_id, exam_type, topic: typeof topic === "string" ? topic.trim() || null : null,
    question_text: question_text.trim(), options: options.map((value: string) => value.trim()),
    difficulty: difficulty || "medium", source_year: null, is_published: true, created_by: user.id
  }).select("id").single();
  if (insertError || !question) return reply({ error: insertError?.message || "Question could not be created." }, 400);
  const { error: keyError } = await admin.schema("private").from("question_answer_keys").insert({
    question_id: question.id, correct_option, explanation: explanation.trim()
  });
  if (keyError) {
    await admin.from("questions").delete().eq("id", question.id);
    return reply({ error: "The question could not be securely keyed. No question was saved." }, 500);
  }
  const itemCode = `TG-${exam_type}-${subject.slug}-${crypto.randomUUID().toUpperCase()}`;
  const { error: provenanceError } = await admin.schema("private").from("question_provenance").insert({
    question_id: question.id, item_code: itemCode,
    exam_slug: exam?.slug || `${String(exam_type).toLowerCase()}-${subject.slug}-practice-bank`,
    origin: "original", verification_status: "editorial_review",
    reference_name: "TutorGem original practice material", reference_url: null, reference_year: null,
    editorial_note: "Original TutorGem practice question. Not represented as an official past examination item; editorial review is required."
  });
  if (provenanceError) {
    await admin.schema("private").from("question_answer_keys").delete().eq("question_id", question.id);
    await admin.from("questions").delete().eq("id", question.id);
    return reply({ error: "The question provenance record could not be saved. No question was retained." }, 500);
  }
  if (exam_id) {
    const { data: last } = await admin.from("exam_questions").select("position").eq("exam_id", exam_id).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error: linkError } = await admin.from("exam_questions").insert({ exam_id, question_id: question.id, position: (last?.position || 0) + 1 });
    if (linkError) {
      await admin.schema("private").from("question_provenance").delete().eq("question_id", question.id);
      await admin.schema("private").from("question_answer_keys").delete().eq("question_id", question.id);
      await admin.from("questions").delete().eq("id", question.id);
      return reply({ error: "Could not link question to the selected exam. No question was retained." }, 400);
    }
    const { count } = await admin.from("exam_questions").select("*", { count: "exact", head: true }).eq("exam_id", exam_id);
    await admin.from("exams").update({ total_questions: count || 0 }).eq("id", exam_id);
  }
  return reply({ success: true, question_id: question.id, item_code: itemCode });
});