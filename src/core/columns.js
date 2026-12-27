// Columns as state, like seals: a charging Ram smashes them, and then they hide nobody and stop nobody. level.posts says where they were built.
import { emit } from './events.js';
import { dist } from './math.js';
const part = (n) => n - Math.floor(n);

/** One entry per post of the level, in the same order. */
export const makeColumns = (level) => level.posts.map(({ x, y, r }) => ({ x, y, r, room: level.roomAt(x, y), hp: 1, age: 0, ang: 0 }));

/** How many columns of a room may fall: at least one of two, never more than half, so no room is ever bare. Same seed, same number. */
export function columnLimits(level, seed) {
  return level.rooms.map((r, room) => {
    const most = Math.floor(r.posts.length / 2);
    return most && 1 + Math.floor(part(seed * 0.618034 + room * 0.377) * most);
  });
}
/** A heavy body ran into something at (x, y): the column it touches falls, if this room still has one to lose. */
export function breakColumn(g, x, y, r, ang) {
  const c = g.columns.find((o) => o.hp > 0 && dist(o.x - x, o.y - y) < o.r + r + 0.2);
  if (!c || g.spare[c.room] < 1) return null;
  g.spare[c.room]--;
  Object.assign(c, { hp: 0, age: 0, ang });
  emit(g, 'column', c.x, c.y, { ang });
  return c;
}
