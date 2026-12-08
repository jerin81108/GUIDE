import { Router } from 'express';
import { DataStore } from '../db/types.js';
import {
  AuthenticatedRequest,
  createAuthMiddleware,
  requireConsent,
} from '../middleware/auth.js';
import { syncPushSchema } from '../schemas/validation.js';

export function createSyncRouter(store: DataStore): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(store);

  router.use(requireAuth, requireConsent);

  router.get('/pull', async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.id;
    const profiles = await store.listProfiles(userId);
    const phraseBoards = await store.listPhraseBoards(userId);
    res.json({
      syncedAt: new Date().toISOString(),
      profiles,
      phraseBoards,
    });
  });

  router.post('/push', async (req: AuthenticatedRequest, res) => {
    const parsed = syncPushSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid sync payload', details: parsed.error.flatten() });
      return;
    }

    const userId = req.user!.id;

    if (parsed.data.profiles) {
      const existing = await store.listProfiles(userId);
      for (const incoming of parsed.data.profiles) {
        let target = existing.find(
          (p) => p.name.toLowerCase() === incoming.name.toLowerCase()
        );
        if (!target) {
          target = await store.createProfile(userId, {
            name: incoming.name,
            environment: incoming.environment,
            isDefault: incoming.isDefault,
          });
        } else {
          await store.updateProfile(userId, target.id, {
            environment: incoming.environment,
            isDefault: incoming.isDefault,
          });
        }

        if (incoming.settings) {
          await store.upsertSettings(userId, target.id, incoming.settings);
        }
        if (incoming.calibration) {
          await store.upsertCalibration(userId, target.id, incoming.calibration);
        }
      }
    }

    if (parsed.data.customPhrases) {
      const boards = await store.listPhraseBoards(userId);
      for (const lang of ['en', 'ta'] as const) {
        const list = parsed.data.customPhrases[lang];
        if (!list) continue;
        let board = boards.find((b) => b.category === 'custom' && b.language === lang);
        if (!board) {
          board = await store.createPhraseBoard(userId, {
            name: lang === 'ta' ? 'Custom Tamil Phrases' : 'Custom English Phrases',
            language: lang,
            category: 'custom',
          });
        }
        const existingTexts = new Set(board.phrases.map((p) => p.text));
        for (let i = 0; i < list.length; i++) {
          if (!existingTexts.has(list[i])) {
            await store.addPhrase(userId, board.id, {
              text: list[i],
              language: lang,
              sortOrder: i,
            });
          }
        }
      }
    }

    const profiles = await store.listProfiles(userId);
    const phraseBoards = await store.listPhraseBoards(userId);
    res.json({
      syncedAt: new Date().toISOString(),
      profiles,
      phraseBoards,
    });
  });

  return router;
}
