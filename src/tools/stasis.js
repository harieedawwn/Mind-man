// Stasis: time stands still for one guard, whatever he is doing, or for one of his own things. Then it goes on where it stopped.
import { dist } from '../core/math.js';
import { isHidden } from '../core/combat.js';
import { freeze } from '../core/forces.js';
import { changed } from '../core/loadout.js';
import { tell } from '../core/tool-events.js';
import { gesture, guardsHere, lineTo, pick, point, ringAt, worst } from './targets.js';
const tune = { cd: 9, range: 12, hold: 2.5, wide: 4, share: 0.6, self: 1.6, stare: 0.35, most: 3.6 };

/** The one under the floor is where his blow will come up. */
const spot = (q) => (isHidden(q) ? { x: q.tx, y: q.ty, r: 1, q, st: q.st } : { x: q.x, y: q.y, r: q.r, q, st: q.st });
const wall = (b) => ({ x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2, r: 1, thing: b });
const shape = (d) => ({ x: d.x, y: d.y, r: d.r, thing: d });
function target(g, ang) {
  const guards = guardsHere(g).filter((q) => !(q.still > 0)).map(spot); // prettier-ignore
  if (ang === null) return worst(g, tune.range, guards);
  return pick(g, [...guards, ...g.bars.map(wall), ...g.decoys.map(shape)], ang, tune.range);
}

export default {
  id: 'stasis',
  name: 'Stasis',
  line: 'Stops time for one guard or one blow',
  icon: '<path class="t" d="M1 0h30v24l-8 8H9l-8-8z"/><path class="d" d="M5 11h22v6H5z"/><path d="M8 5h6v24H8zM18 5h6v24h-6z"/>',
  changes: [
    { id: 'wide', name: 'Still Room', line: 'Those near him stop too, not as long' },
    { id: 'self', name: 'Stone Skin', line: 'Stops you: nothing can hurt you' },
    { id: 'stare', name: 'Long Stare', line: 'Lasts longer while you stand still' },
  ],
  cd: tune.cd,
  held: true,
  active: (g) => !!g.stare || g.worn?.held > 0,
  reset(g) {
    g.stare = null;
  },
  use(g, ang) {
    const { p } = g;
    if (changed(g, 'stasis', 'self')) {
      g.worn.held = tune.self;
      p.inv = Math.max(p.inv, tune.self);
      g.cd.stasis = tune.cd;
      gesture(g);
      return tell(g, 'still', p.x, p.y);
    }
    const o = target(g, ang);
    if (!o) return false;
    gesture(g);
    g.cd.stasis = tune.cd;
    if (o.thing) {
      o.thing.life += tune.hold;
      o.thing.full += tune.hold;
      if (o.thing.still !== undefined) o.thing.still = tune.hold;
      return tell(g, 'still', o.x, o.y);
    }
    const stare = changed(g, 'stasis', 'stare');
    freeze(g, o.q, stare ? tune.stare : tune.hold);
    if (stare) g.stare = { q: o.q, left: tune.most };
    if (!changed(g, 'stasis', 'wide')) return;
    for (const q of guardsHere(g)) if (q !== o.q && dist(q.x - o.x, q.y - o.y) < tune.wide) freeze(g, q, tune.hold * tune.share);
  },
  tick(g, dt) {
    const s = g.stare;
    if (!s) return;
    s.left -= dt;
    const moves = dist(g.p.vx, g.p.vy) > 0.6;
    if (s.left > 0 && s.q.still > 0 && !(moves && s.left < tune.most - 0.8)) s.q.still = Math.max(s.q.still, tune.stare);
    else g.stare = null;
  },
  aim(g, ang) {
    if (changed(g, 'stasis', 'self')) return [ringAt(g.p)];
    const o = target(g, ang);
    if (o) return [lineTo(g, o), ringAt(o, o.r + 0.4)];
    return ang === null ? [] : [lineTo(g, point(g, ang, 5))];
  },
};
