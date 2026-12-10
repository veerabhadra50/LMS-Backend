const supabase = require('../config/supabase');

/** List all users (admin) */
const getAllUsers = async () => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_active, created_at')
    .order('created_at', { ascending: false });

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get a single user profile */
const getUserById = async (userId) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_active, created_at')
    .eq('id', userId)
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 404 });
  return data;
};

/**
 * Create a new user via Supabase Auth (admin invites user).
 * Sets the role in raw_user_meta_data so the trigger picks it up.
 */
const createUser = async ({ email, password, fullName, role }) => {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role },
  });

  if (error) throw Object.assign(new Error(error.message), { statusCode: 400 });
  return data.user;
};

/** Update user role or active status */
const updateUser = async (userId, updates) => {
  const allowed = ['full_name', 'role', 'is_active'];
  const filtered = Object.fromEntries(
    Object.entries(updates).filter(([k]) => allowed.includes(k))
  );

  const { data, error } = await supabase
    .from('profiles')
    .update(filtered)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Delete user (removes from auth.users, cascades to profiles) */
const deleteUser = async (userId) => {
  const { error } = await supabase.auth.admin.deleteUser(userId);
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
};

/** Get active sessions for a user */
const getUserSessions = async (userId) => {
  const { data, error } = await supabase
    .from('user_sessions')
    .select('id, login_at, last_seen_at, expires_at, is_active, logout_reason, device_info')
    .eq('user_id', userId)
    .order('login_at', { ascending: false });

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

module.exports = { getAllUsers, getUserById, createUser, updateUser, deleteUser, getUserSessions };
