// Five players with different habits. Each is (g, job, memory, dice) -> { x, y, focus, acts }. They see the state, never change it.
import { GUARDS, packAim } from '../../src/rules.js';
import { toward } from './path.js';

/** Small seeded generator of its own: bots never touch the game's rng. */
export const dice = (seed) => {
  let s = (seed * 977 + 13) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const attackers = (g, room) => g.guards.filter((q) => q.room === room && !q.felled && GUARDS[q.type].spaced);
const isSeal = (room) => (s) => s.room === room && s.hp > 0;

const inRoom = (g, room) => g.loot.filter((c) => g.level.roomAt(c.x, c.y) === room);
const handled = (g, room) => !inRoom(g, room).length && (!g.strong[room] || g.strong[room] === 'clear');

/** Rooms worth visiting, in order. rooms: how many at most; strong: does he dare the strongrooms. */
function makePlan(g, { rooms, strong }) {
  const { level } = g;
  const all = level.rooms.map((r, i) => i).filter((i) => level.rooms[i].depth && (strong || !level.rooms[i].strong));
  const worth = (i) => (level.rooms[i].strong ? 1 : 0);
  if (strong === 'only') return all.filter(worth).slice(-1);
  return all.sort((a, b) => worth(a) - worth(b) || level.rooms[a].depth - level.rooms[b].depth).slice(0, rooms);
}
/** Stand between the blow and the stone, then step aside. */
function bait(g, m, seal, guards) {
  const p = g.p;
  m.bait = (m.bait || 0) + 1; // the same spot keeps failing when a column stands between: walk off and come back
  if (m.bait % 1200 > 960) return g.level.rooms[g.room].entry;
  const q = guards.find((o) => o.st === 'lock') || guards[0];
  if (guards.every((o) => o.mind?.mood === 'calm') && Math.hypot(q.x - p.x, q.y - p.y) > 4) return [q.x, q.y]; // nobody has seen him: he shows himself
  const a = Math.atan2(q.y - seal.y, q.x - seal.x);
  const lane = [seal.x + Math.cos(a) * 2, seal.y + Math.sin(a) * 2];
  return [...lane, Math.hypot(seal.x - p.x, seal.y - p.y) < 5];
}
function dodge(g, m, hot) {
  const p = g.p;
  if (hot.type === 'shade') {
    const a = Math.atan2(p.y - hot.ty, p.x - hot.tx);
    return [p.x + Math.cos(a) * 3, p.y + Math.sin(a) * 3, true];
  }
  const x = p.x - Math.sin(hot.ang) * 3 * m.side;
  const y = p.y + Math.cos(hot.ang) * 3 * m.side;
  if (!g.level.isFloor(x, y)) m.side = -m.side;
  return [x, y, true];
}
/** Where the job wants the player to be: out of a blow, bait at a seal, at a chest, on the way to the next room, or out. */
function goal(g, job, m, taste) {
  const { rooms, exit } = g.level;
  const guards = attackers(g, g.room);
  const hot = guards.find((q) => q.st === 'commit' && !(q.broken > 0));
  if (hot) return dodge(g, m, hot);
  const seal = g.strong[g.room] === 'shut' && g.seals.find(isSeal(g.room));
  if (seal && guards.length) return bait(g, m, seal, guards);
  if (job.room > 0) return rooms[job.room].entry; // practising one room: he goes there and stays
  m.plan ||= makePlan(g, taste);
  while (m.plan.length && handled(g, m.plan[0])) m.plan.shift();
  const next = m.plan[0];
  if (next === undefined) return [exit.x + exit.w / 2, exit.y + exit.h / 2];
  const chest = g.room === next && inRoom(g, next)[0];
  return chest ? [chest.x, chest.y] : rooms[next].entry;
}
function walk(g, m, [tx, ty, straight], rnd) {
  const p = g.p;
  const [x, y] = straight ? [tx, ty] : toward(g, p.x, p.y, tx, ty);
  const d = Math.hypot(x - p.x, y - p.y);
  if (d < 0.3) return { x: 0, y: 0 };
  const shake = m.tick % 90 < 12 ? (rnd() - 0.5) * 3 : 0; // people are not exact, and it frees them from corners
  const a = Math.atan2(y - p.y, x - p.x) + shake;
  return { x: Math.cos(a), y: Math.sin(a) };
}
const anyTool = (g, rnd) => ['cast', g.loadout.tools[Math.floor(rnd() * g.loadout.tools.length)], Math.floor(rnd() * 257) - 1];

export const BOTS = {
  /** Straight to the deepest strongroom and out, hardly any tools. */
  rusher: {
    finishes: true,
    play: (g, job, m, rnd) => ({
      ...walk(g, m, goal(g, job, m, { strong: 'only' }), rnd),
      focus: false,
      acts: rnd() < 0.001 ? [anyTool(g, rnd)] : [],
    }),
  },
  /** Every chest of the building, and swaps with them from afar. */
  greedy: {
    finishes: true,
    play(g, job, m, rnd) {
      const hot = attackers(g, g.room).some((q) => q.st === 'commit');
      const chest = !hot && g.strong[g.room] !== 'shut' && inRoom(g, g.room)[0];
      const acts = chest && rnd() < 0.01 ? [['cast', 'swap', packAim(chest.x - g.p.x, chest.y - g.p.y)]] : [];
      return { ...walk(g, m, goal(g, job, m, { rooms: 99, strong: true }), rnd), focus: hot, acts };
    },
  },
  /** Two rooms near the gate and home. Slow time at every threat, a tool in every face, an anchor before every risk. */
  coward: {
    finishes: true,
    play(g, job, m, rnd) {
      const threat = g.guards.find((q) => q.room === g.room && q.st === 'commit');
      const acts = [];
      const own = g.loadout.tools.find((id) => id !== 'anchor');
      if (threat && rnd() < 0.02) acts.push(['cast', own, packAim(threat.x - g.p.x, threat.y - g.p.y)]);
      if (rnd() < 0.003) acts.push(['cast', 'anchor', -1]);
      return { ...walk(g, m, goal(g, job, m, { rooms: 2, strong: false }), rnd), focus: !!threat, acts };
    },
  },
  /** Goes nowhere in particular and touches everything on the way. */
  wanderer: {
    finishes: false,
    play(g, job, m, rnd) {
      if (!m.to || rnd() < 0.012) {
        const things = [...g.seals, ...g.doors, ...g.loot, ...g.level.posts, ...g.guards].filter(
          (o) => Math.hypot(o.x - g.p.x, o.y - g.p.y) < 14,
        );
        const o = things[Math.floor(rnd() * things.length)];
        m.to = o ? [o.x, o.y, true] : [g.p.x + rnd() * 8 - 4, g.p.y + rnd() * 8 - 4, true];
      }
      return { ...walk(g, m, m.to, rnd), focus: m.tick % 400 < 30, acts: rnd() < 0.004 ? [anyTool(g, rnd)] : [] };
    },
  },
  /** Every button at the worst time, several in one tick. */
  masher: {
    finishes: false,
    play(g, job, m, rnd) {
      if (rnd() < 0.05) m.dir = rnd() * 7;
      const worst = g.stop > 0 || g.p.act === 'hurt' || g.guards.some((q) => q.room === g.room && q.st === 'fire');
      const acts = [];
      while (rnd() < (worst ? 0.35 : 0.06)) acts.push(anyTool(g, rnd));
      return { x: Math.cos(m.dir || 0), y: Math.sin(m.dir || 0), focus: rnd() < 0.5, acts };
    },
  },
};
