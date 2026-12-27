import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import {
  AuditLog,
  Book,
  EducationalResource,
  EmergencyContact,
  LegalSection,
  PublicStaffProfile,
  Seminar,
  SiteContent,
} from '../models/Content.js';
import { CheckInQuestion, Payment } from '../models/Clinical.js';
import { Professional } from '../models/Professional.js';
import { User, ROLES, type Role } from '../models/User.js';
import { RefreshSession } from '../models/RefreshSession.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, generateId, HttpError, nowIso, stamp } from '../utils/http.js';
import { hashPassword, revokeAllUserSessions, toManagedUser } from '../utils/auth.js';
import { recordAudit } from '../utils/audit.js';
import {
  getSuperAdminRegistrationOpen,
  setSuperAdminRegistrationOpen,
} from '../utils/platformSettings.js';

const router = Router();
// Administrative console is strictly reserved for SUPER_ADMIN accounts.
const adminOnly = [requireAuth, requireRole('SUPER_ADMIN')] as const;

const serviceCategory = z.enum(['MENTAL_HEALTH', 'BUSINESS_ADVISORY']);
const language = z.enum(['en', 'rw', 'fr']);
const urlString = z.string().trim().max(1000);

// ---------- Platform settings ----------
const platformSettingsSchema = z.object({
  superAdminRegistrationOpen: z.boolean(),
});

router.get(
  '/admin/platform-settings',
  ...adminOnly,
  asyncHandler(async (_req, res) => {
    res.json({ superAdminRegistrationOpen: await getSuperAdminRegistrationOpen() });
  })
);

router.patch(
  '/admin/platform-settings',
  ...adminOnly,
  validateBody(platformSettingsSchema),
  asyncHandler(async (req, res) => {
    const { superAdminRegistrationOpen } = req.body as z.infer<typeof platformSettingsSchema>;
    const saved = await setSuperAdminRegistrationOpen(superAdminRegistrationOpen, req.user!.name);
    await recordAudit(
      req.user!.name,
      'Super Admin Registration Updated',
      saved ? 'Registration opened' : 'Registration disabled'
    );
    res.json({ superAdminRegistrationOpen: saved });
  })
);

// ---------- Site content ----------
const contentSchema = z.object({
  content: z.record(z.string(), z.unknown()),
  label: z.string().max(120).optional(),
});

const publicHttpUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .url()
  .refine((value) => /^https?:\/\//i.test(value), 'URL must use HTTP or HTTPS.');

const sitePartnerSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  logoUrl: publicHttpUrlSchema,
  websiteUrl: publicHttpUrlSchema,
});

const siteTestimonialSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().max(120).default(''),
  quote: z.string().trim().min(1).max(1600),
});

const SITE_CONTENT_STRING_KEYS = [
  'heroEyebrow',
  'heroTitle',
  'heroSubtitle',
  'heroPrimaryCta',
  'heroSecondaryCta',
  'heroImageUrl',
  'pillarTitle',
  'pillarSubtitle',
  'mentalHealthTitle',
  'mentalHealthDescription',
  'businessTitle',
  'businessDescription',
  'seminarsEyebrow',
  'seminarsTitle',
  'seminarsImageUrl',
  'educationalDisclaimer',
  'teamHeading',
  'teamSubtitle',
  'ctaTitle',
  'ctaSubtitle',
  'ctaImageUrl',
  'contactEmail',
  'contactPhone',
  'workAddress',
  'workingHours',
  'socialLinkedin',
  'socialX',
  'socialInstagram',
  'socialFacebook',
  'socialYoutube',
  'socialTiktok',
  'legalLastUpdated',
  'privacyIntro',
  'termsIntro',
  'aboutTitle',
  'aboutSubtitle',
  'aboutHeading',
  'aboutBody',
  'servicesTitle',
  'servicesSubtitle',
] as const;

const SITE_CONTENT_ARRAY_KEYS = ['aboutHighlights'] as const;

