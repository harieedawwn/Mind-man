// Weight on stone: where he lands the floor cracks, and a ring of it jumps up further out.
import { CEL } from '../palette.js';
import { ease, scatter } from '../curves.js';

export default {
  id: 'wave',
  life: 0.9,
  on: { land: () => ({}), wave: () => ({}) },
  sample: { r: 5.6, inner: 3.5 },
  draw(f, k, { decal, rock, puff }) {
    const inner = f.inner || 0;
    const middle = (f.r + inner) / 2;
    if (!inner)
      decal('slam', f.x, f.y, 0, f.r * 2 + 0.6, f.r * 2 + 0.6, { size: [f.r], p: k, seed: f.seed, c: CEL.crack, c2: CEL.crackCold });
    const n = inner ? 26 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + f.seed;
      const late = inner ? scatter(i) * 0.08 : 0;
      const t = Math.max(0, f.age - late);
      const r = inner ? middle + (scatter(i + 3) - 0.5) * (f.r - inner) * 0.8 : f.r * (0.5 + scatter(i) * 0.4);
      const up = Math.sin(Math.min(1, t / 0.4) * Math.PI) * (inner ? 0.75 : 0.45) * (0.6 + scatter(i + 7) * 0.6);
      const size = 0.42 * (1 - ease((k - 0.45) * 1.9));
      rock(f.x + Math.cos(a) * r, up - 0.05, f.y + Math.sin(a) * r, size, size * 0.8, size, a + t * 2, i % 3 ? CEL.stone : CEL.stoneLight);
      if (i % 2) puff(f.x + Math.cos(a) * r, 0.15 + t * 0.5, f.y + Math.sin(a) * r, 0.6 + t * 2, 0.6 - t);
    }
  },
};
