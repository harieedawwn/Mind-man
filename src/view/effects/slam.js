// The Shade bursting out: cracks in a circle, a ring of thrown stones.
import { CEL } from '../palette.js';
import { ease, scatter } from '../curves.js';

export default {
  id: 'slam',
  life: 1.1,
  on: { 'strike.shade': () => ({}), 'strike.warden': () => ({}) },
  sample: { r: 1.9 },
  draw(f, k, { decal, rock, puff }) {
    if (!f.r) return; // a blow with a lane
    const d = f.r * 2 + 0.6;
    const t = f.age;
    decal('slam', f.x, f.y, 0, d, d, { size: [f.r], p: k, seed: f.seed, c: CEL.crack, c2: CEL.crackCold });
    for (let i = 0; i < 14; i++) {
      const a = i * 0.449 + f.seed;
      const r = 0.5 + ease(t / 0.35) * (f.r - 0.5) * (0.75 + scatter(i) * 0.35);
      const h = Math.max(0, Math.sin(Math.min(1, t / 0.5) * 3.14)) * (0.4 + scatter(i + 4) * 0.7);
      const x = f.x + Math.cos(a) * r;
      const y = f.y + Math.sin(a) * r;
      rock(x, 0.08 + h, y, 0.24, 0.2 * (1 - ease((k - 0.5) * 2)), 0.22, t * 6 + i, CEL.stone);
      if (i % 2) puff(x, 0.2 + t * 0.4, y, 0.7 + t * 1.8, 0.7 - t);
    }
  },
};
