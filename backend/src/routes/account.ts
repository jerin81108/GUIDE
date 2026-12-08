import { Router } from 'express';
import { DataStore } from '../db/types.js';
import { AuthenticatedRequest, createAuthMiddleware } from '../middleware/auth.js';
import { REFRESH_COOKIE_NAME } from '../utils/auth.js';

export function createAccountRouter(store: DataStore): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(store);

  router.use(requireAuth);

  router.get('/export', async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.id;
    const profiles = await store.listProfiles(userId);
    const phraseBoards = await store.listPhraseBoards(userId);

    res.json({
      exportedAt: new Date().toISOString(),
      privacyNotice: 'Glide stores only settings, profiles, calibration numbers, and phrases.',
      user: {
        id: req.user!.id,
        email: req.user!.email,
        syncConsent: req.user!.syncConsent,
        createdAt: req.user!.createdAt,
      },
      profiles,
      phraseBoards,
    });
  });

  router.delete('/', async (req: AuthenticatedRequest, res) => {
    const deleted = await store.deleteUser(req.user!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res.status(204).send();
  });

  return router;
}
