const express = require('express');
const router = express.Router();
const { listUserEnrollments } = require('../controllers/enrollmentController');
const { authenticate, requireRole } = require('../middleware/auth');

// Admin: get all enrollments for a specific user
router.get('/users/:userId', authenticate, requireRole('admin'), listUserEnrollments);

module.exports = router;
