import { Router } from 'express';
import { z } from 'zod';
import { Professional } from '../models/Professional.js';
import { User } from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, generateId, HttpError, stamp } from '../utils/http.js';
import { recordAudit } from '../utils/audit.js';

const router = Router();

const credentialDocSchema = z.object({
  id: z.string().min(1).max(80),
  category: z.enum(['MENTAL_HEALTH', 'BUSINESS_ADVISORY']),
  docType: z.string().trim().min(1).max(160),
  fileName: z.string().trim().min(1).max(255),
  fileUrl: z.string().max(1000).optional(),
  fileSizeKb: z.number().min(0).optional(),
  uploadedAt: z.string().trim().max(40),
  notes: z.string().max(1000).optional(),
  verifiedByAdmin: z.boolean().optional(),
  verifiedAt: z.string().max(60).optional(),
});

const onboardingSchema = z.object({
  title: z.string().trim().min(2).max(140),
  providerType: z.string().trim().min(2).max(140),
  categories: z.array(z.enum(['MENTAL_HEALTH', 'BUSINESS_ADVISORY'])).min(1).max(2),
  specialisations: z.array(z.string().trim().max(120)).max(20).default([]),
  city: z.string().trim().min(2).max(120),
  languages: z.array(z.enum(['en', 'rw', 'fr'])).min(1),
  consultationTypes: z.array(z.enum(['CHAT', 'AUDIO', 'VIDEO', 'IN_PERSON'])).min(1),
  priceRwf: z.number().min(0).max(100000000),
  yearsExperience: z.number().min(0).max(80),
  qualifications: z.string().trim().max(2000).default(''),
  licenseNumber: z.string().trim().max(120).optional().default(''),
  biography: z.string().trim().max(4000).default(''),
  availabilitySlots: z.array(z.string().trim().max(20)).max(40).default([]),
  credentialDocs: z.array(credentialDocSchema).max(30).default([]),
  imageUrl: z.string().trim().max(1000).optional(),
});

router.get(
  '/professionals',
  asyncHandler(async (_req, res) => {
    const items = await Professional.find({ active: { $ne: false } }).sort({ _id: 1 }).lean();
    res.json(items.map(stripId));
  })
);

router.get(
  '/professionals/:id',
  asyncHandler(async (req, res) => {
    const item = await Professional.findOne({
      id: String(req.params.id).slice(0, 80),
      active: { $ne: false },
    }).lean();
    if (!item) throw new HttpError(404, 'Professional not found.', 'NOT_FOUND');
    res.json(stripId(item));
  })
);

