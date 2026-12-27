// 1. INK: thick-outline cartoon, wobbly bodies, daylight yard.
import { make2D, rng, standing, PAD } from './base2d.js';
const K = '#231c22', C = { floor: '#8fa67c', floorB: '#849b72', floorC: '#9db389', wall: '#b9794a', wallTop: '#dba066', danger: '#e8321f', force: '#2f6fd0', tool: '#ffffff', loot: '#ffc528', dust: '#e9dfc8' };
const TAU = Math.PI * 2;
const shape = (c, fill, light, fn, lw = 0.11, off = 0.12) => {
  c.beginPath(); fn(c); c.fillStyle = fill; c.fill();
  if (light) { c.save(); c.clip(); c.translate(-off, -off); c.beginPath(); fn(c); c.fillStyle = light; c.fill(); c.restore(); }
  if (lw) { c.beginPath(); fn(c); c.lineWidth = lw; c.strokeStyle = K; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
};
const ell = (x, y, rx, ry, a = 0) => (c) => c.ellipse(x, y, rx, ry, a, 0, TAU);
const rr = (x, y, w, h, r) => (c) => c.roundRect(x, y, w, h, r);
const dot = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); };
const eyes = (c, lx, y, gap, r, dizzy, lookx = 0, looky = 0) => {
  for (const s of [-1, 1]) {
    const x = lx + s * gap;
    if (dizzy) { c.lineWidth = 0.08; c.strokeStyle = K; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke(); } else {
      shape(c, '#fff', null, ell(x, y, r, r * 1.15), 0.07); dot(c, x + lookx * r * 0.4, y + looky * r * 0.4, r * 0.5, K);
    }
  }
};
const GUARD = {
  slicer(c, q, t) {
    shape(c, '#1d5564', '#2c7c8c', (c) => { c.moveTo(-0.62, 0.55); c.quadraticCurveTo(-0.5, -1.2, 0, -1.9); c.quadraticCurveTo(0.5, -1.2, 0.62, 0.55); c.quadraticCurveTo(0, 0.85, -0.62, 0.55); });
    shape(c, '#e9efe9', '#fff', (c) => { c.moveTo(-0.16, -1.45); c.lineTo(0, -2.35); c.lineTo(0.16, -1.45); c.closePath(); }, 0.09);
    shape(c, q.st === 'lock' || q.st === 'commit' ? C.danger : '#fff', null, ell(0, -0.65, 0.34, 0.36), 0.1);
    if (q.st === 'broken') eyes(c, 0, -0.65, 0, 0.18, true); else dot(c, Math.cos(q.ang) * 0.13, -0.65 + Math.sin(q.ang) * 0.13, 0.16, K);
    shape(c, '#1d5564', null, (c) => { c.moveTo(-0.38, 0.15); c.lineTo(0.38, 0.15); }, 0.09);
  },
  charger(c, q, t) {
    for (const s of [-1, 1]) {
      shape(c, '#5b2d1a', null, rr(s * 0.5 - 0.2, 0.35, 0.4, 0.4, 0.12), 0.1);
      shape(c, '#e6dcc0', '#fffbe8', (c) => { c.moveTo(s * 0.65, -0.75); c.quadraticCurveTo(s * 1.45, -0.75, s * 1.3, -1.5); c.quadraticCurveTo(s * 0.95, -1.15, s * 0.5, -1.15); c.closePath(); });
    }
    shape(c, '#a4461f', '#cf6430', (c) => { c.moveTo(-0.98, 0.1); c.quadraticCurveTo(-1.05, -1.2, 0, -1.2); c.quadraticCurveTo(1.05, -1.2, 0.98, 0.1); c.quadraticCurveTo(0.8, 0.6, 0, 0.6); c.quadraticCurveTo(-0.8, 0.6, -0.98, 0.1); });
    shape(c, '#efb98d', '#f8cfa9', ell(q.face * 0.12, 0.1, 0.5, 0.3), 0.09);
    dot(c, q.face * 0.12 - 0.17, 0.08, 0.075, K); dot(c, q.face * 0.12 + 0.17, 0.08, 0.075, K);
    eyes(c, q.face * 0.12, -0.48, 0.33, 0.18, q.st === 'broken', q.face, 0.3);
    if (q.st !== 'broken') { c.lineWidth = 0.13; c.strokeStyle = K; c.beginPath(); c.moveTo(q.face * 0.12 - 0.6, -0.82); c.lineTo(q.face * 0.12 - 0.12, -0.6); c.moveTo(q.face * 0.12 + 0.6, -0.82); c.lineTo(q.face * 0.12 + 0.12, -0.6); c.stroke(); }
  },
  magnet(c, q, t) {
    const on = q.st === 'fire', b = on ? Math.sin(t * 30) * 0.03 : 0;
    for (const s of [-1, 1]) shape(c, '#333', null, rr(s * 0.4 - 0.18, 0.4, 0.36, 0.36, 0.1), 0.1);
    shape(c, '#3a4a8c', '#5367bd', (c) => { c.moveTo(-0.98 + b, -1.35); c.lineTo(-0.38 + b, -1.35); c.lineTo(-0.38, -0.55); c.quadraticCurveTo(0, -0.2, 0.38, -0.55); c.lineTo(0.38 - b, -1.35); c.lineTo(0.98 - b, -1.35); c.lineTo(0.98, -0.2); c.quadraticCurveTo(0.9, 0.65, 0, 0.65); c.quadraticCurveTo(-0.9, 0.65, -0.98, -0.2); c.closePath(); });
    shape(c, '#c9ced6', '#fff', rr(-0.98 + b, -1.6, 0.6, 0.5, 0.06)); shape(c, '#c9ced6', '#fff', rr(0.38 - b, -1.6, 0.6, 0.5, 0.06));
    eyes(c, q.face * 0.08, 0, 0.27, 0.17, q.st === 'broken', q.face, 0);
    c.lineWidth = 0.08; c.strokeStyle = K; c.beginPath(); c.moveTo(-0.15, 0.36); c.lineTo(0.15, 0.36); c.stroke();
  },
  stalker(c, q, t) {
    const w = (i) => Math.sin(t * 5 + i * 2) * 0.07;
    shape(c, '#38303f', '#54495e', (c) => { c.moveTo(-0.75, 0.55 + w(0)); c.quadraticCurveTo(-0.85, -1.45, 0, -1.55); c.quadraticCurveTo(0.85, -1.45, 0.75, 0.55 + w(3)); c.lineTo(0.38, 0.3); c.lineTo(0, 0.62 + w(1)); c.lineTo(-0.38, 0.3); c.closePath(); });
    shape(c, '#f3ead6', '#fffaf0', ell(q.face * 0.08, -0.72, 0.42, 0.5), 0.1);
    if (q.st === 'broken') eyes(c, q.face * 0.08, -0.75, 0.17, 0.1, true); else for (const s of [-1, 1]) { c.beginPath(); c.ellipse(q.face * 0.14 + s * 0.17, -0.75, 0.09, 0.16, s * 0.25, 0, TAU); c.fillStyle = K; c.fill(); }
  },
};
const drawCase = (c, v) => {
  const col = v === 300 ? ['#d03f6b', '#f0668f'] : v === 200 ? ['#e08a1e', '#ffb03b'] : v === 50 ? ['#8d959c', '#c3cad0'] : ['#d9a514', '#ffd34a'];
  if (v === 50) return shape(c, col[0], col[1], (c) => { for (let i = 0; i < 16; i++) c.lineTo(Math.cos((i / 16) * TAU) * (i % 4 < 2 ? 0.36 : 0.26), -0.2 + Math.sin((i / 16) * TAU) * (i % 4 < 2 ? 0.36 : 0.26)); c.closePath(); }, 0.09);
  shape(c, col[0], null, (c) => { c.moveTo(-0.17, -0.5); c.lineTo(-0.17, -0.72); c.lineTo(0.17, -0.72); c.lineTo(0.17, -0.5); c.closePath(); }, 0.1);
  shape(c, col[0], col[1], rr(-0.52, -0.52, 1.04, 0.74, 0.12)); shape(c, '#fff', null, rr(-0.1, -0.28, 0.2, 0.24, 0.04), 0.07);
};
const shadow = (c, r) => { c.fillStyle = 'rgba(35,28,34,.25)'; c.beginPath(); c.ellipse(0.06, 0.55, r, r * 0.36, 0, 0, TAU); c.fill(); };

