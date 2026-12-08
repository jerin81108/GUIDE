import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { extractTrackingFrameFromLandmarks } from '../pipeline/landmarkExtractor';

export type WorkerInboundMessage =
  | {
      type: 'init';
      wasmBasePath: string;
      modelAssetPath: string;
    }
  | {
      type: 'frame';
      bitmap: ImageBitmap;
      timestamp: number;
    }
  | {
      type: 'dispose';
    };

export type WorkerOutboundMessage =
  | { type: 'ready' }
  | { type: 'error'; message: string }
  | { type: 'tracking'; frame: ReturnType<typeof extractTrackingFrameFromLandmarks> };

let landmarker: FaceLandmarker | null = null;
let lastVideoTime = -1;

self.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;

  if (msg.type === 'init') {
    try {
      const vision = await FilesetResolver.forVisionTasks(msg.wasmBasePath);
      landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: msg.modelAssetPath,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      self.postMessage({ type: 'ready' } satisfies WorkerOutboundMessage);
    } catch (gpuErr) {
      // Retry with CPU delegate inside worker if WebGL/GPU delegate is unavailable
      try {
        const vision = await FilesetResolver.forVisionTasks(msg.wasmBasePath);
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: msg.modelAssetPath,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
          outputFaceBlendshapes: true,
        });
        self.postMessage({ type: 'ready' } satisfies WorkerOutboundMessage);
      } catch (err) {
        self.postMessage({
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : gpuErr instanceof Error
                ? gpuErr.message
                : 'Failed to initialize FaceLandmarker in worker',
        } satisfies WorkerOutboundMessage);
      }
    }
    return;
  }

  if (msg.type === 'frame') {
    const { bitmap, timestamp } = msg;
    try {
      if (!landmarker || timestamp <= lastVideoTime) {
        return;
      }
      lastVideoTime = timestamp;
      const result = landmarker.detectForVideo(bitmap, timestamp);
      const frame = extractTrackingFrameFromLandmarks(result, timestamp);
      self.postMessage({ type: 'tracking', frame } satisfies WorkerOutboundMessage);
    } catch (err) {
      self.postMessage({
        type: 'error',
        message: err instanceof Error ? err.message : 'Worker tracking error',
      } satisfies WorkerOutboundMessage);
    } finally {
      bitmap.close();
    }
    return;
  }

  if (msg.type === 'dispose') {
    landmarker?.close();
    landmarker = null;
  }
};
