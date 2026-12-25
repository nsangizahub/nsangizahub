import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: process.env.ENV_FILE || path.resolve(process.cwd(), '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

function requiredInProd(name: string, fallback: string): string {
  const value = (process.env[name] ?? '').trim();
  if (value) return value;
  if (isProd) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return fallback;
}

function list(value: string | undefined, fallback: string[]): string[] {
  const items = (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length > 0 ? items : fallback;
}

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value === 'true' || value === '1';
}

const accessSecret = requiredInProd(
  'JWT_ACCESS_SECRET',
  'dev-only-access-secret-change-me-1234567890'
);
const refreshSecret = requiredInProd(
  'JWT_REFRESH_SECRET',
  'dev-only-refresh-secret-change-me-1234567890'
);

if (isProd && (accessSecret.length < 32 || refreshSecret.length < 32)) {
  throw new Error('JWT secrets must be at least 32 characters long in production.');
}

export const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nsangizahub',
  jwtAccessSecret: accessSecret,
  jwtRefreshSecret: refreshSecret,
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTokenDays: Number(process.env.REFRESH_TOKEN_DAYS ?? 7) || 7,
  cookieSameSite: (process.env.COOKIE_SAMESITE as 'lax' | 'strict' | 'none') || 'lax',
  cookieSecure: bool(process.env.COOKIE_SECURE, isProd),
  siteUrl: (process.env.SITE_URL || 'https://www.nsangizahub.rw').trim().replace(/\/+$/, ''),
  clientOrigins: list(process.env.CLIENT_ORIGINS, [
    'https://www.nsangizahub.rw',
    'https://nsangizahub.rw',
    'http://localhost:3000',
    'http://localhost:5173',
  ]),
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
    folder: (process.env.CLOUDINARY_FOLDER || 'nsangizahub').trim(),
  },
  livekit: {
    url: (process.env.LIVEKIT_URL || '').trim(),
    apiKey: (process.env.LIVEKIT_API_KEY || '').trim(),
    apiSecret: (process.env.LIVEKIT_API_SECRET || '').trim(),
  },
  serveClient: bool(process.env.SERVE_CLIENT, true),
  clientDist: path.resolve(process.cwd(), process.env.CLIENT_DIST || '../client/dist'),
  superAdminSetupKey: process.env.SUPER_ADMIN_SETUP_KEY || '',
  seed: {
    adminEmail: (process.env.ADMIN_EMAIL || 'admin@nsangizahub.rw').trim().toLowerCase(),
    adminPassword: process.env.ADMIN_PASSWORD || '',
    demoPassword: process.env.SEED_DEMO_PASSWORD || '',
  },
};

export function isCloudinaryConfigured(): boolean {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  return Boolean(cloudName && apiKey && apiSecret);
}
