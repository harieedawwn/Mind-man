// Barrier: a short stone wall in front of the hero. Stops strikes, charges, shapes and bodies until it sinks.
import art from './art/barrier.js';
import { PI, cos, segDist, sin } from '../core/math.js';
import { breakGuard } from '../core/combat.js';
import { emit } from '../core/events.js';
import { shove } from '../core/forces.js';
import { changed } from '../core/loadout.js';
import { settle } from '../core/move.js';
import { GUARDS } from '../core/registry.js';
import { lasting } from '../core/worn.js';
import { gesture, toDanger } from './targets.js';
const tune = { cd: 7, life: 5, ahead: 1.4, half: 1.5, danger: 11, waits: 16, near: 1.1, throw: 3 };

function wall(g, ang) {
  const a = ang ?? toDanger(g, tune.danger);
  const x = g.p.x + cos(a) * tune.ahead;
  const y = g.p.y + sin(a) * tune.ahead;
  const nx = -sin(a) * tune.half;
  const ny = cos(a) * tune.half;
  return { x1: x + nx, y1: y + ny, x2: x - nx, y2: y - ny, ang: a, x, y };
}
/** Whose blow ended in this wall just now: a charge that crashed, or a strike along the floor that got no further. */
function struckBy(g, b) {
  return g.guards.find((q) => {
    if (q.crash > 0) return q.crash === GUARDS[q.type].tune.crash && segDist(q.x, q.y, b.x1, b.y1, b.x2, b.y2) < q.r + 0.5;
    if (q.st !== 'fire' || !(q.front > 0) || q.front < q.reach) return false;
    const [x, y] = [q.x + cos(q.ang) * q.reach, q.y + sin(q.ang) * q.reach];
    return segDist(x, y, b.x1, b.y1, b.x2, b.y2) < 0.6;
  });
}

export default {
  id: 'barrier',
  name: 'Barrier',
  line: 'A wall that stops blows and bodies',
  icon: art,
  changes: [
    { id: 'mirror', name: 'Mirror', line: 'Shatters under a blow and gives it back' },
    { id: 'heave', name: 'Upheaval', line: 'Throws back whoever stands where it rises' },
    { id: 'patient', name: 'Patience', line: 'Stays until something strikes it' },
  ],
  cd: tune.cd,
  held: true,
  use(g, ang) {
    const { x1, y1, x2, y2, ang: a, x, y } = wall(g, ang);
    const waits = changed(g, 'barrier', 'patient');
    if (waits) g.bars = g.bars.filter((b) => !b.waits);
    const life = waits ? tune.waits : tune.life * lasting(g);
    g.bars.push({ x1, y1, x2, y2, life, full: life, waits, shove: null });
    gesture(g, a);
    g.cd.barrier = tune.cd;
    emit(g, 'barrier', x, y, { ang: a });
    if (!changed(g, 'barrier', 'heave')) return;
    for (const q of g.guards) {
      if (segDist(q.x, q.y, x1, y1, x2, y2) > tune.near + q.r) continue;
      settle(g, q); // the wall has come up under him
      shove(g, q, a, tune.throw);
    }
  },
  tick(g) {
    const mirror = changed(g, 'barrier', 'mirror');
    for (const b of g.bars) {
      if (!mirror && !b.waits) continue;
      const q = struckBy(g, b);
      if (!q) continue;
      b.life = Math.min(b.life, b.waits ? 0.4 : 0);
      b.waits = false;
      if (mirror) breakGuard(g, q, q.ang + PI);
    }
  },
  aim(g, ang) {
    const { x1, y1, x2, y2 } = wall(g, ang);
    return [{ k: 'line', x: x1, y: y1, x2, y2 }];
  },
};
