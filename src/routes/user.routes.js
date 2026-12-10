const express = require('express');
const Joi = require('joi');
const router = express.Router();
const ctrl = require('../controllers/userController');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');

const createUserSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  full_name: Joi.string().min(2).required(),
  role: Joi.string().valid('admin', 'learner').default('learner'),
});

const updateUserSchema = Joi.object({
  full_name: Joi.string().min(2),
  role: Joi.string().valid('admin', 'learner'),
  is_active: Joi.boolean(),
}).min(1);

// All user-management routes require admin
router.use(authenticate, requireRole('admin'));

router.get('/',                              ctrl.listUsers);
router.post('/', validate(createUserSchema), ctrl.createUser);
router.get('/:userId',                       ctrl.getUser);
router.patch('/:userId', validate(updateUserSchema), ctrl.updateUser);
router.delete('/:userId',                    ctrl.deleteUser);

// Session management
router.get('/:userId/sessions',              ctrl.getUserSessions);
router.post('/:userId/force-logout',         ctrl.forceLogoutUser);
router.delete('/sessions/:sessionId',        ctrl.forceLogoutSession);

module.exports = router;
