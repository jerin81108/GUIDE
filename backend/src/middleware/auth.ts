import { NextFunction, Request, Response } from 'express';
import { DataStore, UserRecord } from '../db/types.js';
import { verifyAccessToken } from '../utils/auth.js';

export interface AuthenticatedRequest extends Request {
  user?: UserRecord;
}

const FORBIDDEN_PRIVACY_KEYS = new Set([
  'video',
  'frame',
  'frames',
  'cameraframe',
  'cameraframes',
  'landmarks',
  'facelandmarks',
  'faceblendshapes',
  'imagebitmap',
]);

function containsForbiddenPrivacyKey(obj: unknown): string | null {
  if (!obj || typeof obj !== 'object') return null;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const hit = containsForbiddenPrivacyKey(item);
      if (hit) return hit;
    }
    return null;
  }
  for (const [key, val] of Object.entries(obj)) {
    if (FORBIDDEN_PRIVACY_KEYS.has(key.toLowerCase())) {
      return key;
    }
    const nested = containsForbiddenPrivacyKey(val);
    if (nested) return nested;
  }
  return null;
}

/**
 * Enforces Glide's non-negotiable privacy rule on the server boundary:
 * reject any payload attempting to upload camera frames, video, or landmarks.
 */
export function rejectCameraData(req: Request, res: Response, next: NextFunction): void {
  const violation = containsForbiddenPrivacyKey(req.body);
  if (violation) {
    res.status(400).json({
      error: `Privacy violation: '${violation}' is never accepted by Glide servers.`,
    });
    return;
  }
  next();
}

export function createAuthMiddleware(store: DataStore) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    try {
      const payload = verifyAccessToken(token);
      const user = await store.findUserById(payload.sub);
      if (!user) {
        res.status(401).json({ error: 'User account not found' });
        return;
      }
      req.user = user;
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired access token' });
    }
  };
}

export function requireConsent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user?.syncConsent) {
    res.status(403).json({
      error: 'Explicit sync consent is required before syncing data to the server.',
    });
    return;
  }
  next();
}
