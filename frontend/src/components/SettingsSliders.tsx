import React from 'react';
import { TranslationKeys } from '../i18n/en';
import { GlideSettings } from '../types/glide';

interface SettingsSlidersProps {
  t: TranslationKeys;
  settings: GlideSettings;
  onChange: (next: Partial<GlideSettings>) => void;
}

export const SettingsSliders: React.FC<SettingsSlidersProps> = ({
  t,
  settings,
  onChange,
}) => {
  return (
    <section
      aria-label={t.settings.title}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
    >
      <h2 className="mb-4 text-lg font-bold text-white">{t.settings.title}</h2>

      <div className="space-y-5">
        {/* Dwell Time Slider */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-sm font-semibold">
            <label htmlFor="slider-dwell" className="text-slate-200">
              {t.settings.dwellTime}
            </label>
            <span className="font-mono text-cyan-300">{settings.dwellTimeMs} ms</span>
          </div>
          <input
            id="slider-dwell"
            type="range"
            min={300}
            max={2500}
            step={50}
            value={settings.dwellTimeMs}
            onChange={(e) => onChange({ dwellTimeMs: Number(e.target.value) })}
            className="h-3 w-full cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Pointer Speed Slider */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-sm font-semibold">
            <label htmlFor="slider-speed" className="text-slate-200">
              {t.settings.pointerSpeed}
            </label>
            <span className="font-mono text-cyan-300">{settings.pointerSpeed.toFixed(2)}x</span>
          </div>
          <input
            id="slider-speed"
            type="range"
            min={0.5}
            max={2.6}
            step={0.05}
            value={settings.pointerSpeed}
            onChange={(e) => onChange({ pointerSpeed: Number(e.target.value) })}
            className="h-3 w-full cursor-pointer accent-cyan-400"
          />
        </div>

        {/* One-Euro Smoothing Slider */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-sm font-semibold">
            <label htmlFor="slider-smoothing" className="text-slate-200">
              {t.settings.smoothing}
            </label>
            <span className="font-mono text-cyan-300">
              {Math.round(settings.smoothing * 100)}%
            </span>
          </div>
          <input
            id="slider-smoothing"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.smoothing}
            onChange={(e) => onChange({ smoothing: Number(e.target.value) })}
            className="h-3 w-full cursor-pointer accent-cyan-400"
          />
        </div>

        {/* High-contrast accessible toggles */}
        <div className="grid grid-cols-1 gap-3 pt-2">
          <button
            type="button"
            data-glide-target="true"
            role="switch"
            aria-checked={settings.longBlinkClick}
            onClick={() => onChange({ longBlinkClick: !settings.longBlinkClick })}
            className={`flex min-h-[52px] items-center justify-between rounded-xl border-2 px-4 py-2 text-left text-sm font-semibold transition ${
              settings.longBlinkClick
                ? 'border-cyan-400 bg-cyan-500/15 text-white'
                : 'border-slate-700 bg-slate-950/60 text-slate-300'
            }`}
          >
            <span>{t.settings.longBlinkClick}</span>
            <span className="font-mono text-xs uppercase">
              {settings.longBlinkClick ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            data-glide-target="true"
            role="switch"
            aria-checked={settings.edgeScrollEnabled}
            onClick={() => onChange({ edgeScrollEnabled: !settings.edgeScrollEnabled })}
            className={`flex min-h-[52px] items-center justify-between rounded-xl border-2 px-4 py-2 text-left text-sm font-semibold transition ${
              settings.edgeScrollEnabled
                ? 'border-cyan-400 bg-cyan-500/15 text-white'
                : 'border-slate-700 bg-slate-950/60 text-slate-300'
            }`}
          >
            <span>{t.settings.edgeScroll}</span>
            <span className="font-mono text-xs uppercase">
              {settings.edgeScrollEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            data-glide-target="true"
            role="switch"
            aria-checked={settings.switchScanEnabled}
            onClick={() => onChange({ switchScanEnabled: !settings.switchScanEnabled })}
            className={`flex min-h-[52px] items-center justify-between rounded-xl border-2 px-4 py-2 text-left text-sm font-semibold transition ${
              settings.switchScanEnabled
                ? 'border-violet-400 bg-violet-500/20 text-white'
                : 'border-slate-700 bg-slate-950/60 text-slate-300'
            }`}
          >
            <span>{t.settings.switchScan}</span>
            <span className="font-mono text-xs uppercase">
              {settings.switchScanEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
