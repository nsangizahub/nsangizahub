import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { uploadDocumentBuffer, uploadImageBuffer } from '../config/cloudinary.js';
import { requireAuth } from '../middleware/auth.js';
import { documentUpload, imageUpload } from '../middleware/upload.js';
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

router.post(
  '/uploads/document',
  requireAuth,
  uploadLimiter,
  documentUpload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Choose a credential document to upload.', 'NO_FILE');
    const uploaded = await uploadDocumentBuffer(
      req.file.buffer,
      req.file.originalname,
      `credentials/${req.user!.id}`,
      req.file.mimetype
    );
    res.status(201).json({
      url: uploaded.url,
      publicId: uploaded.publicId,
      fileName: req.file.originalname.slice(0, 255),
      bytes: uploaded.bytes ?? req.file.size,
      sizeKb: Math.max(1, Math.round((uploaded.bytes ?? req.file.size) / 1024)),
      mimeType: req.file.mimetype,
      source: 'cloudinary',
    });
  })
);

export default router;
