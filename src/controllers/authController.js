const authService = require('../services/authService');
const { success, error } = require('../utils/response');
const logger = require('../config/logger');

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Collect device info from request headers
    const deviceInfo = {
      ip: req.ip || req.headers['x-forwarded-for'],
      user_agent: req.headers['user-agent'],
      browser: req.headers['user-agent'],
    };

    const result = await authService.login({ email, password, deviceInfo });
    return success(res, result, 'Login successful');
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.sessionToken);
    return success(res, {}, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    return success(res, { user: req.user, sessionId: req.sessionId });
  } catch (err) {
    next(err);
  }
};

module.exports = { login, logout, me };
