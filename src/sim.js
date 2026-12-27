// Game rules only. No drawing, no DOM. Units are metres; the room is 24 x 14.
export const W = 24, H = 14, PR = 0.42;

export const TUNE = {
  speed: 6.4, slow: 0.15,
  focusStart: 60, focusCost: 8, focusDrain: 24,
  graze: 14, friendly: 28, grab: 18,
  cd: { swap: 4, barrier: 6, anchor: 6 },
  barrierLife: 4, anchorLife: 5, breakTime: 4,
  slicer: { idle: 1.3, lock: 1.0, commit: 0.6, fire: 0.16, rest: 0.9, w: 0.95 },
  charger: { idle: 1.0, lock: 0.9, commit: 0.5, rest: 1.1, w: 1.3, speed: 21 },
  magnet: { idle: 1.6, lock: 0.7, commit: 0.4, fire: 1.9, rest: 0.8, r: 5.2, pull: 5.0 },
  stalker: { idle: 1.1, lock: 0.7, commit: 0.55, fire: 0.18, rest: 0.8, r: 1.75, back: 2.4 },
  maxCommit: 2, // attack tokens: never more than two lethal attacks committed at once
};

export const GR = { slicer: 0.7, charger: 0.85, magnet: 0.85, stalker: 0.65 };

const ROOMS = [
  { walls: [[7.5, 2.6, 1.4, 3], [7.5, 8.4, 1.4, 3], [13, 5.6, 2.8, 2.8], [19, 2.6, 1.4, 2.6], [19, 8.8, 1.4, 2.6]],
    cases: [[11, 7, 100], [17.4, 2, 200], [22, 11.6, 300]], spots: [[17.3, 7], [12, 2.4], [16.6, 11.6], [21.8, 6.9], [10.6, 11.6]] },
  { walls: [[7, 6, 3.2, 1.4], [12.4, 1.8, 1.4, 3.6], [12.4, 8.6, 1.4, 3.6], [17, 6, 3.4, 1.4]],
    cases: [[10.6, 2.2, 100], [15.4, 7, 200], [22.2, 7, 300]], spots: [[18.6, 3], [15.6, 11.4], [21.6, 10.4], [9.6, 10.6], [21.4, 2.6]] },
  { walls: [[6.6, 3.4, 2.4, 1.4], [6.6, 9.2, 2.4, 1.4], [11.6, 6.2, 1.6, 1.6], [16, 3, 1.6, 1.6], [16, 9.4, 1.6, 1.6], [20.4, 6.2, 1.6, 1.6]],
    cases: [[12.4, 3, 100], [18.4, 7, 200], [22.4, 2.2, 300]], spots: [[14.6, 7], [12, 11.4], [19.6, 11.6], [20, 3.6], [9.8, 7]] },
];
const CREW = [
  ['slicer', 'charger', 'magnet'],
  ['slicer', 'charger', 'magnet', 'stalker'],
  ['slicer', 'charger', 'stalker', 'slicer', 'magnet'],
];

const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const segDist = (px, py, x1, y1, x2, y2) => {
  const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy || 1;
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1);
  return hyp(px - x1 - dx * t, py - y1 - dy * t);
};

export function newRun() {
  const g = { depth: 1, haul: 0, focus: TUNE.focusStart, armor: 2, stats: { breaks: 0, grazes: 0 } };
  enterRoom(g);
  return g;
}

export function enterRoom(g) {
  const room = ROOMS[(g.depth - 1) % ROOMS.length], crew = CREW[Math.min(g.depth, CREW.length) - 1];
  Object.assign(g, {
    state: 'play', t: 0, roomT: 0, awake: false, heat: 0, stop: 0, shake: 0, slow: 1, focusOn: false, cause: '',
    roomId: (g.depth - 1) % ROOMS.length,
    walls: room.walls.map(([x, y, w, h]) => ({ x, y, w, h })),
    cases: room.cases.map(([x, y, v]) => ({ x, y, v })),
    guards: crew.map((type, i) => ({
      id: i, type, x: room.spots[i][0], y: room.spots[i][1], r: GR[type], st: 'idle', p: 0,
      time: 0.5 + i * 0.75, ang: Math.PI, broken: 0, vx: 0, vy: 0, tx: 0, ty: 0, grazed: false, face: -1,
    })),
    p: { x: 1.7, y: 7, vx: 0, vy: 0, fx: 1, fy: 0, face: 1, inv: 0, carry: [], walk: 0 },
    exit: { x: 0.1, y: 5.4, w: 1.5, h: 3.2, open: false },
    bars: [], anchor: null, fx: [], cd: { swap: 0, barrier: 0, anchor: 0 }, trail: [],
  });
}

