const courseService = require('../services/courseService');
const { success, created } = require('../utils/response');

const listCourses = async (req, res, next) => {
  try {
    const courses = await courseService.getAllCourses();
    return success(res, { courses });
  } catch (err) {
    next(err);
  }
};

const getCourse = async (req, res, next) => {
  try {
    const course = await courseService.getCourseById(req.params.courseId);
    return success(res, { course });
  } catch (err) {
    next(err);
  }
};

const createCourse = async (req, res, next) => {
  try {
    const { title, description, thumbnail_key } = req.body;
    const course = await courseService.createCourse({
      title, description, thumbnailKey: thumbnail_key,
      createdBy: req.user.id,
    });
    return created(res, { course }, 'Course created');
  } catch (err) {
    next(err);
  }
};

const updateCourse = async (req, res, next) => {
  try {
    const course = await courseService.updateCourse(req.params.courseId, req.body);
    return success(res, { course }, 'Course updated');
  } catch (err) {
    next(err);
  }
};

const deleteCourse = async (req, res, next) => {
  try {
    await courseService.deleteCourse(req.params.courseId);
    return success(res, {}, 'Course deleted');
  } catch (err) {
    next(err);
  }
};

/** Learner: get only their enrolled courses */
const myEnrolledCourses = async (req, res, next) => {
  try {
    const courses = await courseService.getEnrolledCourses(req.user.id);
    return success(res, { courses });
  } catch (err) {
    next(err);
  }
};

module.exports = { listCourses, getCourse, createCourse, updateCourse, deleteCourse, myEnrolledCourses };
