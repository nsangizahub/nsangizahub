import { Router } from 'express';
import { z } from 'zod';
import { Professional } from '../models/Professional.js';
import { CheckIn, CheckInQuestion, ConsultationMessage, Payment } from '../models/Clinical.js';
import { Appointment } from '../models/Appointment.js';
import { AuditLog, PublicStaffProfile, Seminar, SeminarRegistration } from '../models/Content.js';
import { User, type IUser } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, generateId, HttpError, nowIso } from '../utils/http.js';
import { toSession } from '../utils/auth.js';
import { recordAudit } from '../utils/audit.js';

const router = Router();

const safeUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === '' || v.startsWith('/') || /^https?:\/\//i.test(v), 'Must be a valid URL.')
  .optional();

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).default(''),
  city: z.string().trim().max(120).default(''),
  bio: z.string().trim().max(2000).default(''),
  avatarUrl: safeUrl,
  socialLinks: z
    .object({
      linkedin: safeUrl,
      twitter: safeUrl,
      instagram: safeUrl,
      facebook: safeUrl,
      website: safeUrl,
    })
    .default({}),
});

router.patch(
  '/me/profile',
  requireAuth,
  validateBody(profileSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const patch = req.body as z.infer<typeof profileSchema>;
    user.name = patch.name;
    user.phone = patch.phone;
    user.city = patch.city;
    user.bio = patch.bio || undefined;
    user.avatarUrl = patch.avatarUrl || undefined;
    user.socialLinks = patch.socialLinks;
    user.updatedAt = nowIso();
    await user.save();

    let linkedProfessionalId = user.linkedProfessionalId;
    if (user.role === 'PROFESSIONAL') {
      const professional = await Professional.findOne({
        $or: [
          ...(user.linkedProfessionalId ? [{ id: user.linkedProfessionalId }] : []),
          { ownerUserId: user.id },
        ],
      });
      if (professional) {
        professional.name = patch.name;
        professional.city = patch.city;
        if (patch.bio) professional.biography = patch.bio;
        if (patch.avatarUrl) professional.imageUrl = patch.avatarUrl;
        if (patch.phone) professional.contactPhone = patch.phone;
        professional.contactEmail = user.email;
        professional.socialLinks = patch.socialLinks;
        professional.ownerUserId = user.id;
        await professional.save();
        linkedProfessionalId = professional.id;
        if (user.linkedProfessionalId !== professional.id) {
          user.linkedProfessionalId = professional.id;
          await user.save();
        }
      }
    }

    await recordAudit(user.name, 'Profile Updated', `${user.name} (${user.role})`);
    res.json(toSession({ ...user.toObject(), linkedProfessionalId } as IUser));
  })
);

