const supabase = require('../config/supabase');

/** Create a topic inside a course */
const createTopic = async ({ courseId, title, topicNumber, description, sortOrder, createdBy }) => {
  const { data, error } = await supabase.from('topics')
    .insert({ course_id: courseId, title, topic_number: topicNumber, description, sort_order: sortOrder || 0, created_by: createdBy })
    .select().single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get all topics for a course */
const getTopicsByCourse = async (courseId) => {
  const { data, error } = await supabase.from('topics')
    .select(`*, module_items(id, item_number, item_type, title, sort_order, upload_status, file_size_bytes, duration_secs, created_at)`)
    .eq('course_id', courseId)
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get single topic */
const getTopicById = async (topicId) => {
  const { data, error } = await supabase.from('topics')
    .select(`*, module_items(*)`)
    .eq('id', topicId).single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 404 });
  return data;
};

/** Update topic */
const updateTopic = async (topicId, updates) => {
  const allowed = ['title', 'topic_number', 'description', 'sort_order', 'is_active'];
  const filtered = Object.fromEntries(Object.entries(updates).filter(([k]) => allowed.includes(k)));
  const { data, error } = await supabase.from('topics').update(filtered).eq('id', topicId).select().single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Delete topic */
const deleteTopic = async (topicId) => {
  const { error } = await supabase.from('topics').delete().eq('id', topicId);
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
};

module.exports = { createTopic, getTopicsByCourse, getTopicById, updateTopic, deleteTopic };
