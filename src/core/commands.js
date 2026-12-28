// Everything that can be done to a running game besides moving: tools, retry, and the dev page's tricks.
// They travel inside the input, so a replay repeats them too. Shape: [name, ...strings and whole numbers].
import { TUNE } from '../content/tuning.js';
import { TOOLS } from './registry.js';
import { carries, carry, fit, wear } from './loadout.js';
import { spent } from './worn.js';
import { placeSafe, forceInto } from './move.js';
import { addGuard, clearRoom, resetGuard, resetHero, retry } from './state.js';
import { TAU, atan2 } from './math.js';
import { fill } from './chests.js';
import { hurryScene } from './entrance.js';
import { emit } from './events.js';
const AIMS = 256;

/** A direction as a whole number, -1 for none. Whole numbers replay exactly and pack small. */
export const packAim = (dx, dy) => {
  if (dx * dx + dy * dy <= 0.04) return -1;
  return Math.round((atan2(dy, dx) / TAU) * AIMS + AIMS) % AIMS;
};
const unpackAim = (n) => (n < 0 ? null : (n / AIMS) * TAU);

/** Can it be used now, or so soon that a press is kept? */
export const isReady = (g, id) => !(g.cd[id] > TUNE.castBuffer) || !!TOOLS[id].ready?.(g);

function useTool(g, id, aim) {
  const tool = TOOLS[id];
  if (!tool || g.state !== 'play' || g.scene || !carries(g, id) || g.worn.held > 0) return false;
  if (g.cd[id] > 0 && !tool.ready?.(g)) return false;
  if (tool.use(g, unpackAim(aim)) === false) return false;
  spent(g, id);
  return true;
}
const COMMANDS = {
  cast(g, id, aim) {
    g.buffer = null;
    if (!useTool(g, id, aim) && g.cd[id] < TUNE.castBuffer) g.buffer = { id, aim, left: TUNE.castBuffer };
  },
  retry(g) {
    if (g.state === 'dead') retry(g);
  },
  /** The entrance of the Warden, shortened (0) or left out (1). */
  hurry: (g, all) => hurryScene(g, all === 1),
  jump(g, room) {
    const { rooms, prizeRoom } = g.level;
    const r = rooms[room];
    if (!r) return;
    rooms.slice(0, room).forEach((b) => b.door !== undefined && Object.assign(g.doors[b.door], { open: true, lift: 1 }));
    if (prizeRoom >= 0 && room > prizeRoom && !g.prize) {
      g.prize = true;
      g.loot = g.loot.filter((c) => !c.prize);
    }
    clearRoom(g);
    if (g.state !== 'play') g.armor = TUNE.armor;
    g.state = 'play';
    g.room = room;
    g.checkpoint = room;
    for (const q of g.guards) if (q.room === room) resetGuard(g, q);
    resetHero(g, r.entry[0], r.entry[1], 1);
  },
  spawn(g, type, cmX, cmY) {
    if (g.room >= 0) addGuard(g, type, g.room, cmX / 100, cmY / 100);
  },
  remove(g, id) {
    g.guards = g.guards.filter((q) => q.id !== id);
  },
  /** The hero (-1) or a guard, to any safe place. */
  move(g, id, cmX, cmY) {
    const o = id < 0 ? g.p : g.guards.find((q) => q.id === id);
    if (o) placeSafe(g, o, cmX / 100, cmY / 100);
  },
  /** Another tool in a slot, another change on a tool ('' takes it off), another piece on him (grade 0 takes it off). Dev page only. */
  carry(g, slot, id) {
    carry(g.loadout, slot, id);
  },
  fit(g, tool, change) {
    fit(g.loadout, tool, change);
  },
  wear(g, id, grade) {
    wear(g.loadout, id, grade);
  },
  /** As if he carried this much, for the dev page and for scenes. */
  worth: fill,
  cheat(g, name, on) {
    if (name in g.cheat) g.cheat[name] = on === 1;
  },
  /** A planted bug: ignores walls. It proves that the bots catch one and that its code replays it. */
  shove(g, id, cmX, cmY) {
    const o = id < 0 ? g.p : g.guards.find((q) => q.id === id);
    if (o) forceInto(o, cmX / 100, cmY / 100);
  },
};
export function command(g, [name, ...args]) {
  if (!COMMANDS[name]) throw new Error(`unknown command ${name}`);
  COMMANDS[name](g, ...args);
}
/** Try again a tool that was pressed a moment too early. */
export function runBuffer(g, dt) {
  const b = g.buffer;
  if (!b) return;
  if (useTool(g, b.id, b.aim)) g.buffer = null;
  else if ((b.left -= dt) <= 0) {
    g.buffer = null;
    if (g.state === 'play' && !g.scene) emit(g, 'refuse', g.p.x, g.p.y, { tool: b.id });
  }
}
