import { DemoSubMode, RawTrackingFrame } from '../types/glide';

export interface DemoGestureState {
  blink: number;
  mouthOpen: number;
  browRaise: number;
}

/**
 * Demo Mode tracker source.
 * Produces RawTrackingFrame packets indistinguishable from the webcam tracker
 * so Demo Mode exercises the exact same Filter -> Calibrate -> Gestures -> DOM pipeline.
 */
export class DemoTrackerSource {
  private subMode: DemoSubMode = 'mouse';
  private mouseNormX = 0.5;
  private mouseNormY = 0.5;
  private manualX = 0.5;
  private manualY = 0.5;
  private autopilotStartMs = 0;
  private gestureState: DemoGestureState = {
    blink: 0,
    mouthOpen: 0,
    browRaise: 0,
  };

  public setSubMode(mode: DemoSubMode): void {
    this.subMode = mode;
    if (mode === 'autopilot') {
      this.autopilotStartMs = performance.now();
    }
  }

  public getSubMode(): DemoSubMode {
    return this.subMode;
  }

  public updatePointerFromClient(
    clientX: number,
    clientY: number,
    viewportWidth: number,
    viewportHeight: number
  ): void {
    this.mouseNormX = Math.min(1, Math.max(0, clientX / Math.max(1, viewportWidth)));
    this.mouseNormY = Math.min(1, Math.max(0, clientY / Math.max(1, viewportHeight)));
  }

  public setManualHead(normX: number, normY: number): void {
    this.manualX = Math.min(1, Math.max(0, normX));
    this.manualY = Math.min(1, Math.max(0, normY));
  }

  public setGestures(partial: Partial<DemoGestureState>): void {
    this.gestureState = { ...this.gestureState, ...partial };
  }

  public nextFrame(timestampMs: number): RawTrackingFrame {
    let headX = this.mouseNormX;
    let headY = this.mouseNormY;

    if (this.subMode === 'autopilot') {
      if (this.autopilotStartMs === 0) this.autopilotStartMs = timestampMs;
      const t = (timestampMs - this.autopilotStartMs) / 1000;
      // Smooth figure-8 path visiting UI target zones with brief pauses
      headX = 0.5 + 0.28 * Math.sin(t * 0.85);
      headY = 0.5 + 0.22 * Math.sin(t * 1.7);
    } else if (this.subMode === 'manual') {
      headX = this.manualX;
      headY = this.manualY;
    }

    return {
      timestamp: timestampMs,
      source: 'demo',
      headX,
      headY,
      leftEyeBlink: this.gestureState.blink,
      rightEyeBlink: this.gestureState.blink,
      mouthOpen: this.gestureState.mouthOpen,
      browRaise: this.gestureState.browRaise,
      confidence: 1,
    };
  }
}
