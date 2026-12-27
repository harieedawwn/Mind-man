// Game rules only. No drawing, no DOM. Units are metres.
import { HALLS, DOORS, EXIT, POSTS, isFloor, hallAt } from './level.js';
export const PR = 0.4;
export const TUNE = {
  speed: 4.5, accel: 13, turn: 11, slow: 0.18, armor: 3,
  focusStart: 70, focusCost: 6, focusDrain: 20, graze: 12, broke: 25, seal: 15,
  cd: { swap: 5, barrier: 7, anchor: 7 }, barrierLife: 5, anchorLife: 6, stagger: 3.6,
  // idle -> lock (wind-up, still tracking) -> commit (held pose, aim is fixed) -> fire -> rest (recovery: the opening)
  slicer: { idle: 2.0, lock: 1.25, commit: 0.6, fire: 0.6, rest: 1.7, w: 1.15, len: 13, v: 30 },
  charger: { idle: 1.7, lock: 1.15, commit: 0.55, fire: 4, rest: 1.3, w: 1.5, speed: 13.5, ramp: 0.42, crash: 2.3 },
  magnet: { idle: 2.4, lock: 0.9, commit: 0.35, fire: 2.6, rest: 1.6, r: 6.2, pull: 3.1, ramp: 0.7 },
  stalker: { idle: 1.6, lock: 1.0, commit: 0.7, fire: 0.45, rest: 1.7, r: 1.9, back: 1.7 },
  gap: 0.75, // two attacks never land closer together than this
};
export const GR = { slicer: 0.55, charger: 0.75, magnet: 0.6, stalker: 0.5 };
const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const segDist = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy || 1, t = clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1); return hyp(px - x1 - dx * t, py - y1 - dy * t); };

export function newRun(heat = 0) {
  const g = { heat, state: 'play', t: 0, focus: TUNE.focusStart, armor: TUNE.armor, bag: 0, prize: false, checkpoint: 0, stats: { breaks: 0, grazes: 0 } };
  g.doors = DOORS.map((d) => ({ ...d, open: false, lift: 0 }));
  g.seals = HALLS.flatMap((h, i) => h.seals.map(([x, y]) => ({ x, y, hall: i, r: 0.6, hp: 1, age: 0 })));
  g.loot = HALLS.flatMap((h) => [...(h.loot || []).map(([x, y, v]) => ({ x, y, v })), ...(h.prize ? [{ x: h.prize[0], y: h.prize[1], v: 500, prize: true }] : [])]);
  g.guards = HALLS.flatMap((h, i) => h.guards.map(([type, x, y]) => ({ type, hall: i, hx: x, hy: y })));
  g.guards.forEach((q, id) => { q.id = id; q.r = GR[q.type]; resetGuard(q); });
  g.p = { x: 8.5, y: 36, vx: 0, vy: 0, ang: -Math.PI / 2, inv: 0, walk: 0, act: null, actT: 9 };
  Object.assign(g, { hall: 0, bars: [], anchor: null, fx: [], ev: [], cd: { swap: 0, barrier: 0, anchor: 0 }, trail: [], stop: 0, slow: 1, focusOn: false, lastHit: -9, cause: '' });
  return g;
}
function resetGuard(q) { Object.assign(q, { x: q.hx, y: q.hy, st: 'sleep', p: 0, time: 0.8 + (q.id % 3) * 0.9, ang: Math.PI / 2, broken: 0, crash: 0, v: 0, walk: 0, tx: q.hx, ty: q.hy, reach: 0, hit: false, hurt: 9, seed: q.id * 1.7 }); }
/** Back to the entrance of the hall you died in. Broken seals and open doors stay. */
export function retry(g) {
  const h = HALLS[g.checkpoint], from = [[8.5, 36], [8, 17.4], [28.6, 12], [55.6, 11], [70, 28.6], [51.4, 35], [30.4, 35]][g.checkpoint];
  for (const q of g.guards) if (q.hall === g.checkpoint) resetGuard(q);
  Object.assign(g.p, { x: from[0], y: from[1], vx: 0, vy: 0, inv: 1, act: null, actT: 9 });
  Object.assign(g, { state: 'play', armor: TUNE.armor, focus: Math.max(g.focus, TUNE.focusStart), bars: [], anchor: null, trail: [], fx: [], stop: 0, cause: '', cd: { swap: 0, barrier: 0, anchor: 0 } });
  return h;
}
const ev = (g, k, x, y, a = 1) => g.ev.push({ k, x, y, a }); // for sound and camera only
const fx = (g, k, x, y, o) => g.fx.push({ k, x, y, age: 0, life: 0.6, seed: (g.t * 37) % 10, ...o });
const addFocus = (g, n) => { g.focus = clamp(g.focus + n, 0, 100); };

