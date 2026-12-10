const express  = require('express');
const Joi      = require('joi');
const router   = express.Router();
const ctrl     = require('../controllers/topicController');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');

const topicSchema = Joi.object({
  course_id:    Joi.string().uuid().required(),
  title:        Joi.string().required(),
  topic_number: Joi.string().required(),
  description:  Joi.string().allow('', null),
  sort_order:   Joi.number().default(0),
});

const itemSchema = Joi.object({
  topic_id:    Joi.string().uuid().required(),
  item_number: Joi.string().required(),
  item_type:   Joi.string().valid('ppt','document','video','live_recording','project','assignment').required(),
  title:       Joi.string().required(),
  description: Joi.string().allow('', null),
  sort_order:  Joi.number().default(0),
  s3_key:      Joi.string().allow('', null),
  file_size_bytes: Joi.number().allow(null),
  duration_secs:   Joi.number().allow(null),
});

const uploadSchema = Joi.object({
  filename:     Joi.string().required(),
  content_type: Joi.string().required(),
  topic_id:     Joi.string().uuid().required(),
  item_type:    Joi.string().required(),
});

router.use(authenticate);

// ── Topics ───────────────────────────────────────────────────
// GET  /api/topics?course_id=xxx
router.get('/',   ctrl.listTopics);
// POST /api/topics  { course_id, title, topic_number, ... }
router.post('/',  requireRole('admin'), validate(topicSchema), ctrl.createTopic);
router.patch('/:topicId',  requireRole('admin'),  ctrl.updateTopic);
router.delete('/:topicId', requireRole('admin'),  ctrl.deleteTopic);

// ── Module Items ─────────────────────────────────────────────
// GET  /api/topics/:topicId/items
router.get('/:topicId/items',   ctrl.listItems);
// POST /api/topics/:topicId/items  { topic_id, item_number, item_type, title, ... }
router.post('/:topicId/items',  requireRole('admin','trainer'), validate(itemSchema), ctrl.createItem);
router.patch('/items/:itemId',  requireRole('admin','trainer'), ctrl.updateItem);
router.delete('/items/:itemId', requireRole('admin'),           ctrl.deleteItem);

// ── Upload / View URLs ───────────────────────────────────────
router.get('/items/:itemId/view-url', ctrl.getItemViewUrl);

// ── Server-side upload (fixes ERR_CONNECTION_RESET on direct S3) ─
const upload = require('../middleware/upload');
router.post('/:topicId/upload',
  requireRole('admin','trainer'),
  upload.single('file'),
  ctrl.uploadItemFile
);

module.exports = router;
