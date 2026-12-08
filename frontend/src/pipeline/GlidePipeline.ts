import {
  AffineMatrix,
  DEFAULT_SETTINGS,
  GlideSettings,
  PipelineOutput,
  RawTrackingFrame,
} from '../types/glide';
import { OneEuroFilter2D } from './OneEuroFilter';
import { IDENTITY_AFFINE, mapToViewport } from './calibration';
import { GestureDetector } from './gestureDetector';

export interface PipelineProcessContext {
  viewportWidth: number;
  viewportHeight: number;
  hoveredTargetId: string | null;
  paused?: boolean;
}

/**
 * Unified Glide pipeline:
 * Tracker (Webcam | Demo) -> Filter (One-Euro) -> Calibrate (Affine + Speed) -> Gestures -> DOM
 */
export class GlidePipeline {
  private readonly filter: OneEuroFilter2D;
  private readonly gestures: GestureDetector;
  private settings: GlideSettings;
  private calibration: AffineMatrix;
  private lastOutput: PipelineOutput | null = null;

  constructor(
    initialSettings: GlideSettings = DEFAULT_SETTINGS,
    initialCalibration: AffineMatrix = IDENTITY_AFFINE
  ) {
    this.settings = { ...initialSettings };
    this.calibration = { ...initialCalibration };
    this.filter = new OneEuroFilter2D();
    this.filter.updateFromSmoothing(this.settings.smoothing);
    this.gestures = new GestureDetector();
  }

  public updateSettings(next: Partial<GlideSettings>): void {
    this.settings = { ...this.settings, ...next };
    this.filter.updateFromSmoothing(this.settings.smoothing);
  }

  public getSettings(): GlideSettings {
    return { ...this.settings };
  }

  public setCalibration(matrix: AffineMatrix): void {
    this.calibration = { ...matrix };
  }

  public getCalibration(): AffineMatrix {
    return { ...this.calibration };
  }

  public reset(): void {
    this.filter.reset();
    this.gestures.reset();
    this.lastOutput = null;
  }

  public getLastOutput(): PipelineOutput | null {
    return this.lastOutput;
  }

  public processFrame(
    frame: RawTrackingFrame,
    context: PipelineProcessContext
  ): PipelineOutput {
    const filtered = this.filter.filter(frame.headX, frame.headY, frame.timestamp);
    const mapped = mapToViewport(
      filtered.x,
      filtered.y,
      this.calibration,
      this.settings.pointerSpeed,
      context.viewportWidth,
      context.viewportHeight
    );

    const gestureResult = context.paused
      ? {
          dwellProgress: 0,
          blinkProgress: 0,
          mouthActive: false,
          browActive: false,
          events: [],
        }
      : this.gestures.update(
          frame,
          mapped.screenX,
          mapped.screenY,
          context.hoveredTargetId,
          this.settings
        );

    const output: PipelineOutput = {
      timestamp: frame.timestamp,
      source: frame.source,
      confidence: frame.confidence,
      rawX: frame.headX,
      rawY: frame.headY,
      filteredX: filtered.x,
      filteredY: filtered.y,
      calibratedX: mapped.calibratedX,
      calibratedY: mapped.calibratedY,
      screenX: mapped.screenX,
      screenY: mapped.screenY,
      dwellProgress: gestureResult.dwellProgress,
      blinkProgress: gestureResult.blinkProgress,
      mouthActive: gestureResult.mouthActive,
      browActive: gestureResult.browActive,
      events: gestureResult.events,
    };

    this.lastOutput = output;
    return output;
  }
}
