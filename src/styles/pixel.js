// 2. PIXEL: real low-res buffer (12 art pixels per metre), hand-placed sprites, whole-number upscaling.
import { rng, standing, fit, PAD } from './base2d.js';
const U = 12, TAU = Math.PI * 2;
const COL = { o: '#15171f', R: '#f2603c', r: '#b83a2c', S: '#f3cfa4', K: '#15171f', B: '#e6e2cf', b: '#a9a893', D: '#4a3b38', N: '#3f8f9b', n: '#286470', L: '#8fd6cf', E: '#ffffff', C: '#c97a34', c: '#8d4d29', W: '#efe6cc', G: '#5f6fc4', g: '#424a8f', H: '#6a5a72', h: '#443a4e', Y: '#ffc93c', y: '#d18a22', P: '#ef6a92', p: '#b23a66', M: '#c5cdd1', m: '#7d878e' };
const P = { danger: '#ff3b30', force: '#5aa9ff', tool: '#fff6d8', loot: '#ffc93c', dust: '#a9a893' };
const A = {
  runner: `...oooooo...
..oRRRRRRo..
.oRRRRRRRRo.
.oRRRRRRRRo.
.orrrrrrrro.
.oSSSSSSSSo.
.oSSKSSKSSo.
.oSSKSSKSSo.
..oSSSSSSo..
.oBBBBBBBBo.
.oBBBBBBBBo.
.obBBBBBBbo.
..obbbbbbo..`,
  slicer: `......oo......
.....oEEo.....
.....oEEo.....
.....oMMo.....
....oNNNNo....
...oLNNNNNo...
...oLNNNNNo...
..oLNNNNNNno..
..oooooooooo..
..oKKKKKKKKo..
..oKKKEEKKKo..
..oKKKKKKKKo..
..oooooooooo..
..oLNNNNNNno..
..oLNNNNNNno..
..oNnnnnnnno..
.oLNNNNNNNnno.
.oLNNNNNNNnno.
.onnnnnnnnnno.
..oooooooooo..`,
  charger: `.oo..............oo.
oWWo............oWWo
oWWWo.oooooooo.oWWWo
.oWWWoCCCCCCCCoWWWo.
..ooWCCCCCCCCCCWoo..
...oCCCCCCCCCCCCo...
..oCCooCCCCCCooCCo..
..oCCEEoCCCCoEECCo..
..oCCEKCCCCCCKECCo..
..oCCCCCCCCCCCCCCo..
..oCCCSSSSSSSSCCCo..
..occSSoSSSSoSScco..
..occSSoSSSSoSScco..
..occcSSSSSSSSccco..
...occcccccccccco...
...oDDDooooooDDDo...
...oooo......oooo...`,
  magnet: `.ooooo......ooooo.
oEEMMMo....oEEMMMo
oEMMMMo....oEMMMMo
oMMMMMo....oMMMMMo
ooooooo....ooooooo
oGGGGgo....oGGGGgo
oGGGGgo....oGGGGgo
oGGGGgo....oGGGGgo
oGGGGGGooooGGGGGgo
oGGGGGGGGGGGGGGGgo
oGGEEGGGGGGGGEEGgo
oGGEKGGGGGGGGKEGgo
oGGGGGGGGGGGGGGggo
.oGGGGGKKKKGGGggo.
..ogggggggggggo...
...oooooooooooo...
....oDDo..oDDo....
....oooo..oooo....`,
  stalker: `.....oooo.....
...ooHHHHoo...
..oHHHHHHHHo..
.oHHHHHHHHHHo.
.oHHooooooHHo.
.oHoWWWWWWoHo.
.oHoWoWWoWoHo.
.oHoWoWWoWoHo.
.oHoWoWWoWoHo.
.oHhoWWWWohHo.
.oHHhoooohHHo.
.oHHHhhhhHHHo.
oHHHHHHHHHHHHo
oHhHHHHHHHHhHo
oHhHHHHHHHHhHo
ohhhHHHHHHhhho
ohhohhhhhhohho
.oo.ohooho.oo.
.....o..o.....`,
  c100: `...oooo...
...o..o...
oooooooooo
oYYYYYYYYo
oYYYEEYYYo
oooEEEEooo
oYYYEEYYYo
oyyyyyyyyo
oooooooooo`,
  part: `..oooo..
.oMMMMo.
oMMooMMo
oMo..oMo
oMo..oMo
omMoommo
.ommmmo.
..oooo..`,
};
A.c200 = A.c100.replace(/Y/g, 'R').replace(/y/g, 'r'); A.c300 = A.c100.replace(/Y/g, 'P').replace(/y/g, 'p');
const SP = {};
function sprite(name, white) {
  const id = name + (white ? '!' : ''); if (SP[id]) return SP[id];
  const rows = A[name].split('\n'), c = document.createElement('canvas'); c.width = Math.max(...rows.map((r) => r.length)); c.height = rows.length; const x = c.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { const col = COL[ch]; if (!col) return; x.fillStyle = white ? white : col; x.fillRect(i, j, 1, 1); }));
  return (SP[id] = c);
}
const dith = {};
function dither(c, col, lvl) { // ordered dots instead of transparency
  const id = col + lvl; if (dith[id]) return dith[id]; const t = document.createElement('canvas'); t.width = t.height = 4; const x = t.getContext('2d'); x.fillStyle = col;
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; B.forEach((b, i) => { if (b < lvl * 16) x.fillRect(i % 4, i >> 2, 1, 1); }); return (dith[id] = c.createPattern(t, 'repeat'));
}
const line = (c, x1, y1, x2, y2, col, w = 1, on = 0, off = 0) => { // hard pixels, no smoothing
  x1 *= U; y1 *= U; x2 *= U; y2 *= U; const n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))); c.fillStyle = col;
  for (let i = 0; i <= n; i++) if (!on || i % (on + off) < on) c.fillRect(Math.round(x1 + ((x2 - x1) * i) / n - w / 2), Math.round(y1 + ((y2 - y1) * i) / n - w / 2), w, w);
};
const ring = (c, x, y, r, col, w = 1, on = 0, off = 0) => { const n = Math.ceil(r * U * 6.3); c.fillStyle = col; for (let i = 0; i < n; i++) if (!on || i % (on + off) < on) { const a = (i / n) * TAU; c.fillRect(Math.round(x * U + Math.cos(a) * r * U - w / 2), Math.round(y * U + Math.sin(a) * r * U - w / 2), w, w); } };
const disc = (c, x, y, r, col) => { c.fillStyle = col; const R = r * U, X = x * U, Y = y * U; for (let j = Math.ceil(-R); j <= R; j++) { const w = Math.sqrt(R * R - j * j); c.fillRect(Math.round(X - w), Math.round(Y + j), Math.round(w * 2), 1); } };
const quad = (c, T, w, col) => { // rotated rectangle by scanlines
  const L = Math.hypot(T.x2 - T.x1, T.y2 - T.y1) || 1, nx = (-(T.y2 - T.y1) / L) * w * 0.5, ny = ((T.x2 - T.x1) / L) * w * 0.5;
  const pts = [[T.x1 + nx, T.y1 + ny], [T.x2 + nx, T.y2 + ny], [T.x2 - nx, T.y2 - ny], [T.x1 - nx, T.y1 - ny]].map(([x, y]) => [x * U, y * U]); c.fillStyle = col;
  const a = Math.floor(Math.min(...pts.map((p) => p[1]))), b = Math.ceil(Math.max(...pts.map((p) => p[1])));
  for (let y = a; y <= b; y++) { let lo = 1e9, hi = -1e9; for (let i = 0; i < 4; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % 4], Y = y + 0.5; if ((y1 <= Y) !== (y2 <= Y)) { const x = x1 + ((Y - y1) / (y2 - y1)) * (x2 - x1); lo = Math.min(lo, x); hi = Math.max(hi, x); } } if (hi > lo) c.fillRect(Math.round(lo), y, Math.round(hi) - Math.round(lo), 1); }
};
function floor(c, S, bw, bh, ox, oy) {
  const R = rng(S.key.charCodeAt(0) * 7919 + 5); c.fillStyle = '#12151b'; c.fillRect(0, 0, bw, bh);
  for (let i = 0; i < 260; i++) { c.fillStyle = '#1a1f27'; c.fillRect(Math.floor(R() * bw), Math.floor(R() * bh), 1 + (R() * 3) | 0, 1); }
  c.translate(ox, oy);
  for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) {
    const v = R(), X = x * U, Y = y * U; c.fillStyle = v < 0.12 ? '#2b3a40' : v < 0.24 ? '#334550' : '#2f3f48'; c.fillRect(X, Y, U, U);
    c.fillStyle = '#25323a'; c.fillRect(X, Y + U - 1, U, 1); c.fillRect(X + U - 1, Y, 1, U); c.fillStyle = '#394c57'; c.fillRect(X, Y, U - 1, 1);
    if (v > 0.93) { c.fillStyle = '#1f2a31'; c.fillRect(X + 3, Y + 4, 3, 1); c.fillRect(X + 5, Y + 5, 1, 3); c.fillRect(X + 6, Y + 7, 3, 1); }
    if (v > 0.24 && v < 0.29) { c.fillStyle = '#25323a'; for (let i = 2; i < 10; i += 2) c.fillRect(X + 2, Y + i, 7, 1); }
  }
  const b = (x, y, w, h) => { c.fillRect(x, y, w, h); }, WW = S.W * U, HH = S.H * U;
  c.fillStyle = COL.o; b(-10, -11, WW + 20, 11); b(-10, HH, WW + 20, 9); b(-10, 0, 10, HH); b(WW, 0, 10, HH);
  c.fillStyle = '#7f9a86'; b(-9, -10, WW + 18, 4); b(-9, HH + 1, WW + 18, 4); b(-9, -10, 8, HH + 14); b(WW + 1, -10, 8, HH + 14); c.fillStyle = '#4d6660'; b(-1, -6, WW + 2, 6); c.fillStyle = '#3c514e'; for (let x = 4; x < WW; x += 9) b(x, -6, 1, 6); c.fillStyle = '#a5bda3'; b(-9, -10, WW + 18, 1);
  const e = S.exit, x = Math.round(e.x * U), y = Math.round(e.y * U), w = Math.round(e.w * U), h = Math.round(e.h * U), on = S.exit.open;
  c.fillStyle = COL.o; b(x, y, w, h); c.fillStyle = on ? P.loot : '#3d5058'; for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) if ((i + j) % 8 < 4) c.fillRect(x + i, y + j, 1, 1);
  c.setTransform(1, 0, 0, 1, 0, 0);
}
export default () => {
  const el = document.createElement('canvas'), out = el.getContext('2d', { alpha: false }), buf = document.createElement('canvas'), c = buf.getContext('2d', { alpha: false }), fl = document.createElement('canvas');
  let w = 1, h = 1, d = 1, inset, k = 1, ox = 0, oy = 0, key = '';
  const put = (s, x, y, flip, sy = 1) => { const W = s.width, H2 = Math.round(s.height * sy), X = Math.round(x * U - W / 2), Y = Math.round(y * U - H2); if (flip) { c.save(); c.translate(X + W, 0); c.scale(-1, 1); c.drawImage(s, 0, Y, W, H2); c.restore(); } else c.drawImage(s, X, Y, W, H2); };
  const CASE = { 100: 'c100', 200: 'c200', 300: 'c300', 50: 'part' };
  return {
    el, native: true,
    resize(cw, ch, dpr, ins) { w = cw; h = ch; d = dpr; inset = ins; el.width = Math.round(cw * d); el.height = Math.round(ch * d); key = ''; },
    draw(S, t) {
      if (key !== S.key + S.exit.open) {
        const f = fit(S, w, h, inset); k = Math.max(1, Math.floor((f.s * d) / U + 0.12));
        buf.width = fl.width = Math.ceil(el.width / k); buf.height = fl.height = Math.ceil(el.height / k); c.imageSmoothingEnabled = false;
        ox = Math.round((((inset.l + w - inset.r) / 2) * d) / k - (S.W * U) / 2); oy = Math.round((((inset.t + h - inset.b) / 2) * d) / k - (S.H * U) / 2);
        floor(fl.getContext('2d'), S, fl.width, fl.height, ox, oy); key = S.key + S.exit.open;
      }
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fl, 0, 0); c.setTransform(1, 0, 0, 1, ox + Math.round(Math.sin(t * 71) * S.shake * 1.6), oy + Math.round(Math.cos(t * 83) * S.shake * 1.6));
      c.save(); c.beginPath(); c.rect(0, 0, S.W * U, S.H * U); c.clip();
      for (const T of S.tele) {
        if (T.k === 'beam') {
          const L = Math.hypot(T.x2 - T.x1, T.y2 - T.y1) || 1, nx = (-(T.y2 - T.y1) / L) * T.w * 0.5, ny = ((T.x2 - T.x1) / L) * T.w * 0.5;
          if (T.ph === 1) { quad(c, T, T.w, dither(c, P.danger, 0.35)); quad(c, T, T.w * T.p, P.danger); }
          if (T.ph === 2) { quad(c, T, T.w * 1.5, P.danger); quad(c, T, T.w * 0.9, '#ffb199'); quad(c, T, T.w * 0.5, '#fff'); } else for (const s of [-1, 1]) line(c, T.x1 + nx * s, T.y1 + ny * s, T.x2 + nx * s, T.y2 + ny * s, P.danger, 1, T.ph ? 0 : 3, 3);
        } else if (T.k === 'circle') {
          if (T.ph === 1) { disc(c, T.x, T.y, T.r, dither(c, P.danger, 0.35)); disc(c, T.x, T.y, T.r * T.p, P.danger); } if (T.ph === 2) { disc(c, T.x, T.y, T.r, P.danger); disc(c, T.x, T.y, T.r * 0.7, '#fff'); }
          ring(c, T.x, T.y, T.r, P.danger, 1, T.ph ? 0 : 3, 3);
        } else { ring(c, T.x, T.y, T.r, P.force, 1, T.ph === 2 ? 0 : 2, 4); if (T.ph === 2) for (let i = 0; i < 3; i++) ring(c, T.x, T.y, T.r * (1 - ((t * 0.8 + i / 3) % 1)) + 0.05, P.force, 1, 2, 2); }
      }
      c.restore();
      if (S.anchor) { ring(c, S.anchor.x, S.anchor.y, 0.6, P.tool, 1, 2, S.anchor.life < 0.3 ? 5 : 1); c.fillStyle = P.tool; c.fillRect(Math.round(S.anchor.x * U) - 2, Math.round(S.anchor.y * U) - 2, 4, 4); }
      if (S.aim) { const a = S.aim, l = Math.hypot(a.dx, a.dy), { x, y } = S.p; if (a.target) { line(c, x, y, a.target.x, a.target.y, P.tool, 1, 3, 2); ring(c, a.target.x, a.target.y - 0.3, 1.2, P.tool, 1); } else if (a.tool === 'swap' && l > 0.2) line(c, x, y, x + (a.dx / l) * 5, y + (a.dy / l) * 5, P.tool, 1, 3, 2); if (a.tool === 'barrier') { const nx = l > 0.2 ? a.dx / l : S.p.fx, ny = l > 0.2 ? a.dy / l : S.p.fy, cx = x + nx * 1.5, cy = y + ny * 1.5; line(c, cx - ny * 1.7, cy + nx * 1.7, cx + ny * 1.7, cy - nx * 1.7, P.tool, 2, 3, 2); } }
      for (const [kind, o] of standing(S)) {
        if (kind === 'wall') { const x = Math.round(o.x * U), y = Math.round((o.y - 0.5) * U), W = Math.round(o.w * U), H = Math.round(o.h * U); c.fillStyle = COL.o; c.fillRect(x, y, W, H + 6); c.fillStyle = '#7f9a86'; c.fillRect(x + 1, y + 1, W - 2, H - 2); c.fillStyle = '#a5bda3'; c.fillRect(x + 1, y + 1, W - 2, 1); c.fillStyle = '#6c8776'; c.fillRect(x + 4, y + 4, W - 8, H - 8); c.fillStyle = '#4d6660'; c.fillRect(x + 1, y + H - 1, W - 2, 6); c.fillStyle = '#3c514e'; for (let i = 5; i < W - 2; i += 7) c.fillRect(x + i, y + H - 1, 1, 6); }
        if (kind === 'bar') { line(c, o.x1, o.y1 + 0.1, o.x2, o.y2 + 0.1, COL.o, 7); line(c, o.x1, o.y1, o.x2, o.y2, '#9fb6bd', 5); const on = o.life > 0.25 || Math.floor(t * 10) % 2; if (on) line(c, o.x1, o.y1 - 0.25, o.x2, o.y2 - 0.25, P.tool, 5); }
        if (kind === 'case') put(sprite(CASE[o.v]), o.x, o.y + 0.4 + Math.round(Math.sin(t * 3 + o.x)) / U);
        if (kind === 'guard') { disc(c, o.x, o.y + 0.5, 0.01, COL.o); c.fillStyle = dither(c, '#12151b', 0.55); c.fillRect(Math.round((o.x - o.r) * U), Math.round((o.y + 0.45) * U), Math.round(o.r * 2 * U), 3); const j = o.st === 'commit' ? Math.round(Math.sin(t * 50)) / U : 0, white = o.st === 'commit' && Math.floor(t * 7) % 2 ? '#ffb3a8' : o.st === 'broken' && Math.floor(t * 6) % 2 ? '#8fa3ad' : null; put(sprite(o.type, white), o.x + j, o.y + 0.6, o.face < 0, 1 + Math.round(Math.sin(t * 5 + o.id)) * 0.04); if (o.st === 'broken') for (let i = 0; i < 3; i++) { c.fillStyle = P.loot; c.fillRect(Math.round((o.x + Math.cos(t * 4 + i * 2.1) * 0.8) * U), Math.round((o.y - 1.2 + Math.sin(t * 4 + i * 2.1) * 0.2) * U), 2, 2); } }
        if (kind === 'player') {
          c.fillStyle = dither(c, '#12151b', 0.55); c.fillRect(Math.round((o.x - 0.4) * U), Math.round((o.y + 0.4) * U), 10, 3); if (o.inv > 0 && Math.floor(t * 18) % 2) continue;
          const f = o.moving ? Math.floor(o.walk * 1.6) % 2 : 0, X = Math.round(o.x * U), Y = Math.round((o.y + 0.5) * U); c.fillStyle = COL.o; c.fillRect(X - 4, Y - 2 - f, 3, 3); c.fillRect(X + 1, Y - 3 + f, 3, 3);
          if (o.dead) { c.save(); c.translate(X, Y); c.rotate(Math.PI / 2); c.drawImage(sprite('runner'), -10, -7); c.restore(); } else put(sprite('runner'), o.x, o.y + 0.4 - f / U, o.face < 0);
          o.carry.forEach((v, i) => put(sprite(CASE[v]), o.x, o.y - 0.62 - i * 0.6 - f / U));
        }
      }
      for (const f of S.fx) {
        const p = f.age / f.life, e = 1 - (1 - p) ** 3, col = P[f.role] || P.tool;
        if (f.k === 'ring') ring(c, f.x, f.y, 0.4 + e, col, p < 0.4 ? 2 : 1); if (f.k === 'line') line(c, f.x, f.y, f.x2, f.y2, col, p < 0.4 ? 3 : 1);
        if (f.k === 'burst') for (let i = 0; i < 10; i++) { const a = i * 0.63 + f.seed, D = e * (1 + ((i * 7) % 5) * 0.3), r = Math.ceil(4 * (1 - p)); c.fillStyle = col; c.fillRect(Math.round((f.x + Math.cos(a) * D) * U), Math.round((f.y - 0.4 + Math.sin(a) * D) * U), r, r); }
        if (f.k === 'text') { c.font = '700 10px "Pixelify Sans"'; c.textAlign = 'center'; const X = Math.round(f.x * U), Y = Math.round((f.y - e * 0.7) * U); c.fillStyle = COL.o; for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) c.fillText(f.text, X + a, Y + b); c.fillStyle = col; c.fillText(f.text, X, Y); }
      }
      out.imageSmoothingEnabled = false; out.drawImage(buf, 0, 0, buf.width * k, buf.height * k);
    },
    toWorld: (x, y) => ({ x: ((x * d) / k - ox) / U, y: ((y * d) / k - oy) / U }),
    project: (x, y) => ({ x: ((x * U + ox) * k) / d, y: ((y * U + oy) * k) / d }),
  };
};
