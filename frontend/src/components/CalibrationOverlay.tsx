import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Crosshair, RotateCcw, X } from 'lucide-react';
import { TranslationKeys } from '../i18n/en';
import {
  computeCalibrationError,
  IDENTITY_AFFINE,
  solveAffineCalibration,
} from '../pipeline/calibration';
import { AffineMatrix, CalibrationSample, PipelineOutput } from '../types/glide';

export const CALIBRATION_TARGETS: Array<{ x: number; y: number }> = [
  { x: 0.15, y: 0.15 },
  { x: 0.5, y: 0.15 },
  { x: 0.85, y: 0.15 },
  { x: 0.15, y: 0.5 },
  { x: 0.5, y: 0.5 },
  { x: 0.85, y: 0.5 },
  { x: 0.15, y: 0.85 },
  { x: 0.5, y: 0.85 },
  { x: 0.85, y: 0.85 },
];

interface CalibrationOverlayProps {
  t: TranslationKeys;
  open: boolean;
  output: PipelineOutput | null;
  onComplete: (matrix: AffineMatrix, meanError: number) => void;
  onReset: () => void;
  onClose: () => void;
}

const SETTLE_MS = 550;
const SAMPLES_PER_POINT = 12;

export const CalibrationOverlay: React.FC<CalibrationOverlayProps> = ({
  t,
  open,
  output,
  onComplete,
  onReset,
  onClose,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<'settling' | 'sampling' | 'done'>('settling');
  const [sampleProgress, setSampleProgress] = useState(0);
  const [summaryError, setSummaryError] = useState<number | null>(null);

  const collectedSamplesRef = useRef<CalibrationSample[]>([]);
  const pointBufferRef = useRef<Array<{ x: number; y: number }>>([]);
  const latestOutputRef = useRef<PipelineOutput | null>(output);
  latestOutputRef.current = output;

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    setPhase('settling');
    setSampleProgress(0);
    setSummaryError(null);
    collectedSamplesRef.current = [];
    pointBufferRef.current = [];
  }, [open]);

  const finalizePoint = useCallback(
    (idx: number, rawPoints: Array<{ x: number; y: number }>) => {
      const target = CALIBRATION_TARGETS[idx];
      const count = Math.max(1, rawPoints.length);
      const avgX =
        rawPoints.length > 0
          ? rawPoints.reduce((acc, p) => acc + p.x, 0) / count
          : latestOutputRef.current?.rawX ?? target.x;
      const avgY =
        rawPoints.length > 0
          ? rawPoints.reduce((acc, p) => acc + p.y, 0) / count
          : latestOutputRef.current?.rawY ?? target.y;

      collectedSamplesRef.current.push({
        rawX: avgX,
        rawY: avgY,
        targetX: target.x,
        targetY: target.y,
      });
      pointBufferRef.current = [];

      if (idx + 1 >= CALIBRATION_TARGETS.length) {
        const matrix = solveAffineCalibration(collectedSamplesRef.current);
        const err = computeCalibrationError(collectedSamplesRef.current, matrix);
        setSummaryError(err);
        setPhase('done');
        onComplete(matrix, err);
      } else {
        setStepIndex(idx + 1);
        setPhase('settling');
        setSampleProgress(0);
      }
    },
    [onComplete]
  );

  // Automatic settle -> sample timer per target point
  useEffect(() => {
    if (!open || phase === 'done') return;

    if (phase === 'settling') {
      const timer = window.setTimeout(() => {
        pointBufferRef.current = [];
        setPhase('sampling');
      }, SETTLE_MS);
      return () => window.clearTimeout(timer);
    }

    const interval = window.setInterval(() => {
      const cur = latestOutputRef.current;
      if (cur && cur.confidence > 0) {
        pointBufferRef.current.push({ x: cur.rawX, y: cur.rawY });
      }
      const progress = Math.min(1, pointBufferRef.current.length / SAMPLES_PER_POINT);
      setSampleProgress(progress);

      if (pointBufferRef.current.length >= SAMPLES_PER_POINT) {
        window.clearInterval(interval);
        finalizePoint(stepIndex, pointBufferRef.current);
      }
    }, 55);

    return () => window.clearInterval(interval);
  }, [open, phase, stepIndex, finalizePoint]);

  // Escape closes overlay
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const target = CALIBRATION_TARGETS[stepIndex] ?? CALIBRATION_TARGETS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.calibration.title}
      className="fixed inset-0 z-[9500] flex flex-col justify-between bg-[#050914]/95 p-6 backdrop-blur-md"
    >
      {/* Top guidance bar */}
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/90 px-5 py-4">
        <div>
          <h2 className="text-lg font-bold text-white">{t.calibration.title}</h2>
          <p className="text-sm text-slate-300">
            {phase === 'done'
              ? `${t.calibration.completed} (${((summaryError ?? 0) * 100).toFixed(1)}%)`
              : `${t.calibration.instruction} (${stepIndex + 1} / ${CALIBRATION_TARGETS.length})`}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {phase !== 'done' && (
            <button
              type="button"
              onClick={() => finalizePoint(stepIndex, pointBufferRef.current)}
              className="flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-cyan-400 bg-cyan-500/20 px-4 py-2 text-sm font-bold text-cyan-100 hover:bg-cyan-500/30"
            >
              <Crosshair className="h-4 w-4" />
              <span>{t.calibration.captureNow}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onReset();
              onClose();
            }}
            className="flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-slate-500"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t.calibration.reset}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-950 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-rose-400"
          >
            <X className="h-4 w-4" />
            <span>{t.calibration.close}</span>
          </button>
        </div>
      </div>

      {/* Calibration Target Canvas */}
      <div className="relative flex-1">
        {phase !== 'done' ? (
          <div
            style={{
              left: `${target.x * 100}%`,
              top: `${target.y * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute flex flex-col items-center"
          >
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-cyan-400 bg-cyan-500/20 shadow-[0_0_32px_rgba(34,211,238,0.45)]">
              <div
                className="absolute inset-1 rounded-full border-4 border-violet-400 transition-transform"
                style={{
                  transform: `scale(${0.45 + sampleProgress * 0.55})`,
                  opacity: phase === 'sampling' ? 1 : 0.35,
                }}
              />
              <span className="h-5 w-5 rounded-full bg-white shadow" />
            </div>
            <span className="mt-2 rounded-full bg-slate-900/90 px-3 py-1 text-xs font-bold text-cyan-200">
              {phase === 'settling'
                ? t.calibration.lookAtTarget
                : `${Math.round(sampleProgress * 100)}%`}
            </span>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <CheckCircle2 className="mb-3 h-16 w-16 text-emerald-400" />
            <h3 className="text-2xl font-bold text-white">{t.calibration.completed}</h3>
            <p className="mt-2 text-slate-300">
              {t.calibration.meanError}:{' '}
              <span className="font-mono font-bold text-cyan-300">
                {((summaryError ?? 0) * 100).toFixed(2)}%
              </span>
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 min-h-[54px] rounded-2xl bg-cyan-400 px-8 py-3 text-base font-bold text-slate-950 hover:bg-cyan-300"
            >
              {t.calibration.doneButton}
            </button>
          </div>
        )}
      </div>

      {/* Bottom privacy reminder */}
      <p className="text-center text-xs text-slate-400">
        {t.home.privacyNote} · {IDENTITY_AFFINE ? '9-Point Affine Solver' : ''}
      </p>
    </div>
  );
};
