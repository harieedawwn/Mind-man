// The Headsman's blow running through the floor: a bright crack, stone teeth that rise and sink behind its front.
import { CEL } from '../palette.js';
import { ease, overshoot, scatter } from '../curves.js';
const WINDUP = 0.1;
const TOOTH = 0.62;

export default {
  id: 'crack',
  life: 1.5,
  on: { 'strike.headsman': () => ({}), 'strike.topple': () => ({}), 'strike.warden': () => ({}) },
  sample: { ang: 0, len: 8, w: 1.15, v: 30 },
  draw(f, k, { decal, rock, puff }) {
    if (f.age < WINDUP || !f.len) return; // his sweep has no lane
    const c = Math.cos(f.ang);
    const s = Math.sin(f.ang);
    const L = f.len;
    const front = 0.6 + (f.age - WINDUP) * f.v;
    decal('crack', f.x + (c * L) / 2, f.y + (s * L) / 2, f.ang, L, f.w * 2.4, {
      size: [f.w, L],
      p: k,
      ph: front,
      seed: f.seed * 7,
      c: CEL.crack,
      c2: CEL.crackCold,
    });
    for (let i = 1; i < L / TOOTH; i++) {
      const u = i * TOOTH + scatter(i + f.seed) * 0.3;
      const t = f.age - WINDUP - u / f.v;
      if (t < 0 || u > L) continue;
      const up = overshoot(t / 0.13) * (1 - ease((t - 0.35) / 0.8));
      const side = (scatter(i * 3 + f.seed) - 0.5) * f.w * 0.7;
      const h = 0.32 + scatter(i * 5) * 0.4;
      rock(
        f.x + c * u - s * side,
        up * h * 0.5 - 0.1,
        f.y + s * u + c * side,
        0.34,
        h * 1.5 * Math.max(0, up),
        0.3,
        scatter(i) * 0.7,
        CEL.stone,
      );
      if (i % 2 && t < 0.7) puff(f.x + c * u + s * side, 0.2 + t * 0.7, f.y + s * u - c * side, 0.6 + t * 1.6, 0.75 - t * 1.05);
    }
  },
};
