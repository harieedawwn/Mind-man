import { newRun, enterRoom, step, cast, snapshot, W, TUNE } from './sim.js';
import ink from './styles/ink.js';
import pixel from './styles/pixel.js';
import print from './styles/print.js';
import clay from './styles/clay.js';
import concrete from './styles/concrete.js';

const STYLES = [['Ink', ink], ['Pixel', pixel], ['Print', print], ['Clay', clay], ['Concrete', concrete]];
const $ = (id) => document.getElementById(id), root = document.documentElement;
const store = { get(k) { try { return localStorage.getItem('mm.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('mm.' + k, v); } catch { /* private mode */ } } };

/* ---------- style and screen fit ---------- */
const made = []; let cur = -1, R = null, vw = 1, vh = 1, portrait = false, touch = matchMedia('(pointer: coarse)').matches;
// Resolution: sharp up to a pixel budget, then follows the measured frame time.
const Q = { q: 1, cap: 1, sum: 0, n: 0, good: 0, fps: 60, dpr: 1 };
function useStyle(i) {
  i = (i + STYLES.length) % STYLES.length;
  if (!made[i]) { try { made[i] = STYLES[i][1](); } catch (e) { console.error(e); say('This device cannot run WebGL, so 3D styles are off'); if (cur < 0) useStyle(0); return; } }
  cur = i; R = made[i]; $('stage').replaceChildren(R.el); root.dataset.style = STYLES[i][0].toLowerCase();
  Object.assign(Q, { q: 1, cap: 1, sum: 0, n: 0, good: 0 }); store.set('style', i);
  document.querySelectorAll('#tabs button').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  $('next').textContent = `${i + 1}/5 ${STYLES[i][0]}`; layout();
}
function layout() {
  vw = innerWidth; vh = innerHeight; const was = portrait; portrait = vh > vw * 1.05; root.dataset.touch = touch; root.dataset.portrait = portrait;
  if (was !== portrait) hist.length = 0;
  const s = getComputedStyle($('safe')), px = (k) => parseFloat(s[k]) || 0, sl = px('paddingLeft'), sr = px('paddingRight'), st = px('paddingTop'), sb = px('paddingBottom');
  const inset = !touch ? { l: 16, r: 16, t: 58, b: 88 } : portrait ? { l: 4 + sl, r: 4 + sr, t: 60 + st, b: 162 + sb } : { l: 104 + sl, r: 92 + sr, t: 6 + st, b: 6 + sb };
  const budget = R.is3D ? 1.9e6 : 3.4e6;
  Q.dpr = Math.max(0.6, Math.min(devicePixelRatio || 1, Math.sqrt(budget / (vw * vh))) * (R.native ? 1 : Q.q));
  R.resize(vw, vh, Q.dpr, inset);
}
function measure(ms) {
  if (ms > 120) return; Q.sum += ms; Q.n++;
  if (Q.n < 45) return; const avg = Q.sum / Q.n; Q.sum = Q.n = 0; Q.fps = Math.round(1000 / avg);
  if (avg > 21 && Q.q > 0.45) { if (Q.good < 0) Q.cap = Q.q * 0.85; Q.q *= 0.85; Q.good = 0; layout(); } else if (avg < 17.6 && Q.q < Q.cap && ++Q.good > 6) { Q.q = Math.min(Q.cap, Q.q / 0.85); Q.good = -8; layout(); }
  $('perf').textContent = `${Math.round(vw * Q.dpr)}×${Math.round(vh * Q.dpr)} · ${Q.fps} fps`;
}

/* ---------- input: screen space in, room space out ---------- */
const keys = new Set(), stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, mouse = { x: 0, y: 0 }; let aim = null, focusHeld = false;
const toRoom = (x, y) => (portrait ? [-y, x] : [x, y]);
const KEY = { KeyQ: 'swap', KeyE: 'barrier', KeyR: 'anchor' };
const typing = () => g.state !== 'play';
addEventListener('keydown', (e) => {
  if (e.repeat) return; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); keys.add(e.code);
  if (/^Digit[1-5]$/.test(e.code)) useStyle(+e.code[5] - 1); if (e.code === 'Tab') useStyle(cur + (e.shiftKey ? -1 : 1));
  if (typing()) { if (e.code === 'Enter') $('main').click(); return; }
  if (KEY[e.code]) startAim(KEY[e.code], 'key');
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (KEY[e.code] && aim && aim.tool === KEY[e.code]) release(); });
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('blur', () => { keys.clear(); aim = null; focusHeld = false; stick.id = null; stick.dx = stick.dy = 0; });
addEventListener('contextmenu', (e) => e.preventDefault());
let buffered = null; // an early press is remembered for 150 ms
function startAim(tool, src, id = -1) {
  if (g.state !== 'play') return;
  if (tool === 'anchor') return fire('anchor', 0, 0);
  aim = { tool, src, id, dx: 0, dy: 0, sx: 0, sy: 0 };
}
function release() { const a = aim; aim = null; if (a) fire(a.tool, a.dx, a.dy); }
function fire(tool, dx, dy) { if (!cast(g, tool, dx, dy) && g.cd[tool] < 0.15) buffered = { tool, dx, dy, until: performance.now() + 150 }; }
document.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); startAim(b.dataset.tool, 'pad', e.pointerId); if (aim) { aim.sx = e.clientX; aim.sy = e.clientY; } }));
$('focus').addEventListener('pointerdown', (e) => { e.preventDefault(); $('focus').setPointerCapture(e.pointerId); focusHeld = e.pointerId; });
$('stage').addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') { if (e.button === 2) focusHeld = e.pointerId; return; }
  if (!touch) { touch = true; layout(); }
  if (stick.id === null) { Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.hidden = false; }
});
addEventListener('pointermove', (e) => {
  if (e.pointerId === stick.id) { let x = (e.clientX - stick.x) / 46, y = (e.clientY - stick.y) / 46; const l = Math.hypot(x, y); if (l > 1) { stick.x += (x - x / l) * 46 * 0.6; stick.y += (y - y / l) * 46 * 0.6; x /= l; y /= l; } stick.dx = x; stick.dy = y; $('knob').style.transform = `translate(${x * 30}px,${y * 30}px)`; }
  if (aim && aim.src === 'pad' && e.pointerId === aim.id) { const x = (e.clientX - aim.sx) / 40, y = (e.clientY - aim.sy) / 40; [aim.dx, aim.dy] = Math.hypot(x, y) > 0.35 ? toRoom(x, y) : [0, 0]; }
});
const up = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; $('stick').hidden = true; } if (e.pointerId === focusHeld) focusHeld = false; if (aim && aim.src === 'pad' && e.pointerId === aim.id) { if (e.type === 'pointercancel') aim = null; else release(); } };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
function readInput() {
  const k = (...c) => c.some((x) => keys.has(x)); let x = stick.dx, y = stick.dy;
  if (k('KeyA', 'ArrowLeft')) x -= 1; if (k('KeyD', 'ArrowRight')) x += 1; if (k('KeyW', 'ArrowUp')) y -= 1; if (k('KeyS', 'ArrowDown')) y += 1;
  if (aim && aim.src === 'key') { const w = R.toWorld(mouse.x, mouse.y), [px, py] = portrait ? [g.p.y, W - g.p.x] : [g.p.x, g.p.y]; [aim.dx, aim.dy] = toRoom(w.x - px, w.y - py); }
  const [mx, my] = toRoom(x, y); return { mx, my, focus: focusHeld !== false || k('Space', 'ShiftLeft'), aiming: !!aim };
}

