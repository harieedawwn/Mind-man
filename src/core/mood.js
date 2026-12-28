// Moods and what causes them: calm, curious, hunting, furious or shaken, calm again. Every change has a cause in one word.
import { emit } from './events.js';
import { STIR, atRest } from './families.js';
import { GUARDS } from './registry.js';
import { believe, isSure } from './senses.js';
import { dist, PI } from './math.js';
import { alert, share } from './threat.js';
export const TRICKED = 6; // seconds a trick is remembered
const FIRST = 0.8; // seconds between being sure and the first attack, at least

export const freshMind = (q) => ({
  mood: 'calm',
  why: 'start',
  moodT: 0,
  trick: 0, // seconds left of being tricked
  fooled: '', // what went wrong during the blow, judged when it ends
  misses: 0,
  again: false, // owes one blow without the usual pause
  sees: false,
  sure: 0,
  unseen: 99,
  heard: 0,
  met: false,
  lured: false, // he takes something else for the hero (lures.js)
  rung: false,
  blows: 0,
  shy: 0,
  lurk: '',
  ax: q.x, // where he believes the hero is
  ay: q.y,
  mx: 0, // and how the hero was moving
  my: 0,
  wakes: 0, // before this moment a plinth that begins to stir does nothing
  due: null, // a reaction on its way: people need a moment
  look: q.ang ?? PI / 2,
  beat: '', // a short gesture that stops him
  beatT: 0,
  role: '',
  goal: 'post',
  goalWhy: 'nothing to do',
  stance: 'stand',
  short: false, // something shut stands between him and where he wants to be
  gx: q.x,
  gy: q.y,
  plan: 0,
  ready: 1.2,
  waited: 0,
  tired: 0,
  vx: 0,
  vy: 0,
  way: null,
  wayT: 0,
  clear: false,
  clearT: 0,
  haste: 1,
  going: false,
  scan: 0,
  leg: 0,
  spots: [],
  left: 0,
  blocked: 0,
  jam: 0,
  squeeze: 0,
  abroad: 0,
  homeward: false,
  watched: 0,
  gone: 0,
  hold: 0,
  full: 1,
});
export const temper = (q) => GUARDS[q.type].temper;

export function setMood(g, q, mood, why) {
  const m = q.mind;
  if (m.mood === mood) return;
  Object.assign(m, { mood, why, moodT: 0, plan: 0 });
  emit(g, 'mood', q.x, q.y, { type: q.type, id: q.id, mood, why });
}
export function gesture(q, beat, beatT) {
  Object.assign(q.mind, { beat, beatT });
}

function notice(g, q, { by, x, y }) {
  const m = q.mind;
  believe(m, x, y);
  m.spots = [];
  m.left = temper(q).patience * 0.6;
  if (m.mood === 'curious') return;
  emit(g, 'notice', q.x, q.y, { type: q.type, id: q.id, by });
  setMood(g, q, 'curious', by === 'sound' ? 'heard' : 'glimpse');
  gesture(q, 'double', 0.5);
}
function spot(g, q, { x, y }, why) {
  const m = q.mind;
  if (isSure(m)) return;
  believe(m, x, y);
  Object.assign(m, { unseen: 0, mx: 0, my: 0, homeward: false, abroad: Math.min(m.abroad, 6) });
  m.ready = Math.max(m.ready, FIRST);
  if (!m.met) emit(g, 'wake', q.x, q.y, { type: q.type, id: q.id });
  m.met = true;
  emit(g, 'spot', q.x, q.y, { type: q.type, id: q.id });
  setMood(g, q, 'hunting', why === 'found' && g.threat > 1 ? 'bag' : why);
  call(g, q);
  share(g, q);
}
/** Tell the nearest friend who does not know yet. He tells the next one himself. */
function call(g, q) {
  let best = null;
  let bestD = 18;
  for (const o of g.guards) {
    if (o === q || o.felled || o.room !== q.room || !o.mind || o.st === 'sleep' || isSure(o.mind)) continue;
    const d = dist(o.x - q.x, o.y - q.y);
    if (d >= bestD) continue;
    best = o;
    bestD = d;
  }
  if (!best) return;
  emit(g, 'signal', q.x, q.y, { type: q.type, id: q.id, to: best.id });
  gesture(q, 'point', 0.6);
  react(g, best, { kind: 'called', x: q.mind.ax, y: q.mind.ay }, 0.4);
}
/** He screams or the prize is lifted: every guard of the room knows. */
export function alarm(g, room, x, y, from) {
  for (const o of g.guards) {
    if (o === from || o.felled || o.room !== room || !o.mind) continue;
    if (from && !isSure(o.mind)) emit(g, 'signal', from.x, from.y, { type: from.type, id: from.id, to: o.id });
    if (isSure(o.mind)) believe(o.mind, x, y);
    else react(g, o, { kind: from ? 'called' : 'prize', x, y });
  }
}

