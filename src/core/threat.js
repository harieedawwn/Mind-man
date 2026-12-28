// Threat: what he carries wakes the place, in five steps (docs/spec/game.md). Here: the steps, what each changes in the guards,
// the thieves who stayed (outsiders: they belong to no room), and the way that shuts at the end. The Warden's entrance is in entrance.js.
import { TUNE } from '../content/tuning.js';
import { dist } from './math.js';
import { emit } from './events.js';
import { drop } from './chests.js';
import { callWarden, settled, tickWarden } from './entrance.js';
import { alarm, freshMind, react, setMood } from './mood.js';
import { placeSafe } from './move.js';
import { believe, isSure } from './senses.js';
import { addGuard, resetGuard } from './state.js';
const OUTSIDE = 100; // their ids start here, so the guards of the rooms keep theirs
const PAIRS = [
  ['headsman', 'shade'],
  ['ram', 'lodestar'],
  ['headsman', 'ram'],
];
const FIRST = 10; // seconds until the first pair is sent, then between two pairs
const LATER = 24;
const TOLD = 18; // seconds between two times that lost hunters are told where he was heard
const AWAY = 12; // metres: they come out of the dark, never out of nothing
const THEIRS = { kind: 'crate', v: 75 }; // the chest each of them carries
const CLEAR = 3.5; // metres he is away from a door that shuts for good

/* ---------- what a step means to everybody else ---------- */
/** 0 to 1: how much the bag weighs. */
export const load = (g) => Math.min(1, g.value / TUNE.heavy);
/** A full bag rattles: how much further his steps carry. */
export const rattle = (g) => 1 + 0.25 * g.threat;
/** How much quicker a glimpse becomes certainty, and how much longer they look for him. */
export const alert = (g) => 1 + 0.2 * g.threat;
/** Quiet after a wave of blows gets shorter. */
export const restless = (g) => 0.15 * g.threat;
/** One who found him tells the whole room from step 1, and from step 2 the nearest guard of the rooms beside it. */
export function share(g, q) {
  if (g.threat < 1) return;
  const news = { kind: 'called', x: q.mind.ax, y: q.mind.ay };
  const tell = (o, what) => o !== q && o.mind && !o.felled && !o.paid && !isSure(o.mind) && react(g, o, what, 0.6);
  for (const o of g.guards) if (o.room === q.room) tell(o, news);
  if (g.threat < 2 || q.room < 0) return;
  const beside = (g.level.rooms[q.room].next || []).filter((i) => !g.level.rooms[i].strong);
  const others = g.guards.filter((o) => beside.includes(o.room) && !o.felled && o.mind);
  others.sort((a, b) => dist(a.x - q.x, a.y - q.y) - dist(b.x - q.x, b.y - q.y) || a.id - b.id);
  if (others[0]) tell(others[0], { ...news, kind: 'notice', by: 'sound' });
}

