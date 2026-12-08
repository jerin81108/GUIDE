import { Response, Router } from 'express';
import { env } from '../config/env.js';
import { DataStore } from '../db/types.js';
import { AuthenticatedRequest, createAuthMiddleware } from '../middleware/auth.js';
import { consentSchema, loginSchema, registerSchema } from '../schemas/validation.js';
import {
  hashPassword,
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
  verifyRefreshToken,
} from '../utils/auth.js';

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function createAuthRouter(store: DataStore): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(store);

  router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
      return;
    }

    const existing = await store.findUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: 'An account with that email already exists' });
      return;
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await store.createUser({
      email: parsed.data.email,
      passwordHash,
      syncConsent: parsed.data.syncConsent,
    });

    const accessToken = signAccessToken(user.id, user.email);
    const refreshToken = signRefreshToken(user.id, user.tokenVersion);
    setRefreshCookie(res, refreshToken);

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        syncConsent: user.syncConsent,
      },
      accessToken,
    });
  });

  router.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid credentials format' });
      return;
    }

    const user = await store.findUserByEmail(parsed.data.email);
    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const accessToken = signAccessToken(user.id, user.email);
    const refreshToken = signRefreshToken(user.id, user.tokenVersion);
    setRefreshCookie(res, refreshToken);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        syncConsent: user.syncConsent,
      },
      accessToken,
    });
  });

  router.post('/refresh', async (req, res) => {
    const rawCookie = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (!rawCookie) {
      res.status(401).json({ error: 'Missing refresh token cookie' });
      return;
    }

    try {
      const payload = verifyRefreshToken(rawCookie);
      const user = await store.findUserById(payload.sub);
      if (!user || user.tokenVersion !== payload.tokenVersion) {
        res.status(401).json({ error: 'Refresh token revoked' });
        return;
      }

      const accessToken = signAccessToken(user.id, user.email);
      const nextRefresh = signRefreshToken(user.id, user.tokenVersion);
      setRefreshCookie(res, nextRefresh);

      res.json({
        user: {
          id: user.id,
          email: user.email,
          syncConsent: user.syncConsent,
        },
        accessToken,
      });
    } catch {
      res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
  });

  router.post('/logout', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (req.user) {
      await store.incrementTokenVersion(req.user.id);
    }
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res.json({ ok: true });
  });

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      user: {
        id: req.user!.id,
        email: req.user!.email,
        syncConsent: req.user!.syncConsent,
      },
    });
  });

  router.patch('/consent', requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = consentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid consent payload' });
      return;
    }

    const updated = await store.updateUserConsent(req.user!.id, parsed.data.syncConsent);
    if (!updated) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      user: {
        id: updated.id,
        email: updated.email,
        syncConsent: updated.syncConsent,
      },
    });
  });

  return router;
}
