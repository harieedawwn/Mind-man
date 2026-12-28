// The four families of guards (docs/DESIGN.md): who stands where, and the one trait each family shares. Jobs, blows and reach know nothing of it.
//   watch    common rooms: living men, hired; no trait of the family yet
//   plinths  the other common rooms: at rest they are furniture, and stone grinds before one moves
//   locks    strongrooms: they belong to their door and never go through it by themselves
//   stayed   thieves who come when he is greedy: each has a chest with him and drops it when he falls (threat.js)
import { dist, PI } from './math.js';
export const FAMILIES = ['watch', 'plinths', 'locks', 'stayed'];
export const STIR = 0.55; // seconds between the grinding of stone and the first move
export const REST = PI / 2; // at rest the name plate looks toward the camera, so it can always be read
const HOME = 0.9; // metres from his post that still count as standing on it

/** One family per room. No room: he comes from outside. */
export function familyOf(g, room) {
  const r = g.level.rooms[room];
  if (!r) return 'stayed';
  return r.strong || r.prize ? 'locks' : (g.seed + room) % 2 ? 'watch' : 'plinths';
}
/** An empty plinth among others: calm, on his post, not in the middle of anything. */
export const atRest = (q) =>
  q.family === 'plinths' &&
  !!q.mind &&
  q.mind.mood === 'calm' &&
  q.st === 'idle' &&
  !(q.broken > 0 || q.crash > 0 || q.felled) &&
  q.room === q.home &&
  !q.mind.homeward &&
  dist(q.hx - q.x, q.hy - q.y) < HOME;
/** A lock is asked to go where his room ends. */
export const barred = (g, q, x, y) => q.family === 'locks' && g.level.roomAt(x, y) !== q.home;
/** Has he just walked out of the room he locks? Whoever was put outside may walk home. */
export const outOfDoor = (g, q, x, y) => q.family === 'locks' && g.level.roomAt(x, y) === q.home && g.level.roomAt(q.x, q.y) !== q.home;
