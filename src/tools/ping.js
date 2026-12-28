// Ping: a small bell flies until it meets stone and rings there. Whoever hears it looks there, and strikes there.
import { atan2, cos, dist, sin } from '../core/math.js';
import { changed } from '../core/loadout.js';
import { ring, tickRing } from '../core/lures.js';
import { blockedBy } from '../core/move.js';
import { gesture, lineTo, nearest, ringAt, seenHere } from './targets.js';
const tune = { cd: 6, range: 11, step: 0.25, size: 0.2, echoes: 3, every: 1.3, waits: 6 };

/** Where it comes down. A Cat Bell stops at the first guard it meets. */
function flight(g, ang) {
  const { p } = g;
  const sticks = changed(g, 'ping', 'cat');
  let at = { x: p.x, y: p.y };
  for (let d = tune.step; d <= tune.range; d += tune.step) {
    const next = { x: p.x + cos(ang) * d, y: p.y + sin(ang) * d };
    if (blockedBy(g, next.x, next.y, tune.size)) break;
    at = next;
    const q = sticks && seenHere(g).find((o) => dist(o.x - at.x, o.y - at.y) < o.r + 0.5);
    if (q) return { at: { x: q.x, y: q.y }, q };
  }
  return { at, q: null };
}
/** By itself it flies past the nearest guard, so that he turns his back. */
function past(g) {
  const q = nearest(seenHere(g), g.p.x, g.p.y, tune.range + 2);
  return q ? atan2(q.y - g.p.y, q.x - g.p.x) : g.p.ang;
}

export default {
  id: 'ping',
  name: 'Ping',
  line: 'A sound over there, and guards turn to it',
  icon: '<g transform="rotate(20 10 11)"><path d="M10 0c5 0 7 4 7 8v5l3 4v2H0v-2l3-4V8c0-4 2-8 7-8z"/><path d="M9 19h7c0 3-1.500 4.500-3.500 4.500S9 22 9 19z"/></g><path d="M22 2l3-2.500c3 3 5 6 5.500 10l-4 .5c-.5-3-2-5.500-4.500-8z"/><g transform="translate(19 18) rotate(-14 6.5 7)"><path class="t" d="M0 0h13v10.500L9.500 14h-6L0 10.500z"/><path class="d" d="M2 4.500h9v3H2z"/></g>',
  changes: [
    { id: 'echo', name: 'Echo', line: 'Rings three times' },
    { id: 'cat', name: 'Cat Bell', line: 'Sticks to a guard and turns the others on him' },
    { id: 'fuse', name: 'Slow Fuse', line: 'Lies still and rings when you press again' },
  ],
  cd: tune.cd,
  held: true,
  ready: (g) => !!g.bell?.waits,
  active: (g) => !!g.bell?.waits,
  reset(g) {
    g.bell = null;
    g.ring = null;
  },
  use(g, ang) {
    if (g.bell?.waits) {
      ring(g, g.bell.x, g.bell.y);
      g.bell = null;
      return;
    }
    const a = ang ?? past(g);
    const { at, q } = flight(g, a);
    gesture(g, a);
    g.cd.ping = tune.cd;
    if (changed(g, 'ping', 'fuse')) {
      g.bell = { ...at, t: tune.waits, left: 0, waits: true };
      return;
    }
    ring(g, at.x, at.y, q);
    if (changed(g, 'ping', 'echo')) g.bell = { ...at, t: tune.every, left: tune.echoes - 1, waits: false };
  },
  tick(g, dt) {
    tickRing(g, dt);
    const b = g.bell;
    if (!b || (b.t -= dt) > 0) return;
    ring(g, b.x, b.y);
    b.t = tune.every;
    b.left--;
    if (b.left <= 0) g.bell = null;
  },
  aim(g, ang) {
    const { at } = flight(g, ang ?? past(g));
    return [lineTo(g, at), ringAt(at)];
  },
};
