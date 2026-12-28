// Decides what is heard: which take, how loud, how dull, what gives way. No Web Audio here, so tests and the offline render use the same rules.
// hear() returns orders for graph.js: start, level, place, stop, duck. Times are seconds of the sound clock.
import { CLIMB, DANGER, MATERIAL, cueFor } from './cues.js';
import SOUNDS from './sounds.json' with { type: 'json' };
const HALF = 10; // metres at which a sound has half its level
const DULL = 14.6; // metres over which the high end fades
const WIDE = 19; // metres to the side for a full turn to one ear
const WALL = 0.5; // level behind stone
const WALL_CUT = 900; // Hz left behind stone
export const SLOW_RATE = 0.62;
export const LOUD = -18; // K-weighted dB: at or above this a sound counts as loud
export const MOST_LOUD = 2;
const TUCKED = LOUD - 4; // where a loud sound goes that has to give way
const FAINT = -52; // not worth a voice
const REPEAT = 0.05; // seconds before the same cue may start again
const VOICES = 20;
const TOGETHER = 0.25; // one blow that breaks two things is one step of the climb
const MEMORY = { chest: 15, trick: 25 }; // seconds without a next one before a climb starts again

const db = (gain) => 20 * Math.log10(gain);
const amp = (d) => 10 ** (d / 20);
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** How a place sounds from where the hero stands. */
export function heardFrom(dx, dy, wall) {
  const d = Math.hypot(dx, dy);
  const cut = Math.max(1800, 19000 * Math.exp(-d / DULL));
  return {
    gain: (wall ? WALL : 1) / (1 + (d / HALF) ** 1.5),
    cut: wall ? Math.min(cut, WALL_CUT) : cut,
    pan: Math.max(-0.8, Math.min(0.8, dx / WIDE)),
    send: Math.min(0.5, 0.035 * d + (wall ? 0.15 : 0)),
  };
}

export function makeMixer() {
  let voices = []; // { id, k, who, ang, rank, level (gain now), loud (dB at gain 1), from, body, end }
  let next = 1;
  const last = {};
  const take = {};
  const climbs = {};

  function climb(name, t) {
    const c = climbs[name];
    if (c && t - c.t < TOGETHER) return null;
    const n = c && t - c.t < MEMORY[name] ? Math.min(c.n + 1, CLIMB.length - 1) : 0;
    climbs[name] = { n, t };
    const part = Math.min(n, 2);
    return { sound: `${name}${part + 1}`, rate: 2 ** ((CLIMB[n] - CLIMB[part]) / 12) };
  }
  /** At most two loud things at once: whoever matters least steps back, new or old. */
  function giveWay(v, t, orders) {
    const loud = (o) => o.loud + db(o.level) >= LOUD && o.from < v.body && o.body > Math.max(t, v.from);
    if (!loud(v)) return;
    const rivals = voices.filter(loud).sort((a, b) => b.rank - a.rank || b.from - a.from);
    const all = [...rivals, v].sort((a, b) => b.rank - a.rank || b.from - a.from);
    for (const o of all.slice(MOST_LOUD)) {
      o.level = amp(TUCKED - o.loud);
      if (o !== v) orders.push({ do: 'level', id: o.id, gain: o.level, at: Math.max(t, v.from - 0.02) });
    }
  }
  function start(orders, e, cue, sound, t, { place, slow, rate = 1, delay = 0 }) {
    const { loud, takes } = SOUNDS[sound];
    if (loud + db(place.gain) < FAINT || (voices.length >= VOICES && cue.rank < DANGER)) return;
    take[sound] = ((take[sound] ?? -1) + 1) % takes.length;
    const [offset, length, body] = takes[take[sound]];
    const speed = rate * (slow && !cue.free ? SLOW_RATE : 1);
    const from = t + delay;
    const v = { id: next++, k: e.k, who: e.id, ang: e.ang, rank: cue.rank, level: place.gain, loud, from };
    Object.assign(v, { body: from + body / speed, end: from + length / speed });
    giveWay(v, t, orders);
    voices.push(v);
    const way = { cut: place.cut, pan: place.pan, send: place.send, free: !!cue.free, danger: cue.rank >= DANGER };
    orders.push({ do: 'start', id: v.id, sound, offset, length, rate: speed, at: from, gain: v.level, ...way });
  }
  function stop(orders, t, which, fade = 0.03) {
    for (const v of voices) if (which(v)) orders.push({ do: 'stop', id: v.id, at: t, fade });
    voices = voices.filter((v) => !which(v));
  }
  /** Events of a charge carry no id. It is the charge that points the same way. */
  function charge(k, ang) {
    return voices
      .filter((v) => v.k === k && v.ang !== undefined && v.who !== undefined)
      .sort((a, b) => turn(a.ang, ang) - turn(b.ang, ang))[0];
  }

  /** e: an event. from: { dx, dy, wall, slow } seen from the hero. t: now. */
  function hear(e, { dx, dy, wall, slow }, t) {
    const cue = cueFor(e);
    const orders = [];
    voices = voices.filter((v) => v.end > t);
    if (!cue || cue.why) return orders;
    if (cue.resets) for (const name in climbs) delete climbs[name];
    if (cue.hushes) stop(orders, t, () => true, 0.12);
    if (cue.stops) stop(orders, t, (v) => cue.stops.includes(v.k) && v.who === e.id);
    const place = cue.near ? heardFrom(0, 0, false) : heardFrom(dx, dy, wall);
    if (cue.moves || cue.ends) {
      const v = charge(cue.moves || cue.ends, e.ang);
      if (v && cue.ends) stop(orders, t, (o) => o === v);
      else if (v) {
        v.level = place.gain;
        v.ang = e.ang;
        orders.push({ do: 'place', id: v.id, at: t, ...place });
      }
    }
    const key = `${cue.id}#${e.type ? e.id : ''}`;
    if (t - (last[key] ?? -9) < (cue.gap || REPEAT)) return orders;
    last[key] = t;
    if (cue.duck) orders.push({ do: 'duck', to: cue.duck[0], hold: cue.duck[1], at: t });
    const delay = cue.delay || 0;
    if (cue.sound) start(orders, e, cue, cue.sound, t, { place, slow, delay, rate: cue.rate });
    const own = cue.material && MATERIAL[e.family];
    if (own) {
      const under = { ...place, gain: place.gain * own.share };
      start(orders, e, { ...cue, rank: 1 }, own.sound, t, { place: under, slow, delay: delay + 0.04, rate: own.rate });
    }
    const step = cue.climb && climb(cue.climb, t);
    if (step) start(orders, e, { ...cue, rank: 3 }, step.sound, t, { place, slow, rate: step.rate, delay: cue.sound ? 0.12 : 0 });
    return orders;
  }
  return {
    hear,
    /** Loud voices at this moment, for tests and measuring. */
    loudAt: (t) => voices.filter((v) => v.from <= t && v.body > t && v.loud + db(v.level) >= LOUD).length,
  };
}
/** A press on the page: no place, no rank. */
let pressed = 0;
export function uiOrder(cue, t) {
  const { takes } = SOUNDS[cue.sound];
  const [offset, length] = takes[pressed++ % takes.length];
  return {
    do: 'start',
    id: `ui${pressed}`,
    sound: cue.sound,
    offset,
    length,
    rate: cue.rate || 1,
    at: t,
    gain: 1,
    cut: 19000,
    pan: 0,
    send: 0,
    ui: true,
  };
}
