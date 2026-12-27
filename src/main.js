import { newRun, retry, step, cast, snapshot, TUNE } from './sim.js';
import { HALLS, EXIT } from './level.js';
import { LOOKS } from './art/look.js';
import { makeView } from './art/view.js';
import { sound } from './sound.js';

const $ = (id) => document.getElementById(id), root = document.documentElement;
const store = { get(k) { try { return localStorage.getItem('mm2.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('mm2.' + k, v); } catch { /* private mode */ } } };

let g = newRun();

/* ---------- look and screen fit ---------- */
const views = []; let cur = -1, R = null, vw = 1, vh = 1, touch = matchMedia('(pointer: coarse)').matches;
const Q = { q: 1, cap: 1, sum: 0, n: 0, good: 0, fps: 60, dpr: 1 }; // resolution follows measured frame time
function useLook(i) {
  i = (i + LOOKS.length) % LOOKS.length; const go = () => { views[i] ||= makeView(LOOKS[i]); cur = i; R = views[i]; R.enter(); if (!R.el.parentNode) $('stage').append(R.el); root.dataset.look = LOOKS[i].id; root.style.setProperty('--vig', LOOKS[i].vignette); Object.assign(Q, { q: 1, cap: 1, sum: 0, n: 0, good: 0 }); store.set('look', i); document.querySelectorAll('#tabs button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('next').textContent = `${i + 1}/${LOOKS.length} ${LOOKS[i].name}`; layout(); if (!R.ready) { R.ready = true; R.warm(snapshot(g, null)); } };
  if (views[i]) go(); else { $('load').hidden = false; requestAnimationFrame(() => setTimeout(() => { go(); $('load').hidden = true; }, 20)); }
}
function layout() {
  vw = innerWidth; vh = innerHeight; root.dataset.touch = touch; root.dataset.portrait = vh > vw; if (!R) return;
  Q.dpr = Math.max(0.6, Math.min(devicePixelRatio || 1, Math.sqrt(2.1e6 / (vw * vh))) * Q.q); R.resize(vw, vh, Q.dpr);
}
function measure(ms) {
  if (ms > 120) return; Q.sum += ms; Q.n++; if (Q.n < 40) return; const avg = Q.sum / Q.n; Q.sum = Q.n = 0; Q.fps = Math.round(1000 / avg);
  if (!LOOKS[cur].pixel) { if (avg > 20.5 && Q.q > 0.5) { if (Q.good < 0) Q.cap = Q.q * 0.85; Q.q *= 0.85; Q.good = 0; layout(); } else if (avg < 17.6 && Q.q < Q.cap && ++Q.good > 6) { Q.q = Math.min(Q.cap, Q.q / 0.85); Q.good = -8; layout(); } }
  if (R.res) $('perf').textContent = `${R.res[0]}×${R.res[1]}  ${Q.fps} fps`;
}
/* ---------- input ---------- */
const keys = new Set(), stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, mouse = { x: 0, y: 0 }, KEY = { KeyQ: 'swap', KeyE: 'barrier', KeyR: 'anchor' }; let aim = null, focusHeld = false, buffered = null;
addEventListener('keydown', (e) => { if (e.repeat) return; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); keys.add(e.code); sound.unlock(); if (/^Digit[1-4]$/.test(e.code)) useLook(+e.code[5] - 1); if (e.code === 'Tab') useLook(cur + (e.shiftKey ? -1 : 1)); if (e.code === 'KeyM') mute(); if (g.state !== 'play') { if (e.code === 'Enter') { if (!shown) ended(); $('main').click(); } return; } if (KEY[e.code]) startAim(KEY[e.code], 'key'); });
addEventListener('keyup', (e) => { keys.delete(e.code); if (KEY[e.code] && aim && aim.tool === KEY[e.code]) release(); });
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('blur', () => { keys.clear(); aim = null; focusHeld = false; stick.id = null; stick.dx = stick.dy = 0; });
addEventListener('contextmenu', (e) => e.preventDefault());
function startAim(tool, src, id = -1) { if (g.state !== 'play') return; if (tool === 'anchor') return fire('anchor', 0, 0); aim = { tool, src, id, dx: 0, dy: 0, sx: 0, sy: 0 }; }
function release() { const a = aim; aim = null; if (a) fire(a.tool, a.dx, a.dy); }
function fire(tool, dx, dy) { if (!cast(g, tool, dx, dy) && g.cd[tool] < 0.15) buffered = { tool, dx, dy, until: performance.now() + 150 }; }
document.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); startAim(b.dataset.tool, 'pad', e.pointerId); if (aim) { aim.sx = e.clientX; aim.sy = e.clientY; } }));
$('focus').addEventListener('pointerdown', (e) => { e.preventDefault(); $('focus').setPointerCapture(e.pointerId); focusHeld = e.pointerId; });
$('stage').addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { if (e.button === 2) focusHeld = e.pointerId; return; } if (!touch) { touch = true; layout(); } if (stick.id === null) { Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; $('knob').style.transform = ''; s.hidden = false; } });
addEventListener('pointerdown', () => sound.unlock());
addEventListener('pointermove', (e) => {
  if (e.pointerId === stick.id) { let x = (e.clientX - stick.x) / 50, y = (e.clientY - stick.y) / 50; const l = Math.hypot(x, y); if (l > 1) { stick.x += (x - x / l) * 30; stick.y += (y - y / l) * 30; x /= l; y /= l; } stick.dx = x; stick.dy = y; $('knob').style.transform = `translate(${x * 32}px,${y * 32}px)`; }
  if (aim && aim.src === 'pad' && e.pointerId === aim.id) { const x = (e.clientX - aim.sx) / 40, y = (e.clientY - aim.sy) / 40; [aim.dx, aim.dy] = Math.hypot(x, y) > 0.35 ? [x, y] : [0, 0]; }
});
const up = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; $('stick').hidden = true; } if (e.pointerId === focusHeld) focusHeld = false; if (aim && aim.src === 'pad' && e.pointerId === aim.id) { if (e.type === 'pointercancel') aim = null; else release(); } };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
function readInput() {
  const k = (...c) => c.some((x) => keys.has(x)); let x = stick.dx, y = stick.dy; if (k('KeyA', 'ArrowLeft')) x -= 1; if (k('KeyD', 'ArrowRight')) x += 1; if (k('KeyW', 'ArrowUp')) y -= 1; if (k('KeyS', 'ArrowDown')) y += 1;
  if (aim && aim.src === 'key') { const w = R.toWorld(mouse.x, mouse.y); aim.dx = w.x - g.p.x; aim.dy = w.y - g.p.y; } return { mx: x, my: y, focus: focusHeld !== false || k('Space', 'ShiftLeft'), aiming: !!aim };
}
const mute = () => { sound.muted = !sound.muted; store.set('mute', sound.muted ? 1 : 0); $('mute').setAttribute('aria-pressed', sound.muted); }; sound.muted = store.get('mute') === '1'; $('mute').setAttribute('aria-pressed', sound.muted); $('mute').onclick = mute;