const RANK = { notice: 1, called: 2, prize: 2, spot: 3 };
const part = (n) => n - Math.floor(n);
/** Nobody reacts at once: 0.2 to 0.4 s, his own number, the same in every replay. */
export function react(g, q, news, more = 0) {
  const m = q.mind;
  if (m.due && RANK[m.due.kind] >= RANK[news.kind]) return;
  const own = 0.2 + 0.2 * part(q.id * 0.618034 + g.seed * 0.137);
  const stone = !m.due && atRest(q);
  const wait = more + own + (stone ? STIR : 0);
  if (stone) m.wakes = g.t + own + STIR;
  if (stone) emit(g, 'wake', q.x, q.y, { type: q.type, id: q.id, stir: true }); // never without a sound first
  m.due = { ...news, t: Math.max(m.wakes, m.due ? Math.min(m.due.t, g.t + wait) : g.t + wait) };
}
const APART = 0.05; // two guards never react in the same frame
export function reactions(g, q) {
  const { due } = q.mind;
  if (!due || g.t < due.t || g.t - g.wits.react < APART) return;
  g.wits.react = g.t;
  q.mind.due = null;
  if (due.kind === 'notice') {
    if (!isSure(q.mind)) notice(g, q, due);
  } else spot(g, q, due, due.kind === 'spot' ? 'found' : due.kind);
}

export function lose(g, q) {
  const m = q.mind;
  emit(g, 'lose', q.x, q.y, { type: q.type, id: q.id });
  Object.assign(m, { sure: 0, trick: 0, again: false, spots: [], left: temper(q).patience * alert(g) });
  setMood(g, q, 'curious', 'lost');
}
/** why: friend (hit a friend), stone (hit stone), air (grabbed nothing), hit (by a friend). */
export function trick(g, q, why) {
  const m = q.mind;
  Object.assign(m, { misses: 0, trick: TRICKED, again: true });
  setMood(g, q, temper(q).tricked, why);
  GUARDS[q.type].tricked?.(g, q, why);
}
/** At the end of a blow: did he make a fool of himself? */
export function judge(g, q) {
  const m = q.mind;
  const { fooled } = m;
  m.fooled = '';
  m.misses = q.hit ? 0 : m.misses + 1;
  if (m.trick > 0) return; // one trick at a time
  if (fooled) trick(g, q, fooled);
  else if (m.misses >= 3) trick(g, q, 'air');
}
/** A friend goes down in front of him, or he himself is hit. */
export function friendDown(g, down) {
  if (temper(down).hurt && isSure(down.mind)) trick(g, down, 'hit');
  for (const o of g.guards) {
    const next = o.mind && temper(o).friend;
    if (o === down || o.felled || !next || o.room !== down.room || !isSure(o.mind)) continue;
    o.mind.trick = TRICKED;
    setMood(g, o, next, 'broken');
  }
}
/** Time heals. */
export function moods(g, q, dt) {
  const m = q.mind;
  m.moodT += dt;
  if (q.broken > 0 || q.crash > 0) return; // his anger waits until he stands again
  if (m.mood !== 'furious' && m.mood !== 'shaken') return;
  if (m.mood === 'shaken' && q.st !== 'idle') return; // first the ring, then he runs
  m.trick -= dt;
  if (m.trick <= 0) {
    m.again = false;
    setMood(g, q, 'hunting', 'cooled');
  }
}
