const supabase = require('../config/supabase');

/** Grant a user access to a course */
const enroll = async ({ courseId, userId, grantedBy }) => {
  // Upsert: if previously revoked, re-activate
  const { data, error } = await supabase
    .from('course_enrollments')
    .upsert(
      { course_id: courseId, user_id: userId, granted_by: grantedBy, is_active: true, revoked_at: null },
      { onConflict: 'course_id,user_id' }
    )
    .select()
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Revoke a user's access to a course */
const revoke = async ({ courseId, userId }) => {
  const { data, error } = await supabase
    .from('course_enrollments')
    .update({ is_active: false, revoked_at: new Date().toISOString() })
    .eq('course_id', courseId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** List all enrollments for a course */
const getEnrollmentsByCourse = async (courseId) => {
  const { data, error } = await supabase
    .from('course_enrollments')
    .select(`
      id, is_active, granted_at, revoked_at,
      profiles!course_enrollments_user_id_fkey(id, email, full_name, role)
    `)
    .eq('course_id', courseId);

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** List all enrollments for a user */
const getEnrollmentsByUser = async (userId) => {
  const { data, error } = await supabase
    .from('course_enrollments')
    .select(`
      id, is_active, granted_at, revoked_at,
      courses(id, title, description, is_published)
    `)
    .eq('user_id', userId);

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Check if a user is enrolled in a course */
const isEnrolled = async (userId, courseId) => {
  const { data } = await supabase
    .from('course_enrollments')
    .select('id, is_active')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .single();

  return data?.is_active === true;
};

module.exports = { enroll, revoke, getEnrollmentsByCourse, getEnrollmentsByUser, isEnrolled };
