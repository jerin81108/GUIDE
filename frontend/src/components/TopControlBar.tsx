import React from 'react';
import { Cloud, Home, Languages, Pause, Play, Radio } from 'lucide-react';
import { TranslationKeys } from '../i18n/en';
import { AppView, Language, TrackingSourceKind } from '../types/glide';

interface TopControlBarProps {
  t: TranslationKeys;
  view: AppView;
  paused: boolean;
  language: Language;
  sourceKind: TrackingSourceKind;
  lastAction: string;
  switchScanEnabled: boolean;
  onTogglePause: () => void;
  onGoHome: () => void;
  onOpenControl: () => void;
  onToggleLanguage: () => void;
  onOpenSync: () => void;
  onSwitchSelect?: () => void;
}

export const TopControlBar: React.FC<TopControlBarProps> = ({
  t,
  view,
  paused,
  language,
  sourceKind,
  lastAction,
  switchScanEnabled,
  onTogglePause,
  onGoHome,
  onOpenControl,
  onToggleLanguage,
  onOpenSync,
  onSwitchSelect,
}) => {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-[#060b18]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        {/* Brand + Always-reachable Home */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-glide-target="true"
            onClick={onGoHome}
            aria-label={t.nav.home}
            className="flex min-h-[52px] items-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-900 px-4 py-2 text-base font-semibold text-slate-100 transition hover:border-cyan-400 hover:bg-slate-800"
          >
            <Home className="h-5 w-5 text-cyan-400" />
            <span>{t.nav.home}</span>
          </button>

          <div className="hidden sm:block">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white">{t.appName}</span>
              <span className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-300">
                {sourceKind === 'demo' ? t.status.demoMode : t.status.webcamMode}
              </span>
            </div>
            <p className="text-xs text-slate-400" aria-live="polite">
              {t.status.lastAction}: <span className="text-slate-200">{lastAction}</span>
            </p>
          </div>
        </div>

        {/* Always-reachable Pause/Resume + Switch + Control + Language */}
        <div className="flex flex-wrap items-center gap-2.5">
          {view === 'home' && (
            <button
              type="button"
              onClick={onOpenControl}
              className="min-h-[52px] rounded-xl bg-cyan-400 px-4 py-2 text-sm font-extrabold text-slate-950 hover:bg-cyan-300"
            >
              {t.nav.controlWorkspace}
            </button>
          )}

          {view === 'control' && switchScanEnabled && onSwitchSelect && (
            <button
              type="button"
              onClick={onSwitchSelect}
              className="min-h-[52px] rounded-xl border-2 border-violet-400 bg-violet-950/70 px-4 py-2 text-base font-semibold text-violet-100 hover:bg-violet-900"
            >
              {t.settings.scanSelectRow}
            </button>
          )}

          <button
            type="button"
            data-glide-always-active="true"
            onClick={onTogglePause}
            aria-pressed={paused}
            className={`flex min-h-[52px] min-w-[140px] items-center justify-center gap-2 rounded-xl border-2 px-5 py-2 text-base font-bold transition ${
              paused
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                : 'border-amber-400 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
            }`}
          >
            {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
            <span>{paused ? t.nav.resume : t.nav.pause}</span>
          </button>

          <button
            type="button"
            data-glide-target="true"
            onClick={onOpenSync}
            className="flex min-h-[52px] items-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-100 hover:border-cyan-400"
          >
            <Cloud className="h-4 w-4 text-cyan-400" />
            <span className="hidden sm:inline">{t.sync.button}</span>
          </button>

          <button
            type="button"
            data-glide-target="true"
            onClick={onToggleLanguage}
            aria-label={`Switch language (${language === 'en' ? 'Tamil' : 'English'})`}
            className="flex min-h-[52px] items-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-900 px-4 py-2 text-base font-semibold text-slate-100 hover:border-cyan-400"
          >
            <Languages className="h-5 w-5 text-cyan-400" />
            <span>{t.nav.languageToggle}</span>
          </button>

          <div
            className={`hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold md:flex ${
              paused
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span>{paused ? t.status.paused : t.status.active}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
