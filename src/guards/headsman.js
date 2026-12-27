// The Headsman: a blow that runs along the floor through everything in its lane.
import { cos, sin } from '../core/math.js';
import { reach, strike } from '../core/combat.js';
import { brain, toHero, turn } from './brain.js';
const tune = { idle: 2, lock: 1.25, commit: 0.6, fire: 0.6, rest: 1.7, width: 1.15, length: 13, speed: 30, windup: 0.1 };

export default brain({
  id: 'headsman',
  name: 'The Headsman',
  r: 0.55,
  keep: 6,
  pace: 1.5,
  spaced: true,
  tune,
  track(g, q, dt) {
    turn(q, toHero(g, q), q.p < 0.8 ? 6 : 2.5, dt);
    q.reach = reach(g, q.x, q.y, q.ang, tune.length, tune.width);
  },
  begin(g, q) {
    q.front = 0.6;
    return { len: q.reach, w: tune.width, v: tune.speed };
  },
  /** The strike travels: only what its front passes in this slice of time is hit. */
  fire(g, q, dt) {
    if (q.p * tune.fire < tune.windup) return;
    const from = q.front;
    q.front = Math.min(q.reach, q.front + tune.speed * dt);
    if (q.front <= from) return;
    const c = cos(q.ang);
    const s = sin(q.ang);
    const gapTo = (o, r) => {
      const along = (o.x - q.x) * c + (o.y - q.y) * s;
      const side = Math.abs((o.y - q.y) * c - (o.x - q.x) * s);
      return along > from - r - 0.2 && along < q.front + r + 0.2 ? side - tune.width / 2 - r : 9;
    };
    strike(g, q, { gapTo, cause: 'Cut down by the Headsman', ang: q.ang });
  },
  warn: (q, ph) => (ph < 2 ? { k: 'lane', x: q.x, y: q.y, ang: q.ang, len: q.reach, w: tune.width } : null),
});
