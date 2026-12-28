// Trading places or jumping to the anchor: a pale streak between the two spots, a ring at each.
import { CEL } from '../palette.js';
import { ease } from '../curves.js';

export default {
  id: 'warp',
  life: 0.5,
  on: { swap: () => ({}), recall: () => ({}), 'copy.swap': () => ({}), 'copy.anchor': () => ({}) },
  sample: { x2: 5, y2: 0 },
  draw(f, k, { decal, puff }) {
    const [dx, dy] = [f.x2 - f.x, f.y2 - f.y];
    decal('streak', (f.x + f.x2) / 2, (f.y + f.y2) / 2, Math.atan2(dy, dx), Math.hypot(dx, dy), 1.2, { p: k, c: CEL.tool });
    for (const [x, y] of [
      [f.x, f.y],
      [f.x2, f.y2],
    ]) {
      decal('ring', x, y, 0, 4, 4, { size: [0.4 + ease(k) * 0.9], p: 1, fill: 1 - k, c: CEL.tool });
      for (let i = 0; i < 4; i++)
        puff(x + Math.cos(i * 1.6) * ease(k) * 0.8, 0.3, y + Math.sin(i * 1.6) * ease(k) * 0.8, 0.5 + k * 0.5, 0.5 * (1 - k));
    }
  },
};
