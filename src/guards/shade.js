// The Shade: sinks into the floor and bursts out where the hero stood a moment ago.
import { atan2, dist } from '../core/math.js';
import { strike } from '../core/combat.js';
import { placeSafe } from '../core/move.js';
import { brain, toHero } from './brain.js';
const tune = { idle: 1.6, lock: 1, commit: 0.7, fire: 0.45, rest: 1.7, radius: 1.9, back: 1.7 };

/** Where the hero was `back` seconds ago. The trail is kept by this guard only. */
const past = (g) => g.trail[0] || g.p;
function remember(g) {
  const last = g.trail.at(-1);
  if (!last || last.t !== g.t) g.trail.push({ t: g.t, x: g.p.x, y: g.p.y });
  while (g.trail.length > 2 && g.trail[0].t < g.t - tune.back) g.trail.shift();
}

export default brain({
  id: 'shade',
  name: 'The Shade',
  r: 0.5,
  keep: 5,
  pace: 1.6,
  spaced: true,
  tune,
  hidden: (q) => q.st === 'lock' || q.st === 'commit',
  watch: remember,
  aimAt(g, q) {
    q.tx = past(g).x;
    q.ty = past(g).y;
  },
  track(g, q, dt) {
    const k = Math.min(1, dt * 5);
    q.tx += (past(g).x - q.tx) * k;
    q.ty += (past(g).y - q.ty) * k;
  },
  begin(g, q) {
    const from = toHero(g, q);
    placeSafe(g, q, q.tx, q.ty);
    q.ang = from;
    return { x: q.tx, y: q.ty, r: tune.radius };
  },
  land(g, q) {
    const gapTo = (o, r) => dist(o.x - q.tx, o.y - q.ty) - tune.radius - r;
    const heroAng = atan2(g.p.y - q.ty, g.p.x - q.tx);
    strike(g, q, { gapTo, cause: 'Caught by the Shade', ang: q.ang, heroAng });
  },
  warn: (q, ph) => (ph < 2 ? { k: 'circle', x: q.tx, y: q.ty, r: tune.radius } : null),
});
