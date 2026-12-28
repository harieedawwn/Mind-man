// Two kindnesses of the controls: a rough drag finds its target, and the phone answers in the hand. Neither touches the rules:
// the helped direction is what gets recorded and played.
import { angDiff } from '../core/math.js';
import { isAwake, isHidden } from '../core/combat.js';
import { meets } from '../core/senses.js';
const REACH = 13; // metres
const WIDE = 0.95; // radians off that still count as meant

/** Tools that mean someone. The others point at a place. */
const MEANS = { swap: 'both', tether: 'both', stasis: 'guards' };

/** Turns a dragged direction toward what he most likely means. */
export function helpAim(g, tool, dx, dy) {
  const long = Math.hypot(dx, dy);
  if (!MEANS[tool] || long < 0.2) return [dx, dy];
  const ang = Math.atan2(dy, dx);
  let best = null;
  let least = WIDE;
  for (const o of [...g.guards.filter((q) => meets(g, q) && isAwake(q) && !isHidden(q)), ...(MEANS[tool] === 'both' ? g.loot : [])]) {
    const [x, y] = [o.x - g.p.x, o.y - g.p.y];
    const far = Math.hypot(x, y);
    if (far > REACH || far < 0.5) continue;
    const off = Math.abs(angDiff(Math.atan2(y, x), ang)) + far * 0.02;
    if (off >= least) continue;
    least = off;
    best = Math.atan2(y, x);
  }
  return best === null ? [dx, dy] : [Math.cos(best) * long, Math.sin(best) * long];
}

const BUZZ = {
  hurt: 70,
  dead: [90, 50, 160],
  seal: 35,
  chip: 18,
  break: 30,
  swap: 12,
  barrier: 18,
  plant: 12,
  recall: 12,
  loot: 10,
  prize: 45,
  graze: 8,
  tool: 12,
};
export const canBuzz = !!navigator.vibrate && matchMedia('(pointer: coarse)').matches;
export function buzz(events) {
  const e = events.findLast((o) => BUZZ[o.k]);
  if (e && canBuzz) navigator.vibrate(BUZZ[e.k]);
}
