const {
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { v4: uuidv4 }   = require('uuid');
const s3Client         = require('../config/s3');

const BUCKET = process.env.AWS_S3_BUCKET;

/** Pre-signed GET URL for viewing */
const getViewUrl = async (s3Key, expiresIn = Number(process.env.S3_PRESIGN_EXPIRY_VIEW) || 900) => {
  const command = new GetObjectCommand({
    Bucket: BUCKET, Key: s3Key,
    ResponseContentDisposition: 'inline',
    ResponseContentType: getContentType(s3Key),
  });
  return getSignedUrl(s3Client, command, { expiresIn });
};

/** Pre-signed PUT URL (kept for reference) */
const getUploadUrl = async (folder, originalFilename, contentType) => {
  const ext   = originalFilename.split('.').pop().toLowerCase();
  const s3Key = `${folder}/${uuidv4()}.${ext}`;
  const command = new PutObjectCommand({
    Bucket: BUCKET, Key: s3Key,
    ContentType: contentType || 'application/octet-stream',
  });
  const uploadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: Number(process.env.S3_PRESIGN_EXPIRY_UPLOAD) || 3600,
  });
  return { uploadUrl, s3Key };
};

/**
 * Upload a file buffer directly to S3 from the backend.
 * Bypasses browser CORS entirely.
 */
const uploadBuffer = async (folder, originalFilename, buffer, contentType) => {
  const ext   = originalFilename.split('.').pop().toLowerCase();
  const s3Key = `${folder}/${uuidv4()}.${ext}`;

  await s3Client.send(new PutObjectCommand({
    Bucket:      BUCKET,
    Key:         s3Key,
    Body:        buffer,
    ContentType: contentType || getContentType(originalFilename),
  }));

  return { s3Key, fileSize: buffer.length };
};

/** Delete an S3 object */
const deleteObject = async (s3Key) => {
  await s3Client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: s3Key }));
};

const getContentType = (key) => {
  const ext = key.split('.').pop().toLowerCase();
  const map = {
    mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
    avi: 'video/x-msvideo', mkv: 'video/x-matroska',
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
    pdf:  'application/pdf',
    ppt:  'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    doc:  'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    zip:  'application/zip',
    txt:  'text/plain',
  };
  return map[ext] || 'application/octet-stream';
};

module.exports = { getViewUrl, getUploadUrl, uploadBuffer, deleteObject };
