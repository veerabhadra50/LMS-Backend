const { createClient } = require('@supabase/supabase-js');

// ── Service-role client ───────────────────────────────────────
// Used for ALL database operations — bypasses RLS entirely
// NEVER send this key to the frontend
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession:   false,
    },
    db: { schema: 'public' },
  }
);

// ── Anon client ───────────────────────────────────────────────
// Used ONLY for verifying user credentials (signInWithPassword)
// Its session state is isolated — does not affect the service client
const supabaseAuth = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession:   false,
    },
  }
);

module.exports = supabase;
module.exports.supabaseAuth = supabaseAuth;
