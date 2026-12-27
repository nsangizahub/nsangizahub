import crypto from 'node:crypto';
import type { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { RefreshSession } from '../models/RefreshSession.js';
import { User, type IUser } from '../models/User.js';
import { HttpError } from './http.js';

export const REFRESH_COOKIE = 'nsangiza_rt';
const REFRESH_COOKIE_PATH = '/api/auth';

export function toSession(user: IUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    phone: user.phone,
    city: user.city,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    socialLinks: user.socialLinks,
    preferredLanguage: user.preferredLanguage,
    role: user.role,
    linkedProfessionalId: user.linkedProfessionalId,
  };
}

export function toManagedUser(user: IUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    phone: user.phone,
    district: user.city,
    role: user.role,
    status: user.status,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    socialLinks: user.socialLinks,
    linkedProfessionalId: user.linkedProfessionalId,
    createdAt: user.createdAt.slice(0, 10),
  };
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAccessToken(user: IUser): string {
  return jwt.sign(
    { sub: user.id, role: user.role, tv: user.tokenVersion },
    env.jwtAccessSecret,
    {
      expiresIn: env.accessTokenTtl as SignOptions['expiresIn'],
      issuer: 'nsangizahub-api',
      audience: 'nsangizahub-client',
    }
  );
}

export function verifyAccessToken(token: string): { sub: string; role: string; tv: number } {
  try {
    return jwt.verify(token, env.jwtAccessSecret, {
      issuer: 'nsangizahub-api',
      audience: 'nsangizahub-client',
    }) as { sub: string; role: string; tv: number };
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.', 'UNAUTHORIZED');
  }
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: REFRESH_COOKIE_PATH,
    maxAge: env.refreshTokenDays * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: REFRESH_COOKIE_PATH,
  });
}

export async function issueSession(
  user: IUser,
  res: Response,
  userAgent?: string
): Promise<string> {
  const sid = crypto.randomUUID();
  const refreshToken = jwt.sign({ sub: user.id, sid }, env.jwtRefreshSecret, {
    expiresIn: `${env.refreshTokenDays}d`,
    issuer: 'nsangizahub-api',
    audience: 'nsangizahub-client',
  });
  await RefreshSession.create({
    id: sid,
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.refreshTokenDays * 24 * 60 * 60 * 1000),
    userAgent: userAgent?.slice(0, 300),
  });
  setRefreshCookie(res, refreshToken);
  return signAccessToken(user);
}

export async function rotateRefreshSession(
  rawToken: string | undefined,
  res: Response,
  userAgent?: string
): Promise<{ token: string; user: IUser }> {
  if (!rawToken) {
    throw new HttpError(401, 'No active session found.', 'NO_SESSION');
  }
  let payload: { sub: string; sid: string };
  try {
    payload = jwt.verify(rawToken, env.jwtRefreshSecret, {
      issuer: 'nsangizahub-api',
      audience: 'nsangizahub-client',
    }) as { sub: string; sid: string };
  } catch {
    clearRefreshCookie(res);
    throw new HttpError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');
  }

  const session = await RefreshSession.findOne({ id: payload.sid, userId: payload.sub });
  if (!session || session.tokenHash !== hashToken(rawToken) || session.expiresAt.getTime() < Date.now()) {
    if (session) await RefreshSession.deleteOne({ id: session.id });
    clearRefreshCookie(res);
    throw new HttpError(401, 'Your session is no longer valid. Please sign in again.', 'SESSION_REVOKED');
  }

  const user = await User.findOne({ id: payload.sub });
  if (!user || user.status !== 'ACTIVE') {
    await RefreshSession.deleteMany({ userId: payload.sub });
    clearRefreshCookie(res);
    throw new HttpError(401, 'This account is unavailable.', 'ACCOUNT_UNAVAILABLE');
  }

  await RefreshSession.deleteOne({ id: session.id });
  const token = await issueSession(user, res, userAgent);
  return { token, user };
}

export async function revokeRefreshSession(rawToken: string | undefined, res: Response): Promise<void> {
  if (rawToken) {
    try {
      const payload = jwt.verify(rawToken, env.jwtRefreshSecret, {
        issuer: 'nsangizahub-api',
        audience: 'nsangizahub-client',
      }) as { sid: string };
      await RefreshSession.deleteOne({ id: payload.sid });
    } catch {
      // ignore invalid token on logout
    }
  }
  clearRefreshCookie(res);
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await RefreshSession.deleteMany({ userId });
}
