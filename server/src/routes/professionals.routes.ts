import { Router } from 'express';
import { z } from 'zod';
import { Professional } from '../models/Professional.js';
import { User } from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, generateId, HttpError, nowIso, stamp } from '../utils/http.js';
import { hashPassword, revokeAllUserSessions, toManagedUser } from '../utils/auth.js';
import { recordAudit } from '../utils/audit.js';

const router = Router();

const uploadedFileUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine((value) => /^https?:\/\//i.test(value), 'Enter a valid uploaded document URL.');

const credentialDocSchema = z.object({
  id: z.string().min(1).max(80),
  category: z.enum(['MENTAL_HEALTH', 'BUSINESS_ADVISORY']),
  docType: z.string().trim().min(1).max(160),
  fileName: z.string().trim().min(1).max(255),
  fileUrl: uploadedFileUrlSchema,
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
}).superRefine((data, ctx) => {
  for (const category of data.categories) {
    if (!data.credentialDocs.some((doc) => doc.category === category)) {
      ctx.addIssue({
        code: 'custom',
        path: ['credentialDocs'],
        message: `Attach at least one uploaded credential document for ${
          category === 'MENTAL_HEALTH' ? 'Mental Health' : 'Business Advisory'
        }.`,
      });
    }
  }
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
const adminUsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters.')
  .max(60, 'Username is too long.')
  .regex(
    /^[a-z0-9][a-z0-9._-]{2,59}$/,
    'Use 3-60 letters, numbers, dots, underscores, or hyphens; start with a letter or number.'
  );

const adminPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password is too long.')
  .regex(/[A-Za-z]/, 'Password must include a letter.')
  .regex(/\d/, 'Password must include a number.');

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
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(200).optional(),
  username: adminUsernameSchema.optional(),
  password: adminPasswordSchema.optional(),
  phone: z.string().trim().max(40).optional(),
  licenseNumber: z.string().trim().max(120).optional(),
  specialisations: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
});

function usernameBaseFromName(name: string): string {
  const base = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .replace(/\.{2,}/g, '.')
    .slice(0, 48)
    .replace(/[._-]+$/g, '');
  return base.length >= 3 ? base : 'professional';
}

async function allocateUniqueUsername(base: string, excludeUserId?: string): Promise<string> {
  let counter = 1;
  for (;;) {
    const candidate = counter === 1 ? base : `${base}${counter}`;
    const taken = await User.exists({
      username: candidate,
      ...(excludeUserId ? { id: { $ne: excludeUserId } } : {}),
    });
    if (!taken) return candidate;
    counter += 1;
  }
}

async function allocateUniqueEmail(username: string, excludeUserId?: string): Promise<string> {
  const localPart = username.replace(/[^a-z0-9._-]/g, '') || 'professional';
  let counter = 1;
  for (;;) {
    const candidate =
      counter === 1
        ? `${localPart}@nsangizahub.rw`
        : `${localPart}${counter}@nsangizahub.rw`;
    const taken = await User.exists({
      email: candidate,
      ...(excludeUserId ? { id: { $ne: excludeUserId } } : {}),
    });
    if (!taken) return candidate;
    counter += 1;
  }
}

async function linkedUserForProfessional(professional: { id: string; ownerUserId?: string }) {
  return User.findOne({
    $or: [
      ...(professional.ownerUserId ? [{ id: professional.ownerUserId }] : []),
      { linkedProfessionalId: professional.id },
    ],
  }).select('+passwordHash');
}

async function resolveAdminAccountIdentity(
  input: { name: string; email?: string; username?: string },
  existing?: { id: string; email: string; username?: string } | null
): Promise<{ username: string; email: string }> {
  const existingId = existing?.id;
  let username = input.username ?? existing?.username;
  if (!username) {
    username = await allocateUniqueUsername(usernameBaseFromName(input.name), existingId);
  } else if (username !== existing?.username) {
    const taken = await User.exists({
      username,
      ...(existingId ? { id: { $ne: existingId } } : {}),
    });
    if (taken) throw new HttpError(409, 'That username is already in use.', 'USERNAME_IN_USE');
  }

  let email = input.email ?? existing?.email;
  if (!email) {
    email = await allocateUniqueEmail(username, existingId);
  } else if (email !== existing?.email) {
    const taken = await User.exists({
      email,
      ...(existingId ? { id: { $ne: existingId } } : {}),
    });
    if (taken) throw new HttpError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
  }

  return { username, email };
}

router.post(
  '/admin/professionals',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  validateBody(adminProfSchema),
  asyncHandler(async (req, res) => {
    const actor = req.user!;
    const payload = req.body as z.infer<typeof adminProfSchema>;
    const { email, username, password, phone, licenseNumber, specialisations, ...profilePayload } =
      payload;
    const identity = await resolveAdminAccountIdentity({
      name: payload.name,
      email,
      username,
    });
    const generatedPassword = password ? undefined : `Ns-${generateId('tmp')}-9a`;
    const rawPassword = password ?? generatedPassword!;
    const now = nowIso();

    const professional = await Professional.create({
      id: generateId('prof'),
      ...profilePayload,
      licenseNumber: licenseNumber || undefined,
      specialisations:
        specialisations && specialisations.length > 0
          ? specialisations
          : payload.categories[0] === 'BUSINESS_ADVISORY'
            ? ['Business Strategy', 'Growth Planning']
            : ['Counselling Support', 'Stress & Wellbeing'],
      languages: ['en', 'rw'],
      consultationTypes: ['CHAT', 'AUDIO', 'VIDEO', 'IN_PERSON'],
      availabilitySlots: ['09:00', '11:00', '14:30'],
      mentalHealthVerification: payload.categories.includes('MENTAL_HEALTH')
        ? 'PENDING_REVIEW'
        : 'NOT_SUBMITTED',
      businessAssessmentStatus: payload.categories.includes('BUSINESS_ADVISORY')
        ? 'PENDING_REVIEW'
        : 'NOT_SUBMITTED',
      contactEmail: identity.email,
      contactPhone: phone || undefined,
      createdByAdmin: true,
      isDemoPreview: false,
    });

    try {
      const user = await User.create({
        id: generateId('usr'),
        name: payload.name,
        email: identity.email,
        username: identity.username,
        passwordHash: await hashPassword(rawPassword),
        phone: phone ?? '',
        city: payload.city,
        preferredLanguage: 'en',
        role: 'PROFESSIONAL',
        status: 'ACTIVE',
        linkedProfessionalId: professional.id,
        avatarUrl: payload.imageUrl || undefined,
        savedResourceIds: [],
        tokenVersion: 0,
        createdAt: now,
        updatedAt: now,
      });
      try {
        professional.ownerUserId = user.id;
        await professional.save();
      } catch (err) {
        await User.deleteOne({ id: user.id });
        throw err;
      }
      await recordAudit(
        actor.name,
        'Professional Profile Created',
        `${professional.name} (${user.email})`
      );
      res.status(201).json({
        professional: stripId(professional.toObject()),
        account: {
          username: user.username,
          email: user.email,
          temporaryPassword: generatedPassword,
          user: toManagedUser(user),
        },
      });
    } catch (err) {
      await Professional.deleteOne({ id: professional.id });
      throw err;
    }
  })
);

router.put(
  '/admin/professionals/:id',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  validateBody(adminProfSchema.partial()),
  asyncHandler(async (req, res) => {
    const actor = req.user!;
    const professional = await Professional.findOne({ id: String(req.params.id).slice(0, 80) });
    if (!professional) throw new HttpError(404, 'Professional not found.', 'NOT_FOUND');
    const payload = req.body as Partial<z.infer<typeof adminProfSchema>>;
    const { email, username, password, phone, licenseNumber, specialisations, ...profilePatch } =
      payload;
    let linkedUser = await linkedUserForProfessional(professional);
    const identity = await resolveAdminAccountIdentity(
      {
        name: payload.name ?? professional.name,
        email,
        username,
      },
      linkedUser
    );
    const generatedPassword = !linkedUser && !password ? `Ns-${generateId('tmp')}-9a` : undefined;
    const rawPassword = password ?? generatedPassword ?? '';
    const previousCategories = [...professional.categories];

    Object.assign(professional, profilePatch);
    if (licenseNumber !== undefined) professional.licenseNumber = licenseNumber || undefined;
    if (specialisations !== undefined) professional.specialisations = specialisations;
    if (phone !== undefined) professional.contactPhone = phone || undefined;
    professional.contactEmail = identity.email;

    if (payload.categories) {
      const hadMentalHealth = previousCategories.includes('MENTAL_HEALTH');
      const hadBusiness = previousCategories.includes('BUSINESS_ADVISORY');
      if (!payload.categories.includes('MENTAL_HEALTH')) {
        professional.mentalHealthVerification = 'NOT_SUBMITTED';
        professional.mentalHealthReviewNote = undefined;
      } else if (
        !hadMentalHealth &&
        professional.mentalHealthVerification !== 'VERIFIED'
      ) {
        professional.mentalHealthVerification = 'PENDING_REVIEW';
      }
      if (!payload.categories.includes('BUSINESS_ADVISORY')) {
        professional.businessAssessmentStatus = 'NOT_SUBMITTED';
        professional.businessReviewNote = undefined;
      } else if (
        !hadBusiness &&
        professional.businessAssessmentStatus !== 'VERIFIED'
      ) {
        professional.businessAssessmentStatus = 'PENDING_REVIEW';
      }
    }

    let createdUserId: string | undefined;
    let passwordChanged = false;
    try {
      if (!linkedUser) {
        linkedUser = await User.create({
          id: generateId('usr'),
          name: payload.name ?? professional.name,
          email: identity.email,
          username: identity.username,
          passwordHash: await hashPassword(rawPassword),
          phone: phone ?? professional.contactPhone ?? '',
          city: payload.city ?? professional.city,
          preferredLanguage: 'en',
          role: 'PROFESSIONAL',
          status: 'ACTIVE',
          linkedProfessionalId: professional.id,
          avatarUrl: professional.imageUrl || undefined,
          savedResourceIds: [],
          tokenVersion: 0,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        });
        createdUserId = linkedUser.id;
        professional.ownerUserId = linkedUser.id;
      } else {
        linkedUser.name = payload.name ?? professional.name;
        linkedUser.email = identity.email;
        linkedUser.username = identity.username;
        if (phone !== undefined) linkedUser.phone = phone;
        else if (!linkedUser.phone && professional.contactPhone) {
          linkedUser.phone = professional.contactPhone;
        }
        if (payload.city !== undefined) linkedUser.city = payload.city;
        if (payload.imageUrl !== undefined) linkedUser.avatarUrl = payload.imageUrl || undefined;
        if (password) {
          linkedUser.passwordHash = await hashPassword(password);
          linkedUser.tokenVersion += 1;
          passwordChanged = true;
        }
        linkedUser.linkedProfessionalId = professional.id;
        linkedUser.updatedAt = nowIso();
        await linkedUser.save();
      }
      await professional.save();
    } catch (err) {
      if (createdUserId) await User.deleteOne({ id: createdUserId });
      throw err;
    }
    if (passwordChanged && linkedUser) {
      await revokeAllUserSessions(linkedUser.id);
    }

    await recordAudit(actor.name, 'Professional Profile Updated', professional.name);
    res.json({
      professional: stripId(professional.toObject()),
      account: linkedUser
        ? {
            username: linkedUser.username,
            email: linkedUser.email,
            temporaryPassword: generatedPassword,
            user: toManagedUser(linkedUser),
          }
        : undefined,
    });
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
  detailsReviewed: z.boolean().optional(),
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
    if (!professional.categories.includes(payload.category)) {
      throw new HttpError(
        400,
        'This professional is not registered for that service category.',
        'CATEGORY_NOT_SELECTED'
      );
    }

    const checked = new Set(payload.checkedDocIds ?? []);
    const categoryDocs = professional.credentialDocs.filter(
      (doc) => doc.category === payload.category
    );
    if (payload.status === 'VERIFIED') {
      if (payload.detailsReviewed !== true) {
        throw new HttpError(
          400,
          'Confirm that you reviewed all professional details before approving.',
          'DETAILS_REVIEW_REQUIRED'
        );
      }
      if (categoryDocs.length === 0 && !professional.createdByAdmin) {
        throw new HttpError(
          400,
          'Credential documents are required before approving this category.',
          'DOCUMENTS_REQUIRED'
        );
      }
      const uncheckedDocs = categoryDocs.filter((doc) => !checked.has(doc.id));
      if (uncheckedDocs.length > 0) {
        throw new HttpError(
          400,
          `Review and check all ${categoryDocs.length} credential document(s) before approving.`,
          'DOCUMENTS_UNCHECKED'
        );
      }
    }

    const reviewedAt = stamp();
    if (payload.status === 'VERIFIED' && payload.checkedDocIds !== undefined) {
      professional.credentialDocs = professional.credentialDocs.map((doc) => {
        const docObj = doc as unknown as {
          id: string;
          category: string;
          verifiedByAdmin?: boolean;
          verifiedAt?: string;
        };
        if (docObj.category !== payload.category || !checked.has(docObj.id)) return doc;
        docObj.verifiedByAdmin = true;
        docObj.verifiedAt = reviewedAt;
        return docObj;
      }) as typeof professional.credentialDocs;
      professional.markModified('credentialDocs');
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
