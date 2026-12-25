import { Router } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { Appointment } from '../models/Appointment.js';
import { ConsultationMessage } from '../models/Clinical.js';
import { Professional } from '../models/Professional.js';
import { env } from '../config/env.js';
import { requireAuth, isAdminRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, generateId, HttpError, stamp } from '../utils/http.js';
import { canAccessThread, isAppointmentProfessional } from '../middleware/auth.js';
import { broadcastToRoom } from '../ws/realtime.js';
import { recordAudit } from '../utils/audit.js';

const router = Router();

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  REQUESTED: ['CONFIRMED', 'RESCHEDULED', 'CANCELLED'],
  CONFIRMED: ['RESCHEDULED', 'COMPLETED', 'CANCELLED'],
  RESCHEDULED: ['CONFIRMED', 'COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

const statusSchema = z.object({
  status: z.enum(['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED']),
  followUpNote: z.string().max(4000).optional(),
});

router.patch(
  '/appointments/:id/status',
  requireAuth,
  validateBody(statusSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const { status, followUpNote } = req.body as z.infer<typeof statusSchema>;
    const apt = await Appointment.findOne({ id: String(req.params.id).slice(0, 80) });
    if (!apt) throw new HttpError(404, 'Appointment not found.', 'NOT_FOUND');

    const isClient = apt.userId === user.id;
    const isPro = await isAppointmentProfessional(user, apt);
    const isFullAdmin = user.role === 'SUPER_ADMIN';

    if (!isClient && !isPro && !isFullAdmin) {
      throw new HttpError(403, 'You cannot update this appointment.', 'FORBIDDEN');
    }
    if (!isFullAdmin) {
      if (isClient && !isPro && !['CANCELLED', 'RESCHEDULED'].includes(status)) {
        throw new HttpError(403, 'Clients may only cancel or request a reschedule.', 'FORBIDDEN');
      }
    }
    if (!(ALLOWED_TRANSITIONS[apt.status] ?? []).includes(status)) {
      throw new HttpError(409, `Cannot change appointment from ${apt.status} to ${status}.`, 'INVALID_TRANSITION');
    }

    apt.status = status;
    if (followUpNote !== undefined && (isPro || isFullAdmin)) {
      apt.followUpNote = followUpNote.trim();
    }
    await apt.save();
    await recordAudit(user.name, 'Appointment Updated', `${apt.id} -> ${status}`);
    res.json(stripId(apt.toObject()));
  })
);

router.patch(
  '/appointments/:id/call-live',
  requireAuth,
  validateBody(z.object({ live: z.boolean() })),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const apt = await Appointment.findOne({ id: String(req.params.id).slice(0, 80) });
    if (!apt) throw new HttpError(404, 'Appointment not found.', 'NOT_FOUND');
    if (isAdminRole(user.role) || !(await canAccessThread(user, apt))) {
      throw new HttpError(403, 'You cannot manage this call room.', 'FORBIDDEN');
    }
    apt.callLive = Boolean((req.body as { live: boolean }).live);
    await apt.save();
    res.json(stripId(apt.toObject()));
  })
);

router.post(
  '/calls/token',
  requireAuth,
  validateBody(
    z.object({
      appointmentId: z.string().min(1).max(80),
      mode: z.enum(['AUDIO', 'VIDEO']),
    })
  ),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const { appointmentId } = req.body as { appointmentId: string; mode: 'AUDIO' | 'VIDEO' };
    const apt = await Appointment.findOne({ id: appointmentId });
    if (!apt) throw new HttpError(404, 'Appointment not found.', 'NOT_FOUND');
    if (isAdminRole(user.role) || !(await canAccessThread(user, apt))) {
      throw new HttpError(403, 'You cannot join this call room.', 'FORBIDDEN');
    }
    const roomName = `nsangiza-${apt.id}`;
    if (env.livekit.url && env.livekit.apiKey && env.livekit.apiSecret) {
      const token = jwt.sign(
        {
          iss: env.livekit.apiKey,
          sub: user.id,
          name: user.name,
          exp: Math.floor(Date.now() / 1000) + 60 * 60 * 2,
          video: { room: roomName, roomJoin: true, canPublish: true, canSubscribe: true },
        },
        env.livekit.apiSecret,
        { algorithm: 'HS256' }
      );
      res.json({ provider: 'LIVEKIT', token, serverUrl: env.livekit.url, roomName });
      return;
    }
    res.json({ provider: 'PEER_PREVIEW', roomName });
  })
);

const messageSchema = z.object({
  appointmentId: z.string().min(1).max(80),
  body: z.string().trim().min(1).max(4000),
  clientMessageId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{6,80}$/)
    .optional(),
});

router.get(
  '/messages',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    if (isAdminRole(user.role)) {
      throw new HttpError(403, 'Administrators cannot access private consultation threads.', 'FORBIDDEN');
    }
    const appointmentId = typeof req.query.appointmentId === 'string' ? req.query.appointmentId.slice(0, 80) : '';
    if (!appointmentId) {
      throw new HttpError(400, 'appointmentId is required.', 'VALIDATION_ERROR');
    }
    const apt = await Appointment.findOne({ id: appointmentId });
    if (!apt) throw new HttpError(404, 'Appointment not found.', 'NOT_FOUND');
    if (!(await canAccessThread(user, apt))) {
      throw new HttpError(403, 'You cannot read this private thread.', 'FORBIDDEN');
    }
    const messages = await ConsultationMessage.find({ appointmentId }).sort({ _id: 1 }).lean();
    res.json(messages.map(stripId));
  })
);

router.post(
  '/messages',
  requireAuth,
  validateBody(messageSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    if (isAdminRole(user.role)) {
      throw new HttpError(403, 'Administrators cannot access private consultation threads.', 'FORBIDDEN');
    }
    const { appointmentId, body, clientMessageId } = req.body as z.infer<typeof messageSchema>;
    const apt = await Appointment.findOne({ id: appointmentId });
    if (!apt) throw new HttpError(404, 'Appointment not found.', 'NOT_FOUND');
    if (!(await canAccessThread(user, apt))) {
      throw new HttpError(403, 'You cannot post in this private thread.', 'FORBIDDEN');
    }
    const senderRole = apt.userId === user.id ? 'USER' : 'PROFESSIONAL';
    let message = clientMessageId ? await ConsultationMessage.findOne({ id: clientMessageId }) : null;
    if (!message) {
      const professional = await Professional.findOne({ id: apt.professionalId }).select('ownerUserId').lean();
      message = await ConsultationMessage.create({
        id: clientMessageId ?? generateId('msg'),
        appointmentId,
        senderUserId: user.id,
        recipientId: senderRole === 'PROFESSIONAL' ? apt.userId : professional?.ownerUserId ?? apt.professionalId,
        senderRole,
        senderName: user.name,
        body,
        sentAt: stamp(),
      });
    }
    const payload = stripId(message.toObject());
    broadcastToRoom(appointmentId, { type: 'message:created', message: payload });
    res.status(201).json(payload);
  })
);

function stripId<T>(item: T): T {
  const { _id, ...rest } = item as Record<string, unknown>;
  return rest as T;
}

export default router;
