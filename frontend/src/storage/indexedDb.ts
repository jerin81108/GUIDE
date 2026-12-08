import { IDENTITY_AFFINE } from '../pipeline/calibration';
import { AffineMatrix, DEFAULT_SETTINGS, GlideSettings, Language } from '../types/glide';

export interface LocalProfile {
  id: string;
  name: string;
  environment: 'desk' | 'bed' | 'wheelchair' | 'custom';
  isDefault: boolean;
  settings: GlideSettings;
  calibration: AffineMatrix;
  calibrationError: number | null;
}

export interface GlideLocalState {
  profiles: LocalProfile[];
  activeProfileId: string;
  language: Language;
  customPhrases: Record<Language, string[]>;
  syncConsent: boolean;
  pendingSync: boolean;
  lastSyncedAt: string | null;
}

const DB_NAME = 'glide_offline_db_v1';
const STORE_NAME = 'state';
const STATE_KEY = 'glide_local_state';
const FALLBACK_LS_KEY = 'glide_local_state_fallback_v1';

export function createDefaultLocalState(): GlideLocalState {
  return {
    profiles: [
      {
        id: 'desk-default',
        name: 'Desk',
        environment: 'desk',
        isDefault: true,
        settings: { ...DEFAULT_SETTINGS },
        calibration: { ...IDENTITY_AFFINE },
        calibrationError: null,
      },
      {
        id: 'bed-default',
        name: 'Bed',
        environment: 'bed',
        isDefault: false,
        settings: {
          ...DEFAULT_SETTINGS,
          dwellTimeMs: 1050,
          pointerSpeed: 1.35,
          smoothing: 0.7,
        },
        calibration: { ...IDENTITY_AFFINE },
        calibrationError: null,
      },
    ],
    activeProfileId: 'desk-default',
    language: 'en',
    customPhrases: { en: [], ta: [] },
    syncConsent: false,
    pendingSync: false,
    lastSyncedAt: null,
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadLocalState(): Promise<GlideLocalState> {
  const defaults = createDefaultLocalState();
  if (typeof window === 'undefined') return defaults;

  if (typeof window.indexedDB === 'undefined') {
    try {
      const raw = globalThis.localStorage.getItem(FALLBACK_LS_KEY);
      if (!raw) return defaults;
      return { ...defaults, ...(JSON.parse(raw) as Partial<GlideLocalState>) };
    } catch {
      return defaults;
    }
  }

  try {
    const db = await openDatabase();
    return await new Promise<GlideLocalState>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(STATE_KEY);
      getReq.onsuccess = () => {
        const val = getReq.result as Partial<GlideLocalState> | undefined;
        if (!val || !Array.isArray(val.profiles) || val.profiles.length === 0) {
          resolve(defaults);
        } else {
          resolve({ ...defaults, ...val });
        }
      };
      getReq.onerror = () => resolve(defaults);
    });
  } catch {
    return defaults;
  }
}

export async function saveLocalState(state: GlideLocalState): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(state));
  } catch {
    // Ignore localStorage quota errors
  }

  if (typeof window.indexedDB === 'undefined') return;

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore IDB errors safely
  }
}
