// A seal breaking: heavy pieces fly along the blow, fall and stay a moment. A crack sends a few small ones.
import { CEL } from '../palette.js';
import { ease, scatter } from '../curves.js';

export default {
  id: 'rubble',
  life: 1.6,
  on: { seal: () => ({}), chip: () => ({ few: true }) },
  sample: { ang: 0 },
  draw(f, k, { rock, puff }) {
    const t = f.age;
    for (let i = 0; i < (f.few ? 7 : 22); i++) {
      const a = f.ang + (scatter(i + f.seed) - 0.5) * 2.2;
      const d = (2 + scatter(i * 3) * 5) * Math.min(t, 0.55);
      const h = Math.max(0.1, 0.6 + scatter(i * 7) * 1.2 + (2.4 + scatter(i) * 2.5) * t - 9 * t * t);
      const size = (f.few ? 0.2 : 0.3) * (1 - ease((k - 0.7) * 3.3));
      rock(
        f.x + Math.cos(a) * d,
        h,
        f.y + Math.sin(a) * d,
        0.3,
        size,
        0.26,
        t < 0.55 ? t * 9 + i : 5 + i,
        i % 3 ? CEL.stoneLight : CEL.stoneDark,
      );
      if (i < (f.few ? 3 : 8) && t < 0.9)
        puff(f.x + Math.cos(i) * (0.4 + t), 0.4 + t * 0.8, f.y + Math.sin(i) * (0.4 + t), 0.9 + t * 2, 0.8 - t * 0.9);
    }
  },
};
