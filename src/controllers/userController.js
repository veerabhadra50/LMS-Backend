const userService = require('../services/userService');
const authService = require('../services/authService');
const { success, created, notFound } = require('../utils/response');

const listUsers = async (req, res, next) => {
  try {
    const users = await userService.getAllUsers();
    return success(res, { users });
  } catch (err) {
    next(err);
  }
};

const getUser = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.userId);
    return success(res, { user });
  } catch (err) {
    next(err);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { email, password, full_name, role } = req.body;
    const user = await userService.createUser({ email, password, fullName: full_name, role });
    return created(res, { user }, 'User created');
  } catch (err) {
    next(err);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await userService.updateUser(req.params.userId, req.body);
    return success(res, { user }, 'User updated');
  } catch (err) {
    next(err);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    await userService.deleteUser(req.params.userId);
    return success(res, {}, 'User deleted');
  } catch (err) {
    next(err);
  }
};

const getUserSessions = async (req, res, next) => {
  try {
    const sessions = await userService.getUserSessions(req.params.userId);
    return success(res, { sessions });
  } catch (err) {
    next(err);
  }
};

const forceLogoutUser = async (req, res, next) => {
  try {
    await authService.forceLogoutUser(req.params.userId);
    return success(res, {}, 'User force-logged out');
  } catch (err) {
    next(err);
  }
};

const forceLogoutSession = async (req, res, next) => {
  try {
    await authService.forceLogoutSession(req.params.sessionId);
    return success(res, {}, 'Session terminated');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listUsers, getUser, createUser, updateUser, deleteUser,
  getUserSessions, forceLogoutUser, forceLogoutSession,
};
