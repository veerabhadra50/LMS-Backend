const batchService = require('../services/batchService');
const { getViewUrl, getUploadUrl } = require('../utils/s3Helper');
const { success, created } = require('../utils/response');

const listBatches    = async (req, res, next) => { try { return success(res, { batches: await batchService.getAllBatches() }); } catch (e) { next(e); } };
const getBatch       = async (req, res, next) => { try { return success(res, { batch: await batchService.getBatchById(req.params.batchId) }); } catch (e) { next(e); } };
const listByCourse   = async (req, res, next) => { try { return success(res, { batches: await batchService.getBatchesByCourse(req.params.courseId) }); } catch (e) { next(e); } };

const createBatch = async (req, res, next) => {
  try {
    const batch = await batchService.createBatch({ ...req.body, createdBy: req.user.id });
    return created(res, { batch }, 'Batch created');
  } catch (e) { next(e); }
};

const updateBatch = async (req, res, next) => {
  try {
    const batch = await batchService.updateBatch(req.params.batchId, req.body);
    return success(res, { batch }, 'Batch updated');
  } catch (e) { next(e); }
};

const deleteBatch = async (req, res, next) => {
  try { await batchService.deleteBatch(req.params.batchId); return success(res, {}, 'Batch deleted'); }
  catch (e) { next(e); }
};

const enrollStudent = async (req, res, next) => {
  try {
    const enrollment = await batchService.enrollStudent({ batchId: req.params.batchId, userId: req.body.user_id, grantedBy: req.user.id });
    return created(res, { enrollment }, 'Student enrolled');
  } catch (e) { next(e); }
};

const revokeStudent = async (req, res, next) => {
  try {
    const enrollment = await batchService.revokeStudent({ batchId: req.params.batchId, userId: req.body.user_id });
    return success(res, { enrollment }, 'Access revoked');
  } catch (e) { next(e); }
};

const myBatches = async (req, res, next) => {
  try { return success(res, { batches: await batchService.getBatchesForLearner(req.user.id) }); }
  catch (e) { next(e); }
};

const addBatchItem = async (req, res, next) => {
  try {
    const item = await batchService.addBatchItem({ ...req.body, batchId: req.params.batchId, uploadedBy: req.user.id });
    return created(res, { item }, 'Recording added');
  } catch (e) { next(e); }
};

const getBatchItems = async (req, res, next) => {
  try { return success(res, { items: await batchService.getBatchItems(req.params.batchId) }); }
  catch (e) { next(e); }
};

const getBatchItemViewUrl = async (req, res, next) => {
  try {
    const { data: item, error } = require('../config/supabase').from('batch_items').select('s3_key, title, item_type').eq('id', req.params.itemId).single();
    if (error || !item?.s3_key) return require('../utils/response').badRequest(res, 'No file for this item');
    const url = await getViewUrl(item.s3_key);
    return success(res, { url, title: item.title });
  } catch (e) { next(e); }
};

const getBatchUploadUrl = async (req, res, next) => {
  try {
    const { filename, content_type } = req.body;
    const { uploadUrl, s3Key } = await getUploadUrl(`batches/${req.params.batchId}`, filename, content_type);
    return success(res, { uploadUrl, s3Key });
  } catch (e) { next(e); }
};

module.exports = { listBatches, getBatch, listByCourse, createBatch, updateBatch, deleteBatch, enrollStudent, revokeStudent, myBatches, addBatchItem, getBatchItems, getBatchItemViewUrl, getBatchUploadUrl };
