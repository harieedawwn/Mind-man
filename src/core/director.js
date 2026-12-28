// The director: blows stay apart in time, every hunter has a part of his own, pressure is followed by a rest.
import { TUNE } from '../content/tuning.js';
import { GUARDS } from './registry.js';
import { dist } from './math.js';
import { faces, isSure, meets } from './senses.js';
import { onlooker } from './entrance.js';
import { restless } from './threat.js';
/** press him, cut off the way out, come from the side, drive him to a friend, stand at the chest, wait where he will be,
 *  stay behind a friend, keep back. As many as guards ever meet, so nobody shares one. */
export const ROLES = ['press', 'cut', 'flank', 'drive', 'guard', 'lurk', 'shield', 'back'];
const AT_ONCE = 2; // guards in the middle of an attack
const FULL = 3; // blows that make a wave
const REST = 2.2; // seconds of quiet after a wave, shorter with every heat
const SCREEN = [11, 7.5]; // metres from the hero to the edge of a wide screen
const RETHINK = 0.5;
const IMPATIENT = 8; // seconds ready to strike without a chance: then he goes and makes one
const TIRED = 4; // after two blows someone else presses

/** May a blow land `after` seconds from now? If so the slot is taken. */
export function takeSlot(g, after) {
  const land = g.t + after;
  if (land - g.lastHit < TUNE.gap) return false;
  g.lastHit = land;
  if (g.wits && ++g.wits.pressure >= FULL) Object.assign(g.wits, { pressure: 0, rest: REST / (1 + g.heat * 0.5 + restless(g)) });
  return true;
}
const mateOf = (g, q) => g.guards.find((o) => o.id === q.mate && !o.felled && o.room === q.room);
const COVER = 0.35;
/** Of a pair one strikes, the other covers him. */
export function covers(g, q) {
  const mate = q.mate !== undefined && mateOf(g, q);
  return !!mate && mate.st !== 'idle' && mate.st !== 'rest';
}
/** May he start an attack now? */
export function mayAttack(g, q) {
  if (g.cheat.peace || !faces(g, q) || g.wits.rest > 0) return false;
  if (Math.abs(q.x - g.p.x) > SCREEN[0] || Math.abs(q.y - g.p.y) > SCREEN[1]) return false;
  if (onlooker(g, q)) return false;
  if (covers(g, q)) return false;
  let busy = 0;
  for (const o of g.guards) if (o !== q && (o.st === 'lock' || o.st === 'commit') && meets(g, o)) busy++;
  return busy < AT_ONCE + (g.heat >> 1);
}

const part = (n) => n - Math.floor(n);
function fits(g, q, role, hunters) {
  const own = GUARDS[q.type].temper.roles[role] ?? 0.2;
  const m = q.mind;
  if (role === 'guard' && !g.loot.some((c) => g.level.roomAt(c.x, c.y) === q.room)) return -9;
  if ((role === 'shield' || role === 'drive') && hunters.length < 2) return -9;
  let s = own + (m.role === role ? 0.8 : 0) + part(q.id * 0.618034 + g.seed * 0.137) * 0.01;
  if (role === 'cut' && hunters.length > 1) s += 1; // the second one takes the other door
  if (role === 'press') s += 2 - dist(m.ax - q.x, m.ay - q.y) * 0.05 - (m.tired > 0 ? 1.6 : 0) - (q.broken > 0 || q.crash > 0 ? 4 : 0);
  if (role === 'press' && GUARDS[q.type].spaced && m.waited > IMPATIENT) s += 6;
  return s;
}
/** Best fit first; a part that is taken is gone. */
function handOut(g) {
  const hunters = g.guards.filter((q) => q.mind && !q.felled && isSure(q.mind) && !q.mind.homeward && !onlooker(g, q));
  for (const q of g.guards) if (q.mind && !hunters.includes(q)) q.mind.role = '';
  const pairs = hunters.flatMap((q) => ROLES.map((role) => ({ q, role, s: fits(g, q, role, hunters) })));
  pairs.sort((a, b) => b.s - a.s || a.q.id - b.q.id);
  const taken = new Set();
  const done = new Set();
  for (const { q, role } of pairs) {
    if (done.has(q) || taken.has(role)) continue;
    if (q.mind.role !== role) Object.assign(q.mind, { role, plan: 0, hold: 0 });
    done.add(q);
    taken.add(role);
  }
}
export function direct(g, dt) {
  const w = g.wits;
  w.rest = Math.max(0, w.rest - dt);
  w.pressure = Math.max(0, w.pressure - dt * 0.3);
  if ((w.roles -= dt) > 0) return;
  w.roles = RETHINK;
  handOut(g);
}
/** Two blows and he lets someone else step forward. The other one of a pair is ready before he has lifted his weapon again. */
export function struck(g, q) {
  const m = q.mind;
  const mate = q.mate !== undefined && mateOf(g, q);
  if (mate) mate.mind.ready = Math.min(mate.mind.ready, COVER);
  m.blows = (m.blows || 0) + 1;
  if (m.blows % 2 === 0) m.tired = TIRED;
}
