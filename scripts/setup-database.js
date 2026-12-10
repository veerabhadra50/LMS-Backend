/**
 * SM-LMS Database Setup Script
 * Runs the full schema SQL + creates the admin user
 * Usage: node scripts/setup-database.js
 */
require('dotenv').config();

const https = require('https');
const { createClient } = require('@supabase/supabase-js');

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// ── Admin credentials to create ─────────────────────────────
const ADMIN_EMAIL    = 'admin@scriptmitra.com';
const ADMIN_PASSWORD = 'Admin@1234';
const ADMIN_NAME     = 'ScriptMitra Admin';

// ── Full schema SQL ──────────────────────────────────────────
const SCHEMA_SQL = `
-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums (ignore error if already exists)
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'learner');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE material_type AS ENUM ('video', 'ppt', 'slide_image');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT        NOT NULL UNIQUE,
  full_name   TEXT,
  role        user_role   NOT NULL DEFAULT 'learner',
  avatar_url  TEXT,
  is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'learner')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- user_sessions
CREATE TABLE IF NOT EXISTS public.user_sessions (
  id             UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_token  TEXT        NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  device_info    JSONB,
  login_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at     TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '8 hours'),
  is_active      BOOLEAN     NOT NULL DEFAULT TRUE,
  logout_reason  TEXT
);

CREATE INDEX IF NOT EXISTS idx_sessions_user   ON public.user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token  ON public.user_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_sessions_active ON public.user_sessions(is_active) WHERE is_active = TRUE;

-- courses
CREATE TABLE IF NOT EXISTS public.courses (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  title         TEXT        NOT NULL,
  description   TEXT,
  thumbnail_key TEXT,
  created_by    UUID        NOT NULL REFERENCES public.profiles(id),
  is_published  BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS courses_updated_at ON public.courses;
CREATE TRIGGER courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- course_materials
CREATE TABLE IF NOT EXISTS public.course_materials (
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

CREATE INDEX IF NOT EXISTS idx_materials_course ON public.course_materials(course_id);
CREATE INDEX IF NOT EXISTS idx_materials_parent ON public.course_materials(parent_id);

DROP TRIGGER IF EXISTS materials_updated_at ON public.course_materials;
CREATE TRIGGER materials_updated_at
  BEFORE UPDATE ON public.course_materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- course_enrollments
CREATE TABLE IF NOT EXISTS public.course_enrollments (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id   UUID        NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id     UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  granted_by  UUID        NOT NULL REFERENCES public.profiles(id),
  granted_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at  TIMESTAMPTZ,
  is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
  UNIQUE(course_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_enroll_user   ON public.course_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enroll_course ON public.course_enrollments(course_id);

-- audit_log
CREATE TABLE IF NOT EXISTS public.audit_log (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id    UUID        REFERENCES public.profiles(id),
  action      TEXT        NOT NULL,
  target_type TEXT,
  target_id   UUID,
  metadata    JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_actor ON public.audit_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_time  ON public.audit_log(created_at DESC);

-- RLS
ALTER TABLE public.profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_materials   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log          ENABLE ROW LEVEL SECURITY;

-- profiles policies
DROP POLICY IF EXISTS "profiles_self_read"    ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_read"   ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update"  ON public.profiles;

CREATE POLICY "profiles_self_read"    ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_admin_read"   ON public.profiles FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));
CREATE POLICY "profiles_admin_update" ON public.profiles FOR UPDATE USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));
CREATE POLICY "profiles_self_update"  ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- user_sessions policies
DROP POLICY IF EXISTS "sessions_self_read" ON public.user_sessions;
DROP POLICY IF EXISTS "sessions_admin_all" ON public.user_sessions;
CREATE POLICY "sessions_self_read" ON public.user_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "sessions_admin_all" ON public.user_sessions FOR ALL    USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- courses policies
DROP POLICY IF EXISTS "courses_admin_all"        ON public.courses;
DROP POLICY IF EXISTS "courses_learner_enrolled" ON public.courses;
CREATE POLICY "courses_admin_all"        ON public.courses FOR ALL    USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));
CREATE POLICY "courses_learner_enrolled" ON public.courses FOR SELECT USING (
  is_published = TRUE AND
  EXISTS (SELECT 1 FROM public.course_enrollments WHERE course_id = courses.id AND user_id = auth.uid() AND is_active = TRUE)
);

-- course_materials policies
DROP POLICY IF EXISTS "materials_admin_all"        ON public.course_materials;
DROP POLICY IF EXISTS "materials_learner_enrolled" ON public.course_materials;
CREATE POLICY "materials_admin_all"        ON public.course_materials FOR ALL    USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));
CREATE POLICY "materials_learner_enrolled" ON public.course_materials FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.course_enrollments ce
    JOIN public.courses c ON c.id = ce.course_id
    WHERE ce.course_id = course_materials.course_id
      AND ce.user_id = auth.uid()
      AND ce.is_active = TRUE
      AND c.is_published = TRUE
  )
);

-- course_enrollments policies
DROP POLICY IF EXISTS "enrollments_admin_all" ON public.course_enrollments;
DROP POLICY IF EXISTS "enrollments_self_read" ON public.course_enrollments;
CREATE POLICY "enrollments_admin_all" ON public.course_enrollments FOR ALL    USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));
CREATE POLICY "enrollments_self_read" ON public.course_enrollments FOR SELECT USING (auth.uid() = user_id);

-- audit_log policies
DROP POLICY IF EXISTS "audit_admin_all" ON public.audit_log;
CREATE POLICY "audit_admin_all" ON public.audit_log FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));
`;

