// World: big stone rooms, iron, heavy cloth. Every sound is a short list of physical contacts. Nothing for menus, no music.
import C from './sfx_core.cjs';
const { Snd, perc, points, filt } = C;
const air = (s, t, d, f0, f1, g, q = 0.9, pan = 0) => { const n = s.noise(d), e = (u) => Math.sin(Math.PI * Math.min(1, u / d)) ** 1.6; s.add(filt(n, 'bp', (u) => f0 * (f1 / f0) ** (u / d), q), t, g, pan, e); };
const stoneHit = (s, t, g, big = 1) => { s.burst(t, 0.006, 0.7 * g, 'bp', 1900, 0.7); s.burst(t, 0.03 * big, 0.8 * g, 'lp', 700, 0.7); s.body(t, 96, 52, 0.075 * big, 0.9 * g); s.body(t, 150, 105, 0.03, 0.4 * g); };
const debris = (s, t, n, spread, g) => { for (let i = 0; i < n; i++) { const u = t + spread * s.r() ** 1.5, k = s.rand(0.25, 1) * g; s.burst(u, s.rand(0.004, 0.018), k, 'bp', s.rand(700, 3200), 0.8, s.rand(-0.6, 0.6)); if (s.r() < 0.4) s.body(u, s.rand(150, 260), 110, 0.012, k * 0.5); } };
const iron = (s, t, g, base = 900, tau = 0.09) => { for (const [m, a] of [[1, 1], [1.47, 0.6], [2.09, 0.5], [2.83, 0.35], [3.61, 0.25]]) s.tone(t, tau * 5, base * m * s.rand(0.985, 1.015), 0.16 * g * a, perc(0.0008, (tau * s.rand(0.7, 1.2)) / Math.sqrt(m)), s.rand(-0.2, 0.2)); s.burst(t, 0.004, 0.6 * g, 'hp', 2600, 0.7); };
const scrape = (s, t, d, g, f = 1500) => { const n = s.noise(d); for (let i = 0; i < n.length; i++) n[i] *= 0.55 + 0.45 * Math.sin(i * 0.011 + Math.sin(i * 0.0019) * 4); s.add(filt(n, 'bp', (u) => f * (1 + (0.5 * u) / d), 1.1), t, g, 0, (u) => Math.min(1, u / 0.05) * (1 - u / d) ** 0.8); };
const def = {
  step: [0.3, -37, (s) => { s.burst(0, 0.011, 0.5, 'lp', 900, 0.7); s.body(0, 120, 80, 0.02, 0.4); s.burst(0.035, 0.012, 0.2, 'bp', 2100, 0.6); }, 4, 0.4],
  hoof: [0.5, -25, (s) => { stoneHit(s, 0, 0.8, 0.9); iron(s, 0.012, 0.3, 420, 0.05); }, 3],
  'slicer-lock': [1.2, -30, (s) => { scrape(s, 0, 0.5, 0.35, 2100); air(s, 0.25, 0.8, 260, 520, 0.5); }],
  'slicer-commit': [0.5, -29, (s) => { iron(s, 0, 0.5, 780, 0.12); s.burst(0, 0.02, 0.3, 'lp', 600); }],
  'slicer-fire': [1.7, -16, (s) => { air(s, 0, 0.13, 500, 1500, 0.9, 0.7); stoneHit(s, 0.1, 1.2, 1.5); iron(s, 0.103, 0.45, 640, 0.14); for (let i = 0; i < 9; i++) stoneHit(s, 0.15 + i * 0.045, 0.42 * (1 - i / 11), 0.6); debris(s, 0.2, 26, 0.9, 0.3); }],
  'charger-lock': [1.2, -28, (s) => { for (const t of [0.05, 0.55]) { scrape(s, t, 0.3, 0.6, 620); s.body(t + 0.02, 95, 70, 0.05, 0.5); } air(s, 0.3, 0.25, 300, 180, 0.7, 0.8); }],
  'charger-commit': [0.6, -27, (s) => { air(s, 0, 0.4, 170, 340, 0.9, 0.8); iron(s, 0.05, 0.25, 380, 0.07); }],
  'charger-fire': [0.6, -20, (s) => { stoneHit(s, 0, 1, 1.1); air(s, 0, 0.4, 200, 420, 0.5); }],
  crash: [1.6, -14, (s) => { stoneHit(s, 0, 1.5, 1.8); iron(s, 0.004, 0.9, 330, 0.16); stoneHit(s, 0.13, 0.5, 1); iron(s, 0.19, 0.3, 470, 0.08); debris(s, 0.05, 30, 1.0, 0.35); }],
  'magnet-lock': [1.1, -31, (s) => { s.tone(0, 1.1, (t) => 58 + t * 14, 0.6, points([[0, 0], [0.5, 1], [1.1, 0]])); for (let i = 0; i < 5; i++) iron(s, 0.1 + i * 0.17, 0.12, 520 + i * 30, 0.05); }],
  'magnet-fire': [2.9, -26, (s) => { const e = points([[0, 0], [0.6, 1], [2.3, 0.9], [2.8, 0]]); for (const f of [54, 81.5, 109]) s.tone(0, 2.8, (t) => f * (1 + 0.012 * Math.sin(t * 9)), 0.32, e); s.add(filt(s.noise(2.8), 'bp', (t) => 240 + 90 * Math.sin(t * 7), 1.2), 0, 0.7, (u) => Math.sin(u * 20) * 0.5, e); for (let i = 0; i < 12; i++) s.burst(0.3 + i * 0.19, 0.012, 0.2, 'bp', 900 + s.r() * 900, 1, s.rand(-0.6, 0.6)); }],
  'stalker-lock': [1.2, -31, (s) => { air(s, 0, 1.0, 900, 150, 0.8, 0.7); for (let i = 0; i < 8; i++) s.burst(s.rand(0, 0.8), 0.03, 0.18, 'bp', 700, 0.6); }],
  'stalker-commit': [0.8, -29, (s) => { for (let i = 0; i < 9; i++) s.burst(i * 0.075, 0.014, 0.15 + i * 0.04, 'bp', 420 + i * 40, 0.9, s.rand(-0.4, 0.4)); s.tone(0, 0.7, 62, 0.4, points([[0, 0], [0.6, 1], [0.7, 0]])); }],
  'stalker-fire': [1.3, -16, (s) => { stoneHit(s, 0, 1.3, 1.5); air(s, 0, 0.3, 500, 200, 0.8); iron(s, 0.02, 0.4, 1150, 0.07); debris(s, 0.05, 24, 0.7, 0.35); }],
  seal: [2.2, -13, (s) => { s.burst(0, 0.004, 1, 'bp', 2600, 0.6); stoneHit(s, 0.006, 1.6, 2.2); stoneHit(s, 0.17, 0.7, 1.3); stoneHit(s, 0.31, 0.5, 1.1); debris(s, 0.05, 60, 1.6, 0.5); }],
  door: [2.4, -22, (s) => { const e = points([[0, 0], [0.15, 1], [1.5, 0.8], [1.7, 0]]); s.add(filt(s.noise(1.7), 'lp', 420, 0.8), 0.05, 0.9, 0, (t) => e(t) * (0.65 + 0.35 * Math.sin(t * 46))); for (let i = 0; i < 15; i++) iron(s, 0.1 + i * 0.1, 0.16, 300 + (i % 3) * 40, 0.03); stoneHit(s, 1.72, 1, 1.4); }],
  break: [1, -17, (s) => { iron(s, 0, 1, 520, 0.15); stoneHit(s, 0.003, 0.7, 1); s.body(0, 110, 60, 0.09, 0.7); }],
  hurt: [0.9, -15, (s) => { s.body(0, 130, 50, 0.1, 1.2); s.burst(0, 0.02, 0.9, 'lp', 1100, 0.7); s.burst(0.004, 0.006, 0.5, 'bp', 2400, 0.7); s.burst(0.09, 0.05, 0.25, 'lp', 500); }],
  warp: [0.6, -23, (s) => { air(s, 0, 0.14, 300, 1100, 0.9, 0.8); s.burst(0.13, 0.008, 0.6, 'bp', 1300, 0.7); s.body(0.13, 120, 70, 0.05, 0.7); }],
  barrier: [1, -21, (s) => { for (let i = 0; i < 5; i++) stoneHit(s, i * 0.045, 0.55, 0.9); scrape(s, 0, 0.3, 0.6, 500); debris(s, 0.2, 8, 0.4, 0.2); }],
  plant: [0.5, -24, (s) => { iron(s, 0, 0.5, 980, 0.06); stoneHit(s, 0.002, 0.5, 0.7); }],
  loot: [0.6, -25, (s) => { iron(s, 0, 0.35, 1250, 0.05); iron(s, 0.09, 0.4, 1480, 0.07); s.body(0.09, 170, 120, 0.03, 0.4); }],
  prize: [2.4, -18, (s) => { stoneHit(s, 0, 0.7, 1.2); scrape(s, 0.03, 0.5, 0.5, 420); iron(s, 0.55, 0.5, 440, 0.18); s.tone(0.6, 1.7, (t) => 49 + t * 3, 0.9, points([[0, 0], [0.7, 1], [1.7, 0]])); }],
  wake: [1.3, -27, (s) => { scrape(s, 0, 0.6, 0.6, 380); iron(s, 0.35, 0.3, 360, 0.09); stoneHit(s, 0.7, 0.5, 1.1); }],
  graze: [0.3, -29, (s) => air(s, 0, 0.2, 1400, 700, 1, 0.8)],
  focus: [0.7, -28, (s) => { s.body(0, 90, 44, 0.16, 1); air(s, 0, 0.45, 700, 160, 0.4, 0.8); }],
  out: [2.4, -20, (s) => { stoneHit(s, 0, 1, 1.8); s.tone(0, 1.6, 73.4, 0.5, perc(0.02, 0.5)); s.tone(0.02, 1.6, 110, 0.35, perc(0.02, 0.45)); }],
};
export const NAMES = Object.keys(def);
/** @returns {{L:Float32Array,R:Float32Array}[]} one or more takes */
export function render(name) { const [d, lufs, fn, takes = 1, size = 1.6] = def[name], out = []; for (let i = 0; i < takes; i++) { const s = new Snd(d + 0.5, i * 31 + name.length * 7 + 3); fn(s); s.room(size, 0.5, 0.5); out.push(C.finish(s, lufs)); } return out; }
