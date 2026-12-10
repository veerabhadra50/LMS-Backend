const supabase = require('../config/supabase');

/** Create a new course */
const createCourse = async ({ title, description, thumbnailKey, createdBy }) => {
  const { data, error } = await supabase
    .from('courses')
    .insert({ title, description, thumbnail_key: thumbnailKey, created_by: createdBy })
    .select()
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get all courses (admin view) */
const getAllCourses = async () => {
  const { data, error } = await supabase
    .from('courses')
    .select(`
      *,
      profiles!courses_created_by_fkey(full_name, email),
      course_materials(id, title, material_type, upload_status, created_at)
    `)
    .order('created_at', { ascending: false });

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get a single course with materials (admin) */
const getCourseById = async (courseId) => {
  const { data, error } = await supabase
    .from('courses')
    .select(`
      *,
      course_materials(*)
    `)
    .eq('id', courseId)
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 404 });
  return data;
};

/** Update course metadata */
const updateCourse = async (courseId, updates) => {
  const allowed = ['title', 'description', 'is_published', 'thumbnail_key'];
  const filtered = Object.fromEntries(
    Object.entries(updates).filter(([k]) => allowed.includes(k))
  );

  const { data, error } = await supabase
    .from('courses')
    .update(filtered)
    .eq('id', courseId)
    .select()
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Delete a course */
const deleteCourse = async (courseId) => {
  const { error } = await supabase.from('courses').delete().eq('id', courseId);
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
};

/** Get courses assigned to a learner */
const getEnrolledCourses = async (userId) => {
  const { data, error } = await supabase
    .from('course_enrollments')
    .select(`
      id,
      granted_at,
      courses(id, title, description, thumbnail_key, is_published)
    `)
    .eq('user_id', userId)
    .eq('is_active', true);

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data.map((e) => ({ enrollmentId: e.id, grantedAt: e.granted_at, ...e.courses }));
};

module.exports = {
  createCourse,
  getAllCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
  getEnrolledCourses,
};
