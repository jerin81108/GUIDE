import { GlideLocalState } from './indexedDb';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:4000';

export interface AuthUser {
  id: string;
  email: string;
  syncConsent: boolean;
}

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function registerAccount(
  email: string,
  password: string,
  syncConsent: boolean
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, syncConsent }),
  });
}

export function loginAccount(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function refreshSession(): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/refresh', {
    method: 'POST',
  });
}

export function logoutAccount(accessToken: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(
    '/api/auth/logout',
    { method: 'POST' },
    accessToken
  );
}

export function updateRemoteConsent(
  accessToken: string,
  syncConsent: boolean
): Promise<{ user: AuthUser }> {
  return apiRequest<{ user: AuthUser }>(
    '/api/auth/consent',
    {
      method: 'PATCH',
      body: JSON.stringify({ syncConsent }),
    },
    accessToken
  );
}

/**
 * Syncs ONLY profiles, settings, calibration numbers, and custom phrases.
 * Strictly blocked unless explicit consent is granted. Never touches camera/landmark data.
 */
export function pushSyncData(
  accessToken: string,
  state: GlideLocalState
): Promise<{ syncedAt: string }> {
  if (!state.syncConsent) {
    return Promise.reject(new Error('Explicit sync consent is required.'));
  }

  const payload = {
    profiles: state.profiles.map((p) => ({
      name: p.name,
      environment: p.environment,
      isDefault: p.isDefault,
      settings: {
        ...p.settings,
        language: state.language,
      },
      calibration: {
        matrixA: p.calibration.a,
        matrixB: p.calibration.b,
        matrixTx: p.calibration.tx,
        matrixC: p.calibration.c,
        matrixD: p.calibration.d,
        matrixTy: p.calibration.ty,
        meanError: p.calibrationError,
      },
    })),
    customPhrases: state.customPhrases,
  };

  return apiRequest<{ syncedAt: string }>(
    '/api/sync/push',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    accessToken
  );
}

export function exportAccountData(accessToken: string): Promise<unknown> {
  return apiRequest<unknown>('/api/account/export', { method: 'GET' }, accessToken);
}

export function deleteAccount(accessToken: string): Promise<void> {
  return apiRequest<void>('/api/account', { method: 'DELETE' }, accessToken);
}
