const materialService = require('../services/materialService');
const enrollmentService = require('../services/enrollmentService');
const { getViewUrl, getUploadUrl } = require('../utils/s3Helper');
const { success, created, forbidden, badRequest } = require('../utils/response');

/** Admin: request a pre-signed upload URL */
const getUploadPresignedUrl = async (req, res, next) => {
  try {
    const { filename, content_type, course_id, material_type } = req.body;

    if (!['video', 'ppt'].includes(material_type)) {
      return badRequest(res, 'material_type must be video or ppt');
    }

    const folder = `courses/${course_id}/${material_type}s`;
    const { uploadUrl, s3Key } = await getUploadUrl(folder, filename, content_type);

    return success(res, { uploadUrl, s3Key });
  } catch (err) {
    next(err);
  }
};

/** Admin: register a material after upload completes */
const registerMaterial = async (req, res, next) => {
  try {
    const {
      course_id, title, material_type, s3_key,
      file_size_bytes, duration_secs, slide_count, sort_order,
    } = req.body;

    const material = await materialService.addMaterial({
      courseId: course_id, title, materialType: material_type,
      s3Key: s3_key, fileSizeBytes: file_size_bytes,
      durationSecs: duration_secs, slideCount: slide_count,
      sortOrder: sort_order, uploadedBy: req.user.id,
    });

    return created(res, { material }, 'Material registered');
  } catch (err) {
    next(err);
  }
};

/** Admin or enrolled learner: get materials list for a course */
const listMaterials = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    // Learners must be enrolled
    if (req.user.role === 'learner') {
      const enrolled = await enrollmentService.isEnrolled(req.user.id, courseId);
      if (!enrolled) return forbidden(res, 'You are not enrolled in this course');
    }

    const materials = await materialService.getMaterialsByCourse(courseId);

    // Strip raw S3 keys from learner response
    const sanitized = materials.map(({ s3_key, ...rest }) => rest);
    return success(res, { materials: req.user.role === 'admin' ? materials : sanitized });
  } catch (err) {
    next(err);
  }
};

/** Get a short-lived view URL for a material */
const getViewPresignedUrl = async (req, res, next) => {
  try {
    const { materialId } = req.params;
    const material = await materialService.getMaterialById(materialId);

    // Learners must be enrolled in the course
    if (req.user.role === 'learner') {
      const enrolled = await enrollmentService.isEnrolled(req.user.id, material.course_id);
      if (!enrolled) return forbidden(res, 'Access denied');
    }

    // For PPTs return slide URLs; for videos return the video URL
    if (material.material_type === 'ppt') {
      const slides = await materialService.getSlideImages(materialId);
      const slideUrls = await Promise.all(
        slides.map(async (s) => ({
          id: s.id,
          order: s.sort_order,
          url: await getViewUrl(s.s3_key),
        }))
      );
      return success(res, { type: 'slides', slides: slideUrls });
    }

    const url = await getViewUrl(material.s3_key);
    return success(res, { type: 'video', url, title: material.title });
  } catch (err) {
    next(err);
  }
};

/** Admin: delete a material */
const deleteMaterial = async (req, res, next) => {
  try {
    await materialService.deleteMaterial(req.params.materialId);
    return success(res, {}, 'Material deleted');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getUploadPresignedUrl,
  registerMaterial,
  listMaterials,
  getViewPresignedUrl,
  deleteMaterial,
};
