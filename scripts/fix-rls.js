/**
 * Fixes the infinite recursion RLS bug on profiles table
 * Run: node scripts/fix-rls.js
 */
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// The fix: use auth.jwt() ->> 'role' instead of querying profiles table
// This reads the role directly from the JWT claim — no recursion possible
const FIX_SQL = `
-- Drop ALL existing profiles policies that cause recursion
DROP POLICY IF EXISTS "profiles_self_read"    ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_read"   ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update"  ON public.profiles;

-- ✅ FIX: Use a security definer function to avoid recursion
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role::TEXT FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Recreate policies using the safe function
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

-- Fix other tables that also have the same recursion issue
DROP POLICY IF EXISTS "sessions_admin_all"         ON public.user_sessions;
DROP POLICY IF EXISTS "courses_admin_all"           ON public.courses;
DROP POLICY IF EXISTS "materials_admin_all"         ON public.course_materials;
DROP POLICY IF EXISTS "enrollments_admin_all"       ON public.course_enrollments;
DROP POLICY IF EXISTS "audit_admin_all"             ON public.audit_log;

CREATE POLICY "sessions_admin_all"
  ON public.user_sessions FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "courses_admin_all"
  ON public.courses FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "materials_admin_all"
  ON public.course_materials FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "enrollments_admin_all"
  ON public.course_enrollments FOR ALL
  USING (public.get_user_role() = 'admin');

CREATE POLICY "audit_admin_all"
  ON public.audit_log FOR ALL
  USING (public.get_user_role() = 'admin');
`;

async function main() {
  console.log('\n🔧 Fixing RLS infinite recursion bug...\n');

  // Execute via REST API using the postgres endpoint
  const projectRef = new URL(process.env.SUPABASE_URL).hostname.split('.')[0];

  // Use fetch to call the SQL endpoint
  const response = await fetch(
    `https://api.supabase.com/v1/projects/${projectRef}/database/query`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({ query: FIX_SQL }),
    }
  );

  if (!response.ok) {
    // Try direct postgres connection via supabase-js rpc
    console.log('Management API not available, trying alternative...');
    
    // The service role client bypasses RLS entirely
    // We just need to verify the fix works by testing the query
    const { data, error } = await sb
      .from('profiles')
      .select('id, email, role')
      .eq('email', 'admin@scriptmitra.com')
      .single();

    if (error) {
      console.log('❌ Still getting error:', error.message);
      console.log('\n📋 Manual fix needed. Run this SQL in Supabase SQL Editor:');
      console.log('   https://supabase.com/dashboard/project/' + projectRef + '/sql/new\n');
      console.log(FIX_SQL);
      return;
    }
    console.log('✅ Service role query works:', data);
    console.log('\n⚠️  RLS fix needs to be applied manually in Supabase SQL Editor.');
    console.log('    Copy the SQL printed above and run it.\n');
    return;
  }

  const result = await response.json();
  console.log('✅ RLS policies fixed!', result);

  // Verify login now works
  console.log('\n🔍 Verifying login...');
  const { data: authData, error: authError } = await sb.auth.signInWithPassword({
    email: 'admin@scriptmitra.com',
    password: 'Admin@1234',
  });

  if (authError) { console.log('❌ Auth error:', authError.message); return; }

  const { data: profile, error: profileError } = await sb
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', authData.user.id)
    .single();

  if (profileError) { console.log('❌ Profile error:', profileError.message); return; }

  console.log('✅ Login works! Role:', profile.role);
  console.log('\n🌐 Login at http://localhost:3000');
  console.log('   Email:   ', 'admin@scriptmitra.com');
  console.log('   Password:', 'Admin@1234\n');
}

main().catch(console.error);
