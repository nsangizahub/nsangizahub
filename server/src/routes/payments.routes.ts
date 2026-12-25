import { Router } from 'express';
import { z } from 'zod';
import { Appointment } from '../models/Appointment.js';
import { Payment } from '../models/Clinical.js';
import { Professional } from '../models/Professional.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, generateId, HttpError, stamp } from '../utils/http.js';
import { recordAudit } from '../utils/audit.js';

const router = Router();

const appointmentSchema = z.object({
  professionalId: z.string().min(1).max(80),
  category: z.enum(['MENTAL_HEALTH', 'BUSINESS_ADVISORY']),
  consultationType: z.enum(['CHAT', 'AUDIO', 'VIDEO', 'IN_PERSON']),
  scheduledDate: z.string().trim().min(4).max(40),
  scheduledTime: z.string().trim().min(3).max(40),
  notes: z.string().max(4000).default(''),
});

router.post(
  '/appointments',
  requireAuth,
  validateBody(appointmentSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    if (user.role !== 'USER') {
      throw new HttpError(403, 'Only member accounts can book consultations.', 'FORBIDDEN');
    }
    const payload = req.body as z.infer<typeof appointmentSchema>;
    const professional = await Professional.findOne({ id: payload.professionalId, active: { $ne: false } });
    if (!professional) throw new HttpError(404, 'Professional not found.', 'NOT_FOUND');
    if (!professional.categories.includes(payload.category)) {
      throw new HttpError(400, 'This professional does not offer the selected category.', 'INVALID_CATEGORY');
    }
    if (!professional.consultationTypes.includes(payload.consultationType)) {
      throw new HttpError(400, 'This professional does not offer the selected consultation type.', 'INVALID_TYPE');
    }

    const now = new Date().toISOString();
    const aptId = generateId('apt');
    const appointment = await Appointment.create({
      id: aptId,
      userId: user.id,
      userName: user.name,
      professionalId: professional.id,
      professionalName: professional.name,
      category: payload.category,
      consultationType: payload.consultationType,
      scheduledDate: payload.scheduledDate,
      scheduledTime: payload.scheduledTime,
      status: 'REQUESTED',
      priceRwf: professional.priceRwf,
      paymentStatus: 'PENDING_PROVIDER',
      notes: payload.notes.trim(),
      callLive: false,
      createdAt: now,
    });

    const reference = `NSH-TX-${Date.now().toString().slice(-7)}${Math.floor(Math.random() * 90 + 10)}`;
    const payment = await Payment.create({
      id: generateId('pay'),
      appointmentId: aptId,
      userId: user.id,
      professionalId: professional.id,
      reference,
      purpose: 'CONSULTATION',
      itemTitle: `${payload.category === 'MENTAL_HEALTH' ? 'Psychological Consultation' : 'Business Advisory'} · ${professional.name}`,
      amountRwf: professional.priceRwf,
      status: 'AWAITING_DUAL_CONFIRMATION',
      method: 'MTN_MOMO',
      userConfirmedPaid: false,
      professionalConfirmedReceived: false,
      adminVerified: false,
      providerNote: 'Awaiting payment confirmation from both client and professional before marking paid.',
      createdAt: now.slice(0, 10),
    });

    await recordAudit(
      user.name,
      'Appointment Requested',
      `${professional.name} (${payload.scheduledDate} ${payload.scheduledTime})`
    );
    res.status(201).json({ appointment: stripId(appointment.toObject()), payment: stripId(payment.toObject()) });
  })
);

const confirmSchema = z.object({
  action: z.enum(['CONFIRM', 'DISPUTE', 'REFUND', 'FAIL']),
  method: z.enum(['MTN_MOMO', 'AIRTEL_MONEY', 'BANK_TRANSFER', 'CARD']).optional(),
  transactionRef: z.string().trim().max(200).optional(),
  note: z.string().trim().max(1000).optional(),
});

