// Torch light worked out once per level on a half-metre grid, with real shadows, so any number of torches is free.
const N = 2;
const REACH = 9;

const FINE = 4; // cells per metre of the map of what stops light

/** What stops light, once per level: asking every column for every step of every ray took most of the loading time. */
function blockers(level) {
  const w = level.w * FINE;
  const h = level.h * FINE;
  const solid = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const [x, y] = [(i + 0.5) / FINE, (j + 0.5) / FINE];
      solid[j * w + i] = level.isFloor(x, y) || level.isHole(x, y) ? 0 : 1;
    }
  }
  for (const p of level.posts) {
    const r = p.r * 0.9;
    for (let j = Math.floor((p.y - r) * FINE); j <= (p.y + r) * FINE; j++)
      for (let i = Math.floor((p.x - r) * FINE); i <= (p.x + r) * FINE; i++)
        if (Math.hypot((i + 0.5) / FINE - p.x, (j + 0.5) / FINE - p.y) < r) solid[j * w + i] = 1;
  }
  return (x, y) => solid[((y * FINE) | 0) * w + ((x * FINE) | 0)] === 1;
}
function addLamp({ isFloor }, solid, lamp, amount, dirX, dirY, w, h) {
  for (let j = Math.max(0, ((lamp.y - REACH) * N) | 0); j < Math.min(h, (lamp.y + REACH) * N); j++) {
    for (let i = Math.max(0, ((lamp.x - REACH) * N) | 0); i < Math.min(w, (lamp.x + REACH) * N); i++) {
      const x = (i + 0.5) / N;
      const y = (j + 0.5) / N;
      const dx = lamp.x - x;
      const dy = lamp.y - y;
      const d = Math.hypot(dx, dy);
      if (d > REACH || !isFloor(x, y)) continue;
      const n = Math.ceil(d / 0.4);
      let seen = true;
      for (let k = 1; k < n && seen; k++) if (d * (1 - k / n) > 0.7 && solid(x + (dx * k) / n, y + (dy * k) / n)) seen = false;
      if (!seen) continue;
      const f = (1 - d / REACH) ** 2 / (0.35 + d * d * 0.09);
      const o = j * w + i;
      amount[o] += f;
      dirX[o] += (dx / (d + 0.3)) * f;
      dirY[o] += (dy / (d + 0.3)) * f;
    }
  }
}
/** How open the sky is at a point: corners and column feet are darker. */
function openness(level, x, y) {
  let shut = 0;
  for (let k = 0; k < 12; k++) {
    const t = (k / 12) * 6.283;
    const [a, b] = [x + Math.cos(t) * 0.9, y + Math.sin(t) * 0.9];
    if (!level.isFloor(a, b) && !level.isHole(a, b)) shut++;
  }
  for (const p of level.posts) shut += Math.max(0, 1 - Math.max(0, Math.hypot(p.x - x, p.y - y) - p.r) / 0.8) * 5;
  return Math.max(0.25, 1 - shut / 9);
}
/** Returns lightAt(x, y, out): [amount, direction x, direction y, openness], smooth between grid points. */
export function bakeLight(level) {
  const w = level.w * N;
  const h = level.h * N;
  const maps = Array.from({ length: 4 }, () => new Float32Array(w * h));
  const solid = blockers(level);
  for (const lamp of level.lamps) addLamp(level, solid, lamp, maps[0], maps[1], maps[2], w, h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [x, y] = [(i + 0.5) / N, (j + 0.5) / N];
      if (level.isFloor(x, y)) maps[3][j * w + i] = openness(level, x, y);
    }
  return (x, y, out = [0, 0, 0, 0]) => {
    const u = x * N - 0.5;
    const v = y * N - 0.5;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const f = u - i;
    const g = v - j;
    let total = 0;
    out.fill(0);
    for (const [a, b, weight] of [
      [0, 0, (1 - f) * (1 - g)],
      [1, 0, f * (1 - g)],
      [0, 1, (1 - f) * g],
      [1, 1, f * g],
    ]) {
      const I = i + a;
      const K = j + b;
      if (I < 0 || K < 0 || I >= w || K >= h || !level.isFloor((I + 0.5) / N, (K + 0.5) / N)) continue;
      total += weight;
      for (let k = 0; k < 4; k++) out[k] += maps[k][K * w + I] * weight;
    }
    if (total > 0) for (let k = 0; k < 4; k++) out[k] /= total;
    return out;
  };
}
