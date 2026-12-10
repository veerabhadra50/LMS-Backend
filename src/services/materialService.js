const supabase = require('../config/supabase');
const { deleteObject } = require('../utils/s3Helper');

/** Add a material record after upload */
const addMaterial = async ({
  courseId, title, materialType, s3Key,
  fileSizeBytes, durationSecs, slideCount,
  sortOrder, uploadedBy, parentId,
}) => {
  const { data, error } = await supabase
    .from('course_materials')
    .insert({
      course_id: courseId,
      title,
      material_type: materialType,
      s3_key: s3Key,
      file_size_bytes: fileSizeBytes,
      duration_secs: durationSecs,
      slide_count: slideCount,
      sort_order: sortOrder || 0,
      uploaded_by: uploadedBy,
      parent_id: parentId || null,
      upload_status: 'ready',
    })
    .select()
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get all materials for a course */
const getMaterialsByCourse = async (courseId) => {
  const { data, error } = await supabase
    .from('course_materials')
    .select('*')
    .eq('course_id', courseId)
    .order('sort_order', { ascending: true });

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Get a single material */
const getMaterialById = async (materialId) => {
  const { data, error } = await supabase
    .from('course_materials')
    .select('*')
    .eq('id', materialId)
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 404 });
  return data;
};

/** Update upload status (used by PPT conversion pipeline) */
const updateStatus = async (materialId, status) => {
  const { data, error } = await supabase
    .from('course_materials')
    .update({ upload_status: status })
    .eq('id', materialId)
    .select()
    .single();

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

/** Delete material and remove from S3 */
const deleteMaterial = async (materialId) => {
  const material = await getMaterialById(materialId);
  await deleteObject(material.s3_key);

  // Also delete converted slide images if this is a PPT
  if (material.material_type === 'ppt') {
    const { data: slides } = await supabase
      .from('course_materials')
      .select('id, s3_key')
      .eq('parent_id', materialId);

    if (slides?.length) {
      await Promise.all(slides.map((s) => deleteObject(s.s3_key)));
      await supabase.from('course_materials').delete().eq('parent_id', materialId);
    }
  }

  const { error } = await supabase.from('course_materials').delete().eq('id', materialId);
  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
};

/** Get slide images for a PPT material */
const getSlideImages = async (parentMaterialId) => {
  const { data, error } = await supabase
    .from('course_materials')
    .select('id, title, s3_key, sort_order')
    .eq('parent_id', parentMaterialId)
    .eq('material_type', 'slide_image')
    .order('sort_order', { ascending: true });

  if (error) throw Object.assign(new Error(error.message), { statusCode: 500 });
  return data;
};

module.exports = {
  addMaterial,
  getMaterialsByCourse,
  getMaterialById,
  updateStatus,
  deleteMaterial,
  getSlideImages,
};
