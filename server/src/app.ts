import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { env } from './config/env.js';
import { corsOptions } from './middleware/security.js';
import { HttpError } from './utils/http.js';
import authRoutes from './routes/auth.routes.js';
import publicRoutes from './routes/public.routes.js';
import meRoutes from './routes/me.routes.js';
import consultationRoutes from './routes/consultation.routes.js';
import paymentRoutes from './routes/payments.routes.js';
import checkinRoutes from './routes/checkins.routes.js';
import professionalRoutes from './routes/professionals.routes.js';
import uploadRoutes from './routes/uploads.routes.js';
import adminRoutes from './routes/admin.routes.js';
import {
  buildSeoForRequest,
  buildSitemapXml,
  injectSeoIntoHtml,
  readClientHtml,
} from './seo.js';

export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  if (env.isProd) app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: env.isProd
        ? {
            directives: {
              defaultSrc: ["'self'"],
              baseUri: ["'self'"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
              connectSrc: ["'self'", 'https://res.cloudinary.com'],
              objectSrc: ["'none'"],
              frameAncestors: ["'none'"],
              formAction: ["'self'"],
              upgradeInsecureRequests: [],
            },
          }
        : false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts: env.isProd ? { maxAge: 15552000, includeSubDomains: true, preload: true } : false,
    })
  );
  app.use(cors(corsOptions));
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(mongoSanitize());

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 1500,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests. Please slow down and try again shortly.' },
  });
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nsangizahub-api', time: new Date().toISOString() });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api', publicRoutes);
  app.use('/api', meRoutes);
  app.use('/api', consultationRoutes);
  app.use('/api', paymentRoutes);
  app.use('/api', checkinRoutes);
  app.use('/api', professionalRoutes);
  app.use('/api', uploadRoutes);
  app.use('/api', adminRoutes);

  app.use('/api', (_req, _res, next) => {
    next(new HttpError(404, 'API endpoint not found.', 'NOT_FOUND'));
  });

  app.get('/sitemap.xml', async (_req, res, next) => {
    try {
      const xml = await buildSitemapXml();
      res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
    } catch (err) {
      next(err);
    }
  });

  app.get('/robots.txt', (_req, res) => {
    res
      .type('text/plain')
      .send(
        `User-agent: *\nAllow: /\nDisallow: /workspace\nDisallow: /api/\nDisallow: /admin\n\nSitemap: ${env.siteUrl}/sitemap.xml\n`
      );
  });

  if (env.serveClient) {
    const clientDist = env.clientDist;
    app.use(
      express.static(clientDist, {
        index: false,
        maxAge: env.isProd ? '7d' : 0,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );

    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
        next();
        return;
      }
      const html = readClientHtml(clientDist);
      if (!html) {
        res
          .status(503)
          .type('text/plain')
          .send('Client build not found. Run "npm run build" in the client workspace.');
        return;
      }
      try {
        const query = new URL(req.originalUrl, env.siteUrl).searchParams;
        const seo = await buildSeoForRequest(req.path, query);
        res
          .type('html')
          .set('Cache-Control', 'public, max-age=0, must-revalidate')
          .send(injectSeoIntoHtml(html, seo));
      } catch (err) {
        next(err);
      }
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;
    if (err instanceof HttpError) {
      res.status(err.status).json({ message: err.message, code: err.code });
      return;
    }
    const anyErr = err as { name?: string; code?: number; message?: string };
    if (anyErr?.name === 'MulterError') {
      res.status(400).json({
        message: 'Upload one file within the size limit (images 5 MB, documents 10 MB).',
        code: 'UPLOAD_ERROR',
      });
      return;
    }
    if (anyErr?.code === 11000) {
      res.status(409).json({ message: 'A record with that identifier already exists.', code: 'DUPLICATE' });
      return;
    }
    if (!env.isProd) {
      console.error('[server error]', err);
    }
    res.status(500).json({ message: 'Something went wrong. Please try again.', code: 'INTERNAL_ERROR' });
  });

  return app;
}
