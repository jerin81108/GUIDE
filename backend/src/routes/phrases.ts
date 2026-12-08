import { Router } from 'express';
import { DataStore } from '../db/types.js';
import {
  AuthenticatedRequest,
  createAuthMiddleware,
  requireConsent,
} from '../middleware/auth.js';
import { createPhraseBoardSchema, createPhraseSchema } from '../schemas/validation.js';

export function createPhrasesRouter(store: DataStore): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(store);

  router.use(requireAuth);

  router.get('/', async (req: AuthenticatedRequest, res) => {
    const boards = await store.listPhraseBoards(req.user!.id);
    res.json({ boards });
  });

  router.post('/boards', requireConsent, async (req: AuthenticatedRequest, res) => {
    const parsed = createPhraseBoardSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid board payload', details: parsed.error.flatten() });
      return;
    }
    const board = await store.createPhraseBoard(req.user!.id, parsed.data);
    res.status(201).json({ board });
  });

  router.post('/', requireConsent, async (req: AuthenticatedRequest, res) => {
    const parsed = createPhraseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid phrase payload', details: parsed.error.flatten() });
      return;
    }
    const phrase = await store.addPhrase(req.user!.id, parsed.data.boardId, {
      text: parsed.data.text,
      language: parsed.data.language,
      sortOrder: parsed.data.sortOrder,
    });
    if (!phrase) {
      res.status(404).json({ error: 'Phrase board not found' });
      return;
    }
    res.status(201).json({ phrase });
  });

  router.delete('/:id', requireConsent, async (req: AuthenticatedRequest, res) => {
    const deleted = await store.deletePhrase(req.user!.id, String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Phrase not found' });
      return;
    }
    res.status(204).send();
  });

  return router;
}
