// Being thrown, stunned and held still: what tools and gear do to bodies without a blow. Nobody is ever wounded here.
import { guardOf } from './registry.js';
import { angDiff, atan2, clamp, cos, dist, sin } from './math.js';
import { isAwake, isHidden } from './combat.js';
import { moveBody, settle } from './move.js';
import { noise } from './senses.js';
import { takeSlot } from './director.js';
import { tell } from './tool-events.js';
const THROW = 0.32; // seconds a throw lasts
const HEAVY = 0.7; // a guard wider than this flies less far
const HARD = 3.5; // m/s that is left when he meets something solid: enough to stun
const STUN = 1.4;
const BEND = 1; // radians a charge is turned at most

/** In the middle of a blow a guard stands as if grown into the floor. */
export const isRooted = (q) => q.still > 0 || q.st === 'fire';
const movable = (q) => isAwake(q) && !q.felled && !isHidden(q);

/** Throws a body `far` metres. A charge is turned instead. Returns false when it stays where it is. */
export function shove(g, o, ang, far) {
  if (o.type) {
    if (!movable(o) || o.still > 0) return false;
    if (o.st === 'fire') {
      if (!guardOf(o).steers) return false;
      o.ang += clamp(angDiff(ang, o.ang), -BEND, BEND);
      return true;
    }
    if (o.r > HEAVY) far *= 0.65;
  }
  o.shove = { ang, v: (2 * far) / THROW, t: THROW };
  return true;
}
/** Throws everyone near a point away from it. */
export function burst(g, x, y, r, far) {
  tell(g, 'push', x, y, { r });
  for (const o of [...g.guards, ...g.decoys]) {
    if (dist(o.x - x, o.y - y) < r + o.r) shove(g, o, atan2(o.y - y, o.x - x), far);
  }
}
/** He is out of breath for a moment. No wound: only a borrowed blow makes one. */
export function stun(g, q, seconds = STUN) {
  if (q.felled || q.broken > 0) return;
  Object.assign(q, { broken: seconds, crash: 0, st: 'rest', time: 0.4, hurt: 0, v: 0, shove: null });
  noise(g, 'crash', q.x, q.y, q.id);
  tell(g, 'thud', q.x, q.y);
}
function fly(g, o, dt) {
  const { ang, t } = o.shove;
  const v = o.shove.v * (t / THROW);
  const hit = moveBody(g, o, cos(ang) * v * dt, sin(ang) * v * dt);
  o.shove.t -= dt;
  if (o.shove.t <= 0) o.shove = null;
  if (!o.type) return;
  if (hit && v > HARD) return stun(g, o);
  const other = g.guards.find((q) => q !== o && movable(q) && !isRooted(q) && dist(q.x - o.x, q.y - o.y) < q.r + o.r);
  if (!other || v < HARD) return;
  stun(g, other);
  stun(g, o);
}
/** A pushed barrier slides and takes along whoever stands in its way. */
function slide(g, b, dt) {
  const { ang, t } = b.shove;
  const by = b.shove.v * (t / THROW) * dt;
  const [dx, dy] = [cos(ang) * by, sin(ang) * by];
  b.shove.t -= dt;
  const free = [0.1, 0.5, 0.9].every((k) => g.level.isFloor(b.x1 + (b.x2 - b.x1) * k + dx * 3, b.y1 + (b.y2 - b.y1) * k + dy * 3));
  if (!free || b.shove.t <= 0) b.shove = null;
  if (!free) return;
  Object.assign(b, { x1: b.x1 + dx, y1: b.y1 + dy, x2: b.x2 + dx, y2: b.y2 + dy });
  for (const q of g.guards) if (movable(q) && !isRooted(q)) settle(g, q);
}

const WAITS = 0.05;
const PATIENT = 1.5; // seconds a blow that was stopped waits for its turn
/** Holds a guard outside of time. */
export function freeze(g, q, seconds) {
  if (q.still > 0) return; // not twice in a row, or he would never come back
  q.still = seconds;
  tell(g, 'still', q.x, q.y, { id: q.id });
}
/** Called once per slice for every guard. True: time does not pass for him. */
export function isHeld(g, q, dt) {
  if (!(q.still > 0)) return false;
  q.still -= dt;
  if (q.still > 0) return true;
  // a blow that comes back into time still keeps its distance from the others
  if (q.st === 'commit' && guardOf(q).spaced && !takeSlot(g, q.time)) {
    q.mind.queued += WAITS;
    if (q.mind.queued < PATIENT) {
      q.still = WAITS;
      return true;
    }
    Object.assign(q, { st: 'idle', p: 0, time: 0 }); // the others always came first: he lets it be, as in brain.js
    Object.assign(q.mind, { ready: 1, plan: 0 });
  }
  q.still = 0;
  tell(g, 'thaw', q.x, q.y);
  return false;
}
export function tickForces(g, dt) {
  for (const o of [...g.guards, ...g.loot, ...g.decoys, g.p]) if (o.shove) fly(g, o, dt);
  for (const b of g.bars) if (b.shove) slide(g, b, dt);
}
/** Who shares his wound because a rope of Shared Fate ties them? */
export function partner(g, q) {
  const r = g.rope;
  if (!r?.shared || (r.a !== q && r.b !== q)) return null;
  const o = r.a === q ? r.b : r.a;
  return o.type ? o : null;
}
