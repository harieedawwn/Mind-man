// Push: a shove for everything in front of him. No wound: the wall, the friend or the blow behind does the rest.
import { PI, angDiff, atan2, clamp, cos, dist, segDist, sin } from '../core/math.js';
import { shove } from '../core/forces.js';
import { changed } from '../core/loadout.js';
import { tell } from '../core/tool-events.js';
import { gesture, lineTo, pick, point, ringAt, seenHere } from './targets.js';
const tune = { cd: 5, range: 3.6, half: 0.95, far: 4, pullRange: 7, gap: 1.6, kick: 4.2 };

const pulls = (g) => changed(g, 'push', 'pull');
const range = (g) => (pulls(g) ? tune.pullRange : tune.range);
const things = (g) => [...seenHere(g), ...g.loot, ...g.decoys.filter((d) => dist(d.x - g.p.x, d.y - g.p.y) > 0.8)];
/** Toward the nearest thing in reach, else where he faces. */
function facing(g) {
  const o = pick(g, seenHere(g), null, range(g) + 0.7) || pick(g, things(g), null, range(g));
  return o ? atan2(o.y - g.p.y, o.x - g.p.x) : g.p.ang;
}
function inFront(g, ang) {
  const { p } = g;
  const half = changed(g, 'push', 'round') ? PI + 1 : tune.half;
  const near = (o) => dist(o.x - p.x, o.y - p.y) < range(g) + o.r;
  return things(g).filter((o) => near(o) && Math.abs(angDiff(atan2(o.y - p.y, o.x - p.x), ang)) < half);
}
function walls(g, ang) {
  const at = point(g, ang, tune.range / 2);
  return g.bars.filter((b) => segDist(at.x, at.y, b.x1, b.y1, b.x2, b.y2) < tune.range / 2);
}

export default {
  id: 'push',
  name: 'Push',
  line: 'Throws back whatever is in front of you',
  icon: '<path d="M11 3c7 7 7 19 0 26l4 3c9-9 9-23 0-32z"/><g transform="translate(-3 10)"><path d="M6 0l4 2 3 5-1 6H0l1-7z"/><path class="d" d="M3 6h2.500v4.500H3zM7.500 6H10v4.500H7.500z"/></g><g transform="translate(20.5 8) rotate(24 6.5 7)"><path class="t" d="M0 0h13v10.500L9.500 14h-6L0 10.500z"/><path class="d" d="M2 4.500h9v3H2z"/></g>',
  changes: [
    { id: 'round', name: 'Elbow Room', line: 'Pushes to all sides at once' },
    { id: 'pull', name: 'Hook', line: 'Pulls toward you instead' },
    { id: 'kick', name: 'Kick Off', line: 'Throws you back as well' },
  ],
  cd: tune.cd,
  held: true,
  use(g, ang) {
    const { p } = g;
    const a = ang ?? facing(g);
    const hit = inFront(g, a);
    const bars = pulls(g) ? [] : walls(g, a);
    const kick = changed(g, 'push', 'kick');
    if (!hit.length && !bars.length && !kick) return false;
    for (const o of hit) {
      const [dx, dy] = [o.x - p.x, o.y - p.y];
      if (pulls(g)) shove(g, o, atan2(-dy, -dx), clamp(dist(dx, dy) - tune.gap, 0, tune.pullRange) * (o.r > 0.7 ? 1.5 : 1));
      else shove(g, o, atan2(dy, dx), tune.far);
    }
    for (const b of bars) shove(g, b, a, tune.far);
    if (kick) shove(g, p, a + PI, tune.kick);
    gesture(g, a);
    g.cd.push = tune.cd;
    tell(g, 'push', p.x, p.y, { ang: a, r: range(g), round: changed(g, 'push', 'round') });
  },
  aim(g, ang) {
    const a = ang ?? facing(g);
    const side = (by) => lineTo(g, { x: g.p.x + cos(a + by) * range(g), y: g.p.y + sin(a + by) * range(g) });
    if (changed(g, 'push', 'round')) return [ringAt(g.p, range(g))];
    return [side(-tune.half * 0.7), side(tune.half * 0.7), ...inFront(g, a).map((o) => ringAt(o))];
  },
};
