/**
 * Scalar One-Euro Filter for smooth, low-latency pointer stabilization.
 * Adapts cutoff frequency dynamically based on signal velocity.
 */
export class OneEuroFilter {
  private minCutoff: number;
  private beta: number;
  private dCutoff: number;
  private xPrev: number | null = null;
  private dxPrev = 0;
  private tPrev: number | null = null;

  constructor(minCutoff = 1.2, beta = 0.35, dCutoff = 1.0) {
    this.minCutoff = Math.max(0.05, minCutoff);
    this.beta = Math.max(0, beta);
    this.dCutoff = Math.max(0.05, dCutoff);
  }

  public updateParams(minCutoff: number, beta: number, dCutoff = 1.0): void {
    this.minCutoff = Math.max(0.05, minCutoff);
    this.beta = Math.max(0, beta);
    this.dCutoff = Math.max(0.05, dCutoff);
  }

  public reset(): void {
    this.xPrev = null;
    this.dxPrev = 0;
    this.tPrev = null;
  }

  private alpha(cutoff: number, dtSec: number): number {
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / dtSec);
  }

  public filter(value: number, timestampMs: number): number {
    if (this.xPrev === null || this.tPrev === null) {
      this.xPrev = value;
      this.dxPrev = 0;
      this.tPrev = timestampMs;
      return value;
    }

    const dtSec = Math.max(1e-4, (timestampMs - this.tPrev) / 1000);
    const dx = (value - this.xPrev) / dtSec;
    const alphaD = this.alpha(this.dCutoff, dtSec);
    const edx = alphaD * dx + (1 - alphaD) * this.dxPrev;

    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    const alphaX = this.alpha(cutoff, dtSec);
    const filtered = alphaX * value + (1 - alphaX) * this.xPrev;

    this.xPrev = filtered;
    this.dxPrev = edx;
    this.tPrev = timestampMs;
    return filtered;
  }
}

export class OneEuroFilter2D {
  private readonly xFilter: OneEuroFilter;
  private readonly yFilter: OneEuroFilter;

  constructor(minCutoff = 1.2, beta = 0.35, dCutoff = 1.0) {
    this.xFilter = new OneEuroFilter(minCutoff, beta, dCutoff);
    this.yFilter = new OneEuroFilter(minCutoff, beta, dCutoff);
  }

  public updateFromSmoothing(smoothing: number): void {
    const s = Math.min(1, Math.max(0, smoothing));
    // Higher smoothing => lower minCutoff (steadier) and gentler beta (less jitter amplification)
    const minCutoff = 2.6 - s * 2.2; // 2.6 -> 0.4 Hz
    const beta = 0.85 - s * 0.72; // 0.85 -> 0.13
    this.xFilter.updateParams(minCutoff, beta, 1.0);
    this.yFilter.updateParams(minCutoff, beta, 1.0);
  }

  public filter(x: number, y: number, timestampMs: number): { x: number; y: number } {
    return {
      x: this.xFilter.filter(x, timestampMs),
      y: this.yFilter.filter(y, timestampMs),
    };
  }

  public reset(): void {
    this.xFilter.reset();
    this.yFilter.reset();
  }
}