function pushOut(g, o, r, bars = true) {
  let hit = null;
  for (let k = 0; k < 2; k++) {
    const x0 = Math.floor(o.x - r), x1 = Math.floor(o.x + r), y0 = Math.floor(o.y - r), y1 = Math.floor(o.y + r);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!isFloor(x, y)) {
      const cx = clamp(o.x, x, x + 1), cy = clamp(o.y, y, y + 1), dx = o.x - cx, dy = o.y - cy, d = hyp(dx, dy);
      if (d >= r) continue; hit = 'wall';
      if (d > 1e-5) { o.x = cx + (dx / d) * r; o.y = cy + (dy / d) * r; } else if (isFloor(x, y + 1)) o.y = y + 1 + r; else if (isFloor(x, y - 1)) o.y = y - r; else if (isFloor(x + 1, y)) o.x = x + 1 + r; else o.x = x - r;
    }
  }
  const round = (c, R, tag) => { const dx = o.x - c.x, dy = o.y - c.y, d = hyp(dx, dy) || 1e-3; if (d < R + r) { o.x = c.x + (dx / d) * (R + r); o.y = c.y + (dy / d) * (R + r); hit = tag; } };
  for (const c of POSTS) round(c, c.r, 'post');
  for (const s of g.seals) if (s.hp > 0 && s !== o) round(s, s.r, 'seal');
  for (const d of g.doors) if (d.lift < 0.7) { const a = d.axis === 'x' ? o.x - d.x : o.y - d.y, b = d.axis === 'x' ? o.y - d.y : o.x - d.x; if (Math.abs(a) < 0.35 + r && Math.abs(b) < 2.5) { const s = Math.sign(a) || 1; if (d.axis === 'x') o.x = d.x + s * (0.35 + r); else o.y = d.y + s * (0.35 + r); hit = 'door'; } }
  if (bars) for (const b of g.bars) { const d = segDist(o.x, o.y, b.x1, b.y1, b.x2, b.y2), lim = r + 0.25; if (d >= lim) continue; hit = 'bar'; const nx = b.y2 - b.y1, ny = b.x1 - b.x2, l = hyp(nx, ny) || 1, s = Math.sign((o.x - b.x1) * nx + (o.y - b.y1) * ny) || 1; o.x += (nx / l) * s * (lim - d); o.y += (ny / l) * s * (lim - d); }
  return hit;
}
/** How far a ground strike travels before stone or a barrier stops it. */
function reach(g, x, y, a, max, w) {
  const c = Math.cos(a), s = Math.sin(a);
  for (let d = 0.6; d < max; d += 0.2) {
    const px = x + c * d, py = y + s * d;
    if (!isFloor(px, py)) return d;
    for (const o of POSTS) if (hyp(o.x - px, o.y - py) < o.r + w * 0.15) return d;
    for (const o of g.seals) if (o.hp > 0 && hyp(o.x - px, o.y - py) < o.r) return d;
    for (const b of g.bars) if (segDist(px, py, b.x1, b.y1, b.x2, b.y2) < 0.3) return d;
  }
  return max;
}
function hurt(g, cause, ang) {
  const p = g.p; if (p.inv > 0 || g.state !== 'play') return;
  g.armor--; p.inv = 1.5; p.act = 'hurt'; p.actT = 0; g.stop = 0.13; g.cause = cause; p.vx += Math.cos(ang) * 7; p.vy += Math.sin(ang) * 7;
  fx(g, 'hit', p.x, p.y, { ang, life: 0.5 }); ev(g, 'hurt', p.x, p.y);
  if (g.armor <= 0) { g.state = 'dead'; p.act = 'dead'; }
}
function breakSeal(g, s, ang) {
  if (s.hp <= 0 || g.hall !== s.hall) return; const h = HALLS[s.hall]; s.hp = 0; s.age = 0; s.ang = ang; g.stop = 0.1; addFocus(g, TUNE.seal); fx(g, 'stone', s.x, s.y, { ang, life: 1.6 }); ev(g, 'seal', s.x, s.y);
  if (g.seals.every((o) => o.hall !== s.hall || o.hp <= 0) && (!h.prize || g.prize)) openDoor(g, h.door);
}
function openDoor(g, i) { const d = g.doors[i]; if (!d.open) { d.open = true; ev(g, 'door', d.x, d.y); } }
function breakGuard(g, q, ang) {
  if (q.broken > 0) return; q.broken = TUNE.stagger; q.st = 'rest'; q.time = 0.4; q.hurt = 0; q.v = 0; g.stop = 0.1; g.stats.breaks++; addFocus(g, TUNE.broke);
  fx(g, 'hit', q.x, q.y, { ang, life: 0.5 }); ev(g, 'break', q.x, q.y);
}
export function swapTarget(g, dx, dy) {
  const p = g.p, has = hyp(dx, dy) > 0.2, a = Math.atan2(dy, dx); let best = null, bs = 1e9;
  for (const o of [...g.guards.filter((q) => q.hall === g.hall && q.st !== 'sleep' && !hidden(q)), ...g.loot]) {
    const d = hyp(o.x - p.x, o.y - p.y); if (d > 13) continue; let s = d;
    if (has) { const da = Math.abs(angDiff(Math.atan2(o.y - p.y, o.x - p.x), a)); if (da > 0.5) continue; s = da * 10 + d * 0.25; }
    if (s < bs) { bs = s; best = o; }
  }
  return best;
}
const hidden = (q) => q.type === 'stalker' && (q.st === 'lock' || q.st === 'commit');
export function cast(g, tool, dx = 0, dy = 0) {
  if (g.state !== 'play') return false;
  const p = g.p, l0 = hyp(dx, dy);
  if (tool === 'anchor' && g.anchor) { fx(g, 'warp', p.x, p.y, { x2: g.anchor.x, y2: g.anchor.y, life: 0.5 }); p.x = g.anchor.x; p.y = g.anchor.y; g.anchor = null; g.cd.anchor = TUNE.cd.anchor; p.inv = Math.max(p.inv, 0.2); p.vx = p.vy = 0; ev(g, 'warp', p.x, p.y); return true; }
  if (g.cd[tool] > 0) return false;
  if (tool === 'swap') {
    const o = swapTarget(g, dx, dy); if (!o) return false;
    fx(g, 'warp', p.x, p.y, { x2: o.x, y2: o.y, life: 0.5 }); const x = p.x, y = p.y; p.x = o.x; p.y = o.y; o.x = x; o.y = y; p.vx = p.vy = 0; pushOut(g, p, PR); pushOut(g, o, o.r || 0.4); p.inv = Math.max(p.inv, 0.2); g.stop = 0.05; ev(g, 'warp', x, y);
  } else if (tool === 'barrier') {
    if (l0 < 0.2) { dx = Math.cos(p.ang); dy = Math.sin(p.ang); }
    const l = hyp(dx, dy), nx = dx / l, ny = dy / l, cx = p.x + nx * 1.4, cy = p.y + ny * 1.4;
    g.bars.push({ x1: cx - ny * 1.5, y1: cy + nx * 1.5, x2: cx + ny * 1.5, y2: cy - nx * 1.5, life: TUNE.barrierLife }); p.ang = Math.atan2(ny, nx); ev(g, 'barrier', cx, cy);
  } else { g.anchor = { x: p.x, y: p.y, life: TUNE.anchorLife }; p.act = 'plant'; p.actT = 0; ev(g, 'plant', p.x, p.y); return true; }
  p.act = 'cast'; p.actT = 0; g.cd[tool] = TUNE.cd[tool]; return true;
}
/** inp: {mx,my (-1..1), focus, aiming}. dt is real seconds. Returns simulated seconds. */
export function step(g, inp, dt) {
  if (g.state !== 'play') return 0;
  if (g.stop > 0) { g.stop -= dt; return 0; }
  const danger = g.guards.some((q) => q.hall === g.hall && q.st !== 'sleep'), want = (inp.focus || inp.aiming) && danger;
  if (want && !g.focusOn && g.focus > TUNE.focusCost) { g.focusOn = true; g.focus -= TUNE.focusCost; ev(g, 'focus', 0, 0); }
  if (!want) g.focusOn = false;
  if (g.focusOn) { g.focus -= TUNE.focusDrain * dt; if (g.focus <= 0) { g.focus = 0; g.focusOn = false; } }
  g.slow += ((g.focusOn ? TUNE.slow : 1) - g.slow) * Math.min(1, dt * (g.focusOn ? 14 : 7));
  const total = dt * g.slow, n = Math.max(1, Math.ceil(total * 90));
  for (let i = 0; i < n && g.state === 'play' && g.stop <= 0; i++) tick(g, inp, total / n);
  return total;
}
function tick(g, inp, dt) {
  const p = g.p; g.t += dt;
  for (const k in g.cd) g.cd[k] = Math.max(0, g.cd[k] - dt);
  for (const f of g.fx) f.age += dt; g.fx = g.fx.filter((f) => f.age < f.life);
  for (const b of g.bars) b.life -= dt; g.bars = g.bars.filter((b) => b.life > 0);
  for (const d of g.doors) if (d.open && d.lift < 1) d.lift = Math.min(1, d.lift + dt * 0.62);
  for (const s of g.seals) if (s.hp <= 0) s.age += dt;
  if (g.anchor && (g.anchor.life -= dt) <= 0) { g.anchor = null; g.cd.anchor = TUNE.cd.anchor * 0.5; }
  p.inv = Math.max(0, p.inv - dt); p.actT += dt; if (p.act === 'hurt' && p.actT > 0.45) p.act = null; if ((p.act === 'cast' || p.act === 'plant') && p.actT > 0.5) p.act = null;
  // the body has weight: speed builds, the turn follows, stopping takes a step
  const ml = hyp(inp.mx, inp.my), m = ml > 1 ? 1 / ml : 1, k = 1 - Math.exp(-dt * (ml > 0.1 ? TUNE.accel : TUNE.accel * 0.8));
  p.vx += (inp.mx * m * TUNE.speed - p.vx) * k; p.vy += (inp.my * m * TUNE.speed - p.vy) * k;
  if (ml > 0.15) p.ang += angDiff(Math.atan2(inp.my, inp.mx), p.ang) * (1 - Math.exp(-dt * TUNE.turn));
  p.x += p.vx * dt; p.y += p.vy * dt; const w0 = p.walk; p.walk += hyp(p.vx, p.vy) * dt; if (Math.floor(w0 / 1.25) !== Math.floor(p.walk / 1.25)) ev(g, 'step', p.x, p.y, 0.5);
  g.trail.push({ t: g.t, x: p.x, y: p.y }); while (g.trail.length > 2 && g.trail[0].t < g.t - TUNE.stalker.back) g.trail.shift();
  const h = hallAt(p.x, p.y, 1.2); if (h >= 0 && h !== g.hall) { g.hall = h; g.checkpoint = h; } if (h < 0 && g.hall >= 0 && hallAt(p.x, p.y) < 0) g.hall = -1;
  const H = HALLS[g.hall];
  for (const q of g.guards) {
    if (q.hall === g.hall) { if (q.st === 'sleep' && (!H.prize || g.prize)) { q.st = 'idle'; q.time = 1.3 + q.id % 3 * 0.8; ev(g, 'wake', q.x, q.y); } if (q.st !== 'sleep') guard(g, q, dt); } else if (q.st !== 'sleep') { if (q.st !== 'idle') { q.st = 'idle'; q.crash = 0; } q.time = 1.6; q.v = 0; }
  }
  pushOut(g, p, PR);
  for (const c of g.loot) if (hyp(c.x - p.x, c.y - p.y) < 0.9) {
    c.got = true; g.bag += c.v; addFocus(g, 20); fx(g, 'gold', c.x, c.y, { life: 0.8 }); ev(g, c.prize ? 'prize' : 'loot', c.x, c.y);
    if (c.prize) { g.prize = true; const hh = HALLS.findIndex((o) => o.prize); if (g.seals.every((o) => o.hall !== hh || o.hp <= 0)) openDoor(g, HALLS[hh].door); }
  }
  g.loot = g.loot.filter((c) => !c.got);
  if (g.prize && p.x < EXIT.x + EXIT.w && p.y > EXIT.y && p.y < EXIT.y + EXIT.h) { g.state = 'out'; ev(g, 'out', p.x, p.y); }
}
function guard(g, q, dt) {
  const T = TUNE[q.type], p = g.p, rate = 1 + g.heat * 0.14, toP = Math.atan2(p.y - q.y, p.x - q.x), dP = hyp(p.x - q.x, p.y - q.y); q.hurt += dt;
  if (q.broken > 0) { q.broken -= dt; q.v = 0; return; }
  if (q.crash > 0) { q.crash -= dt; q.v = 0; return; }
  q.time -= dt * (q.st === 'fire' || q.st === 'commit' ? 1 : rate);
  const go = (st) => { q.st = st; q.time = T[st]; q.p = 0; if (st !== 'idle' && st !== 'rest') ev(g, q.type + '-' + st, q.x, q.y); };
  q.p = clamp(1 - q.time / T[q.st], 0, 1);
  const turn = (a, s) => { q.ang += angDiff(a, q.ang) * (1 - Math.exp(-dt * s)); };
  let want = 0;
  if (q.st === 'idle') {
    turn(toP, 3.2); const keep = { slicer: 6, charger: 7, magnet: 5, stalker: 5 }[q.type], sp = { slicer: 1.5, charger: 1.4, magnet: 1.2, stalker: 1.6 }[q.type];
    want = dP > keep + 0.8 ? sp : dP < keep - 1.5 ? -sp * 0.7 : 0;
  }
  if (q.st !== 'fire' || q.type !== 'charger') {
    q.v += (want - q.v) * (1 - Math.exp(-dt * 5)); const dir = q.st === 'idle' ? toP : q.ang; q.x += Math.cos(dir) * q.v * dt; q.y += Math.sin(dir) * q.v * dt; q.walk += q.v * dt;
    for (const o of g.guards) if (o !== q && o.hall === q.hall && !hidden(o) && !hidden(q)) { const d = hyp(o.x - q.x, o.y - q.y), min = o.r + q.r + 0.5; if (d < min && d > 1e-4) { q.x += ((q.x - o.x) / d) * (min - d) * 0.1; q.y += ((q.y - o.y) / d) * (min - d) * 0.1; } }
    const h = HALLS[q.hall]; q.x = clamp(q.x, h.x + 1, h.x + h.w - 1); q.y = clamp(q.y, h.y + 1, h.y + h.h - 1); pushOut(g, q, q.r);
  }
  if (q.st === 'lock') {
    if (q.type === 'stalker') { const o = g.trail[0]; q.tx += (o.x - q.tx) * Math.min(1, dt * 5); q.ty += (o.y - q.ty) * Math.min(1, dt * 5); } else turn(toP, q.p < 0.8 ? 6 : 2.5);
    if (q.type === 'slicer') q.reach = reach(g, q.x, q.y, q.ang, T.len, T.w); if (q.type === 'charger') q.reach = reach(g, q.x, q.y, q.ang, 30, T.w);
  }
  if (q.type === 'charger' && q.st === 'fire') return charge(g, q, dt, T);
  if (q.type === 'magnet' && q.st === 'fire') {
    const e = Math.min(1, (q.p * T.fire) / T.ramp, ((1 - q.p) * T.fire) / 0.5);
    for (const o of [p, ...g.guards]) { if (o === q || (o !== p && (o.hall !== q.hall || hidden(o)))) continue; const dx = q.x - o.x, dy = q.y - o.y, d = hyp(dx, dy); if (d > T.r || d < 1.5) continue; const f = T.pull * e * (1 - (d / T.r) * 0.35) * (o === p ? 1 : 0.6); o.x += (dx / d) * f * dt; o.y += (dy / d) * f * dt; if (o.type === 'charger' && o.st === 'fire') o.ang += angDiff(Math.atan2(dy, dx), o.ang) * dt * 1.6 * e; }
  }
  if (q.type === 'slicer' && q.st === 'fire') { // the strike runs along the floor, it is not instant
    const a = q.front, b = q.p * T.fire < 0.1 ? a : (q.front = Math.min(q.reach, q.front + T.v * dt)), c = Math.cos(q.ang), s = Math.sin(q.ang);
    if (b > a) strike(g, q, (o, r) => { const u = (o.x - q.x) * c + (o.y - q.y) * s, v = Math.abs((o.y - q.y) * c - (o.x - q.x) * s); return u > a - r - 0.2 && u < b + r + 0.2 ? v - T.w / 2 - r : 9; }, 'Cut down by the Headsman', q.ang);
  }
  if (q.time > 0) return;
  if (q.st === 'idle') { if (q.type === 'stalker') { const o = g.trail[0] || p; q.tx = o.x; q.ty = o.y; } go('lock'); } else if (q.st === 'lock') {
    if (q.type !== 'magnet') { const land = g.t + T.commit; if (land - g.lastHit < TUNE.gap) { q.time = 0.05; return; } g.lastHit = land; } // director: hits are spaced into a rhythm
    go('commit');
  } else if (q.st === 'commit') {
    go('fire'); q.hit = false;
    if (q.type === 'slicer') { q.front = 0.6; fx(g, 'crack', q.x, q.y, { ang: q.ang, len: q.reach, w: T.w, v: T.v, life: 1.5 }); }
    if (q.type === 'charger') q.v = 0;
    if (q.type === 'stalker') { q.x = q.tx; q.y = q.ty; q.ang = toP; pushOut(g, q, q.r); fx(g, 'slam', q.tx, q.ty, { r: T.r, life: 1.1 }); strike(g, q, (o, r) => hyp(o.x - q.tx, o.y - q.ty) - T.r - r, 'Caught by the Shade', toP); }
  } else if (q.st === 'fire') go('rest'); else go('idle');
}
function strike(g, q, dist, cause, ang) {
  const d = dist(g.p, PR * 0.6); if (!q.hit) { if (d < 0) { q.hit = true; hurt(g, cause, q.type === 'stalker' ? Math.atan2(g.p.y - q.ty, g.p.x - q.tx) : ang); } else if (d < 0.75) { q.hit = true; graze(g); } }
  for (const o of g.guards) if (o !== q && o.hall === q.hall && !hidden(o) && o.broken <= 0 && dist(o, o.r * 0.5) < 0) breakGuard(g, o, ang);
  for (const s of g.seals) if (s.hp > 0 && dist(s, s.r) < 0) breakSeal(g, s, ang);
}
function graze(g) { addFocus(g, TUNE.graze); g.stats.grazes++; fx(g, 'graze', g.p.x, g.p.y, { ang: g.p.ang, life: 0.45 }); ev(g, 'graze', g.p.x, g.p.y); }
function charge(g, q, dt, T) {
  const p = g.p, t = q.p * T.fire, w0 = q.walk; q.v = T.speed * Math.min(1, (t / T.ramp) ** 1.6 + 0.08); // heavy start, then unstoppable
  q.x += Math.cos(q.ang) * q.v * dt; q.y += Math.sin(q.ang) * q.v * dt; q.walk += q.v * dt; if (Math.floor(w0 / 1.6) !== Math.floor(q.walk / 1.6)) { ev(g, 'hoof', q.x, q.y); fx(g, 'dust', q.x - Math.cos(q.ang) * 0.5, q.y - Math.sin(q.ang) * 0.5, { life: 0.7 }); }
  const d = hyp(p.x - q.x, p.y - q.y); if (!q.hit) { if (d < q.r + PR * 0.7) { q.hit = true; hurt(g, 'Run over by the Ram', q.ang); } else if (d < q.r + PR + 0.6) { q.hit = true; graze(g); } }
  for (const o of g.guards) if (o !== q && o.hall === q.hall && !hidden(o) && hyp(o.x - q.x, o.y - q.y) < o.r + q.r) { breakGuard(g, o, q.ang); crash(g, q, T); return; }
  for (const s of g.seals) if (s.hp > 0 && hyp(s.x - q.x, s.y - q.y) < s.r + q.r + 0.12) { breakSeal(g, s, q.ang); crash(g, q, T); return; }
  const h = pushOut(g, q, q.r); if (h || q.time <= 0) crash(g, q, T);
}
function crash(g, q, T) { q.st = 'rest'; q.time = 0.5; q.crash = T.crash; q.hurt = 0; q.v = 0; fx(g, 'dust', q.x + Math.cos(q.ang) * q.r, q.y + Math.sin(q.ang) * q.r, { life: 1, big: true }); ev(g, 'crash', q.x, q.y); }

