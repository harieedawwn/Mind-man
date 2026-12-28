// Shapes on the floor that say something: where a blow will land, and where a held tool points. One shape per kind of danger.
import { CEL } from './palette.js';
const DANGER = {
  lane: (decal, w) => {
    const mid = [w.x + (Math.cos(w.ang) * w.len) / 2, w.y + (Math.sin(w.ang) * w.len) / 2];
    decal('lane', ...mid, w.ang, w.len, w.w + 0.4, { size: [w.w, w.len], p: w.p, ph: w.ph, fill: CEL.dangerFill, c: CEL.danger });
  },
  circle: (decal, w) => {
    const d = w.r * 2 + 0.4;
    decal('circle', w.x, w.y, 0, d, d, { size: [w.r], p: w.p, ph: w.ph, fill: CEL.dangerFill, c: CEL.danger });
  },
  /** A slice: x, y, ang, r, wide = the whole angle. */
  fan: (decal, w) => {
    const d = w.r * 2 + 0.4;
    decal('fan', w.x, w.y, w.ang, d, d, { size: [w.r, w.wide / 2], p: w.p, ph: w.ph, fill: CEL.dangerFill, c: CEL.danger });
  },
  /** Between two circles, r and inner; inside is safe. */
  band: (decal, w) => {
    const d = w.r * 2 + 0.4;
    decal('band', w.x, w.y, 0, d, d, { size: [w.r, w.inner], p: w.p, ph: w.ph, fill: CEL.dangerFill, c: CEL.danger });
  },
  /** Several shapes of one move: w.parts, each with its own k. */
  many: (decal, w) => {
    for (const o of w.parts) DANGER[o.k](decal, { ...o, p: w.p, ph: w.ph });
  },
  field: (decal, w) => {
    const power = w.ph === 2 ? Math.min(1, w.p * 5, (1 - w.p) * 6) : w.p;
    decal('field', w.x, w.y, 0, w.r * 2, w.r * 2, { size: [w.r], p: power, ph: w.ph, c: CEL.force });
  },
};
const AIM = {
  line: (decal, a) => {
    const [dx, dy] = [a.x2 - a.x, a.y2 - a.y];
    decal('bar', (a.x + a.x2) / 2, (a.y + a.y2) / 2, Math.atan2(dy, dx), Math.hypot(dx, dy), 0.3, { c: CEL.tool });
  },
  ring: (decal, a) => decal('ring', a.x, a.y, 0, 3, 3, { size: [a.r], p: 1, fill: 1, c: CEL.tool }),
};
export function drawWarnings(S, decal) {
  for (const w of S.tele) DANGER[w.k](decal, w);
  for (const a of S.aim) AIM[a.k](decal, a);
}
