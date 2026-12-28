// Finding the way: distance to a goal over a half-metre grid, kept for the last goals asked for. Also the ways out of a room.
// Built from isFloor, columns, rooms and doors only, so it works for any building.
import { dist, segDist } from '../core/math.js';
import { clearOf } from '../core/level.js';
import { sight } from '../core/senses.js';
const N = 2; // cells per metre
const WIDE = 0.75; // half the width of a path: the widest guard
const TIGHT = 0.45; // half the width he squeezes through between two columns
const FIELDS = 48;
const OPENS = 6;
const NONE = 65535;
const LONG = 400; // cells: across the largest building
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
  m = { w, h, walls: free, open: new Map(), free: null, fallen: '', fields: new Map(), lands: new Map(), exits: [] };
  maps.set(level, m);
  return m;
}
/** The map as it is in this game: columns take cells while they stand. Kept per set of fallen ones, because games share a level. */
function mapNow(g) {
  const m = mapOf(g.level);
  m.fallen = '';
  g.columns.forEach((c, i) => {
    if (c.hp <= 0) m.fallen += `${i},`;
  });
  m.free = m.open.get(m.fallen);
  if (m.free) return m;
  m.free = m.walls.slice();
  for (const p of g.columns) {
    if (p.hp <= 0) continue;
    const r = p.r + WIDE;
    for (let j = Math.floor((p.y - r) * N); j <= (p.y + r) * N; j++)
      for (let i = Math.floor((p.x - r) * N); i <= (p.x + r) * N; i++)
        if (dist((i + 0.5) / N - p.x, (j + 0.5) / N - p.y) < r) m.free[j * m.w + i] = 0;
  }
  if (m.open.size >= OPENS) m.open.delete(m.open.keys().next().value);
  m.open.set(m.fallen, m.free);
  return m;
}
const closed = (d) => d.lift < DOOR_OPEN;
/** Cells that are taken for now: standing seals, closed doors, and landed slabs. */
function taken(g, m) {
  const free = m.free.slice();
  const clear = (x, y, rx, ry) => {
    for (let j = Math.max(0, Math.floor((y - ry) * N)); j <= Math.min(m.h - 1, Math.floor((y + ry) * N)); j++)
      for (let i = Math.max(0, Math.floor((x - rx) * N)); i <= Math.min(m.w - 1, Math.floor((x + rx) * N)); i++) free[j * m.w + i] = 0;
  };
  for (const s of g.seals) if (s.hp > 0) clear(s.x, s.y, s.r + 0.6, s.r + 0.6);
  for (const d of g.doors) if (closed(d)) clear(d.x, d.y, d.axis === 'x' ? 1 : 2.5, d.axis === 'x' ? 2.5 : 1);
  if (g.things) for (const o of g.things) if (o.post) clear(o.x, o.y, o.r + 0.6, o.r + 0.6);
  return free;
}
/** Everything that comes and goes, in one word. */
function shutNow(g, m) {
  let key = `${m.fallen}|`;
  for (const d of g.doors) key += closed(d) ? 'x' : 'o';
  for (const s of g.seals) key += s.hp > 0 ? 'x' : 'o';
  if (g.things) for (const o of g.things) if (o.post) key += `,${Math.round(o.x * 2)}:${Math.round(o.y * 2)}`;
  return key;
}
/** Which cells can be walked to from each other now: a number per cell, 0 for taken. */
function landsOf(g, m) {
  const key = shutNow(g, m);
  let land = m.lands.get(key);
  if (land) return land;
  const free = taken(g, m);
  land = new Uint16Array(free.length);
  const queue = new Int32Array(free.length);
  let count = 0;
  for (let from = 0; from < free.length; from++) {
    if (!free[from] || land[from]) continue;
    land[from] = ++count;
    queue[0] = from;
    for (let n = 0, end = 1; n < end; n++) {
      for (const by of [1, -1, m.w, -m.w]) {
        const to = queue[n] + by;
        if (!free[to] || land[to]) continue;
        land[to] = count;
        queue[end++] = to;
      }
    }
  }
  if (m.lands.size >= OPENS) m.lands.delete(m.lands.keys().next().value);
  m.lands.set(key, land);
  return land;
}
function field(g, m, goal) {
  const key = `${goal}|${shutNow(g, m)}`;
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
/** The best cell within `span` of a point, by score (lowest wins), or -1. */
function near(m, x, y, score, span = 2) {
  const ci = Math.floor(x * N);
  const cj = Math.floor(y * N);
  let best = -1;
  let low = Infinity;
  for (let j = Math.max(0, cj - span); j <= Math.min(m.h - 1, cj + span); j++) {
    for (let i = Math.max(0, ci - span); i <= Math.min(m.w - 1, ci + span); i++) {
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
  for (const o of g.columns) if (o.hp > 0 && segDist(o.x, o.y, x1, y1, x2, y2) < o.r + r) return false;
  for (const o of g.seals) if (o.hp > 0 && segDist(o.x, o.y, x1, y1, x2, y2) < o.r + r) return false;
  const d = dist(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / d) * r;
  const ny = ((x2 - x1) / d) * r;
  return sight(g, x1 + nx, y1 + ny, x2 + nx, y2 + ny, true) && sight(g, x1 - nx, y1 - ny, x2 - nx, y2 - ny, true);
}
const middle = (m, k) => [((k % m.w) + 0.5) / N, (Math.floor(k / m.w) + 0.5) / N];
/** The cell he steps onto first. Between two columns none may be close: then the best one he can walk straight to. */
function startOf(g, m, q, score) {
  const at = near(m, q.x, q.y, score);
  if (at >= 0) return at;
  const open = (k, d) => (score(k, d) < Infinity && straight(g, q.x, q.y, ...middle(m, k), TIGHT) ? score(k, d) : Infinity);
  return near(m, q.x, q.y, open, 7);
}
/** (x, y) if he can walk there now, else the nearest place on this side of the closed door, wall or gap. */
export function withinReach(g, q, x, y) {
  if (straight(g, q.x, q.y, x, y, q.r)) return [x, y];
  const m = mapNow(g);
  const land = landsOf(g, m);
  const at = startOf(g, m, q, (k, d) => (land[k] ? d : Infinity));
  if (at < 0) return [x, y];
  if (near(m, x, y, (k, d) => (land[k] === land[at] ? d : Infinity)) >= 0) return [x, y];
  let best = at;
  let low = Infinity;
  for (let k = 0; k < land.length; k++) {
    if (land[k] !== land[at]) continue;
    const [cx, cy] = middle(m, k);
    const d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
    if (d < low) [best, low] = [k, d];
  }
  return middle(m, best);
}
/** The next point to walk to on the way to (x, y), or null if there is no way. */
export function toward(g, q, x, y) {
  if (straight(g, q.x, q.y, x, y, q.r)) return [x, y];
  const m = mapNow(g);
  const land = landsOf(g, m);
  const from = startOf(g, m, q, (k, d) => (land[k] ? d : Infinity));
  const goal = near(m, x, y, (k, d) => (land[k] && land[k] === land[from] ? d : Infinity));
  if (goal < 0) return null;
  const far = field(g, m, goal);
  let at = startOf(g, m, q, (k, d) => (far[k] === NONE ? Infinity : far[k] + d * 2.5));
  if (at < 0) return null;
  let step = at;
  for (let n = 0; n < 3 && far[at] > 0; n++) {
    let next = at;
    for (const by of [1, -1, m.w, -m.w, m.w + 1, m.w - 1, 1 - m.w, -1 - m.w]) if (far[at + by] < far[next]) next = at + by;
    at = next;
    if (straight(g, q.x, q.y, ...middle(m, at), q.r * 0.95)) step = at; // never across a corner: he would push against it
  }
  return middle(m, step);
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
