const express = require('express');
const Joi = require('joi');
const router = express.Router();
const { login, logout, me } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

// POST /api/auth/login
router.post('/login', validate(loginSchema), login);

// POST /api/auth/logout  (requires valid session)
router.post('/logout', authenticate, logout);

// GET  /api/auth/me
router.get('/me', authenticate, me);

module.exports = router;