const fx = (g, k, x, y, o) => { g.fx.push({ k, x, y, age: 0, life: 0.5, seed: Math.random() * 99, role: 'tool', ...o }); };
const addFocus = (g, n) => { g.focus = clamp(g.focus + n, 0, 100); };

function pushOut(g, o, r, solidBars = true) {
  let hit = null;
  for (const w of g.walls) {
    const cx = clamp(o.x, w.x, w.x + w.w), cy = clamp(o.y, w.y, w.y + w.h);
    let dx = o.x - cx, dy = o.y - cy, d = hyp(dx, dy);
    if (d >= r) continue;
    hit = 'wall';
    if (d > 1e-6) { o.x = cx + (dx / d) * r; o.y = cy + (dy / d) * r; } else {
      const l = o.x - w.x, R = w.x + w.w - o.x, t = o.y - w.y, b = w.y + w.h - o.y, m = Math.min(l, R, t, b);
      if (m === l) o.x = w.x - r; else if (m === R) o.x = w.x + w.w + r; else if (m === t) o.y = w.y - r; else o.y = w.y + w.h + r;
    }
  }
  if (solidBars) for (const b of g.bars) {
    const d = segDist(o.x, o.y, b.x1, b.y1, b.x2, b.y2), lim = r + 0.25;
    if (d >= lim) continue;
    hit = 'bar';
    const nx = b.y2 - b.y1, ny = b.x1 - b.x2, l = hyp(nx, ny) || 1, s = Math.sign((o.x - b.x1) * nx + (o.y - b.y1) * ny) || 1;
    o.x += (nx / l) * s * (lim - d); o.y += (ny / l) * s * (lim - d);
  }
  const X = clamp(o.x, r, W - r), Y = clamp(o.y, r, H - r);
  if (X !== o.x || Y !== o.y) { hit = hit || 'edge'; o.x = X; o.y = Y; }
  return hit;
}

function hurt(g, cause) {
  const p = g.p;
  if (p.inv > 0 || g.state !== 'play') return;
  g.armor--; p.inv = 1.3; g.stop = 0.12; g.shake = 1; g.cause = cause;
  fx(g, 'burst', p.x, p.y, { role: 'danger', life: 0.6 });
  if (g.armor <= 0) { g.state = 'dead'; g.stop = 0; }
}

function breakGuard(g, q, by) {
  if (by) { addFocus(g, TUNE.friendly); g.stop = 0.08; g.shake = 0.7; g.stats.breaks++; }
  fx(g, 'burst', q.x, q.y, { life: 0.6 });
  if (q.broken > 0 && q.broken < TUNE.breakTime - 0.4) { // hit again while broken: it drops a part
    const c = { x: q.x, y: q.y + q.r + 0.5, v: 50 };
    pushOut(g, c, 0.4); g.cases.push(c);
    fx(g, 'text', q.x, q.y - 1.6, { text: 'SHATTER', life: 1 });
    q.broken = TUNE.breakTime + 3;
  } else {
    fx(g, 'text', q.x, q.y - 1.6, { text: 'BREAK', life: 0.9 });
    q.broken = TUNE.breakTime;
  }
  q.st = 'idle'; q.time = 0.8; q.vx = q.vy = 0;
}

