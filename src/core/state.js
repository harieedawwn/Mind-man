// Makes and resets the game state. Everything the rules remember is in this one plain object.
import { TUNE } from '../content/tuning.js';
import { GUARDS, guardOf, TOOLS } from './registry.js';
import { familyOf } from './families.js';
import { columnLimits, makeColumns } from './columns.js';
import { makeLevel } from './level.js';
import { makeLoadout } from './loadout.js';
import { PLACES } from '../content/rooms/index.js';
import { freshWorn } from './worn.js';
import { PI } from './math.js';
import { placeSafe } from './move.js';
import { markChests } from './chests.js';
import { newThreat, resetThreat } from './threat.js';
import { clearThings } from './things.js';
/** What he knows of a room: nothing, seen through its open door, been inside. */
export const [UNSEEN, SEEN, ENTERED] = [0, 1, 2];

/** job: docs/spec/contracts.md. place: an id or a place itself. Without a loadout: the three first tools, nothing worn. */
export function newRun({ place, seed = 1, heat = 0, conditions = [], loadout }) {
  const level = makeLevel(typeof place === 'string' ? PLACES[place] : place, seed, conditions);
  const g = {
    level,
    seed,
    heat,
    conditions, // asked for on the map table; what the building has is level.conditions
    loadout: makeLoadout(loadout),
    rng: seed | 0,
    state: 'play', // play, dead, out
    t: 0, // game seconds: stands still in a hit stop, runs slow in Focus
    room: level.roomAt(level.start[0], level.start[1]),
    checkpoint: 0,
    focus: TUNE.focusStart,
    armor: TUNE.armor,
    bag: 0,
    value: 0, // what he carries is worth: the same as the bag now, Threat will read this one
    seen: level.rooms.map(() => UNSEEN),
    strong: level.rooms.map((r) => (r.strong ? 'waiting' : null)), // waiting, shut, clear; null = a common room
    entry: null, // where he came into the room he is in
    nextPatrol: 0,
    prize: false,
    falls: {}, // deaths by room
    stats: { breaks: 0, grazes: 0 },
    cheat: { god: false, focus: false, cooldown: false },
    doors: level.doors.map((d) => ({ ...d, open: false, lift: 0, met: false })),
    seals: level.rooms.flatMap((r, room) =>
      r.seals.map(([x, y]) => ({ x, y, room, r: 0.6, hp: r.strong ? 2 : 1, full: r.strong ? 2 : 1, hitT: -9, age: 0, ang: 0 })),
    ),
    columns: makeColumns(level),
    spare: columnLimits(level, seed), // columns each room may still lose
    loot: level.rooms.flatMap((r) => [
      ...(r.loot || []).map(([x, y, v]) => ({ x, y, v, r: 0.4, prize: false })),
      ...(r.big || []).map(([x, y, v]) => ({ x, y, v, r: 0.4, prize: true })),
      ...(r.prize ? [{ x: r.prize[0], y: r.prize[1], v: 500, r: 0.4, prize: true }] : []),
    ]),
    guards: [],
    nextId: 0,
    ev: [],
    stop: 0,
    slow: 1,
    focusOn: false,
    lastHit: -9,
    buffer: null,
    p: { r: TUNE.radius, ang: 0, walk: 0 },
  };
  g.checkpoint = Math.max(0, g.room);
  g.seen[g.checkpoint] = ENTERED;
  clearRoom(g);
  level.rooms.forEach((r, room) => r.guards.forEach(([type, x, y]) => addGuard(g, type, room, x, y)));
  reinforce(g);
  markChests(g);
  newThreat(g);
  resetHero(g, level.start[0], level.start[1], 0);
  g.p.ang = level.start[2] ?? -PI / 2;
  return g;
}

const HELP = ['headsman', 'ram', 'shade']; // who comes when the job is played again, harder
/** Every step of heat brings one more guard into every room, as far as there is a place for him. */
function reinforce(g) {
  g.level.rooms.forEach((r, room) => {
    const more = r.strong || r.depth ? g.heat : 0;
    const taken = (at) => g.guards.some((q) => q.hx === at[0] && q.hy === at[1]);
    const free = (r.spots || []).filter((at) => !taken(at));
    for (let i = 0; i < Math.min(more, free.length); i++) {
      const here = g.guards.filter((q) => q.room === room).map((q) => q.type);
      const count = (type) => here.filter((o) => o === type).length;
      const least = Math.min(...HELP.map(count));
      const pick = HELP.filter((type) => count(type) === least); // the one the room lacks
      addGuard(g, pick[(g.seed + room + i) % pick.length], room, ...free[i]);
    }
  });
}