router.get(
  '/me/dashboard',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const semRegs = await SeminarRegistration.find({ userId: user.id }).lean();
    const seminarRegistrations = semRegs.map((r) => r.seminarId);

    if (user.role === 'SUPER_ADMIN') {
      const [
        professionals,
        staffProfiles,
        managedUsers,
        auditLogs,
        checkInQuestions,
        appointments,
        payments,
      ] = await Promise.all([
        Professional.find().sort({ _id: 1 }).lean(),
        PublicStaffProfile.find().sort({ _id: 1 }).lean(),
        User.find().sort({ _id: 1 }).lean(),
        AuditLog.find().sort({ _id: -1 }).limit(500).lean(),
        CheckInQuestion.find().sort({ _id: 1 }).lean(),
        Appointment.find().sort({ _id: -1 }).lean(),
        Payment.find().sort({ _id: -1 }).lean(),
      ]);
      res.json({
        appointments: appointments.map(stripId),
        payments: payments.map(stripId),
        messages: [],
        checkIns: [],
        seminarRegistrations: [],
        savedResourceIds: user.savedResourceIds ?? [],
        professionals: professionals.map(stripId),
        staffProfiles: staffProfiles.map(stripId),
        managedUsers: managedUsers.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          username: u.username,
          phone: u.phone,
          district: u.city,
          role: u.role,
          status: u.status,
          avatarUrl: u.avatarUrl,
          bio: u.bio,
          socialLinks: u.socialLinks,
          linkedProfessionalId: u.linkedProfessionalId,
          createdAt: u.createdAt.slice(0, 10),
        })),
        auditLogs: auditLogs.map(stripId),
        checkInQuestions: checkInQuestions.map(stripId),
      });
      return;
    }

    let professionalIds: string[] = [];
    if (user.role === 'PROFESSIONAL') {
      const owned = await Professional.find({ $or: [{ ownerUserId: user.id }, ...(user.linkedProfessionalId ? [{ id: user.linkedProfessionalId }] : [])] }).lean();
      professionalIds = owned.map((p) => p.id);
    }

    const appointmentFilter =
      user.role === 'PROFESSIONAL'
        ? { professionalId: { $in: professionalIds } }
        : { userId: user.id };
    const appointments = await Appointment.find(appointmentFilter).sort({ _id: -1 }).lean();
    const appointmentIds = appointments.map((a) => a.id);

    const paymentFilter =
      user.role === 'PROFESSIONAL'
        ? {
            $or: [
              { professionalId: { $in: professionalIds } },
              { appointmentId: { $in: appointmentIds } },
            ],
          }
        : { $or: [{ userId: user.id }, { appointmentId: { $in: appointmentIds } }] };
    const [payments, messages, checkIns] = await Promise.all([
      Payment.find(paymentFilter).sort({ _id: -1 }).lean(),
      ConsultationMessage.find({ appointmentId: { $in: appointmentIds } })
        .sort({ _id: 1 })
        .limit(2000)
        .lean(),
      user.role === 'USER'
        ? CheckIn.find({ userId: user.id }).sort({ _id: -1 }).lean()
        : Promise.resolve([]),
    ]);

    res.json({
      appointments: appointments.map(stripId),
      payments: payments.map(stripId),
      messages: messages.map(stripId),
      checkIns: checkIns.map(stripId),
      seminarRegistrations,
      savedResourceIds: user.savedResourceIds ?? [],
      managedUsers: [],
      auditLogs: [],
      checkInQuestions: [],
    });
  })
);

function stripId<T>(item: T): T {
  const { _id, ...rest } = item as Record<string, unknown>;
  return rest as T;
}

const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracyMeters: z.number().min(0).max(1000000),
  nearestCity: z.string().trim().max(120),
  distanceKm: z.number().min(0).max(100000),
  sharingEnabled: z.boolean(),
  updatedAt: z.string().trim().max(40),
});

router.post(
  '/location/consent',
  requireAuth,
  validateBody(locationSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    user.location = req.body;
    await user.save();
    res.json({ ok: true });
  })
);

router.post(
  '/saved-resources/:resourceId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const resourceId = String(req.params.resourceId).slice(0, 80);
    const current = new Set(user.savedResourceIds ?? []);
    if (current.has(resourceId)) current.delete(resourceId);
    else current.add(resourceId);
    user.savedResourceIds = [...current];
    await user.save();
    res.json({ savedResourceIds: user.savedResourceIds });
  })
);

router.post(
  '/seminars/:seminarId/registration',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const seminarId = String(req.params.seminarId).slice(0, 80);
    const seminar = await Seminar.findOne({ id: seminarId });
    if (!seminar) throw new HttpError(404, 'Seminar not found.', 'NOT_FOUND');

    const existing = await SeminarRegistration.findOne({ seminarId, userId: user.id });
    if (existing) {
      await SeminarRegistration.deleteOne({ id: existing.id });
      seminar.registeredCount = Math.max(0, seminar.registeredCount - 1);
      await seminar.save();
      await recordAudit(user.name, 'Seminar Unregistered', seminar.title);
      res.json({ registered: false, seminar: stripId(seminar.toObject()) });
      return;
    }
    if (seminar.registeredCount >= seminar.capacity) {
      throw new HttpError(409, 'This seminar has reached full capacity.', 'SEMINAR_FULL');
    }
    await SeminarRegistration.create({
      id: generateId('sreg'),
      seminarId,
      userId: user.id,
      createdAt: nowIso(),
    });
    seminar.registeredCount += 1;
    await seminar.save();
    await recordAudit(user.name, 'Seminar Registered', seminar.title);
    res.json({ registered: true, seminar: stripId(seminar.toObject()) });
  })
);

export default router;