/** Clip a beam at player barriers. Returns end distance. */
function beamReach(g, x, y, a) {
  let far = 40;
  const dx = Math.cos(a), dy = Math.sin(a);
  for (const b of g.bars) {
    const ex = b.x2 - b.x1, ey = b.y2 - b.y1, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-6) continue;
    const t = ((b.x1 - x) * ey - (b.y1 - y) * ex) / den, u = ((b.x1 - x) * dy - (b.y1 - y) * dx) / den;
    if (t > 0 && u >= 0 && u <= 1) far = Math.min(far, t);
  }
  const tx = dx > 0 ? (W - x) / dx : dx < 0 ? -x / dx : 99, ty = dy > 0 ? (H - y) / dy : dy < 0 ? -y / dy : 99;
  return Math.min(far, tx, ty);
}
const beamSeg = (g, q) => {
  const a = beamReach(g, q.x, q.y, q.ang), b = beamReach(g, q.x, q.y, q.ang + Math.PI), c = Math.cos(q.ang), s = Math.sin(q.ang);
  return { x1: q.x - c * b, y1: q.y - s * b, x2: q.x + c * a, y2: q.y + s * a };
};
function laneSeg(g, q) { // where the charge will end
  const c = Math.cos(q.ang), s = Math.sin(q.ang), o = { x: q.x, y: q.y };
  for (let d = 0; d < 34; d += 0.4) { o.x += c * 0.4; o.y += s * 0.4; if (pushOut(g, o, q.r)) break; }
  return { x1: q.x, y1: q.y, x2: o.x, y2: o.y };
}

export function swapTarget(g, dx, dy) {
  const p = g.p, has = hyp(dx, dy) > 0.2, a = Math.atan2(dy, dx);
  let best = null, bs = 1e9;
  for (const o of [...g.guards, ...g.cases]) {
    const d = hyp(o.x - p.x, o.y - p.y);
    let s = d;
    if (has) {
      const da = Math.abs(Math.atan2(Math.sin(Math.atan2(o.y - p.y, o.x - p.x) - a), Math.cos(Math.atan2(o.y - p.y, o.x - p.x) - a)));
      if (da > 0.55) continue;
      s = da * 9 + d * 0.25;
    }
    if (s < bs) { bs = s; best = o; }
  }
  return best;
}

export function cast(g, tool, dx = 0, dy = 0) {
  if (g.state !== 'play') return false;
  const p = g.p;
  if (tool === 'anchor' && g.anchor) {
    fx(g, 'line', p.x, p.y, { x2: g.anchor.x, y2: g.anchor.y, life: 0.35 });
    p.x = g.anchor.x; p.y = g.anchor.y; g.anchor = null; g.cd.anchor = TUNE.cd.anchor;
    p.inv = Math.max(p.inv, 0.15);
    fx(g, 'ring', p.x, p.y);
    return true;
  }
  if (g.cd[tool] > 0) return false;
  if (hyp(dx, dy) < 0.2) { dx = tool === 'swap' ? 0 : p.fx; dy = tool === 'swap' ? 0 : p.fy; }
  if (tool === 'swap') {
    const o = swapTarget(g, dx, dy);
    if (!o) return false;
    fx(g, 'line', p.x, p.y, { x2: o.x, y2: o.y, life: 0.35 });
    fx(g, 'ring', p.x, p.y); fx(g, 'ring', o.x, o.y);
    const x = p.x, y = p.y; p.x = o.x; p.y = o.y; o.x = x; o.y = y;
    pushOut(g, p, PR); pushOut(g, o, o.r || 0.4);
    if (o.type) g.awake = true;
    g.stop = 0.04; p.inv = Math.max(p.inv, 0.12);
  } else if (tool === 'barrier') {
    const l = hyp(dx, dy) || 1, nx = dx / l, ny = dy / l, cx = p.x + nx * 1.5, cy = p.y + ny * 1.5;
    g.bars.push({ x1: cx - ny * 1.7, y1: cy + nx * 1.7, x2: cx + ny * 1.7, y2: cy - nx * 1.7, life: TUNE.barrierLife });
    fx(g, 'ring', cx, cy);
  } else {
    g.anchor = { x: p.x, y: p.y, life: TUNE.anchorLife };
    fx(g, 'ring', p.x, p.y);
    return true;
  }
  g.cd[tool] = TUNE.cd[tool];
  return true;
}

