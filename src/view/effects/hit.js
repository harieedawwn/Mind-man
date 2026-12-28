// A body takes a blow: short bright splinters along its direction. Twice as many, and slower, when armour gives way.
import { CEL } from '../palette.js';
import { ease, scatter } from '../curves.js';

export default {
  id: 'hit',
  life: 0.5,
  on: { hurt: () => ({}), break: () => ({}), return: () => ({ wounds: 2 }) },
  sample: { ang: 0 },
  draw(f, k, { rock }) {
    const broken = f.wounds === 2;
    for (let i = 0; i < (broken ? 14 : 6); i++) {
      const a = f.ang + (scatter(i + f.seed) - 0.5) * 1.6;
      const d = ease(k) * (0.6 + scatter(i * 2) * (broken ? 2.4 : 1.5));
      rock(
        f.x + Math.cos(a) * d,
        0.9 + d * 0.3,
        f.y + Math.sin(a) * d,
        0.3 * (1 - k),
        0.07 * (1 - k),
        0.07,
        -a,
        broken && i % 2 ? CEL.iron : CEL.spark,
      );
    }
  },
};