/* ---------- run, replay, panel ---------- */
let g = newRun(), S = null, last = 0, acc = 0, shown = false, replay = null, best = +(store.get('best') || 0), bank = +(store.get('bank') || 0);
const hist = [];
const held = () => (g.state === 'out' ? 0 : 1) * g.p.carry.reduce((a, b) => a + b, 0) * mult(), mult = (d = g.depth) => [1, 2, 3, 5][Math.min(d - 1, 3)];
function panel(title, sub, main, alt) { $('title').textContent = title; $('sub').textContent = sub; $('main').textContent = main[0]; $('main').onclick = main[1]; $('alt').textContent = alt[0]; $('alt').onclick = alt[1]; $('panel').hidden = false; }
function begin(fn) { fn(); hist.length = 0; replay = null; shown = false; aim = null; acc = 0; $('panel').hidden = true; }
function say(t) { $('hint').textContent = t; $('hint').hidden = !t; }
function ended() {
  shown = true;
  if (g.state === 'dead') panel(g.cause, `Depth ${g.depth}. Lost ${g.haul + held()}`, ['Retry', () => begin(() => { g = newRun(); })], ['Replay 3s', () => { replay = { a: hist.slice(-180), t: 0 }; }]);
  else {
    replay = { a: hist.slice(-300), t: 0, loop: true };
    panel(`${g.haul} in the bag`, `Depth ${g.depth} cleared`, [`Go deeper ×${mult(g.depth + 1)}`, () => begin(() => { g.depth++; g.armor = Math.min(2, g.armor + 1); enterRoom(g); })], ['Extract', () => begin(() => { bank += g.haul; best = Math.max(best, g.haul); store.set('bank', bank); store.set('best', best); g = newRun(); })]);
  }
}
function hud() {
  $('armor').dataset.n = Math.max(0, g.armor); $('held').textContent = g.haul + held(); $('depth').textContent = `Depth ${g.depth}`; $('bank').textContent = `Banked ${bank}`;
  $('bar').style.transform = `scaleX(${g.focus / 100})`; $('focus').style.setProperty('--fill', g.focus / 100); $('focus').classList.toggle('on', g.focusOn);
  for (const b of document.querySelectorAll('[data-tool]')) { const t = b.dataset.tool; b.style.setProperty('--cd', g.cd[t] / TUNE.cd[t]); b.classList.toggle('cool', g.cd[t] > 0); b.classList.toggle('on', (aim && aim.tool === t) || (t === 'anchor' && !!g.anchor)); }
  document.body.classList.toggle('slow', g.slow < 0.6);
  const quiet = g.state === 'play' && !g.awake; $('names').hidden = !quiet;
  if (quiet) S.guards.forEach((q, i) => { let n = $('names').children[i]; if (!n) { n = document.createElement('b'); $('names').append(n); } const p = R.project(q.x, q.y + 1.15); n.textContent = q.type; n.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,0)`; n.hidden = false; }), [...$('names').children].forEach((n, i) => { n.hidden = i >= S.guards.length; });
  say(quiet ? (touch ? 'Left thumb moves. Hold a tool and drag to aim.' : 'WASD to move. Hold Q or E to aim with the mouse.') : g.state === 'play' && g.exit.open && g.heat === 1 && g.t < 60 ? 'Gate is open. Leave, or grab more.' : '');
}
function loop(now) {
  requestAnimationFrame(loop); const ms = now - last; last = now; if (ms <= 0) return; measure(ms); const dt = Math.min(ms / 1000, 0.05);
  if (buffered) { if (now > buffered.until || cast(g, buffered.tool, buffered.dx, buffered.dy)) buffered = null; }
  const inp = readInput(), sim = step(g, inp, dt); if (g.state !== 'play') aim = null;
  const live = snapshot(g, portrait, aim);
  if (sim > 0 && (acc += sim) >= 1 / 60) { acc %= 1 / 60; hist.push(live); if (hist.length > 300) hist.shift(); }
  S = live; if (replay && replay.a.length) { const i = Math.floor(replay.t * 60); replay.t += dt; if (i >= replay.a.length + 40) { if (replay.loop) replay.t = 0; else replay = null; } else S = replay.a[Math.min(i, replay.a.length - 1)]; }
  R.draw(S, S.t); if (g.state !== 'play' && !shown) ended(); hud();
}
STYLES.forEach(([n], i) => { const b = document.createElement('button'); b.textContent = `${i + 1} ${n}`; b.onclick = () => { useStyle(i); b.blur(); }; $('tabs').append(b); });
$('next').onclick = () => useStyle(cur + 1);
addEventListener('resize', layout);
const want = +(new URLSearchParams(location.search).get('style') || 0); useStyle(want ? want - 1 : +(store.get('style') || 0));
document.fonts?.ready.then(() => layout());
window.__mm = { get g() { return g; }, set g(v) { begin(() => { g = v; }); }, useStyle, cast, step, get S() { return S; }, Q };
requestAnimationFrame(loop);
