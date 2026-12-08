export type TrackingSourceKind = 'webcam' | 'demo';

export type DemoSubMode = 'mouse' | 'autopilot' | 'manual';

export type Language = 'en' | 'ta';

export type AppView = 'home' | 'control';

export interface RawTrackingFrame {
  timestamp: number;
  source: TrackingSourceKind;
  /** Normalized horizontal head/gaze position in [0, 1], left to right */
  headX: number;
  /** Normalized vertical head/gaze position in [0, 1], top to bottom */
  headY: number;
  /** Eye closure intensity in [0, 1] */
  leftEyeBlink: number;
  rightEyeBlink: number;
  /** Mouth open intensity in [0, 1] (open mouth = speak) */
  mouthOpen: number;
  /** Eyebrow raise intensity in [0, 1] (raised brows = delete) */
  browRaise: number;
  /** Tracking confidence in [0, 1] */
  confidence: number;
}

export interface AffineMatrix {
  a: number;
  b: number;
  tx: number;
  c: number;
  d: number;
  ty: number;
}

export interface CalibrationSample {
  rawX: number;
  rawY: number;
  targetX: number;
  targetY: number;
}

export interface GlideSettings {
  dwellTimeMs: number;
  pointerSpeed: number;
  smoothing: number;
  longBlinkClick: boolean;
  longBlinkMs: number;
  mouthSpeakEnabled: boolean;
  browDeleteEnabled: boolean;
  edgeScrollEnabled: boolean;
  switchScanEnabled: boolean;
  switchScanIntervalMs: number;
  dwellRadiusPx: number;
}

export const DEFAULT_SETTINGS: GlideSettings = {
  dwellTimeMs: 900,
  pointerSpeed: 1.2,
  smoothing: 0.6,
  longBlinkClick: true,
  longBlinkMs: 450,
  mouthSpeakEnabled: true,
  browDeleteEnabled: true,
  edgeScrollEnabled: true,
  switchScanEnabled: false,
  switchScanIntervalMs: 1200,
  dwellRadiusPx: 38,
};

export type GestureEventType =
  | 'dwell_click'
  | 'blink_click'
  | 'mouth_speak'
  | 'brow_delete';

export interface GestureEvent {
  type: GestureEventType;
  timestamp: number;
  screenX: number;
  screenY: number;
  targetId: string | null;
}

export interface PipelineOutput {
  timestamp: number;
  source: TrackingSourceKind;
  confidence: number;
  rawX: number;
  rawY: number;
  filteredX: number;
  filteredY: number;
  calibratedX: number;
  calibratedY: number;
  screenX: number;
  screenY: number;
  dwellProgress: number;
  blinkProgress: number;
  mouthActive: boolean;
  browActive: boolean;
  events: GestureEvent[];
}

export interface ScanState {
  active: boolean;
  mode: 'row' | 'cell';
  rowIndex: number;
  cellIndex: number;
  rowCount: number;
  cellCount: number;
}
