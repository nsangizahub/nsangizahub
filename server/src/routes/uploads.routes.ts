import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { uploadImageBuffer } from '../config/cloudinary.js';
import { requireAuth } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { asyncHandler, HttpError } from '../utils/http.js';

const router = Router();

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many uploads. Please try again later.' },
});

router.post(
  '/uploads/image',
  requireAuth,
  uploadLimiter,
  imageUpload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Choose an image file to upload.', 'NO_FILE');
    const folder = typeof req.body?.folder === 'string' ? req.body.folder : 'uploads';
    const uploaded = await uploadImageBuffer(req.file.buffer, folder);
    res.status(201).json({
      url: uploaded.url,
      publicId: uploaded.publicId,
      width: uploaded.width,
      height: uploaded.height,
      bytes: uploaded.bytes ?? req.file.size,
      source: 'cloudinary',
      optimized: true,
    });
  })
);

export default router;
