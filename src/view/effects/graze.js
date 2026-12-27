// A blow that missed by a hand: a thin pale arc in front of the hero.
import { CEL } from '../palette.js';

export default {
  id: 'graze',
  life: 0.45,
  on: { graze: () => ({}) },
  sample: { ang: 0 },
  draw: (f, k, { decal }) => decal('arc', f.x, f.y, f.ang, 3, 3, { p: k, c: CEL.tool }),
};
