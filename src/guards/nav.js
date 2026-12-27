// Finding the way: distance to a goal over a half-metre grid, kept for the last goals asked for. Also the ways out of a room.
// Built from isFloor, posts, rooms and doors only, so it works for any building.
import { dist, segDist } from '../core/math.js';
import { clearOf } from '../core/level.js';
import { sight } from '../core/senses.js';
const N = 2; // cells per metre
const WIDE = 0.78; // half the width of a path
const FIELDS = 48;
const NONE = 65535;
const LONG = 120; // cells: nobody walks further than this
const DOOR_OPEN = 0.7;
const maps = new WeakMap(); // level -> { free, fields, exits }. Only remembers what could be worked out again.

function mapOf(level) {
  let m = maps.get(level);
  if (m) return m;
  const w = level.w * N;
  const h = level.h * N;
  const free = new Uint8Array(w * h);
  const walls = { isFloor: level.isFloor, posts: [] };
  for (let k = 0; k < free.length; k++) if (clearOf(walls, ((k % w) + 0.5) / N, (Math.floor(k / w) + 0.5) / N, WIDE)) free[k] = 1;
  for (const p of level.posts) {
    const r = p.r + WIDE;
    for (let j = Math.floor((p.y - r) * N); j <= (p.y + r) * N; j++)
      for (let i = Math.floor((p.x - r) * N); i <= (p.x + r) * N; i++)
        if (dist((i + 0.5) / N - p.x, (j + 0.5) / N - p.y) < r) free[j * w + i] = 0;
  }
  m = { w, h, free, fields: new Map(), exits: [] };
  maps.set(level, m);
  return m;
}
const closed = (d) => d.lift < DOOR_OPEN;
/** Cells that are taken for now: standing seals and closed doors. */
function taken(g, m) {
  const free = m.free.slice();
  const clear = (x, y, rx, ry) => {
    for (let j = Math.max(0, Math.floor((y - ry) * N)); j <= Math.min(m.h - 1, Math.floor((y + ry) * N)); j++)
      for (let i = Math.max(0, Math.floor((x - rx) * N)); i <= Math.min(m.w - 1, Math.floor((x + rx) * N)); i++) free[j * m.w + i] = 0;
  };
  for (const s of g.seals) if (s.hp > 0) clear(s.x, s.y, s.r + 0.6, s.r + 0.6);
  for (const d of g.doors) if (closed(d)) clear(d.x, d.y, d.axis === 'x' ? 1 : 2.5, d.axis === 'x' ? 2.5 : 1);
  return free;
}
function field(g, m, goal) {
  let key = `${goal}`;
  for (const d of g.doors) key += closed(d) ? 'x' : 'o';
  for (const s of g.seals) key += s.hp > 0 ? 'x' : 'o';
  let far = m.fields.get(key);
  if (far) return far;
  const free = taken(g, m);
  far = new Uint16Array(free.length).fill(NONE);
  const queue = new Int32Array(free.length + 1);
  let end = 1;
  queue[0] = goal;
  far[goal] = 0;
  for (let n = 0; n < end; n++) {
    const at = queue[n];
    if (far[at] >= LONG) break;
    for (const by of [1, -1, m.w, -m.w]) {
      const to = at + by;
      if (!free[to] || far[to] !== NONE) continue; // the border of a map is never free, so no row wraps
      far[to] = far[at] + 1;
      queue[end++] = to;
    }
  }
  if (m.fields.size >= FIELDS) m.fields.delete(m.fields.keys().next().value);
  m.fields.set(key, far);
  return far;
}
/** The best cell within two of a point, by score (lowest wins), or -1. */
function near(m, x, y, score) {
  const ci = Math.floor(x * N);
  const cj = Math.floor(y * N);
  let best = -1;
  let low = Infinity;
  for (let j = Math.max(0, cj - 2); j <= Math.min(m.h - 1, cj + 2); j++) {
    for (let i = Math.max(0, ci - 2); i <= Math.min(m.w - 1, ci + 2); i++) {
      const s = score(j * m.w + i, dist((i + 0.5) / N - x, (j + 0.5) / N - y));
      if (s >= low) continue;
      low = s;
      best = j * m.w + i;
    }
  }
  return best;
}
/** Can a body of this width walk straight there? */
function straight(g, x1, y1, x2, y2, r) {
  for (const o of g.level.posts) if (segDist(o.x, o.y, x1, y1, x2, y2) < o.r + r) return false;
  for (const o of g.seals) if (o.hp > 0 && segDist(o.x, o.y, x1, y1, x2, y2) < o.r + r) return false;
  const d = dist(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / d) * r;
  const ny = ((x2 - x1) / d) * r;
  return sight(g, x1 + nx, y1 + ny, x2 + nx, y2 + ny, true) && sight(g, x1 - nx, y1 - ny, x2 - nx, y2 - ny, true);
}
/** The next point to walk to on the way to (x, y), or null if there is no way. */
export function toward(g, q, x, y) {
  if (straight(g, q.x, q.y, x, y, q.r)) return [x, y];
  const m = mapOf(g.level);
  const goal = near(m, x, y, (k, d) => (m.free[k] ? d : Infinity));
  if (goal < 0) return null;
  const far = field(g, m, goal);
  let at = near(m, q.x, q.y, (k, d) => (far[k] === NONE ? Infinity : far[k] + d * 2.5));
  if (at < 0) return null;
  for (let n = 0; n < 3 && far[at] > 0; n++) {
    let next = at;
    for (const by of [1, -1, m.w, -m.w, m.w + 1, m.w - 1, 1 - m.w, -1 - m.w]) if (far[at + by] < far[next]) next = at + by;
    at = next;
  }
  return [((at % m.w) + 0.5) / N, (Math.floor(at / m.w) + 0.5) / N];
}

/** The gaps in a room's outer wall: { x, y } two metres inside, and the point in the gap itself. */
export function exitsOf(level, room) {
  const m = mapOf(level);
  if (m.exits[room]) return m.exits[room];
  const r = level.rooms[room];
  const out = [];
  const scan = (length, outside, inside) => {
    let from = -1;
    for (let i = 0; i <= length; i++) {
      const open = i < length && level.isFloor(...outside(i + 0.5));
      if (open && from < 0) from = i;
      if (open || from < 0) continue;
      const mid = (from + i) / 2;
      const [gx, gy] = outside(mid);
      const [ix, iy] = inside(mid);
      out.push({ x: ix, y: iy, gx, gy });
      from = -1;
    }
  };
  scan(r.w, (i) => [r.x + i, r.y - 0.5], (i) => [r.x + i, r.y + 2]); // prettier-ignore
  scan(r.w, (i) => [r.x + i, r.y + r.h + 0.5], (i) => [r.x + i, r.y + r.h - 2]); // prettier-ignore
  scan(r.h, (i) => [r.x - 0.5, r.y + i], (i) => [r.x + 2, r.y + i]); // prettier-ignore
  scan(r.h, (i) => [r.x + r.w + 0.5, r.y + i], (i) => [r.x + r.w - 2, r.y + i]); // prettier-ignore
  return (m.exits[room] = out);
}
/** A closed door stands in this gap. */
export const isShut = (g, e) => g.doors.some((d) => closed(d) && dist(d.x - e.gx, d.y - e.gy) < 3.5);