/** Everything a renderer needs, as plain copies, so replays are just a list of these. */
export function snapshot(g, aim) {
  const PH = { lock: 0, commit: 1, fire: 2 }, tele = [], p = g.p;
  for (const q of g.guards) {
    const ph = PH[q.st]; if (ph === undefined || q.broken > 0 || q.hall !== g.hall) continue; const T = TUNE[q.type];
    if ((q.type === 'slicer' || q.type === 'charger') && ph < 2) tele.push({ k: 'lane', x: q.x, y: q.y, ang: q.ang, len: q.reach, w: T.w, ph, p: q.p });
    if (q.type === 'stalker' && ph < 2) tele.push({ k: 'circle', x: q.tx, y: q.ty, r: T.r, ph, p: q.p });
    if (q.type === 'magnet') tele.push({ k: 'field', x: q.x, y: q.y, r: T.r, ph, p: q.p });
  }
  const t = aim && aim.tool === 'swap' ? swapTarget(g, aim.dx, aim.dy) : null;
  return {
    t: g.t, slow: g.slow, hall: g.hall, focusOn: g.focusOn, tele,
    p: { x: p.x, y: p.y, ang: p.ang, v: hyp(p.vx, p.vy), walk: p.walk, inv: p.inv, act: p.act, actT: p.actT, prize: g.prize },
    guards: g.guards.map((q) => ({ id: q.id, type: q.type, hall: q.hall, x: q.x, y: q.y, ang: q.ang, st: q.broken > 0 ? 'broken' : q.crash > 0 ? 'crash' : q.st, p: q.broken > 0 ? 1 - q.broken / TUNE.stagger : q.crash > 0 ? 1 - q.crash / TUNE.charger.crash : q.p, v: q.v, walk: q.walk, hurt: q.hurt, tx: q.tx, ty: q.ty })),
    seals: g.seals.map((s) => ({ x: s.x, y: s.y, hp: s.hp, age: s.age, ang: s.ang || 0, live: s.hall === g.hall && (!HALLS[s.hall].prize || g.prize) })), doors: g.doors.map((d) => ({ x: d.x, y: d.y, axis: d.axis, lift: d.lift })),
    loot: g.loot.map((c) => ({ x: c.x, y: c.y, v: c.v, prize: !!c.prize })), bars: g.bars.map((b) => ({ ...b, life: b.life / TUNE.barrierLife })), anchor: g.anchor && { ...g.anchor, life: g.anchor.life / TUNE.anchorLife },
    aim: aim && { tool: aim.tool, dx: aim.dx, dy: aim.dy, target: t && { x: t.x, y: t.y } }, fx: g.fx.map((f) => ({ ...f })), exit: g.prize,
  };
}
