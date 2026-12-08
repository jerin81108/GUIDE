import { Router } from 'express';
import { DataStore } from '../db/types.js';
import {
  AuthenticatedRequest,
  createAuthMiddleware,
  requireConsent,
} from '../middleware/auth.js';
import {
  calibrationSchema,
  createProfileSchema,
  settingsSchema,
  updateProfileSchema,
} from '../schemas/validation.js';

export function createProfilesRouter(store: DataStore): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(store);

  router.use(requireAuth);

  router.get('/', async (req: AuthenticatedRequest, res) => {
    const profiles = await store.listProfiles(req.user!.id);
    res.json({ profiles });
  });

  router.post('/', requireConsent, async (req: AuthenticatedRequest, res) => {
    const parsed = createProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile payload', details: parsed.error.flatten() });
      return;
    }
    const profile = await store.createProfile(req.user!.id, parsed.data);
    res.status(201).json({ profile });
  });

  router.patch('/:id', requireConsent, async (req: AuthenticatedRequest, res) => {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile update', details: parsed.error.flatten() });
      return;
    }
    const profile = await store.updateProfile(
      req.user!.id,
      String(req.params.id),
      parsed.data
    );
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    res.json({ profile });
  });

  router.delete('/:id', requireConsent, async (req: AuthenticatedRequest, res) => {
    const deleted = await store.deleteProfile(req.user!.id, String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    res.status(204).send();
  });

  router.put('/:id/settings', requireConsent, async (req: AuthenticatedRequest, res) => {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid settings payload', details: parsed.error.flatten() });
      return;
    }
    const settings = await store.upsertSettings(
      req.user!.id,
      String(req.params.id),
      parsed.data
    );
    if (!settings) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    res.json({ settings });
  });

  router.put('/:id/calibration', requireConsent, async (req: AuthenticatedRequest, res) => {
    const parsed = calibrationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid calibration payload',
        details: parsed.error.flatten(),
      });
      return;
    }
    const calibration = await store.upsertCalibration(
      req.user!.id,
      String(req.params.id),
      parsed.data
    );
    if (!calibration) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    res.json({ calibration });
  });

  return router;
}
