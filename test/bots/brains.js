// Five players with different habits. Each is (g, job, memory) -> { x, y, focus, acts }. They see the state, never change it.
import { GUARDS, TOOLS, packAim } from '../../src/rules.js';
import { toward } from './path.js';

/** Small seeded generator of its own: bots never touch the game's rng. */
export const dice = (seed) => {
  let s = (seed * 977 + 13) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const attackers = (g, room) => g.guards.filter((q) => q.room === room && GUARDS[q.type].spaced);
const isSeal = (room) => (s) => s.room === room && s.hp > 0;

/** Where the job wants the player to be: bait at a seal, lift the prize, or walk on. */
function goal(g, job, m) {
  const { rooms, exit, isFloor } = g.level;
  const p = g.p;
  const room = rooms[job.room];
  const seal = g.seals.find(isSeal(job.room));
  if (room.prize && !g.prize) return room.prize;
  if (seal && attackers(g, job.room).length) {
    if (g.room !== job.room) return room.entry;
    const guards = attackers(g, job.room);
    const hot = guards.find((q) => q.st === 'commit' && !(q.broken > 0));
    if (hot) {
      if (hot.type === 'shade') {
        const a = Math.atan2(p.y - hot.ty, p.x - hot.tx);
        return [p.x + Math.cos(a) * 3, p.y + Math.sin(a) * 3, true];
      }
      const x = p.x - Math.sin(hot.ang) * 3 * m.side;
      const y = p.y + Math.cos(hot.ang) * 3 * m.side;
      if (!isFloor(x, y)) m.side = -m.side;
      return [x, y, true];
    }
    m.bait = (m.bait || 0) + 1; // the same spot keeps failing when a column stands between: walk off and come back
    if (m.bait % 1200 > 960) return room.entry;
    const q = guards.find((o) => o.st === 'lock') || guards[0];
    const a = Math.atan2(q.y - seal.y, q.x - seal.x);
    return [seal.x + Math.cos(a) * 2, seal.y + Math.sin(a) * 2, Math.hypot(seal.x - p.x, seal.y - p.y) < 5];
  }
  const next = rooms[job.room + 1];
  return next ? next.entry : [exit.x + exit.w / 2, exit.y + exit.h / 2];
}
function walk(g, m, [tx, ty, straight], rnd) {
  const p = g.p;
  const [x, y] = straight ? [tx, ty] : toward(g.level, p.x, p.y, tx, ty);
  const d = Math.hypot(x - p.x, y - p.y);
  if (d < 0.3) return { x: 0, y: 0 };
  const shake = m.tick % 90 < 12 ? (rnd() - 0.5) * 3 : 0; // people are not exact, and it frees them from corners
  const a = Math.atan2(y - p.y, x - p.x) + shake;
  return { x: Math.cos(a), y: Math.sin(a) };
}
const anyTool = (rnd) => ['cast', Object.keys(TOOLS)[Math.floor(rnd() * Object.keys(TOOLS).length)], Math.floor(rnd() * 257) - 1];

export const BOTS = {
  /** Straight for the goal, hardly any tools. */
  rusher: {
    finishes: true,
    play: (g, job, m, rnd) => ({ ...walk(g, m, goal(g, job, m), rnd), focus: false, acts: rnd() < 0.001 ? [anyTool(rnd)] : [] }),
  },
  /** Every chest first, and swaps with them from afar. */
  greedy: {
    finishes: true,
    play(g, job, m, rnd) {
      const hot = attackers(g, job.room).some((q) => q.st === 'commit');
      const chest = !hot && g.loot.find((c) => !c.prize && g.room === job.room && g.level.roomAt(c.x, c.y) === job.room);
      const acts = chest && rnd() < 0.01 ? [['cast', 'swap', packAim(chest.x - g.p.x, chest.y - g.p.y)]] : [];
      return { ...walk(g, m, chest ? [chest.x, chest.y] : goal(g, job, m), rnd), focus: hot, acts };
    },
  },
  /** Slow time at every threat, a barrier in every face, an anchor before every risk. */
  coward: {
    finishes: true,
    play(g, job, m, rnd) {
      const threat = g.guards.find((q) => q.room === g.room && q.st === 'commit');
      const acts = [];
      if (threat && rnd() < 0.02) acts.push(['cast', 'barrier', packAim(threat.x - g.p.x, threat.y - g.p.y)]);
      if (rnd() < 0.003) acts.push(['cast', 'anchor', -1]);
      return { ...walk(g, m, goal(g, job, m), rnd), focus: !!threat, acts };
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
      return { ...walk(g, m, m.to, rnd), focus: m.tick % 400 < 30, acts: rnd() < 0.004 ? [anyTool(rnd)] : [] };
    },
  },
  /** Every button at the worst time, several in one tick. */
  masher: {
    finishes: false,
    play(g, job, m, rnd) {
      if (rnd() < 0.05) m.dir = rnd() * 7;
      const worst = g.stop > 0 || g.p.act === 'hurt' || g.guards.some((q) => q.room === g.room && q.st === 'fire');
      const acts = [];
      while (rnd() < (worst ? 0.35 : 0.06)) acts.push(anyTool(rnd));
      return { x: Math.cos(m.dir || 0), y: Math.sin(m.dir || 0), focus: rnd() < 0.5, acts };
    },
  },
};
