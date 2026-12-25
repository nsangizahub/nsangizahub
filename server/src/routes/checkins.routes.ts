import { Router } from 'express';
import { z } from 'zod';
import { CheckIn, CheckInQuestion } from '../models/Clinical.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, generateId, HttpError, todayDate } from '../utils/http.js';

const router = Router();

const checkInSchema = z.object({
  mood: z.number().min(0).max(10),
  stress: z.number().min(0).max(10),
  reflection: z.string().max(4000).default(''),
  tags: z.array(z.string().trim().max(40)).max(12).optional(),
  scorePercent: z.number().min(0).max(100).optional(),
  tierLabel: z.string().max(80).optional(),
  domainScores: z
    .array(z.object({ domain: z.string().max(120), percent: z.number().min(0).max(100) }))
    .max(20)
    .optional(),
  recommendations: z.array(z.string().max(500)).max(12).optional(),
  questionCount: z.number().int().min(0).max(50).optional(),
});

router.get(
  '/checkins',
  requireAuth,
  asyncHandler(async (req, res) => {
    const t = req.user!;
    if (t.role !== 'USER') {
      res.json([]);
      return;
    }
    const items = await CheckIn.find({ userId: t.id }).sort({ _id: -1 }).lean();
    res.json(items.map(stripId));
  })
);

router.get(
  '/checkins/questions',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const items = await CheckInQuestion.find({ active: true }).lean();
    res.json(items.map(stripId));
  })
);

router.post(
  '/checkins',
  requireAuth,
  validateBody(checkInSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    if (user.role !== 'USER') {
      throw new HttpError(403, 'Only member accounts can submit wellbeing check-ins.', 'FORBIDDEN');
    }
    const payload = req.body as z.infer<typeof checkInSchema>;
    const created = await CheckIn.create({
      id: generateId('chk'),
      userId: user.id,
      date: todayDate(),
      ...payload,
      reflection: payload.reflection.trim(),
    });
    res.status(201).json(stripId(created.toObject()));
  })
);

router.delete(
  '/checkins/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    if (user.role !== 'USER') {
      throw new HttpError(403, 'Only the owner can remove a check-in.', 'FORBIDDEN');
    }
    const result = await CheckIn.deleteOne({ id: String(req.params.id).slice(0, 80), userId: user.id });
    if (result.deletedCount === 0) {
      throw new HttpError(404, 'Check-in not found.', 'NOT_FOUND');
    }
    res.json({ ok: true });
  })
);

function stripId<T>(item: T): T {
  const { _id, ...rest } = item as Record<string, unknown>;
  return rest as T;
}

export default router;
