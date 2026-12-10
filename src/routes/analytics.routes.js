const express = require('express');
const router = express.Router();
const { getDashboardStats, getAuditLog } = require('../controllers/analyticsController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/audit-log', getAuditLog);

module.exports = router;
