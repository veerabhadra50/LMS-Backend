const topicService  = require('../services/topicService');
const moduleItemSvc = require('../services/moduleItemService');
const { getViewUrl, uploadBuffer } = require('../utils/s3Helper');
const { success, created, badRequest } = require('../utils/response');
const logger = require('../config/logger');

// ── Topics ───────────────────────────────────────────────────

const listTopics = async (req, res, next) => {
  try {
    const { course_id } = req.query;
    if (!course_id) return badRequest(res, 'course_id query param is required');
    const topics = await topicService.getTopicsByCourse(course_id);
    return success(res, { topics });
  } catch (err) { next(err); }
};

const createTopic = async (req, res, next) => {
  try {
    const { course_id, title, topic_number, description, sort_order } = req.body;
    const topic = await topicService.createTopic({
      courseId: course_id, title, topicNumber: topic_number,
      description, sortOrder: sort_order, createdBy: req.user.id,
    });
    return created(res, { topic }, 'Topic created');
  } catch (err) { next(err); }
};

const updateTopic = async (req, res, next) => {
  try {
    const topic = await topicService.updateTopic(req.params.topicId, req.body);
    return success(res, { topic }, 'Topic updated');
  } catch (err) { next(err); }
};

const deleteTopic = async (req, res, next) => {
  try {
    await topicService.deleteTopic(req.params.topicId);
    return success(res, {}, 'Topic deleted');
  } catch (err) { next(err); }
};

// ── Module Items ─────────────────────────────────────────────

const listItems = async (req, res, next) => {
  try {
    const isAdmin = ['admin', 'trainer'].includes(req.user.role);
    const items = await moduleItemSvc.getItemsByTopic(req.params.topicId, isAdmin);
    return success(res, { items });
  } catch (err) { next(err); }
};

const createItem = async (req, res, next) => {
  try {
    const { topic_id, item_number, item_type, title, description,
            sort_order, s3_key, file_size_bytes } = req.body;
    const item = await moduleItemSvc.addItem({
      topicId:       req.params.topicId,
      itemNumber:    item_number,
      itemType:      item_type,
      title,
      description,
      s3Key:         s3_key || null,
      fileSizeBytes: file_size_bytes || null,
      sortOrder:     sort_order || 0,
      uploadedBy:    req.user.id,
    });
    return created(res, { item }, 'Module item created');
  } catch (err) { next(err); }
};

const updateItem = async (req, res, next) => {
  try {
    const item = await moduleItemSvc.updateItem(req.params.itemId, req.body);
    return success(res, { item }, 'Item updated');
  } catch (err) { next(err); }
};

const deleteItem = async (req, res, next) => {
  try {
    await moduleItemSvc.deleteItem(req.params.itemId);
    return success(res, {}, 'Item deleted');
  } catch (err) { next(err); }
};

/**
 * POST /api/topics/:topicId/upload
 * Accepts multipart file → uploads to S3 from backend → saves/updates item
 * This bypasses browser-to-S3 direct upload (fixes ERR_CONNECTION_RESET)
 */
const uploadItemFile = async (req, res, next) => {
  try {
    const { topicId } = req.params;
    const file = req.file;

    if (!file) return badRequest(res, 'No file received');

    const {
      item_id,       // existing item to update (optional)
      item_number,
      item_type,
      title,
      sort_order,
    } = req.body;

    const folder = `topics/${topicId}/${item_type || 'files'}s`;

    logger.info(`Uploading ${file.originalname} (${(file.size/1024/1024).toFixed(2)} MB) to S3...`);

    // Upload from backend memory buffer → S3
    const { s3Key, fileSize } = await uploadBuffer(
      folder,
      file.originalname,
      file.buffer,
      file.mimetype
    );

    logger.info(`S3 upload complete: ${s3Key}`);

    let item;

    if (item_id) {
      // Update existing item
      item = await moduleItemSvc.updateItem(item_id, {
        s3_key:          s3Key,
        file_size_bytes: fileSize,
        upload_status:   'ready',
      });
    } else {
      // Create new item
      item = await moduleItemSvc.addItem({
        topicId,
        itemNumber:    item_number || '0',
        itemType:      item_type   || 'document',
        title:         title       || file.originalname,
        s3Key,
        fileSizeBytes: fileSize,
        sortOrder:     Number(sort_order) || 0,
        uploadedBy:    req.user.id,
      });
    }

    return success(res, { item, s3Key }, 'File uploaded successfully');
  } catch (err) {
    logger.error('S3 upload error', { err: err.message });
    next(err);
  }
};

const getItemViewUrl = async (req, res, next) => {
  try {
    const item = await moduleItemSvc.getItemById(req.params.itemId);
    if (!item.s3_key) return badRequest(res, 'No file uploaded yet');
    const url = await getViewUrl(item.s3_key);
    return success(res, { url, item_type: item.item_type, title: item.title });
  } catch (err) { next(err); }
};

module.exports = {
  listTopics, createTopic, updateTopic, deleteTopic,
  listItems, createItem, updateItem, deleteItem,
  uploadItemFile, getItemViewUrl,
};
