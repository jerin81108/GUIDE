import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { TranslationKeys } from '../i18n/en';
import { AuthUser } from '../storage/syncClient';

interface SyncAccountModalProps {
  t: TranslationKeys;
  open: boolean;
  online: boolean;
  user: AuthUser | null;
  syncConsent: boolean;
  pendingSync: boolean;
  lastSyncedAt: string | null;
  statusMessage: string | null;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (email: string, password: string, consent: boolean) => Promise<void>;
  onLogout: () => Promise<void>;
  onToggleConsent: (consent: boolean) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onExportData: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

export const SyncAccountModal: React.FC<SyncAccountModalProps> = ({
  t,
  open,
  online,
  user,
  syncConsent,
  pendingSync,
  lastSyncedAt,
  statusMessage,
  onClose,
  onLogin,
  onRegister,
  onLogout,
  onToggleConsent,
  onSyncNow,
  onExportData,
  onDeleteAccount,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regConsent, setRegConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await onLogin(email, password);
      } else {
        await onRegister(email, password, regConsent);
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.sync.title}
      className="fixed inset-0 z-[9400] flex items-center justify-center bg-[#040813]/85 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white">{t.sync.title}</h2>
            <p className="mt-1 text-xs text-slate-400">{t.sync.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.calibration.close}
            className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-cyan-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Privacy & Offline status */}
        <div className="mb-4 space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{t.sync.privacyRule}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            {online ? (
              <Cloud className="h-4 w-4 text-cyan-300" />
            ) : (
              <CloudOff className="h-4 w-4 text-amber-300" />
            )}
            <span>
              {online ? t.sync.online : t.sync.offline} ·{' '}
              {pendingSync ? t.sync.pendingChanges : t.sync.savedLocally}
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-rose-500/50 bg-rose-500/15 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
        {statusMessage && (
          <div className="mb-3 rounded-xl border border-cyan-500/40 bg-cyan-500/15 p-3 text-xs text-cyan-200">
            {statusMessage}
          </div>
        )}

        {!user ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 rounded-xl border py-2 text-sm font-bold ${
                  mode === 'login'
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-700 bg-slate-950 text-slate-400'
                }`}
              >
                {t.sync.loginTab}
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 rounded-xl border py-2 text-sm font-bold ${
                  mode === 'register'
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-700 bg-slate-950 text-slate-400'
                }`}
              >
                {t.sync.registerTab}
              </button>
            </div>

            <div>
              <label htmlFor="glide-email" className="mb-1 block text-xs font-semibold text-slate-300">
                {t.sync.email}
              </label>
              <input
                id="glide-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="glide-pw" className="mb-1 block text-xs font-semibold text-slate-300">
                {t.sync.password}
              </label>
              <input
                id="glide-pw"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            {mode === 'register' && (
              <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={regConsent}
                  onChange={(e) => setRegConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-cyan-400"
                />
                <span>{t.sync.consentLabel}</span>
              </label>
            )}

            <button
              type="submit"
              disabled={busy}
              className="min-h-[48px] w-full rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
            >
              {mode === 'login' ? t.sync.loginButton : t.sync.registerButton}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-4 py-3">
              <div>
                <p className="text-xs text-slate-400">{t.sync.signedInAs}</p>
                <p className="text-sm font-bold text-white">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void onLogout()}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.sync.logout}</span>
              </button>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={syncConsent}
                onChange={(e) => void onToggleConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-cyan-400"
              />
              <span>{t.sync.consentLabel}</span>
            </label>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={!syncConsent || !online}
                onClick={() => void onSyncNow()}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-40"
              >
                <RefreshCw className="h-4 w-4" />
                <span>{t.sync.syncNow}</span>
              </button>

              <button
                type="button"
                onClick={() => void onExportData()}
                className="flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm font-semibold text-slate-200 hover:border-cyan-400"
              >
                <Download className="h-4 w-4" />
                <span>{t.sync.exportData}</span>
              </button>
            </div>

            {lastSyncedAt && (
              <p className="text-center text-[11px] text-slate-400">
                {t.sync.lastSynced}: {new Date(lastSyncedAt).toLocaleString()}
              </p>
            )}

            <div className="border-t border-slate-800 pt-3">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.sync.deleteAccount}</span>
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3">
                  <span className="text-xs text-rose-200">{t.sync.deleteConfirm}</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200"
                    >
                      {t.calibration.close}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteAccount()}
                      className="rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-bold text-white"
                    >
                      {t.sync.confirmDeleteBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
