// A column snaps at the knee: its drums topple the way he ran, hit the floor one after another and break.
import { CEL } from '../palette.js';
import { ease, scatter } from '../curves.js';
const DRUMS = 3;
const FALL = 0.5; // seconds until the top drum hits the floor

export default {
  id: 'column',
  life: 1.5,
  on: { column: () => ({}) },
  sample: { ang: 0 },
  draw(f, k, { rock, puff }) {
    const [c, s] = [Math.cos(f.ang), Math.sin(f.ang)];
    const t = f.age;
    for (let i = 0; i < DRUMS; i++) {
      const lands = FALL * (0.55 + 0.225 * i);
      const p = Math.min(1, t / lands);
      const up = 0.55 + i * 0.62; // where it sat in the shaft
      const lean = (p * p * Math.PI) / 2;
      const [x, h] = [Math.sin(lean) * up * 1.15 + 0.15 * p, Math.max(0.25, Math.cos(lean) * up)];
      if (t < lands) rock(f.x + c * x, h, f.y + s * x, 0.98, 0.92, 0.98, lean * 0.6 + i, i % 2 ? CEL.stoneLight : CEL.stone);
      const after = t - lands;
      if (after < 0) continue;
      for (let n = 0; n < 4; n++) {
        const a = f.ang + (scatter(n * 5 + i + f.seed) - 0.5) * 3.4;
        const d = (0.8 + scatter(n + i * 4) * 2.4) * Math.min(after, 0.4);
        const hop = Math.max(0.08, 0.3 + (1.4 + scatter(n) * 1.4) * after - 8 * after * after);
        const size = 0.34 * (1 - ease((k - 0.65) * 2.8));
        rock(f.x + c * x + Math.cos(a) * d, hop, f.y + s * x + Math.sin(a) * d, 0.32, size, 0.28, Math.min(after, 0.4) * 8 + n, CEL.stone);
      }
      if (after < 0.7)
        for (const side of [-1, 1])
          puff(
            f.x + c * x - s * side * (0.3 + after),
            0.25 + after * 0.5,
            f.y + s * x + c * side * (0.3 + after),
            0.8 + after * 1.8,
            0.8 - after * 1.1,
          );
    }
    if (t < 0.1)
      for (let n = 0; n < 5; n++)
        rock(f.x - c * 0.3, 0.7 + scatter(n) * 0.5, f.y - s * 0.3 + (scatter(n + 3) - 0.5), 0.3, 0.06, 0.06, n, CEL.spark);
  },
};