/** inp: {mx,my (move -1..1), focus:bool, aiming:bool}. dt is real seconds. Returns simulated seconds. */
export function step(g, inp, dt) {
  if (g.state !== 'play') return 0;
  g.shake = Math.max(0, g.shake - dt * 4);
  if (g.stop > 0) { g.stop -= dt; return 0; }
  const want = (inp.focus || inp.aiming) && g.awake;
  if (want && !g.focusOn && g.focus > TUNE.focusCost) { g.focusOn = true; g.focus -= TUNE.focusCost; }
  if (!want) g.focusOn = false;
  if (g.focusOn) { g.focus -= TUNE.focusDrain * dt; if (g.focus <= 0) { g.focus = 0; g.focusOn = false; } }
  g.slow += ((g.focusOn ? TUNE.slow : 1) - g.slow) * Math.min(1, dt * 18);
  const total = dt * g.slow, n = Math.max(1, Math.ceil(total / (1 / 90)));
  for (let i = 0; i < n && g.state === 'play'; i++) tick(g, inp, total / n);
  return total;
}

function tick(g, inp, dt) {
  const p = g.p;
  g.t += dt;
  for (const k in g.cd) g.cd[k] = Math.max(0, g.cd[k] - dt);
  for (const f of g.fx) f.age += dt;
  g.fx = g.fx.filter((f) => f.age < f.life);
  for (const b of g.bars) b.life -= dt;
  g.bars = g.bars.filter((b) => b.life > 0);
  if (g.anchor && (g.anchor.life -= dt) <= 0) { g.anchor = null; g.cd.anchor = TUNE.cd.anchor * 0.5; }
  p.inv = Math.max(0, p.inv - dt);

  // player
  const ml = hyp(inp.mx, inp.my), m = ml > 1 ? 1 / ml : 1, k = Math.min(1, dt * 16);
  p.vx += (inp.mx * m * TUNE.speed - p.vx) * k; p.vy += (inp.my * m * TUNE.speed - p.vy) * k;
  if (ml > 0.15) { p.fx = inp.mx / ml; p.fy = inp.my / ml; }
  p.x += p.vx * dt; p.y += p.vy * dt; p.walk += hyp(p.vx, p.vy) * dt;
  if (!g.awake && p.x > 4) g.awake = true;
  g.trail.push({ t: g.t, x: p.x, y: p.y });
  while (g.trail.length && g.trail[0].t < g.t - TUNE.stalker.back) g.trail.shift();

  if (g.awake) for (const q of g.guards) guard(g, q, dt);
  pushOut(g, p, PR);

  for (const c of g.cases) if (hyp(c.x - p.x, c.y - p.y) < 0.95) {
    c.got = true; p.carry.push(c.v); addFocus(g, TUNE.grab); g.awake = true;
    if (c.v > 50) { g.heat++; g.shake = Math.max(g.shake, 0.4); }
    g.exit.open = true;
    fx(g, 'text', c.x, c.y - 1.2, { text: '+' + c.v, role: 'loot', life: 0.9 }); fx(g, 'ring', c.x, c.y, { role: 'loot' });
  }
  g.cases = g.cases.filter((c) => !c.got);

  const e = g.exit;
  if (e.open && p.x < e.x + e.w && p.y > e.y && p.y < e.y + e.h) {
    g.haul += p.carry.reduce((a, b) => a + b, 0) * [1, 2, 3, 5][Math.min(g.depth - 1, 3)];
    g.state = 'out';
  }
}