/* ---------- the thieves who stayed ---------- */
/** They are made with the building and wait outside of it, so nothing is built during play. */
function outsider(g, type) {
  const q = addGuard(g, type, -1, g.level.start[0], g.level.start[1]);
  g.guards.pop();
  g.nextId--;
  return Object.assign(q, { id: OUTSIDE + g.outside++, outsider: true, home: -1, wounds: 0, open: 0 });
}
export function newThreat(g) {
  g.threat = 0;
  g.outside = 0;
  g.scene = null; // the entrance while it plays: entrance.js
  g.shutWay = -1; // the corridor that is closed for good at step 5
  const first = (g.seed >>> 0) % PAIRS.length;
  g.hunt = {
    stage: 'none', // none, called, enter, duel, over
    wait: 0,
    times: 0, // entrances he has made
    price: 0,
    warden: outsider(g, 'warden'),
    pairs: [0, 1].map((n) => ({ out: false, who: PAIRS[(first + n) % PAIRS.length].map((type) => outsider(g, type)) })),
    next: FIRST,
    told: TOLD,
    room: -1,
  };
  for (const { who } of g.hunt.pairs) [who[0].mate, who[1].mate] = [who[1].id, who[0].id];
}
/** After a death or a jump: the hunters are gone for a moment, the Warden comes in again. */
export function resetThreat(g) {
  const h = g.hunt;
  if (!h) return;
  g.scene = null;
  g.lift = null;
  g.guards = g.guards.filter((q) => !q.outsider || q.felled || q.paid);
  if (h.stage === 'enter' || h.stage === 'duel') callWarden(g);
  for (const pair of h.pairs) pair.out = false;
  h.next = FIRST;
}
/** Brings an outsider in at (x, y), awake. */
export function bringIn(g, q, x, y, room) {
  Object.assign(q, { hx: x, hy: y, room, home: -1 });
  resetGuard(g, q);
  q.st = 'idle';
  q.time = 0;
  q.mind = freshMind(q);
  q.mind.met = true;
  believe(q.mind, g.p.x, g.p.y);
  if (!g.guards.includes(q)) g.guards.push(q);
}
function sendPair(g, pair) {
  const { rooms } = g.level;
  let best = null;
  let low = Infinity;
  rooms.forEach((r, room) => {
    if (room === g.room || r.strong || !r.depth || !(r.spots?.length > 1)) return;
    const near = Math.min(...r.spots.map(([x, y]) => dist(x - g.p.x, y - g.p.y)));
    if (near >= AWAY && near < low) [best, low] = [room, near];
  });
  if (best === null) return false;
  pair.out = true;
  pair.who.forEach((q, i) => {
    if (q.felled) return;
    bringIn(g, q, ...rooms[best].spots[i], best);
    q.mind.ready = 1.5;
    setMood(g, q, 'hunting', 'bag');
  });
  return true;
}
/** What a thief who stayed would not put down: it is his no longer when he falls. */
function letGo(g) {
  for (const q of g.guards) {
    if (!q.outsider || !q.felled || q.emptied || q === g.hunt.warden) continue;
    q.emptied = true;
    drop(g, { ...THEIRS, seed: Math.imul(g.seed + q.id, 2654435761) >>> 0 }, q.x, q.y, q.ang + 1.2);
  }
}
function hunters(g, dt) {
  const h = g.hunt;
  if (g.strong[g.room] === 'shut') return; // nobody comes in there
  h.next -= dt;
  const due = h.pairs.find((o, i) => !o.out && i < g.threat - 3 && o.who.some((q) => !q.felled));
  if (due && h.next <= 0) h.next = sendPair(g, due) ? LATER : 1;
  if ((h.told -= dt) > 0) return;
  h.told = TOLD;
  for (const o of h.pairs)
    if (o.out && o.who.every((q) => q.felled || !isSure(q.mind)))
      for (const q of o.who) if (!q.felled) react(g, q, { kind: 'called', x: g.p.x, y: g.p.y });
}

/* ---------- step 5: the place itself ---------- */
/** Rooms he can walk to from `from` without the corridor `shut`. Corridors are numbered; a door knows its own and its room. */
function reached(level, from, shut) {
  const seen = new Set([from]);
  for (const i of seen)
    for (const d of level.doors) if (d.room === i && d.link !== shut) for (const o of level.doors) if (o.link === d.link) seen.add(o.room);
  return seen;
}
/** The corridor he would take home, if there is another way round. */
function wayToShut(g) {
  const { level } = g;
  const from = new Map([[g.room, null]]);
  for (const [i] of from)
    for (const d of level.doors)
      if (d.room === i) for (const o of level.doors) if (o.link === d.link && !from.has(o.room)) from.set(o.room, { i, link: d.link });
  const way = [];
  for (let at = from.get(0); at; at = from.get(at.i)) way.push(at.link);
  const free = (link) =>
    reached(level, g.room, link).size === level.rooms.length &&
    g.doors.every((d) => d.link !== link || (!d.strong && dist(d.x - g.p.x, d.y - g.p.y) > CLEAR));
  return way.find(free) ?? -1;
}
function shutWay(g) {
  if (g.shutWay >= 0 || g.room <= 0 || g.level.roomZone.length !== g.level.rooms.length) return;
  if (g.guards.some((q) => q.outsider && g.level.roomAt(q.x, q.y) < 0)) return; // nobody is walled in
  const link = wayToShut(g);
  if (link < 0) return;
  g.shutWay = link;
  for (const d of g.doors) {
    if (d.link !== link) continue;
    d.open = false;
    emit(g, 'barred', d.x, d.y);
  }
}
/** Everything is awake: whoever stands in a room he enters knows him already. */
function awake(g) {
  if (g.hunt.room === g.room) return;
  g.hunt.room = g.room;
  if (g.room > 0) alarm(g, g.room, g.p.x, g.p.y, null);
}

/** What the bag alone would call for. */
function called(g) {
  let n = 0;
  while (n < TUNE.threat.length && g.value >= TUNE.threat[n]) n++;
  return n;
}
/** Once per slice of time, after the guards. A place that woke does not fall asleep again. */
export function tickThreat(g, dt) {
  const over = settled(g);
  let now = Math.max(g.threat, over ? called(g) : Math.min(3, called(g)));
  if (over) now = Math.max(4, now);
  if (now > g.threat) {
    g.threat = now;
    emit(g, 'threat', g.p.x, g.p.y, { level: now });
    if (now === 3 && g.hunt.stage === 'none') callWarden(g);
  }
  tickWarden(g, dt);
  letGo(g);
  if (g.threat >= 4) hunters(g, dt);
  if (g.threat < 5) return;
  shutWay(g);
  awake(g);
}
