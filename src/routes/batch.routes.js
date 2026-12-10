const express = require('express');
const Joi     = require('joi');
const router  = express.Router();
const ctrl    = require('../controllers/batchController');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');

const batchSchema = Joi.object({
  course_id:    Joi.string().uuid().required(),
  name:         Joi.string().required(),
  description:  Joi.string().allow('', null),
  trainer_id:   Joi.string().uuid().allow(null),
  start_date:   Joi.string().isoDate().allow(null),
  end_date:     Joi.string().isoDate().allow(null),
  max_students: Joi.number().integer().default(50),
});
const enrollSchema  = Joi.object({ user_id: Joi.string().uuid().required() });

router.use(authenticate);

// Learner — their batches
router.get('/my', ctrl.myBatches);

// Admin — full CRUD
router.get('/',                                           requireRole('admin'), ctrl.listBatches);
router.post('/', requireRole('admin'), validate(batchSchema), ctrl.createBatch);
router.get('/:batchId',                                   requireRole('admin'), ctrl.getBatch);
router.patch('/:batchId',                                 requireRole('admin'), ctrl.updateBatch);
router.delete('/:batchId',                                requireRole('admin'), ctrl.deleteBatch);

// Enrollment
router.post('/:batchId/enroll',  requireRole('admin'), validate(enrollSchema), ctrl.enrollStudent);
router.post('/:batchId/revoke',  requireRole('admin'), validate(enrollSchema), ctrl.revokeStudent);

// Batch items (live recordings) — admin or trainer
router.get('/:batchId/items',                                             ctrl.getBatchItems);
router.post('/:batchId/items',    requireRole('admin','trainer'),          ctrl.addBatchItem);
router.post('/:batchId/upload-url', requireRole('admin','trainer'),        ctrl.getBatchUploadUrl);
router.get('/:batchId/items/:itemId/view-url',                            ctrl.getBatchItemViewUrl);

module.exports = router;
