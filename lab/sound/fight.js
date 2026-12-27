// A 25 second scripted fight: who is where, and which event sounds when. Room is 100 x 58, the hero is the listener.
export const LEN = 25.6, HOME = 21.8, SLOW = [11.9, 14.55];
const K = {
  hero: [[0, 8, 50], [1.5, 20, 46], [2.05, 27, 44], [2.65, 35, 42], [3.6, 48, 35], [4.8, 55, 30], [4.98, 55, 30], [5.2, 56, 42], [6.6, 66, 42], [7.9, 70, 38], [8.12, 70, 38], [8.32, 70, 27], [9.5, 66, 20], [10.9, 58, 20], [11.02, 58, 20], [11.25, 64, 17], [14.6, 62, 18], [14.72, 62, 18], [14.92, 62, 30], [16.4, 64, 36], [17.3, 72, 38], [17.85, 78, 41], [18.45, 84, 45], [19.55, 87, 46], [19.72, 87, 34], [21.6, 98, 29]],
  headsman: [[0, 84, 26], [3.6, 76, 30], [5.1, 76, 30], [5.25, 71, 30], [6.2, 71, 30], [11, 38, 20], [14.9, 38, 18], [15.02, 43, 18], [16.2, 43, 18], [18.4, 62, 46], [19.7, 62, 46], [19.82, 67, 46], [25, 67, 46]],
  ram: [[0, 92, 12], [5.5, 92, 20], [6.8, 93, 38], [7.0, 93, 38], [8.35, 57, 38], [10.2, 58, 38], [13.5, 78, 18], [15.0, 78, 18], [15.18, 85, 18], [17.6, 80, 10], [18.6, 60, 12], [18.75, 60, 12], [20.15, 94, 12], [25, 93, 12]],
  shade: [[0, 47, 10], [9.5, 47, 12], [10.88, 53, 22], [12, 48, 34], [16.3, 18, 30], [25, 18, 30]],
};
export function where(who, t) {
  const k = K[who]; let i = 0; while (i < k.length - 2 && k[i + 1][0] < t) i++;
  const [a, x, y] = k[i], [b, u, v] = k[i + 1], f = Math.max(0, Math.min(1, (t - a) / (b - a))); return { x: x + (u - x) * f, y: y + (v - y) * f };
}
export const CHESTS = [[20, 46, 1.5], [27, 44, 2.05], [35, 42, 2.65], [72, 38, 17.3], [78, 41, 17.85], [84, 45, 18.45]];
export const SEALS = [[43, 30, 5.28], [90, 18, 15.36]], COLUMNS = [[53, 38, 8.35], [97, 12, 20.15]];
export const LANES = [['headsman', 3.6, 5.1, -34, 30], ['ram', 6.8, 8.3, -38, 38], ['headsman', 12.2, 14.9, 46, 18], ['headsman', 18.3, 19.7, 32, 46], ['ram', 18.6, 20.1, 36, 12]];
export const SHADE_SEEN = [[8.6, 9.7], [10.86, 16.5]];
// t, event, place or who carries it, end: true when the sound must END at t (wind-ups lead into the commit)
const S = (x, y) => () => ({ x, y }), W = w => t => where(w, t);
export const EVENTS = [
  ...CHESTS.map(([x, y, t], i) => ({ t, ev: `chest${i % 3 + 1}`, at: S(x, y) })),
  { t: 4.6, ev: 'windup', at: W('headsman'), end: true }, { t: 4.62, ev: 'fixed', at: W('headsman') }, { t: 5.1, ev: 'blow', at: W('headsman') }, { t: 5.28, ev: 'seal', at: S(43, 30) },
  { t: 8.33, ev: 'charge', at: W('ram'), end: true }, { t: 8.35, ev: 'crash', at: S(54, 38) },
  { t: 9.5, ev: 'sink', at: S(47, 12) }, { t: 10.88, ev: 'burst', at: S(53, 22) }, { t: 11.02, ev: 'hurt', at: W('hero') },
  { t: SLOW[0], ev: 'slowin', at: W('hero'), free: true }, { t: 13.95, ev: 'windup', at: W('headsman'), end: true }, { t: 14.0, ev: 'fixed', at: W('headsman') },
  { t: SLOW[1] - .05, ev: 'slowout', at: W('hero'), free: true }, { t: 14.9, ev: 'blow', at: W('headsman') }, { t: 15.0, ev: 'hit', at: S(78, 18) }, { t: 15.36, ev: 'seal', at: S(90, 18) },
  { t: 16.3, ev: 'sink', at: S(18, 30) },
  { t: 19.2, ev: 'windup', at: W('headsman'), end: true }, { t: 19.22, ev: 'fixed', at: W('headsman') }, { t: 19.7, ev: 'blow', at: W('headsman') },
  { t: 20.13, ev: 'charge', at: W('ram'), end: true }, { t: 20.15, ev: 'crash', at: S(96, 12) },
  { t: 22.2, ev: 'lock' }, { t: 23.1, ev: 'lid' },
];
{ // the hero's steps come from the distance walked
  let far = 0, last = -1, p = where('hero', 0);
  for (let t = .02; t < 21.5; t += .02) {
    const q = where('hero', t); far += Math.hypot(q.x - p.x, q.y - p.y); p = q; const slow = t > SLOW[0] && t < SLOW[1];
    if ((far > 3.9 && t - last > .19) || (slow && far > .5 && t - last > .8)) { EVENTS.push({ t, ev: 'step', at: W('hero') }); far = 0; last = t; }
  }
}
const count = {}; EVENTS.sort((a, b) => a.t - b.t); for (const e of EVENTS) { e.take = count[e.ev] = (count[e.ev] ?? -1) + 1; e.slow = !e.free && e.t > SLOW[0] && e.t < SLOW[1]; }
/** schedules one event for the given directions; t0 = context time of the start of the fight */
export function schedule(engine, dirs, e, t0, from = -1) {
  for (const d of dirs) {
    const len = engine.dur(d, e.ev, e.take) / (e.slow ? engine.SLOW_RATE : 1), t = e.end ? e.t - len : e.t; if (t < from) continue;
    const at = e.at && (dt => { const p = e.at(t + dt), h = where('hero', t + dt); return { x: p.x - h.x, y: p.y - h.y }; });
    engine.play(d, e.ev, e.take, t0 + t, { at, slow: e.slow, free: e.free });
  }
}
export const lead = 2.6; // the longest wind-up starts this long before its event time