/** What gear remembers for the whole job. */
const lastingWorn = (w) => w && { saved: w.saved, chests: w.chests, clear: w.clear };
/** Forget everything short-lived: barriers, cooldowns, the hero's trail. */
export function clearRoom(g) {
  g.bars = [];
  clearThings(g);
  g.trail = [];
  resetThreat(g);
  g.stop = 0;
  g.fallen = null; // the bag guards look at (Loose Strap)
  g.worn = { ...freshWorn(g), ...lastingWorn(g.worn) };
  g.cause = '';
  g.buffer = null;
  g.cd = {};
  for (const id in TOOLS) {
    g.cd[id] = 0;
    TOOLS[id].reset?.(g);
  }
}
export function resetHero(g, x, y, inv) {
  Object.assign(g.p, { vx: 0, vy: 0, inv, act: null, actT: 9, shove: null });
  placeSafe(g, g.p, x, y);
}

// Fields that some guards get later. Named at birth, so that all guards have one shape: the engine reads them much faster then.
const LATER = [
  ...[
    'st',
    'p',
    'time',
    'ang',
    'broken',
    'crash',
    'v',
    'walk',
    'tx',
    'ty',
    'reach',
    'front',
    'away',
    'hit',
    'hurt',
    'still',
    'stone',
    'shove',
    'x',
    'y',
  ],
  ...['home', 'wounds', 'open', 'mind', 'felled', 'blind', 'near', 'grazed', 'outsider', 'mate', 'emptied'],
  ...['cds', 'learning', 'knows', 'mark', 'close', 'fixed', 'back', 'swept', 'ox', 'oy', 'throwAng', 'throws', 'second', 'took', 'paid'],
];
/** who: a job ("ram"), or a job in the clothes of a family wherever he stands ("ram.locks"). */
export function addGuard(g, who, room, hx, hy) {
  const [type, dressed] = who.split('.');
  if (!GUARDS[type]) throw new Error(`unknown guard ${type}`);
  const q = { id: g.nextId++, type, family: dressed || familyOf(g, room), room, hx, hy, r: GUARDS[type].r };
  for (const k of LATER) q[k] = undefined;
  g.guards.push(q);
  resetGuard(g, q);
  return q;
}
export function resetGuard(g, q) {
  Object.assign(q, { st: 'sleep', p: 0, time: 0.8 + (q.id % 3) * 0.9, ang: PI / 2, broken: 0, crash: 0, v: 0, walk: 0 });
  Object.assign(q, { tx: q.hx, ty: q.hy, reach: 0, front: 0, away: 0, hit: false, hurt: 9, still: 0, stone: false, shove: null });
  placeSafe(g, q, q.hx, q.hy);
}

const ENOUGH = 3; // deaths in one room before it gets easier
/** Help without shame: after every third death in a room one guard is not there any more. Whoever can break its seals stays. */
function thinOut(g) {
  const n = (g.falls[g.checkpoint] = (g.falls[g.checkpoint] || 0) + 1);
  if (n % ENOUGH) return;
  const here = g.guards.filter((q) => (q.home ?? q.room) === g.checkpoint && !q.felled);
  const strikers = here.filter((q) => guardOf(q).spaced);
  const leaves = strikers.length > 1 ? strikers.at(-1) : here.find((q) => !guardOf(q).spaced);
  if (leaves) g.guards = g.guards.filter((q) => q !== leaves);
}
/** Back to the entrance of the room you died in. Broken seals and open doors stay. */
export function retry(g) {
  const room = g.level.rooms[g.checkpoint];
  thinOut(g);
  clearRoom(g);
  g.state = 'play';
  g.armor = TUNE.armor;
  g.focus = Math.max(g.focus, TUNE.focusStart);
  for (const q of g.guards) if (q.room === g.checkpoint) resetGuard(g, q);
  const [x, y] = g.entry || room.entry;
  resetHero(g, x, y, 1);
}