router.post(
  '/professionals/onboarding',
  requireAuth,
  requireRole('PROFESSIONAL'),
  validateBody(onboardingSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const payload = req.body as z.infer<typeof onboardingSchema>;
    const existing = await Professional.findOne({
      $or: [{ ownerUserId: user.id }, ...(user.linkedProfessionalId ? [{ id: user.linkedProfessionalId }] : [])],
    });

    const submittedAt = stamp();
    if (existing) {
      existing.ownerUserId = user.id;
      existing.name = user.name || existing.name;
      existing.title = payload.title;
      existing.providerType = payload.providerType;
      existing.categories = payload.categories;
      existing.specialisations = payload.specialisations;
      existing.city = payload.city;
      existing.languages = payload.languages;
      existing.consultationTypes = payload.consultationTypes;
      existing.priceRwf = payload.priceRwf;
      existing.yearsExperience = payload.yearsExperience;
      existing.qualifications = payload.qualifications;
      existing.licenseNumber = payload.licenseNumber || undefined;
      existing.biography = payload.biography;
      existing.availabilitySlots = payload.availabilitySlots;
      existing.credentialDocs = payload.credentialDocs.map((doc) => ({
        ...doc,
        verifiedByAdmin: false,
        verifiedAt: undefined,
      }));
      existing.onboardingSubmittedAt = submittedAt;
      existing.contactEmail = user.email;
      existing.contactPhone = user.phone;
      existing.mentalHealthVerification = payload.categories.includes('MENTAL_HEALTH')
        ? existing.mentalHealthVerification === 'VERIFIED'
          ? 'VERIFIED'
          : 'PENDING_REVIEW'
        : 'NOT_SUBMITTED';
      existing.businessAssessmentStatus = payload.categories.includes('BUSINESS_ADVISORY')
        ? existing.businessAssessmentStatus === 'VERIFIED'
          ? 'VERIFIED'
          : 'PENDING_REVIEW'
        : 'NOT_SUBMITTED';
      if (payload.imageUrl) existing.imageUrl = payload.imageUrl;
      await existing.save();
      if (user.linkedProfessionalId !== existing.id) {
        user.linkedProfessionalId = existing.id;
        await user.save();
      }
      await recordAudit(user.name, 'Onboarding Submitted', `Professional ${existing.id} awaiting separate review`);
      res.json(stripId(existing.toObject()));
      return;
    }

    const created = await Professional.create({
      id: generateId('prof'),
      ownerUserId: user.id,
      name: user.name,
      title: payload.title,
      providerType: payload.providerType,
      categories: payload.categories,
      specialisations: payload.specialisations,
      city: payload.city,
      languages: payload.languages,
      consultationTypes: payload.consultationTypes,
      priceRwf: payload.priceRwf,
      yearsExperience: payload.yearsExperience,
      qualifications: payload.qualifications,
      licenseNumber: payload.licenseNumber || undefined,
      biography: payload.biography,
      availabilitySlots: payload.availabilitySlots,
      credentialDocs: payload.credentialDocs,
      onboardingSubmittedAt: submittedAt,
      mentalHealthVerification: payload.categories.includes('MENTAL_HEALTH') ? 'PENDING_REVIEW' : 'NOT_SUBMITTED',
      businessAssessmentStatus: payload.categories.includes('BUSINESS_ADVISORY') ? 'PENDING_REVIEW' : 'NOT_SUBMITTED',
      contactEmail: user.email,
      contactPhone: user.phone,
      availableNow: false,
      active: true,
      imageUrl: payload.imageUrl ?? user.avatarUrl ?? '',
      isDemoPreview: false,
    });
    user.linkedProfessionalId = created.id;
    await user.save();
    await recordAudit(user.name, 'Onboarding Submitted', `Professional ${created.id} awaiting separate review`);
    res.status(201).json(stripId(created.toObject()));
  })
);

const settingsSchema = z.object({
  availabilitySlots: z.array(z.string().trim().max(20)).max(40).optional(),
  consultationTypes: z.array(z.enum(['CHAT', 'AUDIO', 'VIDEO', 'IN_PERSON'])).min(1).optional(),
  priceRwf: z.number().min(0).max(100000000).optional(),
});

router.patch(
  '/professionals/me/settings',
  requireAuth,
  requireRole('PROFESSIONAL'),
  validateBody(settingsSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const professional = await ownedProfessional(user.id, user.linkedProfessionalId);
    if (!professional) throw new HttpError(404, 'Complete your professional onboarding first.', 'NOT_FOUND');
    const patch = req.body as z.infer<typeof settingsSchema>;
    if (patch.availabilitySlots !== undefined) professional.availabilitySlots = patch.availabilitySlots;
    if (patch.consultationTypes !== undefined) professional.consultationTypes = patch.consultationTypes;
    if (patch.priceRwf !== undefined) professional.priceRwf = patch.priceRwf;
    await professional.save();
    await recordAudit(user.name, 'Professional Availability Updated', professional.id);
    res.json(stripId(professional.toObject()));
  })
);

router.post(
  '/professionals/me/available-now',
  requireAuth,
  requireRole('PROFESSIONAL'),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const professional = await ownedProfessional(user.id, user.linkedProfessionalId);
    if (!professional) throw new HttpError(404, 'Complete your professional onboarding first.', 'NOT_FOUND');
    professional.availableNow = !professional.availableNow;
    await professional.save();
    res.json(stripId(professional.toObject()));
  })
);

export async function ownedProfessional(userId: string, linkedId?: string) {
  return Professional.findOne({
    $or: [{ ownerUserId: userId }, ...(linkedId ? [{ id: linkedId }] : [])],
  });
}

// Admin professional CRUD
const adminProfSchema = z.object({
  name: z.string().trim().min(2).max(140),
  title: z.string().trim().min(2).max(140),
  providerType: z.string().trim().min(2).max(140),
  city: z.string().trim().min(2).max(120),
  priceRwf: z.number().min(0).max(100000000),
  yearsExperience: z.number().min(0).max(80),
  qualifications: z.string().trim().max(2000),
  biography: z.string().trim().max(4000),
  categories: z.array(z.enum(['MENTAL_HEALTH', 'BUSINESS_ADVISORY'])).min(1),
  imageUrl: z.string().trim().max(1000),
  active: z.boolean(),
});

