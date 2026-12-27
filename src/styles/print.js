// 3. PRINT: four spot inks on paper. Tone comes only from halftone dots; inks overprint and sit slightly off register.
import { make2D, rng, standing } from './base2d.js';
import { aim2D, fx2D } from './ink.js';
const I = { blue: '#23419c', red: '#f0402b', yellow: '#ffcb05', green: '#00875f' }, PAPER = '#e9ece6', TAU = Math.PI * 2;
const pats = new Map();
function tone(c, ink, amount, angle = 0.5, cell = 0.24) { // halftone fill in world units
  const id = ink + amount; let p = pats.get(id);
  if (!p) { const s = 32, t = document.createElement('canvas'); t.width = t.height = s; const x = t.getContext('2d'); x.fillStyle = I[ink]; const r = Math.sqrt((amount * s * s) / Math.PI / 2); for (const [a, b] of [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } p = c.createPattern(t, 'repeat'); pats.set(id, p); }
  p.setTransform(new DOMMatrix().rotate((angle * 180) / Math.PI).scale(cell / 32)); return p;
}
const fill = (c, style, fn) => { c.beginPath(); fn(c); c.fillStyle = style; c.fill(); };
const circ = (x, y, r, a = 0, b = TAU) => (c) => { c.moveTo(x, y); c.arc(x, y, r, a, b); c.closePath(); };
const box = (x, y, w, h) => (c) => c.rect(x, y, w, h);
const poly = (...p) => (c) => { p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const knock = (c, fn) => { c.globalCompositeOperation = 'source-over'; fill(c, PAPER, fn); c.globalCompositeOperation = 'multiply'; };
const GUARD = {
  slicer(c, q) {
    const f = poly([-0.7, 0.6], [0, -2.3], [0.7, 0.6]); knock(c, f); fill(c, I.blue, f);
    knock(c, circ(0, -0.35, 0.36)); fill(c, q.st === 'broken' ? tone(c, 'blue', 0.3) : I.red, circ(0.05 + Math.cos(q.ang) * 0.14, -0.32 + Math.sin(q.ang) * 0.14, 0.18));
  },
  charger(c, q) {
    const horns = (c) => { c.moveTo(-1.35, -1.35); c.arc(0, -1.35, 1.35, Math.PI, 0, true); c.lineTo(0.95, -1.35); c.arc(0, -1.35, 0.95, 0, Math.PI); c.closePath(); };
    const b = circ(0, -0.25, 0.98); knock(c, horns); fill(c, I.blue, horns); knock(c, b); fill(c, I.blue, b);
    fill(c, tone(c, 'red', 0.6), circ(0.06, 0.05, 0.55, 0, Math.PI));
    knock(c, circ(-0.36, -0.3, 0.2, 0, Math.PI)); knock(c, circ(0.36, -0.3, 0.2, 0, Math.PI));
  },
  magnet(c, q) {
    const u = (c) => { c.moveTo(-1, -1.4); c.lineTo(-1, -0.3); c.arc(0, -0.3, 1, Math.PI, 0, true); c.lineTo(1, -1.4); c.lineTo(0.42, -1.4); c.lineTo(0.42, -0.3); c.arc(0, -0.3, 0.42, 0, Math.PI); c.lineTo(-0.42, -1.4); c.closePath(); };
    knock(c, u); fill(c, I.blue, u); for (const s of [-1, 1]) { knock(c, box(s * 0.71 - 0.29, -1.14, 0.58, 0.14)); } fill(c, I.blue, box(-1, -1.62, 0.58, 0.45)); fill(c, I.blue, box(0.42, -1.62, 0.58, 0.45));
    knock(c, circ(-0.55, 0.12, 0.15)); knock(c, circ(0.55, 0.12, 0.15)); 
  },
  stalker(c, q) {
    const b = (c) => { c.arc(0, -0.75, 0.78, Math.PI, 0); c.lineTo(0.78, 0.6); c.lineTo(0.39, 0.25); c.lineTo(0, 0.6); c.lineTo(-0.39, 0.25); c.lineTo(-0.78, 0.6); c.closePath(); };
    knock(c, b); for (let i = 0; i < 6; i++) { c.save(); c.beginPath(); b(c); c.clip(); fill(c, I.blue, box(-0.9, -1.55 + i * 0.38, 1.8, 0.24)); c.restore(); }
    knock(c, circ(0, -0.72, 0.44)); fill(c, I.blue, box(-0.27, -0.95, 0.15, 0.4)); fill(c, I.blue, box(0.12, -0.95, 0.15, 0.4));
  },
};
const drawCase = (c, v) => {
  const b = v === 50 ? circ(0, -0.2, 0.32) : box(-0.52, -0.52, 1.04, 0.74); knock(c, b); fill(c, I.yellow, b);
  if (v === 50) return fill(c, I.blue, circ(0.03, -0.18, 0.13));
  if (v > 100) fill(c, v === 300 ? tone(c, 'red', 0.55) : tone(c, 'red', 0.2), box(-0.47, -0.47, 1.04, 0.74));
  c.strokeStyle = I.blue; c.lineWidth = 0.09; c.strokeRect(-0.17, -0.7, 0.34, 0.2); fill(c, I.blue, box(-0.52, -0.22, 1.04, 0.09)); fill(c, I.blue, box(-0.1, -0.28, 0.2, 0.22));
};
function floor(c, S, v, k) {
  c.fillStyle = PAPER; c.fillRect(v.x, v.y, v.w, v.h); c.globalCompositeOperation = 'multiply';
  fill(c, tone(c, 'blue', 0.025, 0.5, 0.3), box(0, 0, S.W, S.H));
  c.strokeStyle = I.blue; c.lineWidth = 0.05; for (let x = 2; x < S.W; x += 2) for (let y = 2; y < S.H; y += 2) { c.beginPath(); c.moveTo(x - 0.12, y); c.lineTo(x + 0.12, y); c.moveTo(x, y - 0.12); c.lineTo(x, y + 0.12); c.stroke(); }
  c.lineWidth = 0.2; c.strokeRect(-0.1, -0.1, S.W + 0.2, S.H + 0.2);
  for (const [x, y] of [[-0.5, -0.5], [S.W + 0.5, -0.5], [-0.5, S.H + 0.5], [S.W + 0.5, S.H + 0.5]]) { c.lineWidth = 0.04; c.beginPath(); c.arc(x, y, 0.16, 0, TAU); c.moveTo(x - 0.28, y); c.lineTo(x + 0.28, y); c.moveTo(x, y - 0.28); c.lineTo(x, y + 0.28); c.stroke(); }
  const e = S.exit; fill(c, S.exit.open ? I.yellow : tone(c, 'yellow', 0.3), box(e.x, e.y, e.w, e.h)); c.lineWidth = 0.1; c.strokeRect(e.x, e.y, e.w, e.h);
  if (S.exit.open) for (let i = 0; i < 3; i++) { const v2 = e.h > e.w, cx = e.x + e.w / 2, cy = e.y + e.h / 2, o = (i - 1) * 0.9; fill(c, I.blue, v2 ? poly([cx + 0.3, cy + o - 0.3], [cx - 0.35, cy + o], [cx + 0.3, cy + o + 0.3]) : poly([cx + o - 0.3, cy - 0.3], [cx + o, cy + 0.35], [cx + o + 0.3, cy - 0.3])); }
  const R = rng(77); c.globalCompositeOperation = 'source-over'; c.fillStyle = PAPER; for (let i = 0; i < 900; i++) { c.globalAlpha = R() * 0.7; c.fillRect(R() * S.W, R() * S.H, 0.05, 0.05); } c.globalAlpha = 1;
}
function tele(c, S, t) {
  for (const T of S.tele) {
    if (T.k === 'beam') {
      const L = Math.hypot(T.x2 - T.x1, T.y2 - T.y1), b = (w) => box(0, -w / 2, L, w); c.save(); c.translate(T.x1, T.y1); c.rotate(Math.atan2(T.y2 - T.y1, T.x2 - T.x1));
      if (T.ph === 0) { c.strokeStyle = I.red; c.lineWidth = 0.08; c.setLineDash([0.3, 0.3]); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, (s * T.w) / 2); c.lineTo(L, (s * T.w) / 2); c.stroke(); } }
      if (T.ph === 1) { fill(c, tone(c, 'red', 0.35), b(T.w)); fill(c, I.red, b(T.w * T.p)); c.strokeStyle = I.red; c.lineWidth = 0.12; c.strokeRect(0, -T.w / 2, L, T.w); }
      if (T.ph === 2) fill(c, I.red, b(T.w * 1.7)); c.restore();
    } else if (T.k === 'circle') {
      c.strokeStyle = I.red; c.lineWidth = 0.12; if (T.ph === 0) c.setLineDash([0.3, 0.3]);
      if (T.ph === 1) { fill(c, tone(c, 'red', 0.35), circ(T.x, T.y, T.r)); fill(c, I.red, circ(T.x, T.y, T.r * T.p)); } if (T.ph === 2) fill(c, I.red, circ(T.x, T.y, T.r * 1.08));
      c.beginPath(); c.arc(T.x, T.y, T.r, 0, TAU); c.stroke(); c.setLineDash([]);
    } else {
      c.strokeStyle = I.blue; const n = T.ph === 2 ? 5 : 1; if (T.ph === 2) fill(c, tone(c, 'blue', 0.07, 0.2, 0.3), circ(T.x, T.y, T.r));
      for (let i = 0; i < n; i++) { const f = n === 1 ? 1 : 1 - ((t * 0.8 + i / n) % 1); c.lineWidth = n === 1 ? 0.06 : 0.16 * f; if (T.ph === 0) c.setLineDash([0.2, 0.3]); c.beginPath(); c.arc(T.x, T.y, Math.max(0.1, T.r * f), 0, TAU); c.stroke(); c.setLineDash([]); }
    }
  }
}
function paint(c, S, t) {
  c.globalCompositeOperation = 'multiply'; tele(c, S, t);
  if (S.anchor) { c.strokeStyle = I.green; c.lineWidth = 0.14; c.beginPath(); c.arc(S.anchor.x, S.anchor.y, 0.6, -Math.PI / 2, -Math.PI / 2 + TAU * S.anchor.life); c.stroke(); fill(c, I.green, box(S.anchor.x - 0.18, S.anchor.y - 0.18, 0.36, 0.36)); }
  aim2D(c, S, I.green, null);
  for (const [k, o] of standing(S)) {
    c.save(); c.globalCompositeOperation = 'multiply';
    if (k === 'wall') { const top = box(o.x, o.y - 0.5, o.w, o.h), front = box(o.x, o.y + o.h - 0.5, o.w, 0.5); knock(c, box(o.x, o.y - 0.5, o.w, o.h + 0.5)); fill(c, tone(c, 'blue', 0.4), top); fill(c, I.blue, front); c.strokeStyle = I.blue; c.lineWidth = 0.09; c.strokeRect(o.x, o.y - 0.5, o.w, o.h); }
    if (k === 'bar') { const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), L = Math.hypot(o.x2 - o.x1, o.y2 - o.y1); c.translate(o.x1, o.y1); c.rotate(a); knock(c, box(-0.2, -0.3, L + 0.4, 0.6)); fill(c, tone(c, 'green', 0.35), box(-0.2, -0.3, L + 0.4, 0.6)); fill(c, I.green, box(-0.2, -0.3, (L + 0.4) * o.life, 0.6)); }
    if (k === 'case') { c.translate(o.x, o.y + 0.2); drawCase(c, o.v); }
    if (k === 'guard') { c.translate(o.x, o.y); fill(c, tone(c, 'blue', 0.3), (c) => c.ellipse(0.2, 0.62, o.r * 1.1, o.r * 0.3, 0, 0, TAU)); if (o.st === 'commit') c.translate(Math.sin(t * 60) * 0.06, 0); if (o.st === 'broken') c.rotate(0.35); if (o.type === 'charger' && o.st === 'fire') c.rotate(o.face * 0.25); GUARD[o.type](c, o, t); if (o.st === 'broken') fill(c, tone(c, 'green', 0.5), circ(0, -0.4, 1.2)); }
    if (k === 'player') {
      c.translate(o.x, o.y); fill(c, tone(c, 'blue', 0.3), (c) => c.ellipse(0.12, 0.52, 0.5, 0.18, 0, 0, TAU));
      if (o.dead) { c.translate(0, 0.3); c.rotate(1.4); } const w = o.moving ? Math.sin(o.walk * 4.2) : 0; c.rotate(w * 0.1); if (o.inv > 0 && Math.floor(t * 18) % 2) c.globalAlpha = 0.35;
      const b = (c) => { c.arc(0, -0.42, 0.54, Math.PI, 0); c.lineTo(0.54, 0.38); c.lineTo(-0.54, 0.38); c.closePath(); };
      knock(c, b); fill(c, I.green, b); knock(c, box(-0.36 + o.face * 0.12, -0.5, 0.72, 0.36)); for (const s of [-1, 1]) fill(c, I.blue, circ(o.face * 0.17 + s * 0.17, -0.32, 0.1));
      for (const s of [-1, 1]) fill(c, I.green, box(s * 0.27 - 0.14, 0.38, 0.28, 0.2 - Math.max(0, w * s) * 0.18));
      o.carry.forEach((v, i) => { c.save(); c.translate(0, -1.02 - i * 0.55); c.scale(0.72, 0.72); drawCase(c, v); c.restore(); });
    }
    c.restore();
  }
  c.globalCompositeOperation = 'source-over'; fx2D(c, S, { tool: I.green, danger: I.red, loot: I.blue, dust: I.blue }, null, '"Bricolage Grotesque"', true);
}
export default () => make2D(floor, paint);
