import type { FaceLandmarkerResult, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { RawTrackingFrame } from '../types/glide';
import { clamp01 } from './calibration';

function getBlendshapeScore(result: FaceLandmarkerResult, name: string): number | null {
  const categories = result.faceBlendshapes?.[0]?.categories;
  if (!categories) return null;
  const match = categories.find((c) => c.categoryName === name);
  return match ? clamp01(match.score) : null;
}

function dist(a: NormalizedLandmark | undefined, b: NormalizedLandmark | undefined): number {
  if (!a || !b) return 0;
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Computes Eye Aspect Ratio (EAR) closure score in [0, 1] from MediaPipe landmarks
 * when blendshapes are unavailable.
 */
function geometricBlink(
  lm: NormalizedLandmark[],
  topIdx: number,
  bottomIdx: number,
  outerIdx: number,
  innerIdx: number
): number {
  const h = dist(lm[outerIdx], lm[innerIdx]);
  if (h < 1e-4) return 0;
  const v = dist(lm[topIdx], lm[bottomIdx]);
  const ratio = v / h;
  // Open eye ~0.28+, closed ~0.08
  return clamp01((0.24 - ratio) / 0.16);
}

/**
 * Converts MediaPipe FaceLandmarkerResult into Glide's normalized RawTrackingFrame.
 * Runs strictly on-device; never serializes or transmits raw landmarks externally.
 */
export function extractTrackingFrameFromLandmarks(
  result: FaceLandmarkerResult,
  timestampMs: number
): RawTrackingFrame {
  const lm = result.faceLandmarks?.[0];
  if (!lm || lm.length < 400) {
    return {
      timestamp: timestampMs,
      source: 'webcam',
      headX: 0.5,
      headY: 0.5,
      leftEyeBlink: 0,
      rightEyeBlink: 0,
      mouthOpen: 0,
      browRaise: 0,
      confidence: 0,
    };
  }

  // Average nose tip (1) and nose bridge (168) for steady head-pointer tracking.
  // Mirror X (1 - x) so moving head right moves cursor right naturally.
  const noseTip = lm[1];
  const noseBridge = lm[168] ?? noseTip;
  const rawHeadX = 1 - (noseTip.x * 0.65 + noseBridge.x * 0.35);
  const rawHeadY = noseTip.y * 0.65 + noseBridge.y * 0.35;

  const leftEyeBlink =
    getBlendshapeScore(result, 'eyeBlinkLeft') ??
    geometricBlink(lm, 159, 145, 33, 133);
  const rightEyeBlink =
    getBlendshapeScore(result, 'eyeBlinkRight') ??
    geometricBlink(lm, 386, 374, 362, 263);

  const jawOpen = getBlendshapeScore(result, 'jawOpen');
  let mouthOpen = jawOpen ?? 0;
  if (jawOpen === null) {
    const interOcular = Math.max(1e-4, dist(lm[33], lm[263]));
    const lipGap = dist(lm[13], lm[14]) / interOcular;
    mouthOpen = clamp01((lipGap - 0.12) / 0.32);
  }

  const browInner = getBlendshapeScore(result, 'browInnerUp');
  const browLeft = getBlendshapeScore(result, 'browOuterUpLeft');
  const browRight = getBlendshapeScore(result, 'browOuterUpRight');
  let browRaise = 0;
  if (browInner !== null || browLeft !== null || browRight !== null) {
    browRaise = clamp01(
      Math.max(browInner ?? 0, ((browLeft ?? 0) + (browRight ?? 0)) / 2)
    );
  } else {
    const interOcular = Math.max(1e-4, dist(lm[33], lm[263]));
    const browLift = dist(lm[105], lm[159]) / interOcular;
    browRaise = clamp01((browLift - 0.24) / 0.14);
  }

  return {
    timestamp: timestampMs,
    source: 'webcam',
    headX: clamp01(rawHeadX),
    headY: clamp01(rawHeadY),
    leftEyeBlink,
    rightEyeBlink,
    mouthOpen,
    browRaise,
    confidence: 1,
  };
}