function sanitizeSiteContent(input: unknown): Record<string, unknown> {
  const src = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of SITE_CONTENT_STRING_KEYS) {
    out[key] = typeof src[key] === 'string' ? (src[key] as string).slice(0, 8000) : '';
  }
  for (const key of SITE_CONTENT_ARRAY_KEYS) {
    out[key] = Array.isArray(src[key])
      ? (src[key] as unknown[])
          .filter((v) => typeof v === 'string')
          .map((v) => String(v).slice(0, 1000))
          .slice(0, 40)
      : [];
  }
  if (src.partners !== undefined) {
    const partners = z.array(sitePartnerSchema).max(40).safeParse(src.partners);
    if (!partners.success) {
      throw new HttpError(
        400,
        'Each partner needs a name, logo URL, and valid website URL.',
        'INVALID_SITE_PARTNERS'
      );
    }
    out.partners = partners.data;
  } else {
    out.partners = [];
  }
  if (src.testimonials !== undefined) {
    const testimonials = z.array(siteTestimonialSchema).max(40).safeParse(src.testimonials);
    if (!testimonials.success) {
      throw new HttpError(
        400,
        'Each testimonial needs an author name and quote.',
        'INVALID_SITE_TESTIMONIALS'
      );
    }
    out.testimonials = testimonials.data;
  } else {
    out.testimonials = [];
  }
  return out;
}

router.put(
  '/admin/site-content',
  ...adminOnly,
  validateBody(contentSchema),
  asyncHandler(async (req, res) => {
    const { content, label } = req.body as z.infer<typeof contentSchema>;
    const sanitized = sanitizeSiteContent(content);
    await SiteContent.updateOne(
      { key: 'site' },
      { $set: { content: sanitized } },
      { upsert: true }
    );
    await recordAudit(req.user!.name, 'Website Content Updated', `${label?.trim() || 'Website content'} saved`);
    res.json({ content: sanitized });
  })
);

// ---------- Simple content collections ----------
const resourceSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(300),
  category: serviceCategory,
  topic: z.string().max(160).default(''),
  language: language.default('en'),
  readTime: z.string().max(40).default(''),
  publishedDate: z.string().max(40).default(''),
  excerpt: z.string().max(1000).default(''),
  content: z.string().max(60000).default(''),
  imageUrl: urlString.default(''),
  imageAlt: z.string().max(300).default(''),
});

router.post(
  '/admin/resources',
  ...adminOnly,
  validateBody(resourceSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof resourceSchema>;
    const item = await EducationalResource.findOneAndUpdate(
      { id: payload.id },
      { $set: payload },
      { upsert: true, new: true, lean: true }
    );
    await recordAudit(req.user!.name, 'Article Published', payload.title);
    res.json(stripId(item));
  })
);

router.delete(
  '/admin/resources/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    await EducationalResource.deleteOne({ id });
    await recordAudit(req.user!.name, 'Article Removed', id);
    res.json({ ok: true });
  })
);

const bookSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(300),
  author: z.string().trim().min(1).max(200),
  category: serviceCategory,
  language: language.default('en'),
  pages: z.number().int().min(1).max(10000),
  priceRwf: z.number().min(0).max(100000000),
  summary: z.string().max(4000).default(''),
  imageUrl: urlString.default(''),
  imageAlt: z.string().max(300).default(''),
});

router.post(
  '/admin/books',
  ...adminOnly,
  validateBody(bookSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof bookSchema>;
    const item = await Book.findOneAndUpdate(
      { id: payload.id },
      { $set: payload },
      { upsert: true, new: true, lean: true }
    );
    await recordAudit(req.user!.name, 'Book Saved', payload.title);
    res.json(stripId(item));
  })
);

router.delete(
  '/admin/books/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    await Book.deleteOne({ id });
    await recordAudit(req.user!.name, 'Book Removed', id);
    res.json({ ok: true });
  })
);

const seminarSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(300),
  category: serviceCategory,
  format: z.enum(['ONLINE', 'IN_PERSON']),
  location: z.string().max(300).default(''),
  date: z.string().trim().max(40),
  time: z.string().trim().max(40),
  priceRwf: z.number().min(0).max(100000000),
  hostName: z.string().max(200).default(''),
  description: z.string().max(4000).default(''),
  capacity: z.number().int().min(1).max(100000).default(50),
  registeredCount: z.number().int().min(0).max(100000).default(0),
});

router.post(
  '/admin/seminars',
  ...adminOnly,
  validateBody(seminarSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof seminarSchema>;
    const item = await Seminar.findOneAndUpdate(
      { id: payload.id },
      { $set: payload },
      { upsert: true, new: true, lean: true }
    );
    await recordAudit(req.user!.name, 'Seminar Saved', payload.title);
    res.json(stripId(item));
  })
);

router.delete(
  '/admin/seminars/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    await Seminar.deleteOne({ id });
    await recordAudit(req.user!.name, 'Seminar Deleted', id);
    res.json({ ok: true });
  })
);

const staffSchema = z.object({
  id: z.string().min(1).max(80),
  fullName: z.string().trim().min(1).max(140),
  roleTitle: z.string().trim().min(1).max(140),
  department: z.string().max(140).default(''),
  bio: z.string().max(3000).default(''),
  imageUrl: urlString.optional(),
  contactEmail: z.string().trim().max(200).optional(),
  socialLinks: z
    .object({
      linkedin: urlString.optional(),
      twitter: urlString.optional(),
      instagram: urlString.optional(),
      facebook: urlString.optional(),
      website: urlString.optional(),
    })
    .optional(),
  published: z.boolean().default(false),
});

router.post(
  '/admin/staff',
  ...adminOnly,
  validateBody(staffSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof staffSchema>;
    const item = await PublicStaffProfile.findOneAndUpdate(
      { id: payload.id },
      { $set: { ...payload, updatedAt: stamp() } },
      { upsert: true, new: true, lean: true }
    );
    await recordAudit(req.user!.name, 'Staff Profile Saved', `${payload.fullName} (${payload.published ? 'Published' : 'Draft'})`);
    res.json(stripId(item));
  })
);

router.patch(
  '/admin/staff/:id',
  ...adminOnly,
  validateBody(staffSchema.partial()),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    const item = await PublicStaffProfile.findOneAndUpdate(
      { id },
      { $set: { ...(req.body as Record<string, unknown>), updatedAt: stamp() } },
      { new: true, lean: true }
    );
    if (!item) throw new HttpError(404, 'Staff profile not found.', 'NOT_FOUND');
    await recordAudit(req.user!.name, 'Staff Profile Updated', id);
    res.json(stripId(item));
  })
);

router.patch(
  '/admin/staff/:id/toggle-published',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    const existing = await PublicStaffProfile.findOne({ id });
    if (!existing) throw new HttpError(404, 'Staff profile not found.', 'NOT_FOUND');
    existing.published = !existing.published;
    existing.updatedAt = stamp();
    await existing.save();
    await recordAudit(req.user!.name, 'Staff Visibility Toggled', id);
    res.json(stripId(existing.toObject()));
  })
);

router.delete(
  '/admin/staff/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    await PublicStaffProfile.deleteOne({ id });
    await recordAudit(req.user!.name, 'Staff Profile Removed', id);
    res.json({ ok: true });
  })
);

const emergencySchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().trim().min(1).max(200),
  number: z.string().trim().min(1).max(40),
  detail: z.string().max(500).default(''),
});

router.post(
  '/admin/emergency-contacts',
  ...adminOnly,
  validateBody(emergencySchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof emergencySchema>;
    const item = await EmergencyContact.findOneAndUpdate(
      { id: payload.id },
      { $set: payload },
      { upsert: true, new: true, lean: true }
    );
    await recordAudit(req.user!.name, 'Emergency Contact Saved', `${payload.label} (${payload.number})`);
    res.json(stripId(item));
  })
);

router.delete(
  '/admin/emergency-contacts/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    await EmergencyContact.deleteOne({ id });
    await recordAudit(req.user!.name, 'Emergency Contact Deleted', id);
    res.json({ ok: true });
  })
);

const legalSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(300),
  paragraphs: z.array(z.string().max(4000)).max(50).optional(),
  items: z.array(z.string().max(2000)).max(80).optional(),
});

router.post(
  '/admin/legal/:docType',
  ...adminOnly,
  validateBody(legalSchema),
  asyncHandler(async (req, res) => {
    const docType = req.params.docType === 'terms' ? 'terms' : req.params.docType === 'privacy' ? 'privacy' : null;
    if (!docType) throw new HttpError(400, 'Invalid legal document type.', 'VALIDATION_ERROR');
    const payload = req.body as z.infer<typeof legalSchema>;
    const item = await LegalSection.findOneAndUpdate(
      { id: payload.id, docType },
      { $set: { ...payload, docType } },
      { upsert: true, new: true, lean: true }
    );
    await recordAudit(req.user!.name, 'Legal Section Saved', `${docType.toUpperCase()} · ${payload.title}`);
    res.json(stripId(item));
  })
);

router.delete(
  '/admin/legal/:docType/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const docType = req.params.docType === 'terms' ? 'terms' : 'privacy';
    const id = String(req.params.id).slice(0, 80);
    await LegalSection.deleteOne({ id, docType });
    await recordAudit(req.user!.name, 'Legal Section Deleted', `${docType.toUpperCase()} · ${id}`);
    res.json({ ok: true });
  })
);

// ---------- Check-in question bank (admin manages questions only, never member answers) ----------
const questionSchema = z.object({
  id: z.string().min(1).max(80),
  domain: z.string().trim().min(1).max(120),
  prompt: z.string().trim().min(1).max(500),
  active: z.boolean().default(true),
  options: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        label: z.string().trim().min(1).max(300),
        score: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
        guidance: z.string().max(500).optional(),
      })
    )
    .min(2)
    .max(8),
});

router.post(
  '/admin/checkin-questions',
  ...adminOnly,
  validateBody(questionSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof questionSchema>;
    const item = await CheckInQuestion.findOneAndUpdate(
      { id: payload.id },
      { $set: payload },
      { upsert: true, new: true, lean: true }
    );
    await recordAudit(req.user!.name, 'Check-In Question Saved', `${payload.domain} · ${payload.prompt.slice(0, 48)}`);
    res.json(stripId(item));
  })
);

router.delete(
  '/admin/checkin-questions/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    await CheckInQuestion.deleteOne({ id });
    await recordAudit(req.user!.name, 'Check-In Question Removed', id);
    res.json({ ok: true });
  })
);

// ---------- Payments admin CRUD ----------
const paymentSchema = z.object({
  id: z.string().min(1).max(80),
  appointmentId: z.string().max(80).optional(),
  userId: z.string().max(80).optional(),
  professionalId: z.string().max(80).optional(),
  reference: z.string().trim().min(1).max(80),
  purpose: z.enum(['CONSULTATION', 'SEMINAR', 'BOOK']),
  itemTitle: z.string().trim().min(1).max(300),
  amountRwf: z.number().min(0).max(100000000),
  status: z.string().max(60),
  method: z.string().max(40).optional(),
  transactionRef: z.string().max(200).optional(),
  userConfirmedPaid: z.boolean().optional(),
  userConfirmedAt: z.string().max(60).optional(),
  professionalConfirmedReceived: z.boolean().optional(),
  professionalConfirmedAt: z.string().max(60).optional(),
  adminVerified: z.boolean().optional(),
  adminVerifiedAt: z.string().max(60).optional(),
  providerNote: z.string().max(1000).default(''),
  createdAt: z.string().max(40).optional(),
  updatedAt: z.string().max(60).optional(),
});

router.post(
  '/admin/payments',
  ...adminOnly,
  validateBody(paymentSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof paymentSchema>;
    const item = await Payment.findOneAndUpdate(
      { id: payload.id },
      { $set: { ...payload, updatedAt: stamp() } },
      { upsert: true, new: true, lean: true }
    );
    await recordAudit(req.user!.name, 'Payment Record Saved', `${payload.reference} · ${payload.amountRwf} RWF`);
    res.json(stripId(item));
  })
);

