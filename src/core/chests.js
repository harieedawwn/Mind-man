// Chests on the floor and on his back: crate, strongbox, reliquary. Taking one, lifting a heavy one, losing one to a blow.
import { TUNE } from '../content/tuning.js';
import { cos, dist, sin } from './math.js';
import { emit } from './events.js';
import { addFocus, checkDoor } from './combat.js';
import { blockedBy, placeSafe } from './move.js';
const FLIES = 2.8; // metres a chest is thrown
const LIES = 0.7; // seconds before it can be taken again
const heavy = (c) => c.kind !== 'crate' && !c.loose; // one that was on his back already is quickly up again

/** Gives every chest of a new job its kind and its seed. Kinds come from the room (blueprint.js) or, in a building made by hand, from its size. */
export function markChests(g) {
  g.carried = [];
  g.lift = null; // the heavy chest he is taking up: { x, y, t }
  const drawn = g.level.rooms.flatMap((r) => [...(r.loot || []), ...(r.big || [])]);
  g.loot.forEach((c, i) => {
    c.kind = drawn.find(([x, y]) => x === c.x && y === c.y)?.[3] || (c.prize ? 'reliquary' : 'crate');
    c.seed = (Math.imul(g.seed + 1, 2654435761) ^ Math.imul(i + 1, 40503)) >>> 0;
  });
}
function weigh(g, by) {
  g.bag += by;
  g.value += by;
}
function take(g, c) {
  g.loot = g.loot.filter((o) => o !== c);
  g.carried.push({ kind: c.kind, v: c.v, seed: c.seed });
  weigh(g, c.v);
  if (!c.loose) addFocus(g, TUNE.chest);
  emit(g, c.prize ? 'prize' : 'loot', c.x, c.y, { v: c.v, kind: c.kind });
  if (!c.prize) return;
  g.prize = true;
  if (g.level.prizeRoom >= 0) checkDoor(g, g.level.prizeRoom);
}
/** Crates in passing. A heavy one only while he stands still beside it; walking off lets it sink back. */
export function pickUp(g, dt) {
  const { p } = g;
  let near = null;
  for (const c of g.loot) {
    if (dist(c.x - p.x, c.y - p.y) >= TUNE.pickUp || c.free > g.t) continue;
    if (heavy(c)) near ||= c;
    else take(g, c);
  }
  const still = dist(p.vx, p.vy) < TUNE.still;
  const same = near && g.lift && g.lift.x === near.x && g.lift.y === near.y;
  if (!near || (g.lift && !same)) g.lift = null;
  if (!near) return;
  if (!still) {
    if (g.lift && (g.lift.t -= dt * 2) <= 0) g.lift = null;
    return;
  }
  if (!g.lift) {
    g.lift = { x: near.x, y: near.y, t: 0 };
    emit(g, 'lift', near.x, near.y);
  }
  g.lift.t += dt;
  if (g.lift.t < TUNE.lift) return;
  g.lift = null;
  take(g, near);
}
/** Puts a chest on the floor near (x, y), thrown along ang, where he can walk to it. */
export function drop(g, chest, x, y, ang) {
  const room = g.level.roomAt(x, y);
  let [tx, ty] = [x, y];
  search: for (const far of [FLIES, FLIES * 0.6, 1]) {
    for (const by of [0, 0.7, -0.7, 1.5, -1.5, 2.4, -2.4, 3.1]) {
      const [cx, cy] = [x + cos(ang + by) * far, y + sin(ang + by) * far];
      if (blockedBy(g, cx, cy, TUNE.radius) || (room >= 0 && g.level.roomAt(cx, cy, 0.5) !== room)) continue;
      [tx, ty] = [cx, cy];
      break search;
    }
  }
  const c = {
    r: TUNE.radius,
    v: chest.v,
    kind: chest.kind,
    seed: chest.seed,
    prize: chest.kind === 'reliquary',
    loose: true,
    fromX: x,
    fromY: y,
    born: g.t,
    free: g.t + LIES,
  };
  placeSafe(g, c, tx, ty);
  g.loot.push(c);
  emit(g, 'spill', x, y, { x2: c.x, y2: c.y, v: c.v, kind: c.kind });
}
/** A blow knocks the best chest off his back. */
export function spill(g, ang) {
  const best = g.carried.reduce((a, c) => (!a || c.v > a.v ? c : a), null);
  if (!best) return;
  g.carried = g.carried.filter((c) => c !== best);
  weigh(g, -best.v);
  g.prize = g.carried.some((c) => c.kind === 'reliquary');
  drop(g, best, g.p.x, g.p.y, ang);
}
/** As if he had taken this much: for the dev page. */
export function fill(g, worth) {
  g.carried = [];
  for (let left = worth; left > 0; left -= 300)
    g.carried.push({ kind: left < 300 ? 'crate' : 'reliquary', v: Math.min(left, 300), seed: left });
  weigh(g, worth - g.value);
}
