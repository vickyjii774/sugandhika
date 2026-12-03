import multer from 'multer';
import { config } from '../config/env.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.has(file.mimetype)) return cb(null, true);
  return cb(new Error('Unsupported image type. Upload JPEG, PNG, WebP, or GIF images only.'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.upload.maxFileSizeMb * 1024 * 1024,
    files: 20,
    fields: 50,
    parts: 70,
  },
});

export { upload };
export default upload;
