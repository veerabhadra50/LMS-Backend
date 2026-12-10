const enrollmentService = require('../services/enrollmentService');
const { success, created } = require('../utils/response');

const enrollUser = async (req, res, next) => {
  try {
    const { user_id } = req.body;
    const enrollment = await enrollmentService.enroll({
      courseId: req.params.courseId,
      userId: user_id,
      grantedBy: req.user.id,
    });
    return created(res, { enrollment }, 'Enrollment granted');
  } catch (err) {
    next(err);
  }
};

const revokeUser = async (req, res, next) => {
  try {
    const { user_id } = req.body;
    const enrollment = await enrollmentService.revoke({
      courseId: req.params.courseId,
      userId: user_id,
    });
    return success(res, { enrollment }, 'Enrollment revoked');
  } catch (err) {
    next(err);
  }
};

const listEnrollments = async (req, res, next) => {
  try {
    const enrollments = await enrollmentService.getEnrollmentsByCourse(req.params.courseId);
    return success(res, { enrollments });
  } catch (err) {
    next(err);
  }
};

const listUserEnrollments = async (req, res, next) => {
  try {
    const enrollments = await enrollmentService.getEnrollmentsByUser(req.params.userId);
    return success(res, { enrollments });
  } catch (err) {
    next(err);
  }
};

module.exports = { enrollUser, revokeUser, listEnrollments, listUserEnrollments };
