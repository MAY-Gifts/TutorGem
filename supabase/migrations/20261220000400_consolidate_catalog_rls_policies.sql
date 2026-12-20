-- Consolidate overlapping SELECT policies while preserving admin access.
-- Public/anonymous users retain the published/active read rules.
-- Admins retain access to all rows and all management operations.

-- exam_questions
DROP POLICY IF EXISTS "Admins manage exam questions" ON public.exam_questions;
DROP POLICY IF EXISTS "Anyone can view questions in published exams" ON public.exam_questions;
CREATE POLICY "Read published exam questions or admin" ON public.exam_questions
FOR SELECT TO anon, authenticated
USING (
  EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_questions.exam_id AND e.is_published)
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin'))
);
CREATE POLICY "Admins insert exam questions" ON public.exam_questions
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins update exam questions" ON public.exam_questions
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins delete exam questions" ON public.exam_questions
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));

-- exam_subjects
DROP POLICY IF EXISTS "Admins manage exam subject mappings" ON public.exam_subjects;
DROP POLICY IF EXISTS "Anyone can view exam subject mappings for published exams" ON public.exam_subjects;
CREATE POLICY "Read published exam subjects or admin" ON public.exam_subjects
FOR SELECT TO anon, authenticated
USING (
  EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_subjects.exam_id AND e.is_published)
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin'))
);
CREATE POLICY "Admins insert exam subject mappings" ON public.exam_subjects
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins update exam subject mappings" ON public.exam_subjects
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins delete exam subject mappings" ON public.exam_subjects
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));

-- exams
DROP POLICY IF EXISTS "Admins manage exams" ON public.exams;
DROP POLICY IF EXISTS "Anyone can view published exams" ON public.exams;
CREATE POLICY "Read published exams or admin" ON public.exams
FOR SELECT TO anon, authenticated
USING (
  is_published
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin'))
);
CREATE POLICY "Admins insert exams" ON public.exams
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins update exams" ON public.exams
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins delete exams" ON public.exams
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));

-- questions
DROP POLICY IF EXISTS "Admins manage questions" ON public.questions;
DROP POLICY IF EXISTS "Anyone can view published questions" ON public.questions;
CREATE POLICY "Read published questions or admin" ON public.questions
FOR SELECT TO anon, authenticated
USING (
  is_published
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin'))
);
CREATE POLICY "Admins insert questions" ON public.questions
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins update questions" ON public.questions
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins delete questions" ON public.questions
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));

-- subjects
DROP POLICY IF EXISTS "Admins manage subjects" ON public.subjects;
DROP POLICY IF EXISTS "Anyone can view active subjects" ON public.subjects;
CREATE POLICY "Read active subjects or admin" ON public.subjects
FOR SELECT TO anon, authenticated
USING (
  is_active
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin'))
);
CREATE POLICY "Admins insert subjects" ON public.subjects
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins update subjects" ON public.subjects
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
CREATE POLICY "Admins delete subjects" ON public.subjects
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','super_admin')));
