import { describe, expect, it } from 'vitest';
import { OneEuroFilter2D } from '../OneEuroFilter';
import {
  IDENTITY_AFFINE,
  applyAffine,
  computeCalibrationError,
  mapToViewport,
  solveAffineCalibration,
} from '../calibration';
import { GestureDetector } from '../gestureDetector';
import { GlidePipeline } from '../GlidePipeline';
import { DemoTrackerSource } from '../demoSource';
import { CalibrationSample, DEFAULT_SETTINGS, RawTrackingFrame } from '../../types/glide';

function makeFrame(overrides: Partial<RawTrackingFrame> = {}): RawTrackingFrame {
  return {
    timestamp: 0,
    source: 'webcam',
    headX: 0.5,
    headY: 0.5,
    leftEyeBlink: 0,
    rightEyeBlink: 0,
    mouthOpen: 0,
    browRaise: 0,
    confidence: 1,
    ...overrides,
  };
}

describe('OneEuroFilter2D', () => {
  it('reduces high-frequency jitter while remaining bounded', () => {
    const filter = new OneEuroFilter2D();
    filter.updateFromSmoothing(0.8);

    const rawValues = [0.5, 0.52, 0.48, 0.52, 0.48, 0.51, 0.49];
    const outputs = rawValues.map((v, idx) => filter.filter(v, 0.5, idx * 16).x);

    const maxDeviationFromCenter = Math.max(
      ...outputs.slice(1).map((x) => Math.abs(x - 0.5))
    );
    expect(maxDeviationFromCenter).toBeLessThan(0.02);
  });

  it('tracks large intentional movement across frames', () => {
    const filter = new OneEuroFilter2D();
    filter.updateFromSmoothing(0.2);

    filter.filter(0.2, 0.2, 0);
    let last = { x: 0.2, y: 0.2 };
    for (let i = 1; i <= 15; i++) {
      last = filter.filter(0.8, 0.8, i * 16);
    }
    expect(last.x).toBeGreaterThan(0.65);
    expect(last.y).toBeGreaterThan(0.65);
  });
});

describe('Calibration and Viewport Mapping', () => {
  it('maps centered coordinates cleanly with pointerSpeed', () => {
    const mapped = mapToViewport(0.6, 0.4, IDENTITY_AFFINE, 2.0, 1000, 800);
    expect(mapped.calibratedX).toBeCloseTo(0.7, 5);
    expect(mapped.calibratedY).toBeCloseTo(0.3, 5);
    expect(mapped.screenX).toBeCloseTo(700, 3);
    expect(mapped.screenY).toBeCloseTo(240, 3);
  });

  it('solves 9-point affine calibration accurately', () => {
    const trueMatrix = { a: 1.15, b: 0.05, tx: -0.06, c: -0.04, d: 1.2, ty: -0.05 };
    const grid = [0.2, 0.5, 0.8];
    const samples: CalibrationSample[] = [];

    for (const gx of grid) {
      for (const gy of grid) {
        // Invert approximately or forward-map raw -> target
        const target = applyAffine(gx, gy, trueMatrix);
        samples.push({
          rawX: gx,
          rawY: gy,
          targetX: target.x,
          targetY: target.y,
        });
      }
    }

    const solved = solveAffineCalibration(samples);
    const err = computeCalibrationError(samples, solved);
    expect(err).toBeLessThan(0.001);
    expect(solved.a).toBeCloseTo(trueMatrix.a, 2);
    expect(solved.d).toBeCloseTo(trueMatrix.d, 2);
  });
});

