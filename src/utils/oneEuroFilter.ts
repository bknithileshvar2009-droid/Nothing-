/**
 * One-Euro Filter for low-latency, jitter-free 2D air cursor interpolation.
 * Adapts smoothing dynamically: high damping at rest, near-zero lag during fast motion.
 */
class LowPassFilter {
  private y: number | null = null;
  private s: number | null = null;

  public filter(value: number, alpha: number): number {
    if (this.y === null || this.s === null) {
      this.y = value;
      this.s = value;
      return value;
    }
    this.y = value;
    this.s = alpha * value + (1 - alpha) * this.s;
    return this.s;
  }

  public lastValue(): number | null {
    return this.s;
  }

  public reset(): void {
    this.y = null;
    this.s = null;
  }
}

export class OneEuroFilter2D {
  private xFilter = new LowPassFilter();
  private yFilter = new LowPassFilter();
  private dxFilter = new LowPassFilter();
  private dyFilter = new LowPassFilter();
  private lastTimeMs: number | null = null;

  private alpha(cutoff: number, dtSec: number): number {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / Math.max(dtSec, 0.001));
  }

  public filter(
    x: number,
    y: number,
    timestampMs: number,
    smoothingLevel = 0.5
  ): { x: number; y: number } {
    if (this.lastTimeMs === null) {
      this.lastTimeMs = timestampMs;
      return {
        x: this.xFilter.filter(x, 1),
        y: this.yFilter.filter(y, 1),
      };
    }

    const dtSec = Math.max((timestampMs - this.lastTimeMs) / 1000, 0.004);
    this.lastTimeMs = timestampMs;

    // Map user smoothing slider [0.1 .. 1.0] into minCutoff & beta
    const minCutoff = 2.4 - smoothingLevel * 1.85; // 0.55 Hz (smooth) to 2.2 Hz (snappy)
    const beta = 0.015 + (1 - smoothingLevel) * 0.04;
    const dCutoff = 1.0;

    const prevX = this.xFilter.lastValue() ?? x;
    const prevY = this.yFilter.lastValue() ?? y;

    const dx = (x - prevX) / dtSec;
    const dy = (y - prevY) / dtSec;

    const alphaD = this.alpha(dCutoff, dtSec);
    const edx = this.dxFilter.filter(dx, alphaD);
    const edy = this.dyFilter.filter(dy, alphaD);

    const speed = Math.hypot(edx, edy);
    const cutoff = minCutoff + beta * speed;
    const alphaPos = this.alpha(cutoff, dtSec);

    return {
      x: this.xFilter.filter(x, alphaPos),
      y: this.yFilter.filter(y, alphaPos),
    };
  }

  public reset(): void {
    this.xFilter.reset();
    this.yFilter.reset();
    this.dxFilter.reset();
    this.dyFilter.reset();
    this.lastTimeMs = null;
  }
}
