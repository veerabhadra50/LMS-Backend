-- ============================================================
-- FIX: RLS Infinite Recursion on profiles table
-- Run this in Supabase SQL Editor → New Query → Run
-- ============================================================

-- Step 1: Create a SECURITY DEFINER function that reads role
-- without triggering RLS (safe, no recursion possible)
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role::TEXT FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Step 2: Drop ALL old broken policies
DROP POLICY IF EXISTS "profiles_self_read"    ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_read"   ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update"  ON public.profiles;

DROP POLICY IF EXISTS "sessions_self_read"  ON public.user_sessions;
DROP POLICY IF EXISTS "sessions_admin_all"  ON public.user_sessions;

DROP POLICY IF EXISTS "courses_admin_all"        ON public.courses;
DROP POLICY IF EXISTS "courses_learner_enrolled" ON public.courses;

DROP POLICY IF EXISTS "materials_admin_all"        ON public.course_materials;
DROP POLICY IF EXISTS "materials_learner_enrolled" ON public.course_materials;

DROP POLICY IF EXISTS "enrollments_admin_all" ON public.course_enrollments;
DROP POLICY IF EXISTS "enrollments_self_read" ON public.course_enrollments;

DROP POLICY IF EXISTS "audit_admin_all" ON public.audit_log;

-- Step 3: Recreate all policies using get_user_role() (no recursion)

-- profiles
CREATE POLICY "profiles_self_read"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_admin_read"
  ON public.profiles FOR SELECT
  USING (public.get_user_role() = 'admin');

CREATE POLICY "profiles_admin_update"
  ON public.profiles FOR UPDATE
  USING (public.get_user_role() = 'admin');

CREATE POLICY "profiles_self_update"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- user_sessions
CREATE POLICY "sessions_self_read"
  ON public.user_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "sessions_admin_all"
  ON public.user_sessions FOR ALL
  USING (public.get_user_role() = 'admin');

-- courses
CREATE POLICY "courses_admin_all"
  ON public.courses FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "courses_learner_enrolled"
  ON public.courses FOR SELECT
  USING (
    is_published = TRUE AND
    EXISTS (
      SELECT 1 FROM public.course_enrollments
      WHERE course_id = courses.id
        AND user_id = auth.uid()
        AND is_active = TRUE
    )
  );

-- course_materials
CREATE POLICY "materials_admin_all"
  ON public.course_materials FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "materials_learner_enrolled"
  ON public.course_materials FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.course_enrollments ce
      JOIN public.courses c ON c.id = ce.course_id
      WHERE ce.course_id = course_materials.course_id
        AND ce.user_id = auth.uid()
        AND ce.is_active = TRUE
        AND c.is_published = TRUE
    )
  );

-- course_enrollments
CREATE POLICY "enrollments_admin_all"
  ON public.course_enrollments FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "enrollments_self_read"
  ON public.course_enrollments FOR SELECT
  USING (auth.uid() = user_id);

-- audit_log
CREATE POLICY "audit_admin_all"
  ON public.audit_log FOR ALL
  USING (public.get_user_role() = 'admin');

-- ============================================================
-- Done! All RLS policies fixed.
-- ============================================================
