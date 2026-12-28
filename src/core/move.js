// The only file that writes a body's x or y (a check greps for it). Walks go through moveBody, jumps through placeSafe.
// Promise: after either call the body is not inside a wall, column, seal, closed door or barrier.
import { dist, clamp, cos, sin, segDist, TAU } from './math.js';
import { BAR_HALF, tempStone } from './things.js';
const SLACK = 0.02;
const DOOR_HALF = 0.35;
const DOOR_REACH = 2.5;
const DOOR_OPEN = 0.7;

function pushOffWalls(g, o, r) {
  const { isFloor } = g.level;
  let hit = null;
  for (let y = Math.floor(o.y - r), y1 = Math.floor(o.y + r); y <= y1; y++) {
    for (let x = Math.floor(o.x - r), x1 = Math.floor(o.x + r); x <= x1; x++) {
      if (isFloor(x, y)) continue;
      const cx = clamp(o.x, x, x + 1);
      const cy = clamp(o.y, y, y + 1);
      const dx = o.x - cx;
      const dy = o.y - cy;
      const d = dist(dx, dy);
      if (d >= r) continue;
      hit = 'wall';
      if (d > 1e-5) {
        o.x = cx + (dx / d) * r;
        o.y = cy + (dy / d) * r;
      } else if (isFloor(x, y + 1)) o.y = y + 1 + r;
      else if (isFloor(x, y - 1)) o.y = y - r;
      else if (isFloor(x + 1, y)) o.x = x + 1 + r;
      else o.x = x - r;
    }
  }
  return hit;
}
function pushOffCircle(o, c, min) {
  const dx = o.x - c.x;
  const dy = o.y - c.y;
  const d = dist(dx, dy) || 1e-3;
  if (d >= min) return false;
  o.x = c.x + (dx / d) * min;
  o.y = c.y + (dy / d) * min;
  return true;
}
function pushOffDoor(o, r, d) {
  const alongX = d.axis === 'x';
  const across = alongX ? o.x - d.x : o.y - d.y;
  const along = alongX ? o.y - d.y : o.x - d.x;
  if (d.lift >= DOOR_OPEN || Math.abs(across) >= DOOR_HALF + r || Math.abs(along) >= DOOR_REACH) return false;
  const side = Math.sign(across) || 1;
  if (alongX) o.x = d.x + side * (DOOR_HALF + r);
  else o.y = d.y + side * (DOOR_HALF + r);
  return true;
}
function pushOffBar(o, r, b, half = BAR_HALF) {
  const d = segDist(o.x, o.y, b.x1, b.y1, b.x2, b.y2);
  if (d >= r + half) return false;
  const nx = b.y2 - b.y1;
  const ny = b.x1 - b.x2;
  const l = dist(nx, ny) || 1;
  const side = Math.sign((o.x - b.x1) * nx + (o.y - b.y1) * ny) || 1;
  const by = side * (r + half - d + 1e-4);
  o.x += (nx / l) * by;
  o.y += (ny / l) * by;
  return true;
}
/** One pass over everything solid. Walls come last, so they win when a body is squeezed. */
function pushOut(g, o, r) {
  let hit = null;
  for (let k = 0; k < 3; k++) {
    const s = tempStone(g, o.x, o.y, o.x, o.y, r, o);
    if (!s) break;
    const moved = s.k === 'slab' ? pushOffCircle(o, s, s.r + r + 1e-4) : pushOffBar(o, r, s, s.r);
    if (moved) hit = 'bar';
  }
  for (const s of g.seals) if (s.hp > 0 && pushOffCircle(o, s, s.r + r)) hit = 'seal';
  for (const d of g.doors) if (pushOffDoor(o, r, d)) hit = 'door';
  for (const c of g.columns) if (c.hp > 0 && pushOffCircle(o, c, c.r + r)) hit = 'post';
  return pushOffWalls(g, o, r) || hit;
}
/** What a body at (x, y) would be inside of, or null. slack: overlap that does not count. */
export function blockedBy(g, x, y, r, slack = SLACK, ignore = null) {
  const R = r - slack;
  const { isFloor } = g.level;
  if (!isFloor(x, y)) return 'wall';
  for (let j = Math.floor(y - R); j <= Math.floor(y + R); j++) {
    for (let i = Math.floor(x - R); i <= Math.floor(x + R); i++) {
      if (!isFloor(i, j) && dist(x - clamp(x, i, i + 1), y - clamp(y, j, j + 1)) < R) return 'wall';
    }
  }
  for (const c of g.columns) if (c.hp > 0 && dist(c.x - x, c.y - y) < c.r + R) return 'post';
  for (const s of g.seals) if (s.hp > 0 && dist(s.x - x, s.y - y) < s.r + R) return 'seal';
  for (const d of g.doors) {
    if (d.lift >= DOOR_OPEN) continue;
    const across = d.axis === 'x' ? x - d.x : y - d.y;
    const along = d.axis === 'x' ? y - d.y : x - d.x;
    if (Math.abs(across) < DOOR_HALF + R && Math.abs(along) < DOOR_REACH) return 'door';
  }
  if (tempStone(g, x, y, x, y, R, ignore)) return 'bar';
  return null;
}

