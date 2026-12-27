// Swap: trade places with a guard or a chest. Without a direction it takes the nearest one.
import { TUNE } from '../content/tuning.js';
import { angDiff, atan2, cos, dist, sin } from '../core/math.js';
import { emit } from '../core/events.js';
import { isAwake, isHidden } from '../core/combat.js';
import { placeSafe } from '../core/move.js';
const tune = { cd: 5, range: 13, cone: 0.5 };

function target(g, ang) {
  const p = g.p;
  const things = [...g.guards.filter((q) => q.room === g.room && isAwake(q) && !isHidden(q)), ...g.loot];
  let best = null;
  let bestScore = Infinity;
  for (const o of things) {
    const d = dist(o.x - p.x, o.y - p.y);
    if (d > tune.range) continue;
    let score = d;
    if (ang !== null) {
      const off = Math.abs(angDiff(atan2(o.y - p.y, o.x - p.x), ang));
      if (off > tune.cone) continue;
      score = off * 10 + d * 0.25;
    }
    if (score >= bestScore) continue;
    best = o;
    bestScore = score;
  }
  return best;
}

export default {
  id: 'swap',
  name: 'Swap',
  key: 'KeyQ',
  icon: '<path class="t" d="M2 2h11l2 6-1 3 17 18-13-3L6 15 1 11z"/><path class="d" d="M2.500 5.500H9v3H2.500z"/><path d="M18 4l9-4-1 3 4 5-1 6-4 3-11 9L1 30l14-17z"/><path class="d" d="M22 7h2.500v4.500H22zM26 7h2.500v4.500H26z"/>',
  cd: tune.cd,
  held: true,
  use(g, ang) {
    const p = g.p;
    const o = target(g, ang);
    if (!o) return false;
    const { x, y } = p;
    const { x: x2, y: y2 } = o;
    placeSafe(g, p, x2, y2);
    placeSafe(g, o, x, y);
    p.vx = 0;
    p.vy = 0;
    p.inv = Math.max(p.inv, TUNE.safeAfterJump);
    p.act = 'cast';
    p.actT = 0;
    g.stop = 0.05;
    g.cd.swap = tune.cd;
    emit(g, 'swap', x, y, { x2, y2 });
  },
  aim(g, ang) {
    const p = g.p;
    const o = target(g, ang);
    if (o)
      return [
        { k: 'line', x: p.x, y: p.y, x2: o.x, y2: o.y },
        { k: 'ring', x: o.x, y: o.y, r: 1 },
      ];
    return ang === null ? [] : [{ k: 'line', x: p.x, y: p.y, x2: p.x + cos(ang) * 5, y2: p.y + sin(ang) * 5 }];
  },
};