function guard(g, q, dt) {
  const T = TUNE[q.type], p = g.p;
  if (q.broken > 0) { q.broken -= dt; return; }
  const rate = 0.85 + g.heat * 0.18 + (g.depth - 1) * 0.07;
  const committed = g.guards.filter((o) => o !== q && o.type !== 'magnet' && (o.st === 'commit' || o.st === 'fire')).length;
  q.time -= dt * (q.st === 'fire' || q.st === 'commit' ? 1 : rate);
  const go = (st) => { q.st = st; q.time = T[st]; q.p = 0; };
  const toP = Math.atan2(p.y - q.y, p.x - q.x);
  if (q.st === 'idle' || q.st === 'rest') {
    const v = { slicer: 1.1, charger: 1.7, magnet: 1.5, stalker: 0 }[q.type] * rate, keep = q.type === 'slicer' ? 5.5 : 3;
    const d = hyp(p.x - q.x, p.y - q.y), s = d > keep ? 1 : -0.5;
    if (q.st === 'idle') { q.x += Math.cos(toP) * v * s * dt; q.y += Math.sin(toP) * v * s * dt; pushOut(g, q, q.r); }
    q.face = Math.cos(toP) >= 0 ? 1 : -1;
  }
  for (const o of g.guards) if (o !== q && q.st !== 'fire') { // no stacking
    const d = hyp(o.x - q.x, o.y - q.y), min = o.r + q.r + 0.2;
    if (d < min && d > 1e-4) { q.x += ((q.x - o.x) / d) * (min - d) * 0.5; q.y += ((q.y - o.y) / d) * (min - d) * 0.5; pushOut(g, q, q.r); }
  }
  if (T[q.st]) q.p = clamp(1 - q.time / T[q.st], 0, 1);

  if (q.type === 'charger' && q.st === 'fire') return charge(g, q, dt);
  if (q.type === 'magnet' && q.st === 'fire') {
    for (const o of [p, ...g.guards]) {
      if (o === q) continue;
      const dx = q.x - o.x, dy = q.y - o.y, d = hyp(dx, dy);
      if (d > T.r || d < 1.3) continue;
      const f = T.pull * (1 - d / T.r * 0.45) * (o === p ? 1 : 0.7);
      o.x += (dx / d) * f * dt; o.y += (dy / d) * f * dt;
      if (o.st === 'fire' && o.type === 'charger') o.ang += Math.sin(Math.atan2(dy, dx) - o.ang) * dt * 3; // bends charges
    }
  }
  if (q.st === 'lock') {
    if (q.type === 'slicer' || q.type === 'charger') q.ang = toP;
    if (q.type === 'stalker') { const o = g.trail[0]; q.tx = o.x; q.ty = o.y; }
  }
  if (q.time > 0) return;

  if (q.st === 'idle') go('lock');
  else if (q.st === 'lock') { if (q.type === 'magnet' || committed < TUNE.maxCommit) go('commit'); else q.time = 0.08; }
  else if (q.st === 'commit') {
    go('fire');
    if (q.type === 'charger') { q.time = 3; q.grazed = false; }
    if (q.type === 'slicer') {
      const s = beamSeg(g, q), hitR = T.w / 2;
      g.shake = Math.max(g.shake, 0.35);
      lethal(g, q, (o, r) => segDist(o.x, o.y, s.x1, s.y1, s.x2, s.y2) - hitR - r, 'Slicer beam');
    }
    if (q.type === 'stalker') {
      fx(g, 'ring', q.x, q.y); q.x = q.tx; q.y = q.ty; pushOut(g, q, q.r);
      g.shake = Math.max(g.shake, 0.45);
      lethal(g, q, (o, r) => hyp(o.x - q.tx, o.y - q.ty) - T.r - r, 'Stalker landing');
    }
  } else if (q.st === 'fire') go('rest');
  else go('idle');
}

function lethal(g, q, dist, cause) {
  const d = dist(g.p, PR * 0.7); // forgiving hitbox
  if (d < 0) hurt(g, cause); else if (d < 0.9) graze(g);
  for (const o of g.guards) if (o !== q && dist(o, o.r * 0.6) < 0) breakGuard(g, o, q);
}
function graze(g) {
  addFocus(g, TUNE.graze); g.stats.grazes++;
  fx(g, 'text', g.p.x, g.p.y - 1.3, { text: 'GRAZE', life: 0.7 });
}

