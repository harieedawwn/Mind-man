// The cycle every guard runs: idle, lock (still tracking), commit (aim fixed), fire, rest (the opening). No drawing.
// A guard is brain({ id, name, r, keep, pace, spaced, tune, ... }) with these optional parts:
//   aimAt(g, q)   start of lock     track(g, q, dt)  during lock     begin(g, q)  start of fire, returns strike event fields
//   fire(g, q, dt) during fire      steers  true: fire moves the body itself      hidden(q)     warn(q, phase) floor shape
import { angDiff, approach, atan2, clamp, cos, dist, sin } from '../core/math.js';
import { emit } from '../core/events.js';
import { moveBody, placeSafe } from '../core/move.js';
import { takeSlot } from '../core/director.js';
import { isHidden } from '../core/combat.js';
const HEAT = 0.14; // each harder run shortens the waits by this much
const ROOM_EDGE = 1;
const BACK = 3; // metres per second when a charge or a swap has taken him out of his room
const LOST = 2; // seconds after which he is put back

export const turn = (q, a, rate, dt) => {
  q.ang += angDiff(a, q.ang) * approach(rate, dt);
};
export const toHero = (g, q) => atan2(g.p.y - q.y, g.p.x - q.x);

function enter(g, q, tune, st) {
  q.st = st;
  q.time = tune[st];
  q.p = 0;
  if (st === 'lock') emit(g, 'windup', q.x, q.y, { type: q.type, id: q.id });
  if (st === 'commit') emit(g, 'commit', q.x, q.y, { type: q.type, id: q.id });
}
/** Speed wanted along the line to the hero: come closer, back off, or stand. */
function spacing(def, d) {
  if (d > def.keep + 0.8) return def.pace;
  return d < def.keep - 1.5 ? -def.pace * 0.7 : 0;
}
function drift(g, q, want, dir, dt) {
  q.v += (want - q.v) * approach(5, dt);
  let dx = cos(dir) * q.v * dt;
  let dy = sin(dir) * q.v * dt;
  q.walk += q.v * dt;
  for (const o of g.guards) {
    if (o === q || o.room !== q.room || isHidden(o) || isHidden(q)) continue;
    const ox = q.x + dx - o.x;
    const oy = q.y + dy - o.y;
    const d = dist(ox, oy);
    const min = o.r + q.r + 0.5;
    if (d >= min || d < 1e-4) continue;
    dx += (ox / d) * (min - d) * 0.1;
    dy += (oy / d) * (min - d) * 0.1;
  }
  const x = q.x + dx;
  const y = q.y + dy;
  const r = g.level.rooms[q.room];
  const homeX = clamp(x, r.x + ROOM_EDGE, r.x + r.w - ROOM_EDGE);
  const homeY = clamp(y, r.y + ROOM_EDGE, r.y + r.h - ROOM_EDGE);
  const off = dist(homeX - x, homeY - y);
  if (off < 0.1) q.away = 0;
  else if ((q.away += dt) > LOST) return placeSafe(g, q, homeX, homeY); // a wall is between him and his room
  const step = off > 0 ? Math.min(1, (BACK * dt) / off) : 0;
  moveBody(g, q, dx + (homeX - x) * step, dy + (homeY - y) * step);
}

export function brain(def) {
  const { tune } = def;
  function think(g, q, dt) {
    q.hurt += dt;
    if (q.broken > 0 || q.crash > 0) {
      if (q.broken > 0) q.broken -= dt;
      else q.crash -= dt;
      q.v = 0;
      return;
    }
    const steady = q.st === 'fire' || q.st === 'commit'; // these two never get shorter, or the warning would lie
    q.time -= dt * (steady ? 1 : 1 + g.heat * HEAT);
    q.p = clamp(1 - q.time / tune[q.st], 0, 1);
    const aim = toHero(g, q);
    if (q.st === 'idle') turn(q, aim, 3.2, dt);
    if (!(q.st === 'fire' && def.steers)) {
      const want = q.st === 'idle' ? spacing(def, dist(g.p.x - q.x, g.p.y - q.y)) : 0;
      drift(g, q, want, q.st === 'idle' ? aim : q.ang, dt);
    }
    if (q.st === 'lock') def.track(g, q, dt);
    if (q.st === 'fire') {
      def.fire?.(g, q, dt);
      if (def.steers) return;
    }
    if (q.time <= 0) next(g, q);
  }
  function next(g, q) {
    if (q.st === 'idle') {
      def.aimAt?.(g, q);
      enter(g, q, tune, 'lock');
    } else if (q.st === 'lock') {
      if (def.spaced && !takeSlot(g, tune.commit)) q.time = 0.05;
      else enter(g, q, tune, 'commit');
    } else if (q.st === 'commit') {
      enter(g, q, tune, 'fire');
      q.hit = false;
      const shape = def.begin(g, q);
      emit(g, 'strike', q.x, q.y, { type: q.type, id: q.id, ang: q.ang, ...shape });
      def.land?.(g, q);
    } else enter(g, q, tune, q.st === 'fire' ? 'rest' : 'idle');
  }
  return { spaced: false, steers: false, ...def, think };
}
