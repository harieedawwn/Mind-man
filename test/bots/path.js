// Finds the way for bots: distance to a point over a half-metre grid, worked out once per point.
import { clearOf } from '../../src/core/level.js';
const N = 2;
const fields = new Map(); // of the building asked about last
let building = null;

function freeCells(level) {
  const w = level.w * N;
  const h = level.h * N;
  const free = new Uint8Array(w * h);
  const seals = level.rooms.flatMap((r) => r.seals);
  for (let k = 0; k < free.length; k++) {
    const px = ((k % w) + 0.5) / N;
    const py = (Math.floor(k / w) + 0.5) / N;
    if (level.isFloor(px, py) && clearOf(level, px, py, 0.42) && seals.every(([a, b]) => Math.hypot(a - px, b - py) > 1.05)) free[k] = 1;
  }
  return free;
}
let free = null;
function build(level, x, y) {
  const w = level.w * N;
  const h = level.h * N;
  const far = new Uint16Array(w * h).fill(65535);
  const queue = [Math.floor(y * N) * w + Math.floor(x * N)];
  far[queue[0]] = 0;
  for (let n = 0; n < queue.length; n++) {
    for (const by of [1, -1, w, -w]) {
      const to = queue[n] + by;
      if (!free[to] || far[to] !== 65535) continue; // the map's border is never free, so no row wraps
      far[to] = far[queue[n]] + 1;
      queue.push(to);
    }
  }
  return { far, w, h };
}
/** The next point to walk to from (px, py) on the way to (x, y). */
export function toward(level, px, py, x, y) {
  if (Math.hypot(x - px, y - py) < 1.2) return [x, y];
  if (building !== level.id) {
    building = level.id;
    fields.clear();
    free = freeCells(level);
  }
  const key = `${Math.floor(x * N)},${Math.floor(y * N)}`;
  if (!fields.has(key)) fields.set(key, build(level, x, y));
  const { far, w, h } = fields.get(key);
  const ci = Math.floor(px * N);
  const cj = Math.floor(py * N);
  let best = null;
  let bestD = Infinity;
  for (let j = Math.max(0, cj - 2); j <= Math.min(h - 1, cj + 2); j++) {
    for (let i = Math.max(0, ci - 2); i <= Math.min(w - 1, ci + 2); i++) {
      const d = far[j * w + i];
      if (d === 65535 || d >= bestD) continue;
      best = [(i + 0.5) / N, (j + 0.5) / N];
      bestD = d;
    }
  }
  return best || [x, y];
}
