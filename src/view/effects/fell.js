// A guard goes down for good: the floor jumps when he lands, dust is pushed out flat, small stones hop. Nothing before that moment.
import { CEL } from '../palette.js';
import { ease, scatter } from '../curves.js';
const LANDS = { headsman: 1.0, ram: 0.95, lodestar: 0.7, shade: 0.8, warden: 1.2 }; // seconds, as in each guard's fall (motion.js)
const SOFT = { shade: 0.5, lodestar: 0.7 }; // the light ones

export default {
  id: 'fell',
  life: 2,
  on: { felled: () => ({}) },
  sample: { type: 'ram' },
  draw(f, k, { rock, puff }) {
    const t = f.age - (LANDS[f.type] ?? 0.9);
    if (t < 0 || t > 0.9) return;
    const heavy = SOFT[f.type] || 1;
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + f.seed;
      const r = 0.7 + ease(t / 0.6) * 1.5 * heavy;
      puff(f.x + Math.cos(a) * r, 0.15 + t * 0.3, f.y + Math.sin(a) * r, (0.6 + t * 1.4) * heavy, 0.75 - t);
      const hop = Math.max(0, 1.9 * t - 6 * t * t) * heavy;
      if (hop)
        rock(
          f.x + Math.cos(a * 2) * (0.6 + t * 2),
          0.06 + hop,
          f.y + Math.sin(a * 2) * (0.6 + t * 2),
          0.14,
          0.12,
          0.13,
          t * 8 + i,
          CEL.stone,
        );
    }
    if (t < 0.07) for (let i = 0; i < 5; i++) rock(f.x + scatter(i) - 0.5, 0.3, f.y + scatter(i + 7) - 0.5, 0.4, 0.05, 0.05, i, CEL.spark);
  },
};
