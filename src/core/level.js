// Turns a place (content/rooms/<place>) into something the rules can ask: is this floor, which room is this. No drawing.
// A place is either drawn on one map (rooms, ways, doors) or built from a seed out of room files (templates): core/blueprint.js.
import { dist } from './math.js';
import { drawPlan } from './blueprint.js';
const POST_R = 0.62;
const KEPT = 6;
const built = new Map(); // the last few, so the picture, the bots and a retry share one

/** The same place, seed and conditions always give the same building. asked: conditions the player chose; none leaves it to the seed. */
export function makeLevel(place, seed = 1, asked = []) {
  const drawn = place.templates ? place.fixed?.[seed] : place;
  const id = drawn ? drawn.id : [place.id, seed, ...asked].join(':');
  if (!built.has(id)) {
    if (built.size >= KEPT) built.delete(built.keys().next().value);
    built.set(id, { ...survey(id, drawn || drawPlan(place, seed, asked)), dress: place.dress });
  }
  return built.get(id);
}

/** What is what on the map, worked out once. */
function survey(id, plan) {
  const { w, h, rooms, ways, exit, start, conditions = [] } = plan;
  const floor = plan.floor || new Uint8Array(w * h);
  const fill = (r) => {
    for (let y = r.y; y < r.y + r.h; y++) floor.fill(1, y * w + r.x, y * w + r.x + r.w);
  };
  if (!plan.floor) [...rooms, ...ways].forEach(fill);
  const cell = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? floor[(y | 0) * w + (x | 0)] : 0);
  const isFloor = (x, y) => cell(x, y) === 1;
  const inside = (r, x, y, m) => x > r.x + m && x < r.x + r.w - m && y > r.y + m && y < r.y + r.h - m;
  const roomAt = (x, y, m = 0) => rooms.findIndex((r) => inside(r, x, y, m));
  const lit = [...rooms.flatMap((r) => r.lamps), ...ways.map((r) => r.lamp).filter(Boolean)].map(([x, y]) => ({ x, y }));
  const cold = (plan.cold || []).map(([x, y]) => ({ x, y }));
  const level = { id, w, h, rooms, ways, exit, start, floor, conditions, isFloor, roomAt, lamps: lit, cold };
  level.isHole = (x, y) => cell(x, y) === 2;
  level.posts = rooms.flatMap((r) => r.posts.map(([x, y, kind]) => ({ x, y, r: POST_R, kind })));
  level.prizeRoom = rooms.findIndex((r) => r.prize);
  Object.assign(level, zones(w, h, floor, plan.doors));
  for (const d of plan.doors.filter((o) => o.inside)) giveToCorridor(level, d);
  level.zoneAt = (x, y) => (isFloor(x, y) ? level.zone[(y | 0) * w + (x | 0)] : -1);
  level.doors = plan.doors.map((d) => ({ ...d, zones: sides(level, d) }));
  level.roomZone = rooms.map((r) => level.zoneAt(r.entry[0], r.entry[1]));
  return level;
}
/** Parts of the floor that closed doors keep apart: what one door opening shows. zone = a number per cell, -1 for no floor. */
function zones(w, h, floor, doors) {
  const zone = new Int16Array(w * h).fill(-1);
  const line = new Uint8Array(w * h);
  for (const d of doors) {
    for (let k = -2; k <= 2; k++) {
      const x = Math.floor(d.x) + (d.axis === 'x' ? 0 : k);
      const y = Math.floor(d.y) + (d.axis === 'x' ? k : 0);
      line[y * w + x] = 1;
    }
  }
  let count = 0;
  for (let from = 0; from < zone.length; from++) {
    if (floor[from] !== 1 || line[from] || zone[from] >= 0) continue;
    const queue = [from];
    zone[from] = count;
    for (let n = 0; n < queue.length; n++) {
      if (line[queue[n]]) continue; // a door's own cells belong to one side, and end it
      for (const by of [1, -1, w, -w]) {
        const to = queue[n] + by;
        if (floor[to] !== 1 || zone[to] >= 0) continue;
        zone[to] = count;
        queue.push(to);
      }
    }
    count++;
  }
  return { zone, zoneCount: count };
}
/** The floor under a door belongs to the corridor, so from there the door stands on something and the room stays dark. */
function giveToCorridor(level, d) {
  const [dx, dy] = [Math.sign(d.x - d.inside[0]), Math.sign(d.y - d.inside[1])];
  const corridor = level.zone[Math.floor(d.y + dy) * level.w + Math.floor(d.x + dx)];
  for (let k = -1; k <= 1; k++) level.zone[Math.floor(d.y + dx * k) * level.w + Math.floor(d.x + dy * k)] = corridor;
}
function sides(level, d) {
  const [ax, ay] = d.axis === 'x' ? [1, 0] : [0, 1];
  return [level.zoneAt(d.x - ax, d.y - ay), level.zoneAt(d.x + ax, d.y + ay)];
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
