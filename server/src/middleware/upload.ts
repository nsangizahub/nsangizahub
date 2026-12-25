import multer from 'multer';
import { HttpError } from '../utils/http.js';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      cb(new HttpError(400, 'Only JPG, PNG, or WebP images are allowed.', 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});
