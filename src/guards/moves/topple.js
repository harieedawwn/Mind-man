// Topple: the Pillar falls full length, then lies there for 60% of his rest as a wall that stops bodies, sight and blows.
import { cos, dist, segDist, sin } from '../../core/math.js';
import { emit } from '../../core/events.js';
import { isHidden, reach, strike } from '../../core/combat.js';
import { settle } from '../../core/move.js';
import { noise, sight } from '../../core/senses.js';
import { PILLAR_HALF, nearDoor } from '../../core/things.js';
import { brain, toHero, turn } from '../brain.js';
import headsman from '../headsman.js';
const tune = { ...headsman.tune, lock: 1.1, commit: 0.55, fire: 0.35, rest: 2.4, length: 5, width: 1.7, hit: 0.55 };
const CAUSE = 'Pinned by the Pillar';

/** Shorten the fall so he never lands inside a wall, stone, or onto a door line. */
function fallReach(g, q) {
  const c = cos(q.ang);
  const s = sin(q.ang);
  const max = reach(g, q.x, q.y, q.ang, tune.length, tune.width, q);
  for (let d = 0.6; d < max; d += 0.2) {
    const px = q.x + c * d;
    const py = q.y + s * d;
    if (nearDoor(g, px, py, 0.9) || !g.level.isFloor(px + c * 0.35, py + s * 0.35)) return Math.max(0.8, d);
  }
  return Math.max(0.8, max);
}

export default brain({
  ...headsman,
  id: 'headsman.plinths',
  name: 'The Pillar',
  move: 'topple',
  keep: 3.8,
  tune,
  dare(g, q, d) {
    const m = q.mind;
    if (d > tune.length + 0.5 || m.unseen > 0.6) return '';
    const clean = sight(g, q.x, q.y, m.ax, m.ay, true);
    if (!clean) return '';
    if (d < tune.length && m.waited > 0.3) return 'he stands in my shadow';
    return m.waited > 3 ? 'waited long enough' : '';
  },
  aimAt(g, q) {
    q.reach = fallReach(g, q);
  },
  track(g, q, dt) {
    turn(q, toHero(g, q), q.p < 0.8 ? 5.5 : 2.2, dt);
    q.reach = fallReach(g, q);
  },
  hold(g, q) {
    q.reach = Math.min(q.reach, fallReach(g, q));
  },
  begin(g, q) {
    q.front = 0;
    return { len: q.reach, w: tune.width, v: 26 };
  },
  fire(g, q) {
    if (q.front >= 1 || q.p < tune.hit) return;
    this.hold(g, q);
    q.front = 1; // now lying on the floor as temporary stone
    const c = cos(q.ang);
    const s = sin(q.ang);
    const [mx, my] = [q.x + c * q.reach * 0.5, q.y + s * q.reach * 0.5];
    noise(g, 'crash', mx, my, q.id);
    emit(g, 'crash', mx, my, { ang: q.ang });
    const gapTo = (o, r) => {
      const along = (o.x - q.x) * c + (o.y - q.y) * s;
      const side = Math.abs((o.y - q.y) * c - (o.x - q.x) * s);
      const dAlong = Math.max(-along, along - q.reach);
      const dSide = side - tune.width / 2;
      return (dAlong > 0 && dSide > 0 ? dist(dAlong, dSide) : Math.max(dAlong, dSide)) - r;
    };
    strike(g, q, { gapTo, cause: CAUSE, ang: q.ang });
    const m = q.mind;
    if (!q.hit && !m.fooled && q.reach < tune.length && q.reach < dist(m.ax - q.x, m.ay - q.y) - 0.8) m.fooled = 'stone';
    const [lx, ly] = [q.x + c * q.reach, q.y + s * q.reach];
    if (segDist(g.p.x, g.p.y, q.x, q.y, lx, ly) < PILLAR_HALF + g.p.r + 0.1) settle(g, g.p);
    for (const o of g.guards) {
      if (o === q || o.felled || o.still > 0 || isHidden(o)) continue;
      if (segDist(o.x, o.y, q.x, q.y, lx, ly) < PILLAR_HALF + o.r + 0.1) settle(g, o);
    }
  },
  warn: (q, ph) => (ph < 2 || q.front < 1 ? { k: 'lane', x: q.x, y: q.y, ang: q.ang, len: q.reach, w: tune.width } : null),
});
