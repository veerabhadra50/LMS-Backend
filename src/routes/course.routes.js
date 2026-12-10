const express = require('express');
const Joi = require('joi');
const router = express.Router();
const ctrl = require('../controllers/courseController');
const enrollCtrl = require('../controllers/enrollmentController');
const matCtrl = require('../controllers/materialController');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');

const courseSchema = Joi.object({
  title: Joi.string().min(3).required(),
  description: Joi.string().allow('', null),
  thumbnail_key: Joi.string().allow('', null),
});

const updateCourseSchema = Joi.object({
  title: Joi.string().min(3),
  description: Joi.string().allow('', null),
  is_published: Joi.boolean(),
  thumbnail_key: Joi.string().allow('', null),
}).min(1);

const enrollSchema = Joi.object({
  user_id: Joi.string().uuid().required(),
});

const uploadUrlSchema = Joi.object({
  filename: Joi.string().required(),
  content_type: Joi.string().required(),
  course_id: Joi.string().uuid().required(),
  material_type: Joi.string().valid('video', 'ppt').required(),
});

const registerMaterialSchema = Joi.object({
  course_id: Joi.string().uuid().required(),
  title: Joi.string().required(),
  material_type: Joi.string().valid('video', 'ppt').required(),
  s3_key: Joi.string().required(),
  file_size_bytes: Joi.number().integer().positive().allow(null),
  duration_secs: Joi.number().integer().allow(null),
  slide_count: Joi.number().integer().allow(null),
  sort_order: Joi.number().integer().default(0),
});

// ── Learner route ───────────────────────────────────────────
// GET /api/courses/my  — enrolled courses for logged-in learner
router.get('/my', authenticate, ctrl.myEnrolledCourses);

// ── Admin-only routes ───────────────────────────────────────
router.get('/', authenticate, requireRole('admin'), ctrl.listCourses);
router.post('/', authenticate, requireRole('admin'), validate(courseSchema), ctrl.createCourse);
router.get('/:courseId', authenticate, requireRole('admin'), ctrl.getCourse);
router.patch('/:courseId', authenticate, requireRole('admin'), validate(updateCourseSchema), ctrl.updateCourse);
router.delete('/:courseId', authenticate, requireRole('admin'), ctrl.deleteCourse);

// ── Enrollment ──────────────────────────────────────────────
router.get('/:courseId/enrollments', authenticate, requireRole('admin'), enrollCtrl.listEnrollments);
router.post('/:courseId/enroll', authenticate, requireRole('admin'), validate(enrollSchema), enrollCtrl.enrollUser);
router.post('/:courseId/revoke', authenticate, requireRole('admin'), validate(enrollSchema), enrollCtrl.revokeUser);

// ── Materials ───────────────────────────────────────────────
// Upload presign (admin)
router.post('/materials/upload-url', authenticate, requireRole('admin'), validate(uploadUrlSchema), matCtrl.getUploadPresignedUrl);
// Register after upload (admin)
router.post('/materials', authenticate, requireRole('admin'), validate(registerMaterialSchema), matCtrl.registerMaterial);
// List materials (admin or enrolled learner)
router.get('/:courseId/materials', authenticate, matCtrl.listMaterials);
// Get view URL (admin or enrolled learner)
router.get('/materials/:materialId/view-url', authenticate, matCtrl.getViewPresignedUrl);
// Delete material (admin)
router.delete('/materials/:materialId', authenticate, requireRole('admin'), matCtrl.deleteMaterial);

module.exports = router;