function computePaymentStatus(payment: {
  userConfirmedPaid: boolean;
  professionalConfirmedReceived: boolean;
  adminVerified: boolean;
  transactionRef?: string;
}): string {
  if (payment.userConfirmedPaid && payment.professionalConfirmedReceived) return 'PAID';
  if (payment.adminVerified && Boolean(payment.transactionRef?.trim())) return 'PAID';
  if (payment.userConfirmedPaid) return 'USER_CONFIRMED';
  if (payment.professionalConfirmedReceived) return 'PROFESSIONAL_CONFIRMED';
  return 'AWAITING_DUAL_CONFIRMATION';
}

router.patch(
  '/payments/:id/confirm',
  requireAuth,
  validateBody(confirmSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const payload = req.body as z.infer<typeof confirmSchema>;
    const payment = await Payment.findOne({ id: String(req.params.id).slice(0, 80) });
    if (!payment) throw new HttpError(404, 'Payment record not found.', 'NOT_FOUND');

    const apt = payment.appointmentId
      ? await Appointment.findOne({ id: payment.appointmentId })
      : null;

    let actor: 'USER' | 'PROFESSIONAL' | 'ADMIN' | null = null;
    if (payment.userId === user.id || apt?.userId === user.id) {
      actor = 'USER';
    } else if (user.role === 'PROFESSIONAL') {
      const owned = await Professional.exists({
        $or: [
          { id: payment.professionalId ?? apt?.professionalId ?? '__none__', ownerUserId: user.id },
          ...(user.linkedProfessionalId ? [{ id: user.linkedProfessionalId }] : []),
        ],
      });
      const matchesPro =
        (payment.professionalId && payment.professionalId === user.linkedProfessionalId) ||
        (apt && apt.professionalId === user.linkedProfessionalId) ||
        Boolean(owned);
      if (matchesPro) actor = 'PROFESSIONAL';
    } else if (user.role === 'SUPER_ADMIN') {
      actor = 'ADMIN';
    }
    if (!actor) {
      throw new HttpError(403, 'You cannot manage this payment record.', 'FORBIDDEN');
    }

    if (['REFUNDED', 'FAILED'].includes(payment.status) && actor !== 'ADMIN') {
      throw new HttpError(409, 'This payment is closed and can only be reviewed by an administrator.', 'PAYMENT_CLOSED');
    }
    if (['REFUND', 'FAIL'].includes(payload.action) && actor !== 'ADMIN') {
      throw new HttpError(403, 'Only administrators can refund or fail a payment.', 'FORBIDDEN');
    }

    const now = stamp();
    if (payload.action === 'CONFIRM') {
      if (payload.method) payment.method = payload.method;
      if (payload.transactionRef !== undefined) payment.transactionRef = payload.transactionRef;
      if (actor === 'USER') {
        payment.userConfirmedPaid = true;
        payment.userConfirmedAt = now;
      } else if (actor === 'PROFESSIONAL') {
        payment.professionalConfirmedReceived = true;
        payment.professionalConfirmedAt = now;
      } else {
        payment.adminVerified = true;
        payment.adminVerifiedAt = now;
      }
      payment.status = computePaymentStatus(payment);
      payment.providerNote =
        payment.status === 'PAID'
          ? `Confirmed paid (${now} CAT) with dual-side/admin verification.`
          : payment.status === 'USER_CONFIRMED'
            ? 'Client confirmed sent — waiting for counsellor receipt confirmation.'
            : 'Counsellor confirmed receipt — waiting for client payment reference.';
    } else if (payload.action === 'DISPUTE') {
      payment.status = 'DISPUTED';
      payment.providerNote = `Flagged by ${actor} at ${now} CAT. Review required before marking paid.`;
    } else if (payload.action === 'REFUND') {
      payment.status = 'REFUNDED';
      payment.providerNote = `Marked refunded by ${actor} at ${now} CAT.`;
    } else {
      payment.status = 'FAILED';
      payment.providerNote = `Payment failed (${now} CAT).`;
    }
    payment.updatedAt = now;
    await payment.save();

    if (apt) {
      apt.paymentStatus = payment.status;
      await apt.save();
    }
    await recordAudit(
      user.name,
      'Payment Confirmation Updated',
      `${payment.id} · ${actor} -> ${payload.action}`
    );
    res.json(stripId(payment.toObject()));
  })
);

function stripId<T>(item: T): T {
  const { _id, ...rest } = item as Record<string, unknown>;
  return rest as T;
}

export default router;
