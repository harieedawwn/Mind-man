// Rooms while he is in them: what entering means, doors that open for him, strongrooms that shut, guards who change places.
import { CONDITIONS } from '../content/rooms/conditions.js';
import { GUARDS } from './registry.js';
import { dist } from './math.js';
import { emit } from './events.js';
import { openDoor } from './combat.js';
import { random } from './rng.js';
import { ENTERED, SEEN, resetGuard } from './state.js';
const INSIDE = 1.2; // metres from the wall at which he counts as in the room
const TUNE = {
  near: 2, // a common door opens when he is this close
  beside: 1.9,
  common: 2.8, // how fast doors rise, per second
  strong: 1.6,
  gate: 0.62,
  fall: 4,
  passable: 0.7, // below this lift a door stops bodies: core/move.js
  thick: 0.45,
};

/** Which room the hero is in. */
export function followRoom(g) {
  const p = g.p;
  const room = g.level.roomAt(p.x, p.y, INSIDE);
  if (room >= 0 && room !== g.room) {
    g.room = room;
    g.checkpoint = room;
    g.entry = nearestDoor(g, room)?.inside || null;
    emit(g, 'room', p.x, p.y, { room, first: g.seen[room] !== ENTERED });
  }
  if (g.room >= 0) g.seen[g.room] = ENTERED;
  if (room < 0 && g.room >= 0 && g.level.roomAt(p.x, p.y) !== g.room) g.room = -1; // out, also when a swap put him on the edge of another room
}
function nearestDoor(g, room) {
  let best = null;
  let bestD = Infinity;
  for (const d of g.level.doors) {
    if (d.room !== room) continue;
    const away = dist(d.x - g.p.x, d.y - g.p.y);
    if (away >= bestD) continue;
    best = d;
    bestD = away;
  }
  return best;
}

const inLine = (d, o, margin) => {
  const across = d.axis === 'x' ? o.x - d.x : o.y - d.y;
  const along = d.axis === 'x' ? o.y - d.y : o.x - d.x;
  return Math.abs(across) < margin && Math.abs(along) < TUNE.beside + (o.r || 0);
};
/** For him, and for the thieves who hunt him. The way that is shut for good opens only from inside the corridor, so it never holds him. */
function opens(g, d) {
  if (inLine(d, g.p, TUNE.near) && (d.link !== g.shutWay || g.level.roomAt(g.p.x, g.p.y) < 0)) return true;
  return !d.strong && d.link !== g.shutWay && g.guards.some((q) => q.outsider && !q.felled && q.st === 'idle' && inLine(d, q, TUNE.near));
}
/** Doors that open by themselves do so when he comes near; one that closes waits until nobody stands in it. */
export function moveDoors(g, dt) {
  g.doors.forEach((d, i) => {
    const shut = d.strong && g.strong[d.room] === 'shut';
    if (d.auto && !d.open && !shut && opens(g, d)) openDoor(g, i);
    if (d.open && d.link === g.shutWay && !inLine(d, g.p, TUNE.near + 0.5) && g.level.roomAt(g.p.x, g.p.y) >= 0) d.open = false;
    if (d.open) {
      if (!d.met) meet(g, i);
      const speed = d.strong ? TUNE.strong : d.auto ? TUNE.common : TUNE.gate;
      d.lift = Math.min(1, d.lift + dt * speed);
      return;
    }
    if (d.lift <= 0) return;
    const next = Math.max(0, d.lift - dt * TUNE.fall);
    const held = d.lift >= TUNE.passable && [g.p, ...g.guards].some((o) => inLine(d, o, TUNE.thick + o.r));
    d.lift = held ? Math.max(next, TUNE.passable) : next;
  });
}
/** The first time a door opens, the rooms behind it are seen. */
function meet(g, i) {
  g.doors[i].met = true;
  g.level.roomZone.forEach((zone, room) => {
    if (g.level.doors[i].zones.includes(zone)) g.seen[room] = Math.max(g.seen[room], SEEN);
  });
}

const strikers = (g, room, where) => g.guards.some((q) => where(q) === room && GUARDS[q.type].spaced && !q.felled);
const inside = (q) => q.room;
const owner = (q) => q.home ?? q.room;
/** A strongroom closes once he is well inside with somebody who can break its stones (lured out, they leave it open), opens when its stones are broken, and forgets him when a tool took him out. */
export function watchStrongrooms(g) {
  g.strong.forEach((now, room) => {
    if (!now || now === 'clear') return;
    const doors = [];
    g.doors.forEach((d, i) => d.room === room && doors.push(i));
    const done = !g.seals.some((s) => s.room === room && s.hp > 0) || !strikers(g, room, now === 'shut' ? inside : owner); // nobody left to break them: let him go
    if (done) {
      g.strong[room] = 'clear';
      if (now === 'shut') for (const i of doors) openDoor(g, i);
    } else if (now === 'waiting' && g.room === room && strikers(g, room, inside)) {
      g.strong[room] = 'shut';
      for (const i of doors) g.doors[i].open = false;
      emit(g, 'shut', g.doors[doors[0]].x, g.doors[doors[0]].y, { room });
    } else if (now === 'shut' && g.level.roomAt(g.p.x, g.p.y) !== room) g.strong[room] = 'waiting';
  });
}

/** Condition "patrol": now and then the guards of two common rooms out of his sight trade places. */
export function patrol(g) {
  if (!g.level.conditions.includes('patrol') || g.t < g.nextPatrol) return;
  const { every, away } = CONDITIONS.patrol;
  const first = g.nextPatrol === 0;
  g.nextPatrol = g.t + every;
  if (first) return;
  const { rooms } = g.level;
  const unseen = (r) => dist(r.x + r.w / 2 - g.p.x, r.y + r.h / 2 - g.p.y) > away;
  const free = rooms.map((r, i) => i).filter((i) => rooms[i].depth && !rooms[i].strong && i !== g.room && unseen(rooms[i]));
  const pairs = free.flatMap((a) => rooms[a].next.filter((b) => b > a && free.includes(b)).map((b) => [a, b]));
  const pair = pairs[Math.floor(random(g) * pairs.length)];
  if (!pair) return;
  const movers = g.guards.filter((q) => pair.includes(q.room) && !q.felled && !q.outsider && dist(q.x - g.p.x, q.y - g.p.y) > away);
  const placed = {};
  for (const q of movers) {
    const to = q.room === pair[0] ? pair[1] : pair[0];
    const { spots } = rooms[to];
    placed[to] = (placed[to] ?? -1) + 1;
    q.room = to;
    [q.hx, q.hy] = spots[placed[to] % spots.length];
    resetGuard(g, q);
  }
}
