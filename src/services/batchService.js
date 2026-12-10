const supabase = require('../config/supabase');

/** Create a batch */
const createBatch = async ({ courseId, name, description, trainerId, startDate, endDate, maxStudents, createdBy }) => {
  const { data, error } = await supabase.from('batches')
    .insert({ course_id: courseId, name, description, trainer_id: trainerId || null, start_date: startDate, end_date: endDate, max_students: maxStudents || 50, created_by: createdBy })
    .select().single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get all batches (admin) */
const getAllBatches = async () => {
  const { data, error } = await supabase.from('batches')
    .select(`*, courses(id, title), profiles!batches_trainer_id_fkey(id, full_name, email)`)
    .order('created_at', { ascending: false });
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get batches for a course */
const getBatchesByCourse = async (courseId) => {
  const { data, error } = await supabase.from('batches')
    .select(`*, profiles!batches_trainer_id_fkey(id, full_name, email)`)
    .eq('course_id', courseId).order('created_at', { ascending: false });
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get single batch with full details */
const getBatchById = async (batchId) => {
  const { data, error } = await supabase.from('batches')
    .select(`*, courses(id, title), profiles!batches_trainer_id_fkey(id, full_name, email),
      batch_enrollments(id, is_active, granted_at, profiles!batch_enrollments_user_id_fkey(id, email, full_name))`)
    .eq('id', batchId).single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 404 });
  return data;
};

/** Update batch */
const updateBatch = async (batchId, updates) => {
  const allowed = ['name', 'description', 'trainer_id', 'start_date', 'end_date', 'max_students', 'is_active'];
  const filtered = Object.fromEntries(Object.entries(updates).filter(([k]) => allowed.includes(k)));
  const { data, error } = await supabase.from('batches').update(filtered).eq('id', batchId).select().single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Delete batch */
const deleteBatch = async (batchId) => {
  const { error } = await supabase.from('batches').delete().eq('id', batchId);
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
};

/** Enroll a student in a batch */
const enrollStudent = async ({ batchId, userId, grantedBy }) => {
  const { data, error } = await supabase.from('batch_enrollments')
    .upsert({ batch_id: batchId, user_id: userId, granted_by: grantedBy, is_active: true, revoked_at: null }, { onConflict: 'batch_id,user_id' })
    .select().single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Revoke student from a batch */
const revokeStudent = async ({ batchId, userId }) => {
  const { data, error } = await supabase.from('batch_enrollments')
    .update({ is_active: false, revoked_at: new Date().toISOString() })
    .eq('batch_id', batchId).eq('user_id', userId).select().single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get batches for a learner */
const getBatchesForLearner = async (userId) => {
  const { data, error } = await supabase.from('batch_enrollments')
    .select(`id, granted_at, batches(id, name, description, start_date, end_date, is_active, courses(id, title, description), profiles!batches_trainer_id_fkey(full_name, email))`)
    .eq('user_id', userId).eq('is_active', true);
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Add a live recording to a batch */
const addBatchItem = async ({ batchId, topicId, title, itemType, s3Key, fileSizeBytes, durationSecs, sortOrder, uploadedBy }) => {
  const { data, error } = await supabase.from('batch_items')
    .insert({ batch_id: batchId, topic_id: topicId || null, title, item_type: itemType || 'live_recording', s3_key: s3Key, file_size_bytes: fileSizeBytes, duration_secs: durationSecs, sort_order: sortOrder || 0, upload_status: s3Key ? 'ready' : 'pending', uploaded_by: uploadedBy })
    .select().single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get batch items (live recordings) */
const getBatchItems = async (batchId) => {
  const { data, error } = await supabase.from('batch_items')
    .select('id, title, item_type, file_size_bytes, duration_secs, sort_order, upload_status, created_at, topic_id')
    .eq('batch_id', batchId).order('sort_order', { ascending: true });
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

module.exports = {
  createBatch, getAllBatches, getBatchesByCourse, getBatchById, updateBatch, deleteBatch,
  enrollStudent, revokeStudent, getBatchesForLearner, addBatchItem, getBatchItems,
};