describe('GestureDetector', () => {
  it('triggers dwell_click after dwellTimeMs on the same target', () => {
    const detector = new GestureDetector();
    const settings = { ...DEFAULT_SETTINGS, dwellTimeMs: 600 };

    const r1 = detector.update(makeFrame({ timestamp: 100 }), 400, 300, 'btn-1', settings);
    expect(r1.events).toHaveLength(0);
    expect(r1.dwellProgress).toBe(0);

    const r2 = detector.update(makeFrame({ timestamp: 400 }), 405, 302, 'btn-1', settings);
    expect(r2.dwellProgress).toBeCloseTo(0.5, 2);
    expect(r2.events).toHaveLength(0);

    const r3 = detector.update(makeFrame({ timestamp: 720 }), 405, 302, 'btn-1', settings);
    expect(r3.events.map((e) => e.type)).toEqual(['dwell_click']);
    expect(r3.events[0].targetId).toBe('btn-1');
  });

  it('triggers long blink click, mouth_speak, and brow_delete with hysteresis', () => {
    const detector = new GestureDetector();
    const settings = { ...DEFAULT_SETTINGS, longBlinkMs: 300 };

    // Start blink
    detector.update(
      makeFrame({ timestamp: 100, leftEyeBlink: 0.9, rightEyeBlink: 0.9 }),
      500,
      500,
      'btn-2',
      settings
    );
    const blinkRes = detector.update(
      makeFrame({ timestamp: 420, leftEyeBlink: 0.9, rightEyeBlink: 0.9 }),
      500,
      500,
      'btn-2',
      settings
    );
    expect(blinkRes.events.map((e) => e.type)).toContain('blink_click');

    // Holding blink closed should NOT re-fire until eyes open
    const heldRes = detector.update(
      makeFrame({ timestamp: 900, leftEyeBlink: 0.95, rightEyeBlink: 0.95 }),
      500,
      500,
      'btn-2',
      settings
    );
    expect(heldRes.events).toHaveLength(0);

    // Open mouth -> speak
    detector.update(makeFrame({ timestamp: 1000, mouthOpen: 0.85 }), 500, 500, null, settings);
    const mouthRes = detector.update(
      makeFrame({ timestamp: 1220, mouthOpen: 0.85 }),
      500,
      500,
      null,
      settings
    );
    expect(mouthRes.events.map((e) => e.type)).toContain('mouth_speak');

    // Raised brows -> delete
    detector.update(makeFrame({ timestamp: 1300, browRaise: 0.8 }), 500, 500, null, settings);
    const browRes = detector.update(
      makeFrame({ timestamp: 1520, browRaise: 0.8 }),
      500,
      500,
      null,
      settings
    );
    expect(browRes.events.map((e) => e.type)).toContain('brow_delete');
  });
});

describe('Unified Pipeline (Camera & Demo Mode equivalence)', () => {
  it('processes DemoTrackerSource and webcam frames identically through GlidePipeline', () => {
    const demoPipeline = new GlidePipeline({ ...DEFAULT_SETTINGS, dwellTimeMs: 500 });
    const camPipeline = new GlidePipeline({ ...DEFAULT_SETTINGS, dwellTimeMs: 500 });

    const demoSource = new DemoTrackerSource();
    demoSource.setSubMode('manual');
    demoSource.setManualHead(0.65, 0.4);

    const ctx = { viewportWidth: 1280, viewportHeight: 720, hoveredTargetId: 'phrase-1' };

    for (let t = 0; t <= 600; t += 100) {
      if (t === 300) demoSource.setGestures({ mouthOpen: 0.9 });
      if (t === 600) demoSource.setGestures({ mouthOpen: 0 });

      const demoFrame = demoSource.nextFrame(t);
      const webcamFrame: RawTrackingFrame = { ...demoFrame, source: 'webcam' };

      const demoOut = demoPipeline.processFrame(demoFrame, ctx);
      const camOut = camPipeline.processFrame(webcamFrame, ctx);

      expect(demoOut.screenX).toBeCloseTo(camOut.screenX, 6);
      expect(demoOut.screenY).toBeCloseTo(camOut.screenY, 6);
      expect(demoOut.dwellProgress).toBeCloseTo(camOut.dwellProgress, 6);
      expect(demoOut.events.map((e) => e.type)).toEqual(camOut.events.map((e) => e.type));
    }
  });
});
