-- ============================================================
-- SM-LMS Restructured Schema
-- Course → Topic → Module Items + Batches
-- Run in Supabase SQL Editor
-- ============================================================

-- ── New role: trainer ────────────────────────────────────────
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'trainer';

-- ============================================================
-- TABLE: topics
-- A "Topic" is a module inside a course (e.g. Module 7: AWS AI)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.topics (
  id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id    UUID        NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title        TEXT        NOT NULL,          -- e.g. "AWS & AI Infrastructure"
  topic_number TEXT        NOT NULL,          -- e.g. "7"
  description  TEXT,
  sort_order   INT         NOT NULL DEFAULT 0,
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  created_by   UUID        NOT NULL REFERENCES public.profiles(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_topics_course ON public.topics(course_id);

DROP TRIGGER IF EXISTS topics_updated_at ON public.topics;
CREATE TRIGGER topics_updated_at
  BEFORE UPDATE ON public.topics
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- TABLE: module_items
-- Each topic has ordered items: PPT/Docs → Video → Project
-- ============================================================
CREATE TYPE module_item_type AS ENUM ('ppt', 'document', 'video', 'live_recording', 'project', 'assignment');

CREATE TABLE IF NOT EXISTS public.module_items (
  id              UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id        UUID             NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  item_number     TEXT             NOT NULL,   -- e.g. "7.1"
  item_type       module_item_type NOT NULL,   -- ppt | video | project
  title           TEXT             NOT NULL,   -- e.g. "7.1 PPT – Intro to AI on AWS"
  description     TEXT,
  s3_key          TEXT,                        -- NULL until uploaded
  file_size_bytes BIGINT,
  duration_secs   INT,                         -- for videos
  sort_order      INT              NOT NULL DEFAULT 0,
  upload_status   TEXT             NOT NULL DEFAULT 'pending', -- pending|ready|processing|error
  uploaded_by     UUID             REFERENCES public.profiles(id),
  created_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_module_items_topic ON public.module_items(topic_id);

DROP TRIGGER IF EXISTS module_items_updated_at ON public.module_items;
CREATE TRIGGER module_items_updated_at
  BEFORE UPDATE ON public.module_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- TABLE: batches
-- A batch is a scheduled run of a course with a specific trainer
-- ============================================================
CREATE TABLE IF NOT EXISTS public.batches (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id     UUID        NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  name          TEXT        NOT NULL,          -- e.g. "Batch 1 – Jan 2025"
  description   TEXT,
  trainer_id    UUID        REFERENCES public.profiles(id),  -- assigned trainer
  start_date    DATE,
  end_date      DATE,
  max_students  INT         DEFAULT 50,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  created_by    UUID        NOT NULL REFERENCES public.profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_batches_course  ON public.batches(course_id);
CREATE INDEX IF NOT EXISTS idx_batches_trainer ON public.batches(trainer_id);

DROP TRIGGER IF EXISTS batches_updated_at ON public.batches;
CREATE TRIGGER batches_updated_at
  BEFORE UPDATE ON public.batches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- TABLE: batch_enrollments
-- Student enrollment in a specific batch (replaces course_enrollments for learners)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.batch_enrollments (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  batch_id    UUID        NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  user_id     UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  granted_by  UUID        NOT NULL REFERENCES public.profiles(id),
  granted_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at  TIMESTAMPTZ,
  is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
  UNIQUE(batch_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_batch_enroll_user  ON public.batch_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_batch_enroll_batch ON public.batch_enrollments(batch_id);

-- ============================================================
-- TABLE: batch_items
-- Live-session recordings uploaded specifically for a batch
-- Only accessible to students enrolled in that batch
-- ============================================================
CREATE TABLE IF NOT EXISTS public.batch_items (
  id              UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  batch_id        UUID             NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  topic_id        UUID             REFERENCES public.topics(id),
  title           TEXT             NOT NULL,
  item_type       module_item_type NOT NULL DEFAULT 'live_recording',
  s3_key          TEXT,
  file_size_bytes BIGINT,
  duration_secs   INT,
  sort_order      INT              NOT NULL DEFAULT 0,
  upload_status   TEXT             NOT NULL DEFAULT 'pending',
  uploaded_by     UUID             REFERENCES public.profiles(id),
  created_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_batch_items_batch ON public.batch_items(batch_id);

DROP TRIGGER IF EXISTS batch_items_updated_at ON public.batch_items;
CREATE TRIGGER batch_items_updated_at
  BEFORE UPDATE ON public.batch_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- RLS POLICIES — New tables
-- ============================================================

ALTER TABLE public.topics           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.module_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_items      ENABLE ROW LEVEL SECURITY;

-- topics: admin full, trainer read their course, learner read enrolled
CREATE POLICY "topics_admin_all" ON public.topics FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "topics_trainer_read" ON public.topics FOR SELECT
  USING (
    public.get_user_role() = 'trainer' AND
    EXISTS (SELECT 1 FROM public.batches WHERE course_id = topics.course_id AND trainer_id = auth.uid() AND is_active = TRUE)
  );

CREATE POLICY "topics_learner_read" ON public.topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.batch_enrollments be
      JOIN public.batches b ON b.id = be.batch_id
      WHERE b.course_id = topics.course_id
        AND be.user_id = auth.uid()
        AND be.is_active = TRUE
        AND b.is_active = TRUE
    )
  );

-- module_items: admin full, trainer/learner read if enrolled
CREATE POLICY "module_items_admin_all" ON public.module_items FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "module_items_enrolled_read" ON public.module_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.topics t
      JOIN public.batches b ON b.course_id = t.course_id
      JOIN public.batch_enrollments be ON be.batch_id = b.id
      WHERE t.id = module_items.topic_id
        AND be.user_id = auth.uid()
        AND be.is_active = TRUE
        AND b.is_active = TRUE
    )
  );

-- batches: admin full, trainer see their own, learner see enrolled
CREATE POLICY "batches_admin_all" ON public.batches FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "batches_trainer_read" ON public.batches FOR SELECT
  USING (trainer_id = auth.uid());

CREATE POLICY "batches_learner_read" ON public.batches FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.batch_enrollments WHERE batch_id = batches.id AND user_id = auth.uid() AND is_active = TRUE)
  );

-- batch_enrollments: admin full, learner see own
CREATE POLICY "batch_enrollments_admin_all" ON public.batch_enrollments FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "batch_enrollments_self_read" ON public.batch_enrollments FOR SELECT
  USING (auth.uid() = user_id);

-- batch_items: admin full, trainer upload to their batch, learner see enrolled batch
CREATE POLICY "batch_items_admin_all" ON public.batch_items FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "batch_items_trainer_all" ON public.batch_items FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.batches WHERE id = batch_items.batch_id AND trainer_id = auth.uid())
  );

CREATE POLICY "batch_items_learner_read" ON public.batch_items FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.batch_enrollments WHERE batch_id = batch_items.batch_id AND user_id = auth.uid() AND is_active = TRUE)
  );

-- ============================================================
-- DONE
-- ============================================================
