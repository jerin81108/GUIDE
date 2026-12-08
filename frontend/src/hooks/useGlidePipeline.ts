import { useCallback, useEffect, useRef, useState } from 'react';
import { GlidePipeline } from '../pipeline/GlidePipeline';
import { DemoTrackerSource } from '../pipeline/demoSource';
import {
  AffineMatrix,
  DemoSubMode,
  GestureEvent,
  GlideSettings,
  PipelineOutput,
  RawTrackingFrame,
  TrackingSourceKind,
} from '../types/glide';
import { IDENTITY_AFFINE } from '../pipeline/calibration';

interface UseGlidePipelineOptions {
  active: boolean;
  paused: boolean;
  sourceKind: TrackingSourceKind;
  demoSubMode: DemoSubMode;
  settings: GlideSettings;
  calibration?: AffineMatrix;
  onGestureEvent?: (event: GestureEvent, targetLabel: string | null) => void;
}

function findClickableTarget(x: number, y: number): HTMLElement | null {
  if (typeof document.elementsFromPoint !== 'function') return null;
  const stack = document.elementsFromPoint(x, y);
  for (const el of stack) {
    if (!(el instanceof HTMLElement)) continue;
    if (el.closest('[data-glide-ignore="true"]')) continue;
    const target = el.closest<HTMLElement>(
      '[data-glide-target], button, a, [role="button"], input[type="range"], input[type="checkbox"]'
    );
    if (target && !(target as HTMLButtonElement).disabled) {
      return target;
    }
  }
  return null;
}

function getTargetId(el: HTMLElement | null): string | null {
  if (!el) return null;
  if (!el.dataset.glideInternalId) {
    el.dataset.glideInternalId = `glide-t-${Math.random().toString(36).slice(2, 9)}`;
  }
  return el.dataset.glideInternalId;
}

export function useGlidePipeline({
  active,
  paused,
  sourceKind,
  demoSubMode,
  settings,
  calibration = IDENTITY_AFFINE,
  onGestureEvent,
}: UseGlidePipelineOptions) {
  const pipelineRef = useRef<GlidePipeline>(new GlidePipeline(settings, calibration));
  const demoSourceRef = useRef<DemoTrackerSource>(new DemoTrackerSource());
  const lastHoveredElRef = useRef<HTMLElement | null>(null);
  const onGestureRef = useRef(onGestureEvent);
  onGestureRef.current = onGestureEvent;

  const [output, setOutput] = useState<PipelineOutput | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  useEffect(() => {
    pipelineRef.current.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    pipelineRef.current.setCalibration(calibration);
  }, [calibration]);

  useEffect(() => {
    demoSourceRef.current.setSubMode(demoSubMode);
  }, [demoSubMode]);

  const clearHoveredHighlight = useCallback(() => {
    if (lastHoveredElRef.current) {
      lastHoveredElRef.current.removeAttribute('data-glide-hovered');
      lastHoveredElRef.current = null;
    }
    setHoveredLabel(null);
  }, []);

  const handleEdgeScroll = useCallback(
    (screenX: number, screenY: number) => {
      if (!settings.edgeScrollEnabled || paused) return;
      const edgePx = 58;
      const vh = window.innerHeight;

      // Prefer scrollable container directly beneath cursor
      const stack =
        typeof document.elementsFromPoint === 'function'
          ? document.elementsFromPoint(screenX, screenY)
          : [];
      const scrollContainer = stack.find(
        (el): el is HTMLElement =>
          el instanceof HTMLElement && el.dataset.glideScrollable === 'true'
      );

      if (scrollContainer) {
        const rect = scrollContainer.getBoundingClientRect();
        if (screenY < rect.top + edgePx && screenY >= rect.top - 10) {
          const factor = 1 - Math.max(0, screenY - rect.top) / edgePx;
          scrollContainer.scrollTop -= Math.max(2, factor * 10);
          return;
        }
        if (screenY > rect.bottom - edgePx && screenY <= rect.bottom + 10) {
          const factor = 1 - Math.max(0, rect.bottom - screenY) / edgePx;
          scrollContainer.scrollTop += Math.max(2, factor * 10);
          return;
        }
      }

      if (screenY < edgePx) {
        const factor = 1 - screenY / edgePx;
        window.scrollBy({ top: -Math.max(2, factor * 9), behavior: 'auto' });
      } else if (screenY > vh - edgePx) {
        const factor = 1 - (vh - screenY) / edgePx;
        window.scrollBy({ top: Math.max(2, factor * 9), behavior: 'auto' });
      }
    },
    [settings.edgeScrollEnabled, paused]
  );

  const pushFrame = useCallback(
    (frame: RawTrackingFrame) => {
      if (!active) return;

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;

      // Predict approximate target from last output or center for hover evaluation
      const prev = pipelineRef.current.getLastOutput();
      const probeX = prev ? prev.screenX : frame.headX * vw;
      const probeY = prev ? prev.screenY : frame.headY * vh;

      const targetEl = paused ? null : findClickableTarget(probeX, probeY);
      const targetId = getTargetId(targetEl);

      if (lastHoveredElRef.current && lastHoveredElRef.current !== targetEl) {
        lastHoveredElRef.current.removeAttribute('data-glide-hovered');
      }
      if (targetEl && !paused) {
        targetEl.setAttribute('data-glide-hovered', 'true');
        lastHoveredElRef.current = targetEl;
        setHoveredLabel(
          targetEl.getAttribute('aria-label') || targetEl.textContent?.trim() || null
        );
      } else {
        lastHoveredElRef.current = null;
        setHoveredLabel(null);
      }

      const result = pipelineRef.current.processFrame(frame, {
        viewportWidth: vw,
        viewportHeight: vh,
        hoveredTargetId: targetId,
        paused,
      });

      setOutput(result);
      handleEdgeScroll(result.screenX, result.screenY);

      for (const evt of result.events) {
        if ((evt.type === 'dwell_click' || evt.type === 'blink_click') && targetEl && !paused) {
          targetEl.click();
        }
        const label =
          targetEl?.getAttribute('aria-label') || targetEl?.textContent?.trim() || null;
        onGestureRef.current?.(evt, label);
      }
    },
    [active, paused, handleEdgeScroll]
  );

  // Mouse-proxy listener for Demo Mode 'mouse' sub-mode
  useEffect(() => {
    if (!active || sourceKind !== 'demo' || demoSubMode !== 'mouse') return;

    const onPointerMove = (e: PointerEvent) => {
      demoSourceRef.current.updatePointerFromClient(
        e.clientX,
        e.clientY,
        window.innerWidth || 1280,
        window.innerHeight || 720
      );
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [active, sourceKind, demoSubMode]);

  // Animation loop driving Demo Mode frames through the unified pipeline
  useEffect(() => {
    if (!active || sourceKind !== 'demo') {
      clearHoveredHighlight();
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      const frame = demoSourceRef.current.nextFrame(now);
      pushFrame(frame);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      clearHoveredHighlight();
    };
  }, [active, sourceKind, pushFrame, clearHoveredHighlight]);

  const setDemoGestures = useCallback(
    (partial: { blink?: number; mouthOpen?: number; browRaise?: number }) => {
      demoSourceRef.current.setGestures(partial);
    },
    []
  );

  const setDemoManualHead = useCallback((normX: number, normY: number) => {
    demoSourceRef.current.setManualHead(normX, normY);
  }, []);

  return {
    output,
    hoveredLabel,
    pushFrame,
    setDemoGestures,
    setDemoManualHead,
    pipeline: pipelineRef.current,
  };
}
