import type { FaceLandmarkerResult, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { describe, expect, it } from 'vitest';
import { extractTrackingFrameFromLandmarks } from '../landmarkExtractor';

function createBaseLandmarks(): NormalizedLandmark[] {
  const arr: NormalizedLandmark[] = Array.from({ length: 478 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 1,
  }));
  // Nose tip (1) and nose bridge (168)
  arr[1] = { x: 0.3, y: 0.4, z: 0, visibility: 1 };
  arr[168] = { x: 0.3, y: 0.4, z: 0, visibility: 1 };
  // Eye corners for inter-ocular distance = 0.2
  arr[33] = { x: 0.4, y: 0.35, z: 0, visibility: 1 };
  arr[263] = { x: 0.6, y: 0.35, z: 0, visibility: 1 };
  // Left eye open
  arr[133] = { x: 0.46, y: 0.35, z: 0, visibility: 1 };
  arr[159] = { x: 0.43, y: 0.335, z: 0, visibility: 1 };
  arr[145] = { x: 0.43, y: 0.365, z: 0, visibility: 1 };
  // Right eye open
  arr[362] = { x: 0.54, y: 0.35, z: 0, visibility: 1 };
  arr[386] = { x: 0.57, y: 0.335, z: 0, visibility: 1 };
  arr[374] = { x: 0.57, y: 0.365, z: 0, visibility: 1 };
  // Lips closed
  arr[13] = { x: 0.5, y: 0.6, z: 0, visibility: 1 };
  arr[14] = { x: 0.5, y: 0.61, z: 0, visibility: 1 };
  // Brow neutral
  arr[105] = { x: 0.43, y: 0.295, z: 0, visibility: 1 };
  return arr;
}

describe('extractTrackingFrameFromLandmarks', () => {
  it('returns confidence 0 when no face landmarks are present', () => {
    const emptyResult: FaceLandmarkerResult = {
      faceLandmarks: [],
      faceBlendshapes: [],
      facialTransformationMatrixes: [],
    };
    const frame = extractTrackingFrameFromLandmarks(emptyResult, 123);
    expect(frame.confidence).toBe(0);
    expect(frame.source).toBe('webcam');
  });

  it('mirrors headX and extracts blendshapes accurately', () => {
    const lm = createBaseLandmarks();
    const result: FaceLandmarkerResult = {
      faceLandmarks: [lm],
      faceBlendshapes: [
        {
          headIndex: 0,
          headName: 'face',
          categories: [
            { index: 0, score: 0.85, categoryName: 'eyeBlinkLeft', displayName: '' },
            { index: 1, score: 0.88, categoryName: 'eyeBlinkRight', displayName: '' },
            { index: 2, score: 0.72, categoryName: 'jawOpen', displayName: '' },
            { index: 3, score: 0.64, categoryName: 'browInnerUp', displayName: '' },
          ],
        },
      ],
      facialTransformationMatrixes: [],
    };

    const frame = extractTrackingFrameFromLandmarks(result, 500);
    expect(frame.confidence).toBe(1);
    expect(frame.headX).toBeCloseTo(0.7, 5); // mirrored 1 - 0.3
    expect(frame.headY).toBeCloseTo(0.4, 5);
    expect(frame.leftEyeBlink).toBeCloseTo(0.85, 5);
    expect(frame.rightEyeBlink).toBeCloseTo(0.88, 5);
    expect(frame.mouthOpen).toBeCloseTo(0.72, 5);
    expect(frame.browRaise).toBeCloseTo(0.64, 5);
  });

  it('falls back to geometric landmark ratios when blendshapes are absent', () => {
    const lm = createBaseLandmarks();
    // Close left eye, open mouth, raise brow
    lm[159] = { x: 0.43, y: 0.349, z: 0, visibility: 1 };
    lm[145] = { x: 0.43, y: 0.351, z: 0, visibility: 1 };
    lm[13] = { x: 0.5, y: 0.57, z: 0, visibility: 1 };
    lm[14] = { x: 0.5, y: 0.66, z: 0, visibility: 1 };
    lm[105] = { x: 0.43, y: 0.25, z: 0, visibility: 1 };

    const result: FaceLandmarkerResult = {
      faceLandmarks: [lm],
      faceBlendshapes: [],
      facialTransformationMatrixes: [],
    };

    const frame = extractTrackingFrameFromLandmarks(result, 800);
    expect(frame.leftEyeBlink).toBeGreaterThan(0.8);
    expect(frame.mouthOpen).toBeGreaterThan(0.8);
    expect(frame.browRaise).toBeGreaterThan(0.8);
  });
});
