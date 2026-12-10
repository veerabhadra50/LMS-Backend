-- ============================================================
-- Add curriculum structure columns to existing tables
-- Run in Supabase SQL Editor FIRST before seeding data
-- ============================================================

-- Add program/module structure to courses table
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS program_name  TEXT,
  ADD COLUMN IF NOT EXISTS module_number TEXT,
  ADD COLUMN IF NOT EXISTS module_name   TEXT,
  ADD COLUMN IF NOT EXISTS sort_order    INT NOT NULL DEFAULT 0;

-- Add lesson number and topic info to course_materials
ALTER TABLE public.course_materials
  ADD COLUMN IF NOT EXISTS lesson_number TEXT,
  ADD COLUMN IF NOT EXISTS topic_name    TEXT;

-- ============================================================
-- Done! Now run the seed script.
-- ============================================================