function charge(g, q, dt) {
  const T = TUNE.charger, p = g.p;
  q.x += Math.cos(q.ang) * T.speed * dt; q.y += Math.sin(q.ang) * T.speed * dt;
  q.face = Math.cos(q.ang) >= 0 ? 1 : -1;
  const d = hyp(p.x - q.x, p.y - q.y);
  if (d < q.r + PR * 0.7) hurt(g, 'Charger'); else if (d < q.r + PR + 0.8 && !q.grazed) { q.grazed = true; graze(g); }
  for (const o of g.guards) if (o !== q && hyp(o.x - q.x, o.y - q.y) < o.r + q.r) { breakGuard(g, o, q); breakGuard(g, q, null); return; }
  const hit = pushOut(g, q, q.r);
  if (hit === 'bar') breakGuard(g, q, q);
  else if (hit || q.time <= 0) { q.st = 'rest'; q.time = T.rest; g.shake = Math.max(g.shake, 0.4); fx(g, 'burst', q.x + Math.cos(q.ang) * q.r, q.y + Math.sin(q.ang) * q.r, { life: 0.4, role: 'dust' }); }
}

/**
 * A picture of the game for the renderers. In portrait the room is turned a quarter,
 * so the whole room always fits any screen and renderers never need to know.
 */
export function snapshot(g, portrait, aim) {
  const P = portrait ? (x, y) => [y, W - x] : (x, y) => [x, y];
  const V = portrait ? (x, y) => [y, -x] : (x, y) => [x, y];
  const A = portrait ? (a) => a - Math.PI / 2 : (a) => a;
  const box = (b) => (portrait ? { x: b.y, y: W - b.x - b.w, w: b.h, h: b.w } : { x: b.x, y: b.y, w: b.w, h: b.h });
  const at = (o) => { const [x, y] = P(o.x, o.y); return { x, y }; };
  const seg = (s) => { const [x1, y1] = P(s.x1, s.y1), [x2, y2] = P(s.x2, s.y2); return { x1, y1, x2, y2 }; };
  const PH = { lock: 0, commit: 1, fire: 2 }, tele = [], p = g.p, pf = V(p.fx, p.fy), pv = V(p.vx, p.vy);
  for (const q of g.guards) {
    const ph = PH[q.st];
    if (ph === undefined || q.broken > 0) continue;
    if (q.type === 'slicer') tele.push({ k: 'beam', ...seg(beamSeg(g, q)), w: TUNE.slicer.w, ph, p: q.p });
    if (q.type === 'charger' && ph < 2) tele.push({ k: 'beam', ...seg(laneSeg(g, q)), w: TUNE.charger.w, ph, p: q.p });
    if (q.type === 'stalker') { const [x, y] = P(q.tx, q.ty); tele.push({ k: 'circle', x, y, r: TUNE.stalker.r, ph, p: q.p }); }
    if (q.type === 'magnet') tele.push({ k: 'field', ...at(q), r: TUNE.magnet.r, ph, p: q.p });
  }
  let a = null;
  if (aim) {
    const [dx, dy] = V(aim.dx, aim.dy), t = aim.tool === 'swap' ? swapTarget(g, aim.dx, aim.dy) : null;
    a = { tool: aim.tool, dx, dy, target: t && at(t) };
  }
  return {
    W: portrait ? H : W, H: portrait ? W : H, key: g.roomId + (portrait ? 'p' : 'l'), t: g.t, shake: g.shake, slow: g.slow, awake: g.awake,
    p: { ...at(p), fx: pf[0], fy: pf[1], face: Math.abs(pf[0]) > 0.1 ? Math.sign(pf[0]) : 1, moving: hyp(pv[0], pv[1]) > 0.8, walk: p.walk, inv: p.inv, carry: p.carry.slice(), dead: g.state === 'dead' },
    guards: g.guards.map((q) => ({ id: q.id, type: q.type, ...at(q), r: q.r, st: q.broken > 0 ? 'broken' : q.st, p: q.p, ang: A(q.ang), face: Math.cos(A(q.ang)) >= 0 ? 1 : -1 })),
    walls: g.walls.map(box), exit: { ...box(g.exit), open: g.exit.open }, cases: g.cases.map((c) => ({ ...at(c), v: c.v })),
    bars: g.bars.map((b) => ({ ...seg(b), life: b.life / TUNE.barrierLife })), anchor: g.anchor && { ...at(g.anchor), life: g.anchor.life / TUNE.anchorLife },
    tele, aim: a, fx: g.fx.map((f) => { const o = { ...f, ...at(f) }; if (f.x2 !== undefined) [o.x2, o.y2] = P(f.x2, f.y2); return o; }),
  };
}
