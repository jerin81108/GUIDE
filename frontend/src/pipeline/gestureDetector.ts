import { GestureEvent, GlideSettings, RawTrackingFrame } from '../types/glide';

export interface GestureResult {
  dwellProgress: number;
  blinkProgress: number;
  mouthActive: boolean;
  browActive: boolean;
  events: GestureEvent[];
}

export class GestureDetector {
  private dwellAnchor: { x: number; y: number } | null = null;
  private dwellStartMs: number | null = null;
  private dwellTargetId: string | null = null;
  private dwellCooldownUntil = 0;

  private blinkStartMs: number | null = null;
  private blinkArmed = true;

  private mouthStartMs: number | null = null;
  private mouthArmed = true;

  private browStartMs: number | null = null;
  private browArmed = true;

  public reset(): void {
    this.dwellAnchor = null;
    this.dwellStartMs = null;
    this.dwellTargetId = null;
    this.dwellCooldownUntil = 0;
    this.blinkStartMs = null;
    this.blinkArmed = true;
    this.mouthStartMs = null;
    this.mouthArmed = true;
    this.browStartMs = null;
    this.browArmed = true;
  }

  public update(
    frame: RawTrackingFrame,
    screenX: number,
    screenY: number,
    hoveredTargetId: string | null,
    settings: GlideSettings
  ): GestureResult {
    const now = frame.timestamp;
    const events: GestureEvent[] = [];

    // 1. Dwell detection on active target
    let dwellProgress = 0;
    if (hoveredTargetId && now >= this.dwellCooldownUntil) {
      const movedTooFar =
        this.dwellAnchor !== null &&
        Math.hypot(screenX - this.dwellAnchor.x, screenY - this.dwellAnchor.y) >
          settings.dwellRadiusPx;

      if (
        this.dwellTargetId !== hoveredTargetId ||
        this.dwellStartMs === null ||
        movedTooFar
      ) {
        this.dwellTargetId = hoveredTargetId;
        this.dwellAnchor = { x: screenX, y: screenY };
        this.dwellStartMs = now;
      }

      const elapsed = now - this.dwellStartMs;
      dwellProgress = Math.min(1, Math.max(0, elapsed / Math.max(150, settings.dwellTimeMs)));

      if (elapsed >= settings.dwellTimeMs) {
        events.push({
          type: 'dwell_click',
          timestamp: now,
          screenX,
          screenY,
          targetId: hoveredTargetId,
        });
        this.dwellStartMs = null;
        this.dwellAnchor = null;
        this.dwellCooldownUntil = now + 550;
        dwellProgress = 0;
      }
    } else {
      this.dwellTargetId = hoveredTargetId;
      this.dwellAnchor = null;
      this.dwellStartMs = null;
    }

    // 2. Long blink click
    let blinkProgress = 0;
    const blinkAvg = (frame.leftEyeBlink + frame.rightEyeBlink) / 2;
    if (settings.longBlinkClick) {
      if (blinkAvg >= 0.72) {
        if (this.blinkArmed) {
          if (this.blinkStartMs === null) {
            this.blinkStartMs = now;
          }
          const elapsed = now - this.blinkStartMs;
          blinkProgress = Math.min(1, elapsed / Math.max(150, settings.longBlinkMs));
          if (elapsed >= settings.longBlinkMs) {
            events.push({
              type: 'blink_click',
              timestamp: now,
              screenX,
              screenY,
              targetId: hoveredTargetId,
            });
            this.blinkArmed = false;
            this.blinkStartMs = null;
            blinkProgress = 0;
          }
        }
      } else if (blinkAvg < 0.35) {
        this.blinkStartMs = null;
        this.blinkArmed = true;
      } else {
        this.blinkStartMs = null;
      }
    } else {
      this.blinkStartMs = null;
      this.blinkArmed = true;
    }

    // 3. Open mouth = speak
    const mouthActive = frame.mouthOpen >= 0.55;
    if (settings.mouthSpeakEnabled) {
      if (mouthActive) {
        if (this.mouthArmed) {
          if (this.mouthStartMs === null) {
            this.mouthStartMs = now;
          }
          if (now - this.mouthStartMs >= 200) {
            events.push({
              type: 'mouth_speak',
              timestamp: now,
              screenX,
              screenY,
              targetId: hoveredTargetId,
            });
            this.mouthArmed = false;
            this.mouthStartMs = null;
          }
        }
      } else if (frame.mouthOpen < 0.35) {
        this.mouthStartMs = null;
        this.mouthArmed = true;
      }
    } else {
      this.mouthStartMs = null;
      this.mouthArmed = true;
    }

    // 4. Raised brows = delete
    const browActive = frame.browRaise >= 0.55;
    if (settings.browDeleteEnabled) {
      if (browActive) {
        if (this.browArmed) {
          if (this.browStartMs === null) {
            this.browStartMs = now;
          }
          if (now - this.browStartMs >= 200) {
            events.push({
              type: 'brow_delete',
              timestamp: now,
              screenX,
              screenY,
              targetId: hoveredTargetId,
            });
            this.browArmed = false;
            this.browStartMs = null;
          }
        }
      } else if (frame.browRaise < 0.35) {
        this.browStartMs = null;
        this.browArmed = true;
      }
    } else {
      this.browStartMs = null;
      this.browArmed = true;
    }

    return {
      dwellProgress,
      blinkProgress,
      mouthActive,
      browActive,
      events,
    };
  }
}
