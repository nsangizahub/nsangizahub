import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { User, type IUser, type Role } from '../models/User.js';
import { Appointment, type IAppointment } from '../models/Appointment.js';
import { Professional } from '../models/Professional.js';
import { verifyAccessToken } from '../utils/auth.js';
import { HttpError } from '../utils/http.js';

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new HttpError(401, 'Sign in to continue.', 'UNAUTHORIZED');
    }
    const token = header.slice(7).trim();
    if (!token) throw new HttpError(401, 'Sign in to continue.', 'UNAUTHORIZED');

    const payload = verifyAccessToken(token);
    const user = await User.findOne({ id: payload.sub });
    if (!user || user.status !== 'ACTIVE' || user.tokenVersion !== payload.tv) {
      throw new HttpError(401, 'Your session is no longer valid. Please sign in again.', 'UNAUTHORIZED');
    }
    if (user.role !== payload.role) {
      throw new HttpError(401, 'Your session changed. Please sign in again.', 'UNAUTHORIZED');
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new HttpError(401, 'Sign in to continue.', 'UNAUTHORIZED'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new HttpError(403, 'You do not have permission to perform this action.', 'FORBIDDEN'));
      return;
    }
    next();
  };
}

export const requireAdmin = requireRole('SUPER_ADMIN');
export const requireStaffRole = requireRole('SUPER_ADMIN');
export const requireAdminOrSuper = requireRole('SUPER_ADMIN');

// Privileged console/staff access is reserved exclusively for SUPER_ADMIN.
export function isAdminRole(role: Role): boolean {
  return role === 'SUPER_ADMIN';
}

export async function isAppointmentProfessional(user: IUser, apt: IAppointment): Promise<boolean> {
  if (user.role !== 'PROFESSIONAL') return false;
  if (user.linkedProfessionalId === apt.professionalId) return true;
  const owned = await Professional.exists({ id: apt.professionalId, ownerUserId: user.id });
  return Boolean(owned);
}

export async function canAccessThread(user: IUser, apt: IAppointment): Promise<boolean> {
  if (apt.userId === user.id) return true;
  if (await isAppointmentProfessional(user, apt)) return true;
  return false;
}

export async function assertAppointmentAccess(
  user: IUser,
  appointmentId: string
): Promise<IAppointment> {
  const apt = await Appointment.findOne({ id: appointmentId });
  if (!apt) throw new HttpError(404, 'Appointment not found.', 'NOT_FOUND');
  if (isAdminRole(user.role)) {
    return apt;
  }
  if (!(await canAccessThread(user, apt))) {
    throw new HttpError(403, 'You cannot access this appointment.', 'FORBIDDEN');
  }
  return apt;
}