router.post(
  '/admin/professionals',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  validateBody(adminProfSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const payload = req.body as z.infer<typeof adminProfSchema>;
    const created = await Professional.create({
      id: generateId('prof'),
      ...payload,
      specialisations:
        payload.categories[0] === 'BUSINESS_ADVISORY'
          ? ['Business Strategy', 'Growth Planning']
          : ['Counselling Support', 'Stress & Wellbeing'],
      languages: ['en', 'rw'],
      consultationTypes: ['CHAT', 'AUDIO', 'VIDEO', 'IN_PERSON'],
      availabilitySlots: ['09:00', '11:00', '14:30'],
      mentalHealthVerification: payload.categories.includes('MENTAL_HEALTH') ? 'PENDING_REVIEW' : 'NOT_SUBMITTED',
      businessAssessmentStatus: payload.categories.includes('BUSINESS_ADVISORY') ? 'PENDING_REVIEW' : 'NOT_SUBMITTED',
      isDemoPreview: false,
    });
    await recordAudit(user.name, 'Professional Profile Created', created.name);
    res.status(201).json(stripId(created.toObject()));
  })
);

router.put(
  '/admin/professionals/:id',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  validateBody(adminProfSchema.partial()),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const professional = await Professional.findOne({ id: String(req.params.id).slice(0, 80) });
    if (!professional) throw new HttpError(404, 'Professional not found.', 'NOT_FOUND');
    const patch = req.body as Partial<z.infer<typeof adminProfSchema>>;
    Object.assign(professional, patch);
    await professional.save();
    await recordAudit(user.name, 'Professional Profile Updated', professional.name);
    res.json(stripId(professional.toObject()));
  })
);

router.delete(
  '/admin/professionals/:id',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const id = String(req.params.id).slice(0, 80);
    const result = await Professional.deleteOne({ id });
    if (result.deletedCount === 0) throw new HttpError(404, 'Professional not found.', 'NOT_FOUND');
    await recordAudit(user.name, 'Professional Deleted', id);
    res.json({ ok: true });
  })
);

const verificationSchema = z.object({
  category: z.enum(['MENTAL_HEALTH', 'BUSINESS_ADVISORY']),
  status: z.enum(['VERIFIED', 'PENDING_REVIEW', 'CHANGES_REQUESTED', 'REJECTED', 'NOT_SUBMITTED']),
  reviewNote: z.string().max(1000).default(''),
  checkedDocIds: z.array(z.string().max(80)).max(50).optional(),
});

router.patch(
  '/admin/verifications/:profId',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  validateBody(verificationSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const payload = req.body as z.infer<typeof verificationSchema>;
    const professional = await Professional.findOne({ id: String(req.params.profId).slice(0, 80) });
    if (!professional) throw new HttpError(404, 'Professional not found.', 'NOT_FOUND');

    const checked = new Set(payload.checkedDocIds ?? []);
    const reviewedAt = stamp();
    if (payload.checkedDocIds !== undefined) {
      professional.credentialDocs = professional.credentialDocs.map((doc) => {
        const docObj = doc as unknown as { id: string; verifiedByAdmin?: boolean; verifiedAt?: string };
        if (!checked.has(docObj.id)) return doc;
        docObj.verifiedByAdmin = true;
        docObj.verifiedAt = reviewedAt;
        return docObj;
      }) as typeof professional.credentialDocs;
    }
    if (payload.category === 'MENTAL_HEALTH') {
      professional.mentalHealthVerification = payload.status;
      professional.mentalHealthReviewNote = payload.reviewNote;
    } else {
      professional.businessAssessmentStatus = payload.status;
      professional.businessReviewNote = payload.reviewNote;
    }
    professional.reviewedBy = user.name;
    professional.reviewedAt = reviewedAt;
    await professional.save();
    await recordAudit(
      user.name,
      'Category Verification Updated',
      `${professional.id} [${payload.category}] -> ${payload.status}`
    );
    res.json(stripId(professional.toObject()));
  })
);

function stripId<T>(item: T): T {
  const { _id, ...rest } = item as Record<string, unknown>;
  return rest as T;
}

export default router;
