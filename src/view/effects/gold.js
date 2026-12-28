// A chest goes into the bag: a gold ring and sparks that rise.
import { CEL } from '../palette.js';
import { ease } from '../curves.js';

export default {
  id: 'gold',
  life: 0.8,
  on: { loot: () => ({}), prize: () => ({}), claim: () => ({}) },
  sample: {},
  draw(f, k, { decal, rock }) {
    decal('ring', f.x, f.y, 0, 4, 4, { size: [0.3 + ease(k) * 1.1], p: 1, fill: 1 - k, c: CEL.loot });
    for (let i = 0; i < 6; i++) {
      const r = 0.3 + k * 0.4;
      rock(
        f.x + Math.cos(i * 1.05) * r,
        0.4 + ease(k) * 1.3,
        f.y + Math.sin(i * 1.05) * r,
        0.09 * (1 - k),
        0.12 * (1 - k),
        0.09,
        i + k * 5,
        CEL.loot,
      );
    }
  },
};