router.delete(
  '/admin/payments/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    await Payment.deleteOne({ id });
    await recordAudit(req.user!.name, 'Payment Record Deleted', id);
    res.json({ ok: true });
  })
);

// ---------- Users & roles ----------
const managedUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters.')
    .max(60, 'Username is too long.')
    .regex(
      /^[a-z0-9][a-z0-9._-]{2,59}$/,
      'Use 3-60 letters, numbers, dots, underscores, or hyphens; start with a letter or number.'
    )
    .optional(),
  phone: z.string().trim().max(40).default(''),
  district: z.string().trim().max(120).default(''),
  role: z.enum(ROLES as [Role, ...Role[]]).default('USER'),
  status: z.enum(['ACTIVE', 'SUSPENDED']).default('ACTIVE'),
  avatarUrl: urlString.optional(),
  bio: z.string().max(2000).optional(),
  socialLinks: z
    .object({
      linkedin: urlString.optional(),
      twitter: urlString.optional(),
      instagram: urlString.optional(),
      facebook: urlString.optional(),
      website: urlString.optional(),
    })
    .optional(),
  linkedProfessionalId: z.string().max(80).optional(),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include a letter.')
    .regex(/\d/, 'Password must include a number.')
    .optional(),
});

function assertCanManageRole(actorRole: Role, ...roles: (Role | undefined)[]): void {
  if (actorRole !== 'SUPER_ADMIN' && roles.some((r) => r === 'ADMIN' || r === 'SUPER_ADMIN')) {
    throw new HttpError(403, 'Only a Super Admin can manage administrator accounts.', 'FORBIDDEN');
  }
}

router.post(
  '/admin/users',
  ...adminOnly,
  validateBody(managedUserSchema),
  asyncHandler(async (req, res) => {
    const actor = req.user!;
    const payload = req.body as z.infer<typeof managedUserSchema>;
    assertCanManageRole(actor.role, payload.role);
    const exists = await User.exists({ email: payload.email });
    if (exists) throw new HttpError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
    if (payload.username) {
      const usernameTaken = await User.exists({ username: payload.username });
      if (usernameTaken) {
        throw new HttpError(409, 'That username is already in use.', 'USERNAME_IN_USE');
      }
    }
    const randomPassword = `Ns-${generateId('tmp')}-9a`;
    const now = nowIso();
    const user = await User.create({
      id: generateId('usr'),
      name: payload.name,
      email: payload.email,
      username: payload.username || undefined,
      passwordHash: await hashPassword(payload.password ?? randomPassword),
      phone: payload.phone,
      city: payload.district,
      role: payload.role,
      status: payload.status,
      avatarUrl: payload.avatarUrl,
      bio: payload.bio,
      socialLinks: payload.socialLinks,
      linkedProfessionalId: payload.linkedProfessionalId,
      preferredLanguage: 'en',
      savedResourceIds: [],
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });
    await recordAudit(actor.name, 'User Account Created', `${user.name} (${user.role})`);
    res.status(201).json({
      ...toManagedUser(user),
      temporaryPassword: payload.password ? undefined : randomPassword,
    });
  })
);

