-- =============================================================
-- LMS Full Schema  –  Run in Supabase SQL Editor
-- =============================================================

-- ─── Extensions ───────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Enums ────────────────────────────────────────────────
CREATE TYPE user_role     AS ENUM ('admin', 'learner');
CREATE TYPE material_type AS ENUM ('video', 'ppt', 'slide_image');

-- =============================================================
-- profiles
-- =============================================================
CREATE TABLE public.profiles (
  id          UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT        NOT NULL UNIQUE,
  full_name   TEXT,
  role        user_role   NOT NULL DEFAULT 'learner',
  avatar_url  TEXT,
  is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile after Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'learner')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================
-- user_sessions
-- =============================================================
CREATE TABLE public.user_sessions (
  id             UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_token  TEXT        NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  device_info    JSONB,
  login_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at     TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '8 hours'),
  is_active      BOOLEAN     NOT NULL DEFAULT TRUE,
  logout_reason  TEXT        -- 'manual' | 'timeout' | 'admin_force' | 'new_login'
);

CREATE INDEX idx_sessions_user   ON public.user_sessions(user_id);
CREATE INDEX idx_sessions_token  ON public.user_sessions(session_token);
CREATE INDEX idx_sessions_active ON public.user_sessions(is_active) WHERE is_active = TRUE;

-- =============================================================
-- courses
-- =============================================================
CREATE TABLE public.courses (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  title         TEXT        NOT NULL,
  description   TEXT,
  thumbnail_key TEXT,
  created_by    UUID        NOT NULL REFERENCES public.profiles(id),
  is_published  BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================
-- course_materials
-- =============================================================
CREATE TABLE public.course_materials (
  id               UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id        UUID          NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title            TEXT          NOT NULL,
  material_type    material_type NOT NULL,
  s3_key           TEXT          NOT NULL,
  file_size_bytes  BIGINT,
  duration_secs    INT,
  slide_count      INT,
  sort_order       INT           NOT NULL DEFAULT 0,
  parent_id        UUID          REFERENCES public.course_materials(id) ON DELETE CASCADE,
  upload_status    TEXT          NOT NULL DEFAULT 'pending',
  uploaded_by      UUID          NOT NULL REFERENCES public.profiles(id),
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_materials_course ON public.course_materials(course_id);
CREATE INDEX idx_materials_parent ON public.course_materials(parent_id);

CREATE TRIGGER materials_updated_at
  BEFORE UPDATE ON public.course_materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================
-- course_enrollments
-- =============================================================
CREATE TABLE public.course_enrollments (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id   UUID        NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id     UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  granted_by  UUID        NOT NULL REFERENCES public.profiles(id),
  granted_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at  TIMESTAMPTZ,
  is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
  UNIQUE(course_id, user_id)
);

CREATE INDEX idx_enroll_user   ON public.course_enrollments(user_id);
CREATE INDEX idx_enroll_course ON public.course_enrollments(course_id);

-- =============================================================
-- audit_log
-- =============================================================
CREATE TABLE public.audit_log (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id    UUID        REFERENCES public.profiles(id),
  action      TEXT        NOT NULL,
  target_type TEXT,
  target_id   UUID,
  metadata    JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_actor ON public.audit_log(actor_id);
CREATE INDEX idx_audit_time  ON public.audit_log(created_at DESC);


-- =============================================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================================

ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_materials  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log         ENABLE ROW LEVEL SECURITY;

-- ── profiles ──────────────────────────────────────────────
-- Users can read their own profile
CREATE POLICY "profiles_self_read" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- Admins can read all profiles
CREATE POLICY "profiles_admin_read" ON public.profiles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Admins can update any profile
CREATE POLICY "profiles_admin_update" ON public.profiles
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Users can update their own non-sensitive fields
CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ── user_sessions ─────────────────────────────────────────
-- Users can see their own sessions
CREATE POLICY "sessions_self_read" ON public.user_sessions
  FOR SELECT USING (auth.uid() = user_id);

-- Admins can see all sessions
CREATE POLICY "sessions_admin_all" ON public.user_sessions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ── courses ───────────────────────────────────────────────
-- Admins have full access
CREATE POLICY "courses_admin_all" ON public.courses
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Learners can only see courses they are enrolled in
CREATE POLICY "courses_learner_enrolled" ON public.courses
  FOR SELECT USING (
    is_published = TRUE AND
    EXISTS (
      SELECT 1 FROM public.course_enrollments
      WHERE course_id = courses.id
        AND user_id = auth.uid()
        AND is_active = TRUE
    )
  );

-- ── course_materials ──────────────────────────────────────
-- Admins have full access
CREATE POLICY "materials_admin_all" ON public.course_materials
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Learners can only view materials of enrolled courses (s3_key column hidden via API, not RLS)
CREATE POLICY "materials_learner_enrolled" ON public.course_materials
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.course_enrollments ce
      JOIN public.courses c ON c.id = ce.course_id
      WHERE ce.course_id = course_materials.course_id
        AND ce.user_id = auth.uid()
        AND ce.is_active = TRUE
        AND c.is_published = TRUE
    )
  );

-- ── course_enrollments ────────────────────────────────────
-- Admins have full access
CREATE POLICY "enrollments_admin_all" ON public.course_enrollments
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Learners can see their own enrollments
CREATE POLICY "enrollments_self_read" ON public.course_enrollments
  FOR SELECT USING (auth.uid() = user_id);

-- ── audit_log ─────────────────────────────────────────────
-- Admins only
CREATE POLICY "audit_admin_all" ON public.audit_log
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );
