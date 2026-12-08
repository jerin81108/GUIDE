import { useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { extractTrackingFrameFromLandmarks } from '../pipeline/landmarkExtractor';
import { RawTrackingFrame } from '../types/glide';
import type { WorkerOutboundMessage } from '../workers/faceTracker.worker';

export type WebcamStatus = 'idle' | 'initializing' | 'ready' | 'error';

export interface WebcamTrackerState {
  status: WebcamStatus;
  errorMessage: string | null;
  workerMode: 'worker' | 'main-thread';
  faceDetected: boolean;
}

interface UseWebcamTrackerOptions {
  enabled: boolean;
  onFrame: (frame: RawTrackingFrame) => void;
}

const DEFAULT_WASM_BASE = '/mediapipe/wasm';
const DEFAULT_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

export function useWebcamTracker({ enabled, onFrame }: UseWebcamTrackerOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  const [state, setState] = useState<WebcamTrackerState>({
    status: 'idle',
    errorMessage: null,
    workerMode: 'worker',
    faceDetected: false,
  });

  useEffect(() => {
    if (!enabled) {
      setState({
        status: 'idle',
        errorMessage: null,
        workerMode: 'worker',
        faceDetected: false,
      });
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let worker: Worker | null = null;
    let mainLandmarker: FaceLandmarker | null = null;
    let rafId = 0;
    let workerBusy = false;
    let lastTimestamp = -1;

    const startMainThreadFallback = async (video: HTMLVideoElement) => {
      if (cancelled) return;
      setState((prev) => ({
        ...prev,
        status: 'initializing',
        workerMode: 'main-thread',
      }));
      const vision = await FilesetResolver.forVisionTasks(DEFAULT_WASM_BASE);
      const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: DEFAULT_MODEL_URL },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
      });
      if (cancelled) {
        landmarker.close();
        return;
      }
      mainLandmarker = landmarker;
      setState({
        status: 'ready',
        errorMessage: null,
        workerMode: 'main-thread',
        faceDetected: false,
      });

      const loop = (now: number) => {
        if (cancelled) return;
        if (video.readyState >= 2 && now > lastTimestamp) {
          lastTimestamp = now;
          const result = landmarker.detectForVideo(video, now);
          const frame = extractTrackingFrameFromLandmarks(result, now);
          setState((prev) =>
            prev.faceDetected === (frame.confidence > 0)
              ? prev
              : { ...prev, faceDetected: frame.confidence > 0 }
          );
          onFrameRef.current(frame);
        }
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    };

    const start = async () => {
      setState({
        status: 'initializing',
        errorMessage: null,
        workerMode: 'worker',
        faceDetected: false,
      });

      if (!navigator.mediaDevices?.getUserMedia) {
        setState({
          status: 'error',
          errorMessage: 'Camera API (getUserMedia) is unavailable in this browser.',
          workerMode: 'main-thread',
          faceDetected: false,
        });
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Camera permission denied or no webcam found.';
        setState({
          status: 'error',
          errorMessage: msg,
          workerMode: 'worker',
          faceDetected: false,
        });
        return;
      }

      const video = videoRef.current;
      if (!video || cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      video.srcObject = stream;
      await video.play().catch(() => undefined);

      const canUseWorker =
        typeof Worker !== 'undefined' && typeof createImageBitmap === 'function';

      if (!canUseWorker) {
        await startMainThreadFallback(video);
        return;
      }

      try {
        worker = new Worker(new URL('../workers/faceTracker.worker.ts', import.meta.url), {
          type: 'module',
        });

        worker.onmessage = async (event: MessageEvent<WorkerOutboundMessage>) => {
          if (cancelled) return;
          const msg = event.data;

          if (msg.type === 'ready') {
            setState({
              status: 'ready',
              errorMessage: null,
              workerMode: 'worker',
              faceDetected: false,
            });

            const loop = async (now: number) => {
              if (cancelled) return;
              if (video.readyState >= 2 && !workerBusy && now > lastTimestamp) {
                workerBusy = true;
                lastTimestamp = now;
                try {
                  const bitmap = await createImageBitmap(video);
                  worker?.postMessage(
                    { type: 'frame', bitmap, timestamp: now },
                    [bitmap]
                  );
                } catch {
                  workerBusy = false;
                }
              }
              rafId = window.requestAnimationFrame(loop);
            };
            rafId = window.requestAnimationFrame(loop);
            return;
          }

          if (msg.type === 'tracking') {
            workerBusy = false;
            const frame = msg.frame;
            setState((prev) =>
              prev.faceDetected === (frame.confidence > 0)
                ? prev
                : { ...prev, faceDetected: frame.confidence > 0 }
            );
            onFrameRef.current(frame);
            return;
          }

          if (msg.type === 'error') {
            workerBusy = false;
            worker?.terminate();
            worker = null;
            await startMainThreadFallback(video);
          }
        };

        worker.onerror = async () => {
          if (cancelled) return;
          worker?.terminate();
          worker = null;
          await startMainThreadFallback(video);
        };

        worker.postMessage({
          type: 'init',
          wasmBasePath: DEFAULT_WASM_BASE,
          modelAssetPath: DEFAULT_MODEL_URL,
        });
      } catch {
        await startMainThreadFallback(video);
      }
    };

    void start();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (worker) {
        worker.postMessage({ type: 'dispose' });
        worker.terminate();
      }
      mainLandmarker?.close();
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [enabled]);

  return {
    videoRef,
    ...state,
  };
}
