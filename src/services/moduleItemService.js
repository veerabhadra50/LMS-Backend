const supabase = require('../config/supabase');
const { deleteObject } = require('../utils/s3Helper');

const VALID_TYPES = ['ppt', 'document', 'video', 'live_recording', 'project', 'assignment'];

/** Add a module item to a topic */
const addItem = async ({ topicId, itemNumber, itemType, title, description, s3Key, fileSizeBytes, durationSecs, sortOrder, uploadedBy }) => {
  if (!VALID_TYPES.includes(itemType)) throw Object.assign(new Error('Invalid item type'), { statusCode: 400 });
  const { data, error } = await supabase.from('module_items')
    .insert({
      topic_id: topicId, item_number: itemNumber, item_type: itemType,
      title, description, s3_key: s3Key || null, file_size_bytes: fileSizeBytes,
      duration_secs: durationSecs, sort_order: sortOrder || 0,
      upload_status: s3Key ? 'ready' : 'pending', uploaded_by: uploadedBy,
    })
    .select().single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get all items for a topic (without s3_key for learners) */
const getItemsByTopic = async (topicId, includeS3Key = false) => {
  const select = includeS3Key ? '*' : 'id, topic_id, item_number, item_type, title, description, file_size_bytes, duration_secs, sort_order, upload_status, created_at';
  const { data, error } = await supabase.from('module_items')
    .select(select).eq('topic_id', topicId).order('sort_order', { ascending: true });
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get single item */
const getItemById = async (itemId) => {
  const { data, error } = await supabase.from('module_items').select('*').eq('id', itemId).single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 404 });
  return data;
};

/** Update item metadata */
const updateItem = async (itemId, updates) => {
  const allowed = ['title', 'description', 'sort_order', 'upload_status', 's3_key', 'file_size_bytes', 'duration_secs'];
  const filtered = Object.fromEntries(Object.entries(updates).filter(([k]) => allowed.includes(k)));
  const { data, error } = await supabase.from('module_items').update(filtered).eq('id', itemId).select().single();
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Delete item + S3 object */
const deleteItem = async (itemId) => {
  const item = await getItemById(itemId);
  if (item.s3_key) await deleteObject(item.s3_key).catch(() => {});
  const { error } = await supabase.from('module_items').delete().eq('id', itemId);
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
};

module.exports = { addItem, getItemsByTopic, getItemById, updateItem, deleteItem };
