// Dust under heavy feet, and a bigger cloud where a charge ends.
import { ease } from '../curves.js';

export default {
  id: 'dust',
  life: 0.7,
  on: {
    hoof: (e) => ({ x: e.x - Math.cos(e.ang) * 0.5, y: e.y - Math.sin(e.ang) * 0.5 }),
    warden: () => ({ life: 1.1, big: true }),
    barred: () => ({ life: 1.1, big: true }),
    crash: () => ({ life: 1, big: true }),
    'strike.hurl': () => ({ life: 0.7, big: false }),
    'strike.creep': () => ({ life: 0.6, big: false }),
  },
  sample: { big: true },
  draw(f, k, { puff }) {
    const n = f.big ? 7 : 2;
    for (let i = 0; i < n; i++) {
      const a = i * 0.9 + f.seed;
      const d = ease(k) * (f.big ? 1.3 : 0.4);
      puff(f.x + Math.cos(a) * d, 0.2 + k * 0.5, f.y + Math.sin(a) * d, (f.big ? 0.9 : 0.5) + k * 0.8, 0.65 * (1 - k));
    }
  },
};
