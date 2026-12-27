import multer from 'multer';
import { HttpError } from '../utils/http.js';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_DOCUMENT_MIME = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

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

export const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_DOCUMENT_MIME.has(file.mimetype)) {
      cb(
        new HttpError(
          400,
          'Only PDF, JPG, PNG, or WebP credential documents are allowed.',
          'INVALID_FILE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});