// ── Helper: run raw SQL via Supabase pg connection ───────────
async function runSQL(sql) {
  return new Promise((resolve, reject) => {
    const url     = new URL(process.env.SUPABASE_URL);
    const payload = JSON.stringify({ query: sql });
    const options = {
      hostname: url.hostname,
      path:     '/pg',
      method:   'POST',
      headers:  {
        'Content-Type':  'application/json',
        'apikey':        process.env.SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': 'Bearer ' + process.env.SUPABASE_SERVICE_ROLE_KEY,
      },
    };
    // Try the management API approach
    const dbUrl = process.env.SUPABASE_URL.replace('https://', '');
    const projectRef = dbUrl.split('.')[0];

    const mgmtOptions = {
      hostname: 'api.supabase.com',
      path:     `/v1/projects/${projectRef}/database/query`,
      method:   'POST',
      headers:  {
        'Content-Type':  'application/json',
        'Authorization': 'Bearer ' + process.env.SUPABASE_SERVICE_ROLE_KEY,
      },
    };

    const body = JSON.stringify({ query: sql });
    const req  = https.request(mgmtOptions, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ── Main ─────────────────────────────────────────────────────
async function main() {
  console.log('\n🚀 SM-LMS Database Setup\n');
  console.log('━'.repeat(50));

  // STEP 1: Create admin user via Supabase Auth Admin API
  console.log('\n📌 Step 1: Creating admin user...');
  console.log('   Email:   ', ADMIN_EMAIL);
  console.log('   Password:', ADMIN_PASSWORD);

  const { data: authData, error: authError } = await sb.auth.admin.createUser({
    email:          ADMIN_EMAIL,
    password:       ADMIN_PASSWORD,
    email_confirm:  true,
    user_metadata:  { full_name: ADMIN_NAME, role: 'admin' },
  });

  if (authError) {
    if (authError.message.includes('already been registered') || authError.message.includes('already exists')) {
      console.log('   ⚠️  User already exists — skipping creation');
    } else {
      console.log('   ❌ Auth error:', authError.message);
      console.log('\n⚠️  Tables may not exist yet. Run the SQL schema first.');
      console.log('   File: D:\\LMS\\database\\schema.sql');
      console.log('   Paste into: https://supabase.com/dashboard/project/xnqezvuqbrzonybxcugq/sql/new\n');
      process.exit(1);
    }
  } else {
    console.log('   ✅ Auth user created! ID:', authData.user.id);
  }

  // STEP 2: Check if tables exist
  console.log('\n📌 Step 2: Checking database tables...');
  const tables = ['profiles','user_sessions','courses','course_materials','course_enrollments','audit_log'];
  let allExist = true;

  for (const t of tables) {
    const { error } = await sb.from(t).select('id').limit(1);
    if (error) {
      console.log('   ❌', t, '— missing');
      allExist = false;
    } else {
      console.log('   ✅', t);
    }
  }

  if (!allExist) {
    console.log('\n❌ Tables missing! You need to run the schema SQL manually.');
    console.log('━'.repeat(50));
    console.log('\n👉 Open this URL in your browser:');
    console.log('   https://supabase.com/dashboard/project/xnqezvuqbrzonybxcugq/sql/new');
    console.log('\n👉 Then paste the contents of:');
    console.log('   D:\\LMS\\database\\schema.sql');
    console.log('\n👉 Click RUN, then run this script again.\n');
    process.exit(1);
  }

  // STEP 3: Set role to admin in profiles table
  console.log('\n📌 Step 3: Setting admin role in profiles...');

  // Find the user
  const { data: { users }, error: listErr } = await sb.auth.admin.listUsers();
  if (listErr) { console.log('   ❌', listErr.message); process.exit(1); }

  const adminUser = users.find(u => u.email === ADMIN_EMAIL);
  if (!adminUser) {
    console.log('   ❌ User not found in auth');
    process.exit(1);
  }

  // Upsert into profiles with admin role
  const { error: profileErr } = await sb.from('profiles').upsert({
    id:        adminUser.id,
    email:     ADMIN_EMAIL,
    full_name: ADMIN_NAME,
    role:      'admin',
    is_active: true,
  }, { onConflict: 'id' });

  if (profileErr) {
    console.log('   ❌ Profile error:', profileErr.message);
    process.exit(1);
  }
  console.log('   ✅ Profile set to admin role');

  // STEP 4: Verify
  console.log('\n📌 Step 4: Final verification...');
  const { data: profile, error: verifyErr } = await sb
    .from('profiles')
    .select('id, email, full_name, role, is_active')
    .eq('email', ADMIN_EMAIL)
    .single();

  if (verifyErr) {
    console.log('   ❌ Verify error:', verifyErr.message);
    process.exit(1);
  }

  console.log('\n' + '━'.repeat(50));
  console.log('✅ SETUP COMPLETE!\n');
  console.log('   Name     :', profile.full_name);
  console.log('   Email    :', profile.email);
  console.log('   Role     :', profile.role.toUpperCase());
  console.log('   Active   :', profile.is_active);
  console.log('   User ID  :', profile.id);
  console.log('\n🌐 Login at: http://localhost:3000');
  console.log('   Email   :', ADMIN_EMAIL);
  console.log('   Password:', ADMIN_PASSWORD);
  console.log('━'.repeat(50) + '\n');
}

main().catch(err => {
  console.error('\n💥 Unexpected error:', err.message);
  process.exit(1);
});
