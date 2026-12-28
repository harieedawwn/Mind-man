// What guards take for the hero: his running shape (Decoy), a sound (Ping), the bag on the floor. quarry() is asked by senses.js.
import { TUNE } from '../content/tuning.js';
import { GUARDS } from './registry.js';
import { angDiff, atan2, cos, dist, sin } from './math.js';
import { burst } from './forces.js';
import { moveBody, placeSafe } from './move.js';
import { isUnseen } from './worn.js';
import { CONE, FEEL, isSure, noise, sight } from './senses.js';
import { tell } from './tool-events.js';
const RING = 0.9; // seconds a sound holds the eyes of a guard who already hunts
const HEARD = 14; // metres
const CLOSE = 2.2; // nearer than this a guard is not fooled by a shape further away
const PULLED = 2.4; // m/s in the ring of a Lodestar
const NOBODY = { x: 1e6, y: 1e6 };

export function addDecoy(g, x, y, ang, life, more) {
  const d = { x, y, r: TUNE.radius, ang, life, full: life, v: TUNE.speed, walk: 0, still: 0, burst: false, own: false, ...more };
  placeSafe(g, d, x, y);
  g.decoys.push(d);
  tell(g, 'decoy', d.x, d.y, { ang });
  return d;
}
/** Struck: smoke, and whoever struck it knows. */
export function popDecoy(g, d, by) {
  d.life = 0;
  if (by?.mind) by.mind.fooled ||= 'air';
  noise(g, 'tool', d.x, d.y, -2);
  tell(g, 'pop', d.x, d.y);
  if (d.burst) burst(g, d.x, d.y, 3, 3);
}
/** Every blow asks this: which shapes does it cut? */
export function strikeDecoys(g, q, gapTo) {
  for (const d of g.decoys) if (d.life > 0 && gapTo(d, d.r) < 0) popDecoy(g, d, q);
}
function touched(g, d, dt) {
  for (const q of g.guards) {
    if (q.st !== 'fire' || q.still > 0 || q.room !== g.room) continue;
    const def = GUARDS[q.type];
    const gap = dist(d.x - q.x, d.y - q.y);
    if (def.steers && gap < q.r + d.r) return popDecoy(g, d, q);
    if (def.spaced || !(gap < def.tune.radius)) continue;
    if (gap < 1.4) return popDecoy(g, d, q); // his ring closes on smoke
    moveBody(g, d, ((q.x - d.x) / gap) * PULLED * dt, ((q.y - d.y) / gap) * PULLED * dt);
  }
}
export function tickDecoys(g, dt) {
  for (const d of g.decoys) {
    d.life -= dt;
    if (d.still > 0) d.still -= dt;
    else if (d.v > 0) {
      const [x, y] = [d.x, d.y];
      moveBody(g, d, cos(d.ang) * d.v * dt, sin(d.ang) * d.v * dt);
      const got = dist(d.x - x, d.y - y);
      d.walk += got;
      if (got < d.v * dt * 0.3) d.v = 0; // it ran into something and stands there
    }
    touched(g, d, dt);
  }
  if (g.decoys.some((d) => d.life <= 0)) g.decoys = g.decoys.filter((d) => d.life > 0);
}

/** A sound at a place, or carried by a guard: then his friends turn on him. */
export function ring(g, x, y, bearer = null) {
  noise(g, 'crash', x, y);
  g.ring = { x, y, by: bearer ? bearer.id : -1, t: bearer ? RING * 3 : RING };
  tell(g, 'ping', x, y);
}
export function tickRing(g, dt) {
  if (g.ring && (g.ring.t -= dt) <= 0) g.ring = null;
}
function rung(g, q) {
  const n = g.ring;
  if (!n || !isSure(q.mind) || n.by === q.id) return null;
  const at = n.by >= 0 ? g.guards.find((o) => o.id === n.by) || n : n;
  return dist(at.x - q.x, at.y - q.y) < HEARD ? at : null;
}
function shape(g, q) {
  const { look, mood } = q.mind;
  const own = isUnseen(g, q) ? Infinity : dist(g.p.x - q.x, g.p.y - q.y);
  const [half, far] = CONE[mood];
  let best = null;
  let bestD = Infinity;
  for (const d of [...g.decoys, ...(g.fallen ? [g.fallen] : [])]) {
    const gap = dist(d.x - q.x, d.y - q.y);
    if (gap >= bestD || gap > far || (own < CLOSE && own < gap)) continue;
    if (gap > FEEL && Math.abs(angDiff(atan2(d.y - q.y, d.x - q.x), look)) > half) continue;
    if (!sight(g, q.x, q.y, d.x, d.y)) continue;
    best = d;
    bestD = gap;
  }
  return best;
}
/** Whom this guard takes for the hero right now: { x, y }. m.lured tells whether it is somebody else; m.rung: he only hears it. */
export function quarry(g, q) {
  const m = q.mind;
  const sound = rung(g, q);
  const seen = sound || shape(g, q);
  if (!!seen !== !!m.lured) m.clearT = 0; // another thing to look at
  m.lured = !!seen;
  m.rung = !!sound;
  return seen || (isUnseen(g, q) ? NOBODY : g.p);
}
