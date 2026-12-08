import React, { useState } from 'react';
import {
  MousePointer2,
  Bot,
  Sliders,
  Camera,
  Crosshair,
  ShieldCheck,
  AlertCircle,
  Layers,
} from 'lucide-react';
import { TranslationKeys } from '../i18n/en';
import {
  DemoSubMode,
  GlideSettings,
  Language,
  PipelineOutput,
  ScanState,
  TrackingSourceKind,
} from '../types/glide';
import { WebcamTrackerState } from '../hooks/useWebcamTracker';
import { LocalProfile } from '../storage/indexedDb';
import { SettingsSliders } from './SettingsSliders';
import { SpeakWorkspace } from './SpeakWorkspace';

interface DemoConsoleProps {
  t: TranslationKeys;
  language: Language;
  profiles: LocalProfile[];
  activeProfileId: string;
  sourceKind: TrackingSourceKind;
  demoSubMode: DemoSubMode;
  settings: GlideSettings;
  output: PipelineOutput | null;
  hoveredLabel: string | null;
  composedText: string;
  customPhrases: string[];
  tamilVoiceAvailable: boolean;
  speechRate: number;
  spokenBanner: string | null;
  scanState: ScanState;
  webcamState: WebcamTrackerState;
  videoRef: React.RefObject<HTMLVideoElement>;
  isCalibrated: boolean;
  calibrationError: number | null;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string) => void;
  onChangeSourceKind: (source: TrackingSourceKind) => void;
  onOpenCalibration: () => void;
  onChangeDemoSubMode: (mode: DemoSubMode) => void;
  onChangeSettings: (next: Partial<GlideSettings>) => void;
  onChangeText: (next: string) => void;
  onBackspace: () => void;
  onSpeak: (textOverride?: string) => void;
  onStopSpeech: () => void;
  onChangeSpeechRate: (rate: number) => void;
  onSaveCustomPhrase: (phrase: string) => void;
  onRemoveCustomPhrase: (phrase: string) => void;
  onSetDemoGestures: (partial: { blink?: number; mouthOpen?: number; browRaise?: number }) => void;
  onSetManualHead: (normX: number, normY: number) => void;
}

