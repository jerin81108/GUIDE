import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { DataStore } from './db/types.js';
import { rejectCameraData } from './middleware/auth.js';
import { createAccountRouter } from './routes/account.js';
import { createAuthRouter } from './routes/auth.js';
import { createPhrasesRouter } from './routes/phrases.js';
import { createProfilesRouter } from './routes/profiles.js';
import { createSyncRouter } from './routes/sync.js';

export function createApp(store: DataStore) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 1000 : 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts, please try again later.' },
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 2000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);
  app.use('/api', rejectCameraData);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'glide-backend',
      privacy: 'Camera frames and landmarks are never stored or accepted.',
    });
  });

  app.use('/api/auth', authLimiter, createAuthRouter(store));
  app.use('/api/profiles', createProfilesRouter(store));
  app.use('/api/phrases', createPhrasesRouter(store));
  app.use('/api/account', createAccountRouter(store));
  app.use('/api/sync', createSyncRouter(store));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  });

  return app;
}
