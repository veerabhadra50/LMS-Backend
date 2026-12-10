const multer = require('multer');

// Store file in memory — backend then uploads to S3
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500 MB max
  },
  fileFilter: (req, file, cb) => {
    const allowed = [
      // Video
      'video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo',
      // Documents
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      // Presentations
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      // Archives
      'application/zip', 'application/x-zip-compressed',
      // Images
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      // Generic (allow all)
      'application/octet-stream',
    ];
    // Accept any file — let the frontend control type filtering
    cb(null, true);
  },
});

module.exports = upload;
