// When a guard is there at all: kneeling, on his post, hunting, or down for good. The order of his mind is here too:
// senses, mood, director, then intent and body in guards/brain.js.
import { isAwake } from './combat.js';
import { direct } from './director.js';
import { isHeld } from './forces.js';
import { angDiff, approach, dist } from './math.js';
import { alarm, freshMind, moods, react, reactions } from './mood.js';
import { placeSafe } from './move.js';
import { GUARDS } from './registry.js';
import { gather, sense, wits } from './senses.js';
const FAR = 16; // a calm guard further away than this stands still in time
const NEAR = 1.2; // on his way home he only minds what is this close

/** Once per slice of time, before the first guard. */
function room(g, dt) {
  const w = wits(g);
  if (w.t === g.t) return;
  w.t = g.t;
  gather(g, dt);
  const woke = g.prize && w.prize === false && g.room === g.level.prizeRoom;
  w.prize = g.prize;
  for (const q of g.guards) prepare(g, q);
  if (woke) alarm(g, g.level.prizeRoom, g.p.x, g.p.y, null);
  direct(g, dt);
}
function prepare(g, q) {
  q.home ??= q.room;
  q.wounds ??= 0;
  q.open ??= 0;
  if (q.felled || isAwake(q)) return;
  const at = g.level.roomAt(q.hx, q.hy);
  if (at >= 0) q.home = at; // a change of patrol gave him another post
  q.room = q.home;
  q.mind = freshMind(q);
  if (!g.level.rooms[q.home].prize || g.prize) {
    q.st = 'idle';
    q.time = 1;
  }
}

/** Is there a noise in the air that could reach him? */
const loud = (g, q) => g.wits.noises.some((n) => dist(n.x - q.x, n.y - q.y) < n.loud);

export function tickGuard(g, q, dt) {
  room(g, dt);
  if (isHeld(g, q, dt)) return;
  if (q.felled) {
    q.hurt += dt; // the flash of the blow fades
    if (q.x !== q.felled.x || q.y !== q.felled.y) {
      placeSafe(g, q, q.felled.x, q.felled.y); // a retry carried him home
      q.felled = { ...q.felled, x: q.x, y: q.y };
      q.ang = q.felled.ang;
    }
    q.ang += angDiff(q.felled.ang, q.ang) * approach(9, dt); // he turns on his knees, then goes over
    return;
  }
  q.open = Math.max(0, q.open - dt);
  if (!isAwake(q)) return;
  const d = dist(g.p.x - q.x, g.p.y - q.y);
  if (
    q.mind.mood === 'calm' &&
    !q.mind.due &&
    q.st === 'idle' &&
    q.room !== g.room &&
    d > FAR &&
    dist(q.hx - q.x, q.hy - q.y) < 4 &&
    !loud(g, q)
  ) {
    q.v = 0;
    return;
  }
  const at = g.level.roomAt(q.x, q.y);
  if (at >= 0) q.room = at;
  moods(g, q, dt);
  const dazed = q.broken > 0 || q.crash > 0;
  if (!dazed && !q.paid) {
    const news = q.mind.homeward && q.room !== q.home && d > NEAR ? null : sense(g, q, dt);
    if (news) react(g, q, news);
    reactions(g, q);
  }
  GUARDS[q.type].think(g, q, dt);
}