router.put(
  '/admin/users/:id',
  ...adminOnly,
  validateBody(managedUserSchema.partial().extend({ password: managedUserSchema.shape.password })),
  asyncHandler(async (req, res) => {
    const actor = req.user!;
    const id = String(req.params.id).slice(0, 80);
    const user = await User.findOne({ id }).select('+passwordHash');
    if (!user) throw new HttpError(404, 'User account not found.', 'NOT_FOUND');
    const patch = req.body as z.infer<typeof managedUserSchema>;
    assertCanManageRole(actor.role, user.role, patch.role);
    if (user.id === actor.id && (patch.role !== undefined || patch.status === 'SUSPENDED')) {
      throw new HttpError(400, 'You cannot change your own role or suspend your own account.', 'FORBIDDEN');
    }
    const previousRole = user.role;
    const previousStatus = user.status;
    if (patch.name !== undefined) user.name = patch.name;
    if (patch.email !== undefined && patch.email !== user.email) {
      const exists = await User.exists({ email: patch.email, id: { $ne: user.id } });
      if (exists) throw new HttpError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
      user.email = patch.email;
    }
    if (patch.username !== undefined && patch.username !== user.username) {
      const usernameTaken = await User.exists({ username: patch.username, id: { $ne: user.id } });
      if (usernameTaken) {
        throw new HttpError(409, 'That username is already in use.', 'USERNAME_IN_USE');
      }
      user.username = patch.username;
    }
    if (patch.phone !== undefined) user.phone = patch.phone;
    if (patch.district !== undefined) user.city = patch.district;
    if (patch.role !== undefined) user.role = patch.role;
    if (patch.status !== undefined) user.status = patch.status;
    if (patch.avatarUrl !== undefined) user.avatarUrl = patch.avatarUrl;
    if (patch.bio !== undefined) user.bio = patch.bio;
    if (patch.socialLinks !== undefined) user.socialLinks = patch.socialLinks;
    if (patch.linkedProfessionalId !== undefined) user.linkedProfessionalId = patch.linkedProfessionalId;
    if (patch.password) user.passwordHash = await hashPassword(patch.password);
    user.updatedAt = nowIso();

    const roleChanged = previousRole !== user.role;
    const statusChanged = previousStatus !== user.status;
    if (roleChanged || statusChanged || patch.password) {
      user.tokenVersion += 1;
    }
    await user.save();
    if (roleChanged || statusChanged || patch.password) {
      await revokeAllUserSessions(user.id);
    }
    await recordAudit(
      actor.name,
      'User Account Updated',
      `${user.id}${patch.role ? ` -> role:${patch.role}` : ''}${patch.status ? ` -> ${patch.status}` : ''}`
    );
    res.json(toManagedUser(user));
  })
);

router.delete(
  '/admin/users/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const actor = req.user!;
    const id = String(req.params.id).slice(0, 80);
    if (id === actor.id) {
      throw new HttpError(400, 'You cannot delete your own account.', 'FORBIDDEN');
    }
    const user = await User.findOne({ id });
    if (!user) throw new HttpError(404, 'User account not found.', 'NOT_FOUND');
    assertCanManageRole(actor.role, user.role);
    if (user.role === 'SUPER_ADMIN') {
      const remaining = await User.countDocuments({ role: 'SUPER_ADMIN', status: 'ACTIVE', id: { $ne: id } });
      if (remaining === 0) {
        throw new HttpError(409, 'Keep at least one active Super Admin account.', 'LAST_SUPER_ADMIN');
      }
    }
    await User.deleteOne({ id });
    await RefreshSession.deleteMany({ userId: id });
    await recordAudit(actor.name, 'User Account Removed', id);
    res.json({ ok: true });
  })
);

// ---------- Audit logs ----------
router.delete(
  '/admin/audit-logs',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    await AuditLog.deleteMany({});
    res.json({ ok: true });
  })
);

router.delete(
  '/admin/audit-logs/:id',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    await AuditLog.deleteOne({ id });
    res.json({ ok: true });
  })
);

// ---------- Admin overview lists ----------
router.get(
  '/admin/users',
  ...adminOnly,
  asyncHandler(async (_req, res) => {
    const users = await User.find().sort({ _id: 1 }).lean();
    res.json(users.map((u) => toManagedUser(u as unknown as Parameters<typeof toManagedUser>[0])));
  })
);

router.get(
  '/admin/professionals',
  ...adminOnly,
  asyncHandler(async (_req, res) => {
    const items = await Professional.find().sort({ _id: 1 }).lean();
    res.json(items.map(stripId));
  })
);

function stripId<T>(item: T): T {
  const { _id, ...rest } = item as Record<string, unknown>;
  return rest as T;
}

export default router;
