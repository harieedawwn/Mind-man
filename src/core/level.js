// Turns a place (content/rooms/<place>) into something the rules can ask: is this floor, which room is this. No drawing.
import { dist } from './math.js';
const built = {};
const POST_R = 0.62;

export function makeLevel(place) {
  if (built[place.id]) return built[place.id];
  const { w, h, rooms, ways, doors, exit, start } = place;
  const floor = new Uint8Array(w * h);
  for (const r of [...rooms, ...ways]) for (let y = r.y; y < r.y + r.h; y++) floor.fill(1, y * w + r.x, y * w + r.x + r.w);
  const isFloor = (x, y) => x >= 0 && y >= 0 && x < w && y < h && floor[(y | 0) * w + (x | 0)] === 1;
  const inside = (r, x, y, m) => x > r.x + m && x < r.x + r.w - m && y > r.y + m && y < r.y + r.h - m;
  const roomAt = (x, y, m = 0) => rooms.findIndex((r) => inside(r, x, y, m));
  const posts = rooms.flatMap((r) => r.posts.map(([x, y]) => ({ x, y, r: POST_R })));
  const lamps = [...rooms.flatMap((r) => r.lamps), ...ways.map((r) => r.lamp).filter(Boolean)].map(([x, y]) => ({ x, y }));
  const prizeRoom = rooms.findIndex((r) => r.prize);
  return (built[place.id] = { id: place.id, w, h, rooms, doors, exit, start, floor, isFloor, roomAt, posts, lamps, prizeRoom });
}

/** Is a circle clear of walls and columns? */
export function clearOf(level, x, y, r) {
  for (let j = Math.floor(y - r); j <= Math.floor(y + r); j++) {
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) {
      if (level.isFloor(i, j)) continue;
      const dx = x - Math.min(Math.max(x, i), i + 1);
      const dy = y - Math.min(Math.max(y, j), j + 1);
      if (dist(dx, dy) < r) return false;
    }
  }
  return level.posts.every((p) => dist(p.x - x, p.y - y) >= p.r + r);
}
