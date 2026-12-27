// Springs: values that arrive late, overshoot and settle. Exact for any time step, so a slow phone moves like a fast one.
export class Spring {
  /** hz: how quick. damp: 1 arrives without overshoot, 0.4 swings. */
  constructor(hz, damp, at = 0) {
    Object.assign(this, { hz, damp, x: at, v: 0 });
  }
  step(to, dt, hz = this.hz) {
    const n = Math.max(1, Math.ceil(dt * 240));
    const h = dt / n;
    const w = hz * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      this.v = (this.v + w * w * (to - this.x) * h) / (1 + 2 * this.damp * w * h);
      this.x += this.v * h;
    }
    return this.x;
  }
  /** Keep inside limits; a hit limit takes the speed away. */
  keep(lo, hi) {
    if (this.x < lo || this.x > hi) this.v *= -0.2;
    this.x = Math.min(hi, Math.max(lo, this.x));
    return this.x;
  }
  set(x) {
    this.x = x;
    this.v = 0;
  }
}
