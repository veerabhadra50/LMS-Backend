const jwt      = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const supabase                   = require('../config/supabase');
const { supabaseAuth }           = require('../config/supabase');
const logger                     = require('../config/logger');

/**
 * Login flow:
 *  1. Verify credentials via supabaseAuth (anon client) — isolated session
 *  2. Load profile via supabase (service-role) — bypasses RLS
 *  3. Invalidate previous sessions
 *  4. Create new user_sessions row
 *  5. Sign and return JWT
 */
const login = async ({ email, password, deviceInfo }) => {

  // 1. Verify credentials — use anon client so it doesn't pollute service client
  const { data: authData, error: authError } = await supabaseAuth.auth.signInWithPassword({
    email,
    password,
  });

  if (authError || !authData?.user) {
    throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });
  }

  const userId = authData.user.id;

  // 2. Load profile — service-role bypasses RLS
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_active')
    .eq('id', userId)
    .single();

  if (profileError || !profile) {
    logger.error('Profile not found after auth', { userId, profileError });
    throw Object.assign(new Error('Profile not found'), { statusCode: 404 });
  }

  if (!profile.is_active) {
    throw Object.assign(new Error('Account is disabled'), { statusCode: 403 });
  }

  // 3. Invalidate previous active sessions
  await supabase
    .from('user_sessions')
    .update({ is_active: false, logout_reason: 'new_login' })
    .eq('user_id', userId)
    .eq('is_active', true);

  // 4. Create new session record
  const sessionToken = uuidv4() + '-' + Date.now();
  const expiresAt    = new Date(Date.now() + 8 * 60 * 60 * 1000);

  const { data: sessionRow, error: sessionError } = await supabase
    .from('user_sessions')
    .insert({
      user_id:       userId,
      session_token: sessionToken,
      device_info:   deviceInfo || {},
      expires_at:    expiresAt.toISOString(),
      is_active:     true,
    })
    .select('id')
    .single();

  if (sessionError) {
    logger.error('Failed to create session', { sessionError });
    throw Object.assign(new Error('Failed to create session'), { statusCode: 500 });
  }

  // 5. Sign JWT
  const token = jwt.sign(
    { userId, sessionToken, role: profile.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  return {
    token,
    user: {
      id:        profile.id,
      email:     profile.email,
      full_name: profile.full_name,
      role:      profile.role,
    },
    sessionId: sessionRow.id,
  };
};

/** Logout — mark session inactive */
const logout = async (sessionToken) => {
  await supabase
    .from('user_sessions')
    .update({ is_active: false, logout_reason: 'manual' })
    .eq('session_token', sessionToken);
};

/** Admin: force-logout ALL sessions for a user */
const forceLogoutUser = async (targetUserId) => {
  const { error } = await supabase
    .from('user_sessions')
    .update({ is_active: false, logout_reason: 'admin_force' })
    .eq('user_id', targetUserId)
    .eq('is_active', true);
  if (error) throw Object.assign(new Error('Force logout failed'), { statusCode: 500 });
};

/** Admin: force-logout a specific session */
const forceLogoutSession = async (sessionId) => {
  const { error } = await supabase
    .from('user_sessions')
    .update({ is_active: false, logout_reason: 'admin_force' })
    .eq('id', sessionId);
  if (error) throw Object.assign(new Error('Force logout failed'), { statusCode: 500 });
};

module.exports = { login, logout, forceLogoutUser, forceLogoutSession };