/** Push a body out of whatever has appeared on top of it (a barrier). Returns what it touched. */
export function settle(g, o) {
  let hit = null;
  for (let k = 0; k < 4; k++) {
    const h = pushOut(g, o, o.r);
    if (!h) return hit;
    hit = h;
  }
  if (blockedBy(g, o.x, o.y, o.r, SLACK, o)) placeSafe(g, o, o.x, o.y);
  return hit;
}

/** Move by (dx, dy) in steps of at most half the radius, sliding along what is in the way. Returns what it hit. */
export function moveBody(g, o, dx, dy) {
  const n = Math.max(1, Math.ceil(dist(dx, dy) / (o.r * 0.5)));
  let hit = null;
  for (let i = 0; i < n; i++) {
    const x = o.x;
    const y = o.y;
    o.x += dx / n;
    o.y += dy / n;
    const h = pushOut(g, o, o.r);
    if (!h) continue;
    pushOut(g, o, o.r); // a corner needs two pushes
    hit = h;
    if (!blockedBy(g, o.x, o.y, o.r, SLACK, o)) continue;
    o.x = x; // squeezed: stay where it was
    o.y = y;
    if (blockedBy(g, x, y, o.r, SLACK, o)) placeSafe(g, o, x, y);
    break;
  }
  return hit;
}

/** Put a body at (x, y), or at the nearest free spot that can be walked to from there. Used by every jump and spawn. */
export function placeSafe(g, o, x, y) {
  o.x = x;
  o.y = y;
  const r = o.r;
  if (!blockedBy(g, x, y, r, 1e-6, o)) return;
  if (g.level.isFloor(x, y)) {
    for (let k = 0; k < 4; k++) if (!pushOut(g, o, r)) break;
    if (dist(o.x - x, o.y - y) < r * 2 && !blockedBy(g, o.x, o.y, r, SLACK, o)) return;
  }
  const spot = nearestFree(g, x, y, r, o);
  if (!spot) throw new Error(`no free spot near ${x}, ${y}`);
  o.x = spot[0];
  o.y = spot[1];
}
/** Walk outward over a half-metre grid from the closest open cell; walls and closed doors stop the walk. */
function nearestFree(g, x, y, r, ignore = null) {
  const start = nearestOpen(g, x, y);
  if (!start) return null;
  const seen = new Set([start.join()]);
  const queue = [start];
  let best = null;
  let bestD = Infinity;
  for (let n = 0; n < queue.length && n < 900; n++) {
    const [i, j] = queue[n];
    const px = i / 2 + 0.25;
    const py = j / 2 + 0.25;
    const d = dist(px - x, py - y);
    if (d < bestD && !blockedBy(g, px, py, r, SLACK, ignore)) {
      best = [px, py];
      bestD = d;
    }
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const key = `${i + a},${j + b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (open(g, i + a, j + b)) queue.push([i + a, j + b]);
    }
  }
  return best;
}
const open = (g, i, j) => {
  const what = blockedBy(g, i / 2 + 0.25, j / 2 + 0.25, 0.05);
  return !what || what === 'bar';
};
function nearestOpen(g, x, y) {
  for (let ring = 0; ring < 40; ring++) {
    const n = Math.max(1, ring * 6);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      const i = Math.floor((x + cos(a) * ring * 0.4) * 2);
      const j = Math.floor((y + sin(a) * ring * 0.4) * 2);
      if (open(g, i, j)) return [i, j];
    }
  }
  return null;
}

/** Move a non-body thing in place (only core/things.js calls it). */
export function setPos(o, x, y) {
  o.x = x;
  o.y = y;
}

/** Break the promise on purpose, to prove that the bots notice. Only the "shove" dev command calls it. */
export function forceInto(o, x, y) {
  o.x = x;
  o.y = y;
}