/* ---------- run, replay, words ---------- */
let last = 0, acc = 0, shown = false, deadT = 0, replay = null, heat = 0, lastHall = 0, noteT = 0, best = +(store.get('best') || 0); const hist = [], met = new Set();
const NAME = { slicer: 'The Headsman', charger: 'The Ram', magnet: 'The Lodestar', stalker: 'The Shade' };
const KICK = { hurt: 0.75, seal: 0.7, break: 0.55, crash: 0.55, 'slicer-fire': 0.32, 'stalker-fire': 0.5, door: 0.25, prize: 0.3 };
function note(big, small = '', t = 3) { $('note').innerHTML = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = big; s.textContent = small; $('note').append(b, s); $('note').hidden = false; $('note').style.animation = 'none'; void $('note').offsetWidth; $('note').style.animation = ''; noteT = t; }
function panel(title, sub, main, alt) { $('title').textContent = title; $('sub').textContent = sub; $('main').textContent = main[0]; $('main').onclick = main[1]; $('alt').textContent = alt[0]; $('alt').onclick = alt[1]; $('panel').hidden = false; }
function begin(fn) { fn(); hist.length = 0; replay = null; shown = false; aim = null; acc = 0; deadT = 0; $('panel').hidden = true; $('note').hidden = true; lastHall = g.hall; }
function ended() {
  shown = true; $('note').hidden = true; noteT = 0;
  if (g.state === 'dead') panel(g.cause, 'You keep every stone you broke.', ['Try again', () => begin(() => retry(g))], ['Replay', () => { replay = { a: hist.slice(-210), t: 0 }; }]);
  else { best = Math.max(best, g.bag); store.set('best', best); const m = Math.floor(g.t / 60), s = String(Math.floor(g.t % 60)).padStart(2, '0'); replay = { a: hist.slice(-360), t: 0, loop: true }; panel(`Out with ${g.bag}`, `${m}:${s} inside. ${g.stats.breaks} guards broken.`, ['Go again, harder', () => begin(() => { heat++; g = newRun(heat); })], ['Start over', () => begin(() => { heat = 0; g = newRun(); })]); }
}
function story(dt) {
  if (g.hall !== lastHall) { lastHall = g.hall; if (g.hall === 1 && !g.prize) note('Only their blows can break the seals.', 'Stand so the strike goes through you and into the stone. Then move.', 6); if (HALLS[g.hall]?.prize && !g.prize) note('The reliquary', 'Lift it and they wake.', 4); }
  if (noteT > 0 && (noteT -= dt) <= 0) $('note').hidden = true;
}
function hud() {
  $('armor').dataset.n = Math.max(0, g.armor); $('bag').textContent = g.bag; $('bar').style.transform = `scaleX(${g.focus / 100})`; $('focus').style.setProperty('--fill', g.focus / 100); $('focus').classList.toggle('on', g.focusOn);
  for (const b of document.querySelectorAll('[data-tool]')) { const t = b.dataset.tool; b.style.setProperty('--cd', g.cd[t] / TUNE.cd[t]); b.classList.toggle('cool', g.cd[t] > 0); b.classList.toggle('on', (aim && aim.tool === t) || (t === 'anchor' && !!g.anchor)); }
  document.body.classList.toggle('slow', g.focusOn); const h = HALLS[g.hall], left = g.seals.filter((s) => s.hall === g.hall && s.hp > 0).length, start = g.hall === 0 && !g.prize && g.t < 14 && g.state === 'play';
  $('goal').textContent = g.state !== 'play' ? '' : h?.prize && !g.prize ? 'Take the reliquary' : left ? `${left} seal${left > 1 ? 's' : ''} left` : g.prize && g.hall === 0 ? 'Leave by the gate' : ''; $('hint').hidden = !start; if (start) $('hint').textContent = touch ? 'Left thumb moves. Hold a tool and drag to aim. Focus slows time.' : 'WASD to move. Hold Q or E and aim with the mouse. Space slows time.';
}
function loop(now) {
  requestAnimationFrame(loop); const ms = now - last; last = now; if (ms <= 0 || !R) return; measure(ms); if (!window.__mm.hold) frame(Math.min(ms / 1000, 0.05), now);
}
function frame(dt, now) {
  if (buffered && (now > buffered.until || cast(g, buffered.tool, buffered.dx, buffered.dy))) buffered = null;
  const sim = step(g, readInput(), dt); if (g.state !== 'play') aim = null;
  for (const e of g.ev) { if (KICK[e.k]) R.kick(KICK[e.k]); sound.play(e, g.p); if (e.k === 'wake') { const q = g.guards.find((o) => o.x === e.x && o.y === e.y); if (q && !met.has(q.type)) { met.add(q.type); note(NAME[q.type], '', 2.6); } } } g.ev.length = 0; sound.slow(g.focusOn);
  const live = snapshot(g, aim); if (sim > 0 && (acc += sim) >= 1 / 60) { acc %= 1 / 60; hist.push(live); if (hist.length > 360) hist.shift(); }
  if (g.state === 'dead') deadT += dt; let S = live, dead = g.state === 'dead' ? Math.max(0.001, Math.min(1, deadT / 1.4)) : 0;
  if (replay && replay.a.length) { const i = Math.floor(replay.t * 60); replay.t += dt; if (i >= replay.a.length + 45) { if (replay.loop) replay.t = 0; else replay = null; } else { S = replay.a[Math.min(i, replay.a.length - 1)]; dead = 0; } }
  R.draw(S, dt, dead); if (g.state !== 'play' && !shown && (g.state === 'out' || deadT > 0.9)) ended(); story(dt); hud();
}
LOOKS.forEach((l, i) => { const b = document.createElement('button'); b.textContent = `${i + 1} ${l.name}`; b.onclick = () => { useLook(i); b.blur(); }; $('tabs').append(b); }); $('next').onclick = () => useLook(cur + 1);
addEventListener('resize', layout); const want = +(new URLSearchParams(location.search).get('look') || 0); useLook(want ? want - 1 : +(store.get('look') || 0) % LOOKS.length);
window.__mm = { get g() { return g; }, set g(v) { begin(() => { g = v; }); }, useLook, get R() { return R; }, Q, newRun, snapshot, hold: false, frame }; requestAnimationFrame(loop);