function floor(c, S, v) {
  const R = rng(S.key.charCodeAt(0) * 991 + 7);
  c.fillStyle = '#5e4636'; c.fillRect(v.x, v.y, v.w, v.h);
  for (let i = 0; i < 160; i++) { c.fillStyle = i % 2 ? '#573f31' : '#664d3c'; c.beginPath(); c.ellipse(v.x + R() * v.w, v.y + R() * v.h, 0.3 + R(), 0.15 + R() * 0.4, 0, 0, TAU); c.fill(); }
  c.fillStyle = C.floor; c.beginPath(); c.roundRect(0, 0, S.W, S.H, 0.3); c.fill();
  c.save(); c.clip();
  for (let i = 0; i < 46; i++) { c.fillStyle = i % 2 ? C.floorB : C.floorC; c.beginPath(); c.ellipse(R() * S.W, R() * S.H, 0.6 + R() * 1.6, 0.3 + R() * 0.8, 0, 0, TAU); c.fill(); }
  c.strokeStyle = '#6d8560'; c.lineWidth = 0.08; c.lineCap = 'round';
  for (let i = 0; i < 70; i++) { const x = R() * S.W, y = R() * S.H; c.beginPath(); c.moveTo(x - 0.13, y - 0.16); c.lineTo(x, y); c.lineTo(x + 0.04, y - 0.22); c.moveTo(x, y); c.lineTo(x + 0.18, y - 0.12); c.stroke(); }
  c.restore();
  c.strokeStyle = K; c.lineWidth = 0.14; c.beginPath(); c.roundRect(0, 0, S.W, S.H, 0.3); c.stroke();
  // fence
  const post = (x, y) => shape(c, '#8f5a34', '#b9794a', rr(x - 0.19, y - 0.62, 0.38, 0.72, 0.09), 0.1, 0.07);
  for (let x = 0; x <= S.W + 0.01; x += S.W / Math.round(S.W / 1.6)) post(x, -0.12);
  for (let y = 1.5; y < S.H; y += 1.5) { post(-0.3, y); post(S.W + 0.3, y); }
  for (let x = 0; x <= S.W + 0.01; x += S.W / Math.round(S.W / 1.6)) post(x, S.H + 0.55);
  const e = S.exit; // gate mat
  shape(c, S.exit.open ? C.loot : '#6f8265', null, rr(e.x, e.y, e.w, e.h, 0.2), 0.12);
  c.save(); c.beginPath(); c.roundRect(e.x + 0.08, e.y + 0.08, e.w - 0.16, e.h - 0.16, 0.16); c.clip(); c.strokeStyle = S.exit.open ? K : '#60735a'; c.lineWidth = 0.22;
  for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(e.x + i * 0.75, e.y + e.h + 0.2); c.lineTo(e.x + i * 0.75 + e.h + 0.4, e.y - 0.2); c.stroke(); }
  c.restore();
}
export function teleInk(c, S, t) {
  for (const T of S.tele) {
    c.lineCap = 'round';
    if (T.k === 'beam') {
      const L = Math.hypot(T.x2 - T.x1, T.y2 - T.y1); c.save(); c.translate(T.x1, T.y1); c.rotate(Math.atan2(T.y2 - T.y1, T.x2 - T.x1));
      if (T.ph === 0) { c.setLineDash([0.35, 0.4]); c.lineWidth = 0.1; c.strokeStyle = C.danger; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, (s * T.w) / 2); c.lineTo(L, (s * T.w) / 2); c.stroke(); } }
      if (T.ph === 1) { c.globalAlpha = 0.42; c.fillStyle = C.danger; c.fillRect(0, -T.w / 2, L, T.w); c.globalAlpha = 0.75; c.fillRect(0, (-T.w / 2) * T.p, L, T.w * T.p); c.globalAlpha = 1; c.lineWidth = 0.13; c.strokeStyle = C.danger; c.strokeRect(0, -T.w / 2, L, T.w); }
      if (T.ph === 2) { c.fillStyle = K; c.fillRect(0, -T.w * 0.75, L, T.w * 1.5); c.fillStyle = C.danger; c.fillRect(0, -T.w * 0.62, L, T.w * 1.24); c.fillStyle = '#fff'; c.fillRect(0, -T.w * 0.26, L, T.w * 0.52); }
      c.restore();
    } else if (T.k === 'circle') {
      c.lineWidth = 0.12; c.strokeStyle = C.danger; c.fillStyle = C.danger; if (T.ph === 0) c.setLineDash([0.35, 0.38]);
      if (T.ph) { c.globalAlpha = T.ph === 2 ? 1 : 0.42; c.beginPath(); c.arc(T.x, T.y, T.r, 0, TAU); c.fill(); c.globalAlpha = 0.75; c.beginPath(); c.arc(T.x, T.y, T.r * (T.ph === 1 ? T.p : 0.6), 0, TAU); if (T.ph === 2) c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1; }
      c.beginPath(); c.arc(T.x, T.y, T.r, 0, TAU); c.stroke(); c.setLineDash([]);
    } else {
      c.strokeStyle = C.force; c.lineWidth = T.ph === 2 ? 0.13 : 0.08;
      c.setLineDash(T.ph === 0 ? [0.3, 0.45] : []); c.globalAlpha = T.ph === 2 ? 0.9 : 0.6; c.beginPath(); c.arc(T.x, T.y, T.r, 0, TAU); c.stroke(); c.setLineDash([]);
      if (T.ph === 2) for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + (i % 2) * 0.1, f = 1 - ((t * 0.9 + i * 0.37) % 1), r = 1.2 + f * (T.r - 1.4); c.globalAlpha = 0.85 * (1 - Math.abs(f - 0.5) * 1.6); c.lineWidth = 0.14; c.beginPath(); c.moveTo(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r); c.lineTo(T.x + Math.cos(a) * (r + 0.6), T.y + Math.sin(a) * (r + 0.6)); c.stroke(); }
      c.globalAlpha = 1;
    }
  }
}
function paint(c, S, t) {
  teleInk(c, S, t);
  if (S.anchor) { c.strokeStyle = '#fff'; c.lineWidth = 0.12; c.beginPath(); c.arc(S.anchor.x, S.anchor.y, 0.6, -Math.PI / 2, -Math.PI / 2 + TAU * S.anchor.life); c.stroke(); shape(c, '#fff', null, (c) => { c.moveTo(S.anchor.x, S.anchor.y - 0.3); c.lineTo(S.anchor.x + 0.25, S.anchor.y); c.lineTo(S.anchor.x, S.anchor.y + 0.3); c.lineTo(S.anchor.x - 0.25, S.anchor.y); c.closePath(); }, 0.08); }
  aim2D(c, S, '#fff', K);
  for (const [k, o] of standing(S)) {
    c.save();
    if (k === 'wall') { shape(c, '#7d4a2b', C.wall, rr(o.x, o.y - 0.5, o.w, o.h + 0.5, 0.14), 0.13); shape(c, C.wallTop, '#e8b37c', rr(o.x, o.y - 0.5, o.w, o.h, 0.14), 0.11); c.strokeStyle = '#b9794a'; c.lineWidth = 0.07; for (let y = o.y + 0.2; y < o.y + o.h - 0.6; y += 0.7) { c.beginPath(); c.moveTo(o.x + 0.2, y); c.lineTo(o.x + o.w - 0.2, y); c.stroke(); } }
    if (k === 'bar') { c.globalAlpha = Math.min(1, o.life * 5); c.lineCap = 'round'; for (const [col, w, dy] of [[K, 0.72, 0], [K, 0.72, -0.45], ['#cfd9dc', 0.5, 0], ['#fff', 0.5, -0.45]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(o.x1, o.y1 + dy); c.lineTo(o.x2, o.y2 + dy); c.stroke(); } }
    if (k === 'case') { c.translate(o.x, o.y + 0.2); c.translate(0, Math.sin(t * 3 + o.x) * 0.06); drawCase(c, o.v); }
    if (k === 'guard') {
      c.translate(o.x, o.y); shadow(c, o.r * 1.05);
      const w = o.st === 'commit' ? 0.16 : o.st === 'broken' ? 0 : 0.05, b = Math.sin(t * (o.st === 'commit' ? 26 : 6) + o.id) * w;
      c.translate(0, 0.55); if (o.st === 'broken') c.rotate(Math.sin(t * 4) * 0.12); if (o.type === 'charger' && o.st === 'fire') c.rotate(o.face * 0.22); c.scale(1 + b, 1 - b); c.translate(0, -0.55);
      GUARD[o.type](c, o, t);
      if (o.st === 'broken') for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; shape(c, C.loot, null, ell(Math.cos(a) * 0.8, -1.7 + Math.sin(a) * 0.22, 0.12, 0.12), 0.07); }
    }
    if (k === 'player') {
      c.translate(o.x, o.y); shadow(c, 0.5);
      if (o.inv > 0 && Math.floor(t * 18) % 2) c.globalAlpha = 0.4;
      const w = o.moving ? Math.sin(o.walk * 4.2) : 0;
      if (o.dead) { c.translate(0, 0.3); c.rotate(1.4); }
      for (const s of [-1, 1]) shape(c, K, null, ell(s * 0.2 + w * s * 0.08, 0.5 - Math.max(0, w * s) * 0.2, 0.16, 0.12), 0.05);
      c.rotate(w * 0.09); c.translate(0, -Math.abs(w) * 0.08);
      shape(c, '#d9d2c2', '#f6f1e4', (c) => { c.moveTo(-0.46, 0.3); c.quadraticCurveTo(-0.6, -0.75, 0, -0.78); c.quadraticCurveTo(0.6, -0.75, 0.46, 0.3); c.quadraticCurveTo(0, 0.52, -0.46, 0.3); });
      shape(c, '#c4371f', '#ef5a35', (c) => { c.moveTo(-0.55, -0.38); c.quadraticCurveTo(-0.55, -1.0, 0, -1.02); c.quadraticCurveTo(0.55, -1.0, 0.55, -0.38); c.quadraticCurveTo(0, -0.55, -0.55, -0.38); });
      for (const s of [-1, 1]) dot(c, o.face * 0.12 + s * 0.15, -0.14 + o.fy * 0.05, 0.085, K);
      o.carry.forEach((v, i) => { c.save(); c.translate(0, -1.0 - i * 0.5); c.rotate(w * 0.08 * (i + 1)); c.scale(0.72, 0.72); drawCase(c, v); c.restore(); });
    }
    c.restore();
  }
  fx2D(c, S, { tool: '#fff', danger: C.danger, loot: C.loot, dust: C.dust }, K, '"Lilita One"');
}
export function aim2D(c, S, col, edge) {
  if (!S.aim) return;
  const { x, y } = S.p, a = S.aim, l = Math.hypot(a.dx, a.dy);
  c.save(); c.lineCap = 'round';
  for (const [k, w] of [[edge, 0.2], [col, 0.1]]) {
    if (!k) continue; c.strokeStyle = k; c.lineWidth = w;
    if (a.tool === 'swap' && a.target) { c.beginPath(); c.arc(a.target.x, a.target.y, 1.25, 0, TAU); c.moveTo(x, y); c.lineTo(a.target.x, a.target.y); c.stroke(); } else if (a.tool === 'swap' && l > 0.2) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (a.dx / l) * 5, y + (a.dy / l) * 5); c.stroke(); }
    if (a.tool === 'barrier') { const nx = l > 0.2 ? a.dx / l : S.p.fx, ny = l > 0.2 ? a.dy / l : S.p.fy, cx = x + nx * 1.5, cy = y + ny * 1.5; c.beginPath(); c.moveTo(cx - ny * 1.7, cy + nx * 1.7); c.lineTo(cx + ny * 1.7, cy - nx * 1.7); c.stroke(); }
  }
  c.restore();
}
export function fx2D(c, S, cols, edge, font, square) {
  for (const f of S.fx) {
    const p = f.age / f.life, e = 1 - (1 - p) ** 3, col = cols[f.role] || cols.tool;
    c.save(); c.globalAlpha = Math.min(1, (1 - p) * 2.5); c.strokeStyle = col; c.fillStyle = col;
    if (f.k === 'ring') { for (const [k, w] of [[edge, 0.3], [col, 0.16]]) { if (!k) continue; c.strokeStyle = k; c.lineWidth = w * (1 - p); c.beginPath(); c.arc(f.x, f.y, 0.4 + e * 1.1, 0, TAU); c.stroke(); } }
    if (f.k === 'line') { for (const [k, w] of [[edge, 0.4], [col, 0.24]]) { if (!k) continue; c.strokeStyle = k; c.lineWidth = w * (1 - p); c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x2, f.y2); c.stroke(); } }
    if (f.k === 'burst') for (let i = 0; i < 10; i++) { const a = i * 0.63 + f.seed, d = e * (1 + ((i * 7) % 5) * 0.3), r = 0.24 * (1 - p), x = f.x + Math.cos(a) * d, y = f.y - 0.4 + Math.sin(a) * d; c.beginPath(); if (square) c.rect(x - r, y - r, r * 2, r * 2); else c.arc(x, y, r, 0, TAU); if (edge) { c.lineWidth = 0.14; c.strokeStyle = edge; c.stroke(); } c.fill(); }
    if (f.k === 'text') { c.translate(f.x, f.y - e * 0.7); c.scale(0.02, 0.02); c.font = `700 38px ${font}, sans-serif`; c.textAlign = 'center'; if (edge) { c.lineWidth = 9; c.lineJoin = 'round'; c.strokeStyle = edge; c.strokeText(f.text, 0, 0); } c.fillText(f.text, 0, 0); }
    c.restore();
  }
}
export default () => make2D(floor, paint);
