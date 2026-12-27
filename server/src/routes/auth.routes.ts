import { Router, type RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { User } from '../models/User.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import {
  REFRESH_COOKIE,
  hashPassword,
  issueSession,
  revokeRefreshSession,
  rotateRefreshSession,
  toSession,
  verifyPassword,
} from '../utils/auth.js';
import { asyncHandler, generateId, HttpError, nowIso } from '../utils/http.js';
import { recordAudit } from '../utils/audit.js';
import { getSuperAdminRegistrationOpen } from '../utils/platformSettings.js';

const router = Router();

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again later.' },
}) as RequestHandler;

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password is too long.')
  .regex(/[A-Za-z]/, 'Include at least one letter.')
  .regex(/\d/, 'Include at least one number.');

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(200),
  password: passwordSchema,
  phone: z.string().trim().min(7, 'Enter a valid phone number.').max(40),
  city: z.string().trim().min(2, 'Choose your Rwanda district.').max(120),
  preferredLanguage: z.enum(['en', 'rw', 'fr']).default('en'),
  role: z.enum(['USER', 'PROFESSIONAL']).default('USER'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(3, 'Enter your email address or username.').max(200),
  password: z.string().min(1).max(128),
});

const superAdminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(128),
});

router.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof registerSchema>;
    const exists = await User.exists({ email: payload.email });
    if (exists) {
      throw new HttpError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
    }
    const now = nowIso();
    const user = await User.create({
      id: generateId('usr'),
      name: payload.fullName,
      email: payload.email,
      passwordHash: await hashPassword(payload.password),
      phone: payload.phone,
      city: payload.city,
      preferredLanguage: payload.preferredLanguage,
      role: payload.role,
      status: 'ACTIVE',
      savedResourceIds: [],
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });
    const token = await issueSession(user, res, req.get('user-agent'));
    await recordAudit(user.name, 'Account Registered', `${user.role} account created`);
    res.status(201).json({ token, user: toSession(user) });
  })
);

router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email: identifier, password } = req.body as z.infer<typeof loginSchema>;
    const user = await User.findOne(
      identifier.includes('@') ? { email: identifier } : { username: identifier }
    ).select('+passwordHash');
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new HttpError(401, 'Invalid email/username or password.', 'INVALID_CREDENTIALS');
    }
    if (user.role === 'SUPER_ADMIN') {
      throw new HttpError(
        403,
        'Super Admin accounts must sign in through the Admin entry in the footer.',
        'USE_ADMIN_SIGN_IN'
      );
    }
    if (user.status !== 'ACTIVE') {
      throw new HttpError(403, 'This account is suspended. Contact support for help.', 'ACCOUNT_SUSPENDED');
    }
    const token = await issueSession(user, res, req.get('user-agent'));
    await recordAudit(user.name, 'Sign In', `${user.role} workspace opened`);
    res.json({ token, user: toSession(user) });
  })
);

// Dedicated Super Admin entry (footer "Admin" label). Only SUPER_ADMIN can authenticate here.
router.post(
  '/superadmin/login',
  authLimiter,
  validateBody(superAdminLoginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new HttpError(401, 'Invalid Super Admin email or password.', 'INVALID_CREDENTIALS');
    }
    if (user.role !== 'SUPER_ADMIN') {
      throw new HttpError(
        403,
        'This sign-in is reserved for the Super Administrator. Use the standard sign-in form instead.',
        'SUPER_ADMIN_ONLY'
      );
    }
    if (user.status !== 'ACTIVE') {
      throw new HttpError(403, 'This account is suspended.', 'ACCOUNT_SUSPENDED');
    }
    const token = await issueSession(user, res, req.get('user-agent'));
    await recordAudit(user.name, 'Super Admin Sign In', 'Super Admin console opened');
    res.json({ token, user: toSession(user) });
  })
);

const superAdminRegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(200),
  password: passwordSchema,
});

// Super Admin registration is controlled by a platform setting (default: open).
// Only Super Admins can toggle this setting from the Admin Console.
router.post(
  '/superadmin/register',
  authLimiter,
  validateBody(superAdminRegisterSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof superAdminRegisterSchema>;
    const registrationOpen = await getSuperAdminRegistrationOpen();
    if (!registrationOpen) {
      throw new HttpError(
        403,
        'Super Admin registration is currently disabled by the platform administrator.',
        'SUPER_ADMIN_REGISTRATION_DISABLED'
      );
    }

    const exists = await User.exists({ email: payload.email });
    if (exists) {
      throw new HttpError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
    }
    const now = nowIso();
    const user = await User.create({
      id: generateId('usr'),
      name: payload.fullName,
      email: payload.email,
      passwordHash: await hashPassword(payload.password),
      phone: '',
      city: '',
      preferredLanguage: 'en',
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      savedResourceIds: [],
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });
    const token = await issueSession(user, res, req.get('user-agent'));
    await recordAudit(user.name, 'Super Admin Registered', 'Super Admin account created');
    res.status(201).json({ token, user: toSession(user) });
  })
);

router.post(
  '/refresh',
  authLimiter,
  asyncHandler(async (req, res) => {
    const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    const { token, user } = await rotateRefreshSession(rawToken, res, req.get('user-agent'));
    res.json({ token, user: toSession(user) });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    await revokeRefreshSession(req.cookies?.[REFRESH_COOKIE], res);
    res.json({ ok: true });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(toSession(req.user!));
  })
);

export default router;