export const DemoConsole: React.FC<DemoConsoleProps> = ({
  t,
  language,
  profiles,
  activeProfileId,
  sourceKind,
  demoSubMode,
  settings,
  output,
  hoveredLabel,
  composedText,
  customPhrases,
  tamilVoiceAvailable,
  speechRate,
  spokenBanner,
  scanState,
  webcamState,
  videoRef,
  isCalibrated,
  calibrationError,
  onSelectProfile,
  onCreateProfile,
  onChangeSourceKind,
  onOpenCalibration,
  onChangeDemoSubMode,
  onChangeSettings,
  onChangeText,
  onBackspace,
  onSpeak,
  onStopSpeech,
  onChangeSpeechRate,
  onSaveCustomPhrase,
  onRemoveCustomPhrase,
  onSetDemoGestures,
  onSetManualHead,
}) => {
  const [newProfileName, setNewProfileName] = useState('');

  return (
    <main className="control-surface mx-auto max-w-7xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">{t.demo.title}</h1>
          <p className="text-sm text-slate-400">{t.demo.subtitle}</p>
        </div>
        {scanState.active && (
          <span className="rounded-xl border border-violet-400 bg-violet-500/15 px-3 py-1.5 text-xs font-bold text-violet-200">
            Scan: {scanState.mode.toUpperCase()} ({scanState.rowIndex + 1}/{scanState.rowCount})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left/Center Column: Speak Studio + Edge Scroll + Demo Controls */}
        <div className="space-y-6 lg:col-span-8">
          <SpeakWorkspace
            t={t}
            language={language}
            composedText={composedText}
            customPhrases={customPhrases}
            tamilVoiceAvailable={tamilVoiceAvailable}
            speechRate={speechRate}
            spokenBanner={spokenBanner}
            onChangeText={onChangeText}
            onBackspace={onBackspace}
            onSpeak={onSpeak}
            onStopSpeech={onStopSpeech}
            onChangeSpeechRate={onChangeSpeechRate}
            onSaveCustomPhrase={onSaveCustomPhrase}
            onRemoveCustomPhrase={onRemoveCustomPhrase}
          />

          {/* Edge Scroll Test Area */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 className="text-lg font-bold text-white">{t.demo.scrollTitle}</h2>
            <p className="mb-3 text-sm text-slate-400">{t.demo.scrollDesc}</p>
            <div
              data-glide-scrollable="true"
              tabIndex={0}
              aria-label={t.demo.scrollTitle}
              className="h-56 overflow-y-auto rounded-xl border-2 border-slate-700 bg-slate-950 p-4 space-y-3"
            >
              {Array.from({ length: 12 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3"
                >
                  <span className="font-semibold text-slate-200">
                    Glide Feed Item #{idx + 1}
                  </span>
                  <span className="text-xs font-mono text-cyan-400">
                    Edge zone: top/bottom 58px
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Demo Mode Simulator Controls */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white">{t.demo.modeLabel}</h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'mouse', label: t.demo.modeMouse, icon: MousePointer2 },
                    { id: 'autopilot', label: t.demo.modeAutopilot, icon: Bot },
                    { id: 'manual', label: t.demo.modeManual, icon: Sliders },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    data-glide-target="true"
                    onClick={() => onChangeDemoSubMode(id)}
                    className={`flex min-h-[48px] items-center gap-2 rounded-xl border-2 px-4 py-2 text-sm font-semibold transition ${
                      demoSubMode === id
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {demoSubMode === 'manual' && (
              <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-300">
                  Head X
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    defaultValue={0.5}
                    onChange={(e) =>
                      onSetManualHead(
                        Number(e.target.value),
                        output?.rawY ?? 0.5
                      )
                    }
                    className="mt-1 w-full accent-cyan-400"
                  />
                </label>
                <label className="text-xs font-semibold text-slate-300">
                  Head Y
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    defaultValue={0.5}
                    onChange={(e) =>
                      onSetManualHead(
                        output?.rawX ?? 0.5,
                        Number(e.target.value)
                      )
                    }
                    className="mt-1 w-full accent-cyan-400"
                  />
                </label>
              </div>
            )}

            <p className="mb-3 text-xs text-slate-400">{t.demo.manualPadHint}</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onPointerDown={() => onSetDemoGestures({ blink: 0.95 })}
                onPointerUp={() => onSetDemoGestures({ blink: 0 })}
                onPointerLeave={() => onSetDemoGestures({ blink: 0 })}
                onKeyDown={(e) => e.key === 'Enter' && onSetDemoGestures({ blink: 0.95 })}
                onKeyUp={() => onSetDemoGestures({ blink: 0 })}
                className="min-h-[52px] rounded-xl border-2 border-violet-500/60 bg-violet-500/15 px-4 py-2 text-sm font-bold text-violet-100 active:bg-violet-500/35"
              >
                {t.demo.simBlink}
              </button>

              <button
                type="button"
                onPointerDown={() => onSetDemoGestures({ mouthOpen: 0.9 })}
                onPointerUp={() => onSetDemoGestures({ mouthOpen: 0 })}
                onPointerLeave={() => onSetDemoGestures({ mouthOpen: 0 })}
                onKeyDown={(e) => e.key === 'Enter' && onSetDemoGestures({ mouthOpen: 0.9 })}
                onKeyUp={() => onSetDemoGestures({ mouthOpen: 0 })}
                className="min-h-[52px] rounded-xl border-2 border-cyan-500/60 bg-cyan-500/15 px-4 py-2 text-sm font-bold text-cyan-100 active:bg-cyan-500/35"
              >
                {t.demo.simMouth}
              </button>

              <button
                type="button"
                onPointerDown={() => onSetDemoGestures({ browRaise: 0.9 })}
                onPointerUp={() => onSetDemoGestures({ browRaise: 0 })}
                onPointerLeave={() => onSetDemoGestures({ browRaise: 0 })}
                onKeyDown={(e) => e.key === 'Enter' && onSetDemoGestures({ browRaise: 0.9 })}
                onKeyUp={() => onSetDemoGestures({ browRaise: 0 })}
                className="min-h-[52px] rounded-xl border-2 border-amber-500/60 bg-amber-500/15 px-4 py-2 text-sm font-bold text-amber-100 active:bg-amber-500/35"
              >
                {t.demo.simBrow}
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Profiles, Tracking Source, Calibration, Sliders, Pipeline Telemetry */}
        <div className="space-y-6 lg:col-span-4">
          {/* Environment Profile Switcher */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-white">
              <Layers className="h-5 w-5 text-cyan-400" />
              <span>{t.profiles.title}</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {profiles.map((prof) => (
                <button
                  key={prof.id}
                  type="button"
                  data-glide-target="true"
                  onClick={() => onSelectProfile(prof.id)}
                  className={`min-h-[46px] rounded-xl border-2 px-4 py-1.5 text-sm font-bold transition ${
                    prof.id === activeProfileId
                      ? 'border-cyan-400 bg-cyan-500/20 text-white'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {prof.name}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = newProfileName.trim();
                if (!clean) return;
                onCreateProfile(clean);
                setNewProfileName('');
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder={t.profiles.addPlaceholder}
                className="min-h-[42px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-100 hover:border-cyan-400"
              >
                {t.profiles.addButton}
              </button>
            </form>
          </section>

          {/* Source & Calibration Panel */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 className="mb-3 text-lg font-bold text-white">{t.webcam.sourceTitle}</h2>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                data-glide-target="true"
                onClick={() => onChangeSourceKind('demo')}
                className={`flex min-h-[52px] items-center justify-between rounded-xl border-2 px-4 py-2 text-left text-sm font-bold transition ${
                  sourceKind === 'demo'
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-cyan-300" />
                  {t.webcam.useDemo}
                </span>
              </button>

              <button
                type="button"
                data-glide-target="true"
                onClick={() => onChangeSourceKind('webcam')}
                className={`flex min-h-[52px] items-center justify-between rounded-xl border-2 px-4 py-2 text-left text-sm font-bold transition ${
                  sourceKind === 'webcam'
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-cyan-300" />
                  {t.webcam.useWebcam}
                </span>
              </button>
            </div>

            {sourceKind === 'webcam' && (
              <div className="mt-4 space-y-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3">
                <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900">
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                  <span
                    className={`absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      webcamState.faceDetected
                        ? 'bg-emerald-500/90 text-slate-950'
                        : 'bg-slate-900/90 text-amber-300'
                    }`}
                  >
                    {webcamState.faceDetected ? t.webcam.faceDetected : t.webcam.noFace}
                  </span>
                </div>

                <p className="text-xs font-medium text-cyan-300">
                  {webcamState.status === 'initializing'
                    ? t.webcam.initializing
                    : webcamState.status === 'ready'
                      ? webcamState.workerMode === 'worker'
                        ? t.webcam.readyWorker
                        : t.webcam.readyMain
                      : ''}
                </p>

                {webcamState.status === 'error' && webcamState.errorMessage && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{webcamState.errorMessage}</span>
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.webcam.localOnlyBadge}</span>
                </div>
              </div>
            )}

            <div className="mt-4 border-t border-slate-800 pt-4">
              <button
                type="button"
                data-glide-target="true"
                onClick={onOpenCalibration}
                className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl border-2 border-violet-400 bg-violet-500/20 px-4 py-2.5 text-sm font-bold text-violet-100 transition hover:bg-violet-500/30"
              >
                <Crosshair className="h-5 w-5" />
                <span>{t.calibration.button}</span>
              </button>
              <p className="mt-2 text-center text-xs text-slate-400">
                {isCalibrated
                  ? `${t.calibration.statusCalibrated} (${((calibrationError ?? 0) * 100).toFixed(1)}%)`
                  : t.calibration.statusDefault}
              </p>
            </div>
          </section>

          <SettingsSliders t={t} settings={settings} onChange={onChangeSettings} />

          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 className="mb-3 text-lg font-bold text-white">{t.demo.pipelineTitle}</h2>
            <dl className="space-y-2 font-mono text-xs">
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <dt className="text-slate-400">1. Tracker</dt>
                <dd className="text-cyan-300">
                  {output ? `${output.source} (${output.rawX.toFixed(2)}, ${output.rawY.toFixed(2)})` : '—'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <dt className="text-slate-400">2. One-Euro Filter</dt>
                <dd className="text-cyan-300">
                  {output ? `(${output.filteredX.toFixed(3)}, ${output.filteredY.toFixed(3)})` : '—'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <dt className="text-slate-400">3. Calibrate + Speed</dt>
                <dd className="text-cyan-300">
                  {output ? `(${Math.round(output.screenX)}px, ${Math.round(output.screenY)}px)` : '—'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <dt className="text-slate-400">4. Dwell / Blink</dt>
                <dd className="text-violet-300">
                  {output
                    ? `${Math.round(output.dwellProgress * 100)}% / ${Math.round(output.blinkProgress * 100)}%`
                    : '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">5. DOM Target</dt>
                <dd className="max-w-[160px] truncate text-emerald-300">
                  {hoveredLabel ?? 'none'}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
};
