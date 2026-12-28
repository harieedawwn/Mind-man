// Tether: a rope between two things. Whoever moves drags the other; a charge that runs out of rope ends badly for someone.
import { angDiff, atan2, clamp, cos, dist, sin } from '../core/math.js';
import { breakGuard, breakSeal, isHidden } from '../core/combat.js';
import { breakColumn } from '../core/columns.js';
import { stun } from '../core/forces.js';
import { changed } from '../core/loadout.js';
import { moveBody } from '../core/move.js';
import { GUARDS } from '../core/registry.js';
import { tell } from '../core/tool-events.js';
import { lasting } from '../core/worn.js';
import { shareOf } from '../core/perks.js';
import { gesture, lineTo, nearest, pick, ringAt, seenHere, worst } from './targets.js';
const tune = { cd: 9, life: 7, range: 11, reach: 9, short: 2.5, long: 4.5, tears: 13, pull: 15, fast: 6, own: 3.5, reel: 2.2, tight: 1.5 };

const stones = (g) => [...g.columns, ...g.seals].filter((o) => o.hp > 0);
/** The two ends: the one he means, and the best partner near it. A lone chest is tied to himself. */
function ends(g, ang) {
  const guards = seenHere(g);
  const a = (ang === null && worst(g, tune.range, guards)) || pick(g, [...guards, ...g.loot], ang, tune.range);
  if (!a) return null;
  if (changed(g, 'tether', 'self')) return [a, g.p];
  const from = (list) => nearest(list.filter((o) => o !== a), a.x, a.y, tune.reach); // prettier-ignore
  const b = from(guards) || (a.type && (from(stones(g)) || from(g.loot))) || g.p;
  return [a, b];
}
const isFixed = (g, o) => o.hp !== undefined || o.still > 0 || (o.type && o.st === 'fire' && !GUARDS[o.type].steers);
function isThere(g, o) {
  if (o === g.p) return true;
  if (o.type) return g.guards.includes(o) && !o.felled;
  return o.hp === undefined ? g.loot.includes(o) : o.hp > 0;
}
const isCharging = (q) => q.type && GUARDS[q.type].steers && q.st === 'fire' && q.v > tune.fast && !(q.still > 0);
/** A charge at the end of the rope: whoever is tied to it pays. Stone or a guard held still: he does. */
function yank(g, q, o) {
  const away = atan2(q.y - o.y, q.x - o.x);
  if (Math.abs(angDiff(q.ang, away)) > 1.3) return false;
  tell(g, 'snap', q.x, q.y, { x2: o.x, y2: o.y });
  g.rope = null;
  if (o.type && !isFixed(g, o)) {
    breakGuard(g, o, q.ang, q);
    stun(g, q);
    return true;
  }
  breakGuard(g, q, q.ang);
  if (g.seals.includes(o)) breakSeal(g, o, q.ang, q);
  else if (g.columns.includes(o)) breakColumn(g, o.x, o.y, 0, q.ang);
  return true;
}
const weight = (g, o) => {
  if (isFixed(g, o)) return 0;
  if (o === g.p) return shareOf(g, 'heel');
  return o.type ? (isCharging(o) ? 0.02 : 1 / (1 + o.r)) : 4;
};
function haul(g, r, d, dt) {
  const [wa, wb] = [weight(g, r.a), weight(g, r.b)];
  if (!(wa + wb)) return;
  const by = Math.min(d - r.len, tune.pull * dt) / (wa + wb);
  const [cx, cy] = [(r.b.x - r.a.x) / d, (r.b.y - r.a.y) / d];
  if (wa && !(r.a.type && isHidden(r.a))) moveBody(g, r.a, cx * by * wa, cy * by * wa);
  if (wb && !(r.b.type && isHidden(r.b))) moveBody(g, r.b, -cx * by * wb, -cy * by * wb);
}

export default {
  id: 'tether',
  name: 'Tether',
  line: 'Ties two things together',
  icon: '<path d="M4 15h5c0 7 2 10 7 10s7-3 7-10h5c0 10-4 15-12 15S4 25 4 15z"/><g transform="translate(-1 3) rotate(-8 6.5 7)"><path class="t" d="M0 0h13v10.500L9.500 14h-6L0 10.500z"/><path class="d" d="M2 4.500h9v3H2z"/></g><g transform="translate(20 3) rotate(8 6.5 7)"><path class="t" d="M0 0h13v10.500L9.500 14h-6L0 10.500z"/><path class="d" d="M2 4.500h9v3H2z"/></g>',
  changes: [
    { id: 'reel', name: 'Winch', line: 'The rope grows shorter and shorter' },
    { id: 'self', name: 'Own End', line: 'You hold the other end' },
    { id: 'fate', name: 'Shared Fate', line: 'A blow to one end is felt at the other' },
  ],
  cd: tune.cd,
  held: true,
  active: (g) => !!g.rope,
  reset(g) {
    g.rope = null;
  },
  use(g, ang) {
    const two = ends(g, ang);
    if (!two) return false;
    const [a, b] = two;
    const life = tune.life * lasting(g);
    const len = changed(g, 'tether', 'self') ? tune.own : clamp(dist(a.x - b.x, a.y - b.y), tune.short, tune.long);
    g.rope = { a, b, len, life, full: life, reels: changed(g, 'tether', 'reel'), shared: changed(g, 'tether', 'fate') };
    gesture(g, a === g.p ? null : atan2(a.y - g.p.y, a.x - g.p.x));
    g.cd.tether = tune.cd;
    tell(g, 'tie', a.x, a.y, { x2: b.x, y2: b.y });
  },
  tick(g, dt) {
    const r = g.rope;
    if (!r) return;
    r.life -= dt;
    if (r.reels) r.len = Math.max(tune.tight, r.len - tune.reel * dt);
    const d = dist(r.a.x - r.b.x, r.a.y - r.b.y);
    if (r.life <= 0 || d > tune.tears || !isThere(g, r.a) || !isThere(g, r.b)) {
      g.rope = null;
      return;
    }
    if (d <= r.len) return;
    if (r.b !== g.p && isCharging(r.a) && yank(g, r.a, r.b)) return;
    if (r.b !== g.p && isCharging(r.b) && yank(g, r.b, r.a)) return;
    haul(g, r, d, dt);
  },
  aim(g, ang) {
    const two = ends(g, ang);
    if (!two) return ang === null ? [] : [lineTo(g, { x: g.p.x + cos(ang) * 5, y: g.p.y + sin(ang) * 5 })];
    const [a, b] = two;
    return [{ k: 'line', x: a.x, y: a.y, x2: b.x, y2: b.y }, ringAt(a), ringAt(b, 0.7)];
  },
};
