// Draws the plan of one job from a seed: a loop of rooms with one or two branches, strongrooms at their ends, who stands where.
// Only makes the plan. What the rules ask about it is in level.js. Order of rooms: the gate, strongrooms, then by distance.
import { CHANCES, CONDITIONS } from '../content/rooms/conditions.js';
import { dist } from './math.js';
import { random } from './rng.js';
import { readRoom, SIDES } from './template.js';
const WIDE = 3; // width of a corridor
const GAP = 7; // least metres between two rooms: a corridor needs them to turn once
const EDGE = 3;
const INSIDE = 1.7; // a room is entered this far from its door
const LOOPS = [
  [2, 2],
  [3, 2],
  [2, 3],
  [3, 3],
];
const FROM_DOOR = 4; // metres between a door and a guard who waits
const SHARE = 1.4; // a common room is worth this many chests
const BOX = 1.6; // a strongbox is worth this many crates
const BRANCH = 3; // most rooms in one branch

const pick = (rng, list) => list[Math.floor(random(rng) * list.length)];
const between = (rng, a, b) => a + Math.floor(random(rng) * (b - a + 1));
function shuffled(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(random(rng) * (i + 1));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
}

/* ---------- which rooms there are and what joins them ---------- */
const sideOf = (a, b) => Object.keys(SIDES).find((k) => SIDES[k][0] === b.c - a.c && SIDES[k][1] === b.r - a.r);
/** One try; null when a branch found no space. */
function tryGraph(rng, { size, map }) {
  const count = between(rng, ...size);
  const [w, h] = pick(
    rng,
    LOOPS.filter(([a, b]) => {
      const spare = count - (2 * (a + b) - 4);
      return a <= map[0] && b <= map[1] && spare >= 1 && spare <= BRANCH * 2;
    }),
  );
  const c0 = between(rng, 0, map[0] - w);
  const r0 = between(rng, 0, map[1] - h);
  const cells = [];
  const links = [];
  const join = (a, b) => links.push([a, b]);
  const add = (c, r) => cells.push({ c, r }) - 1;
  for (let i = 0; i < w; i++) add(c0 + i, r0);
  for (let i = 1; i < h; i++) add(c0 + w - 1, r0 + i);
  for (let i = w - 2; i >= 0; i--) add(c0 + i, r0 + h - 1);
  for (let i = h - 2; i > 0; i--) add(c0, r0 + i);
  const loop = cells.length;
  for (let i = 0; i < loop; i++) join(i, (i + 1) % loop);
  const start = between(rng, 0, w - 1); // in the top row: the way out is in its north wall
  const spare = count - loop;
  const two = spare > BRANCH || (spare > 1 && random(rng) < 0.7);
  const first = two ? between(rng, Math.max(1, spare - BRANCH), Math.min(BRANCH, spare - 1)) : spare;
  const ends = [];
  for (const length of two ? [first, spare - first] : [first]) {
    let at = null;
    for (let k = 0; k < length; k++) {
      const from = k
        ? [at]
        : shuffled(
            rng,
            [...Array(loop).keys()].filter((i) => i !== start),
          );
      const free = from.flatMap((i) => shuffled(rng, Object.values(SIDES)).map(([x, y]) => [i, cells[i].c + x, cells[i].r + y]));
      const spot = free.find(([, c, r]) => c >= 0 && r >= 0 && c < map[0] && r < map[1] && !cells.some((o) => o.c === c && o.r === r));
      if (!spot) return null;
      at = add(spot[1], spot[2]);
      join(spot[0], at);
    }
    ends.push(at);
  }
  return { cells, links, start, ends };
}
function makeGraph(rng, place) {
  for (;;) {
    const graph = tryGraph(rng, place);
    if (graph) return arrange(rng, graph);
  }
}
/** Distances from the gate, which rooms are strongrooms, and the final order. */
function arrange(rng, { cells, links, start, ends }) {
  cells[start].depth = 0;
  const queue = [cells[start]];
  for (const o of cells) o.next = [];
  for (const [a, b] of links) {
    cells[a].next.push(cells[b]);
    cells[b].next.push(cells[a]);
  }
  for (const o of queue) {
    for (const n of o.next) {
      if (n.depth !== undefined) continue;
      n.depth = o.depth + 1;
      n.from = o;
      queue.push(n);
    }
  }
  const strong = ends.map((i) => cells[i]).sort((a, b) => b.depth - a.depth);
  if (strong.length > 1 && random(rng) < 0.5) strong.pop();
  for (const o of strong) o.strong = true;
  const rank = (o) => (o === cells[start] ? -2 : o.strong ? -1 : o.depth);
  const rooms = [...cells].sort((a, b) => rank(a) - rank(b));
  const pairs = links.map(([a, b]) => {
    const [i, k] = [rooms.indexOf(cells[a]), rooms.indexOf(cells[b])];
    return i < k ? [i, k] : [k, i];
  });
  return { rooms, pairs, deepest: Math.max(...rooms.map((o) => o.depth)) };
}

/* ---------- which drawing each room gets ---------- */
function furnish(rng, place, { rooms, deepest }) {
  const drawings = place.templates.flatMap((t) => [0, 1, 2, 3].map((turn) => readRoom(t, turn)));
  const used = new Map();
  for (const o of rooms) {
    const tag = o.depth === 0 ? 'start' : o.strong ? 'strong' : 'common';
    o.pressure = o.depth === 0 ? 0 : o.strong ? 5 + Math.round(random(rng)) : Math.ceil((o.depth / deepest) * 3);
    const need = o.next.map((n) => sideOf(o, n));
    const fits = drawings.filter((d) => {
      const [least, most] = d.pressure;
      return d.tags.includes(tag) && need.every((s) => d.doors[s] !== undefined) && least <= o.pressure && o.pressure <= most;
    });
    const cost = (d) => (used.get(d.id) || 0) * 10 + (o.next.some((n) => n.drawing?.family === d.family) ? 3 : 0);
    const least = Math.min(...fits.map(cost));
    o.drawing = pick(
      rng,
      fits.filter((d) => cost(d) === least),
    );
    used.set(o.drawing.id, (used.get(o.drawing.id) || 0) + 1);
  }
}

/* ---------- where everything stands, in metres ---------- */
/** Columns and rows of the map are as wide as their widest room; a room stands in the middle of its cell. */
function measure(rooms) {
  const lay = (key, size) => {
    const most = [];
    for (const o of rooms) most[o[key]] = Math.max(most[o[key]] || 0, o.drawing[size]);
    const at = [];
    let next = EDGE;
    for (let i = 0; i < most.length; i++) {
      if (!most[i]) continue;
      at[i] = next;
      next += most[i] + GAP;
    }
    for (const o of rooms) o[key === 'c' ? 'left' : 'top'] = at[o[key]] + ((most[o[key]] - o.drawing[size]) >> 1);
    return next - GAP + EDGE;
  };
  return [lay('c', 'w'), lay('r', 'h')];
}
/** Up to three rects: straight on, across, straight on. */
function corridor(link, a, b, side) {
  const flat = side === 'e' || side === 'w';
  const [p, q] = side === 'e' || side === 's' ? [a, b] : [b, a];
  const [pd, qd] = flat ? [p.top + p.drawing.doors.e, q.top + q.drawing.doors.w] : [p.left + p.drawing.doors.s, q.left + q.drawing.doors.n];
  const from = flat ? p.left + p.drawing.w : p.top + p.drawing.h;
  const to = flat ? q.left : q.top;
  const half = (WIDE - 1) / 2;
  const mid = (from + to - WIDE) >> 1;
  const rect = (u, v, lu, lv) => (flat ? { x: u, y: v, w: lu, h: lv, link } : { x: v, y: u, w: lv, h: lu, link });
  const [lo, hi] = [Math.min(pd, qd), Math.max(pd, qd)];
  const ways =
    pd === qd
      ? [rect(from, lo - half - 0.5, to - from, WIDE)]
      : [
          rect(from, pd - half - 0.5, mid - from, WIDE),
          rect(mid, lo - half - 0.5, WIDE, hi - lo + WIDE),
          rect(mid + WIDE, qd - half - 0.5, to - mid - WIDE, WIDE),
        ];
  const main = ways[ways.length >> 1];
  main.lamp = flat ? [mid + WIDE / 2, main.y + 0.5] : [main.x + 0.5, mid + WIDE / 2];
  /** u: the door along the corridor; into: the spot just inside its room. */
  const door = (u, into, v, room) =>
    flat ? { x: u, y: v, axis: 'x', room, link, inside: [into, v] } : { x: v, y: u, axis: 'y', room, link, inside: [v, into] };
  return { ways, doors: [door(from + 0.5, from - INSIDE, pd, p.index), door(to - 0.5, to + INSIDE, qd, q.index)] };
}
/** Places for guards that are not in front of a door he can come through; the furthest ones when there are too few. */
function awayFromDoors(spots, o, wanted) {
  const doors = o.next.map((n) => o.drawing.doorPoint(sideOf(o, n), 0)).map(([x, y]) => [o.left + x, o.top + y]);
  const room = ([x, y]) => Math.min(...doors.map(([a, b]) => dist(a - x, b - y)));
  const clear = spots.filter((at) => room(at) >= FROM_DOOR);
  return clear.length >= wanted ? clear : [...spots].sort((a, b) => room(b) - room(a)).slice(0, wanted);
}
/** The room as the rules know it: a rect with things in it, all in metres on the map. */
function settleRoom(rng, place, o, conditions) {
  const { drawing: d, left, top } = o;
  const put = (sign) => (d.marks[sign] || []).map(([x, y]) => [left + x, top + y]);
  const door = o.from && d.doorPoint(sideOf(o, o.from), INSIDE);
  const entry = door ? [left + door[0], top + door[1]] : [left + d.w / 2, top + 5];
  const crew = o.pressure
    ? pick(
        rng,
        place.crews.filter((c) => c.cost === o.pressure),
      ).who
    : [];
  const spots = awayFromDoors(shuffled(rng, put('G')), o, crew.length);
  const worth = conditions.reduce((k, c) => k * (CONDITIONS[c].worth || 1), 1);
  const v = place.value;
  const chests = shuffled(rng, put('$')).slice(0, o.strong ? 1 : 3);
  // the room is worth the same however many lie in it; one of them is a crate, the others are strongboxes
  const boxes = o.strong ? chests.length : chests.length - 1;
  const parts = chests.map((_, i) => (i < boxes ? (o.strong ? 1 : BOX) : 1));
  const whole = o.strong ? v.strongChest * chests.length : (v.chest + v.deeper * o.depth) * SHARE;
  const each = whole / parts.reduce((a, b) => a + b, 0);
  return {
    id: d.id,
    name: d.name,
    family: d.family,
    x: left,
    y: top,
    w: d.w,
    h: d.h,
    entry,
    depth: o.depth,
    pressure: o.pressure,
    strong: !!o.strong,
    next: o.next.map((n) => n.index),
    guards: crew.map((type, i) => [type, ...spots[i % spots.length]]),
    spots,
    seals: put('S'),
    posts: put('o').map((at, i) => (!o.strong && o.depth && i % 3 === d.id.length % 3 ? [...at, 'plinth'] : at)), // an honest one, among which others wait
    lamps: put('*'),
    loot: chests.map(([x, y], i) => [x, y, Math.round(each * parts[i] * worth), i < boxes ? 'strongbox' : 'crate']),
    big: put('B').map(([x, y]) => [x, y, Math.round((v.big + v.deeper * o.depth) * worth), 'reliquary']),
  };
}
function chooseConditions(rng) {
  const roll = random(rng) * 100;
  if (roll < CHANCES.both) return ['blackout', 'patrol'];
  if (roll < CHANCES.both + CHANCES.blackout) return ['blackout'];
  return roll < CHANCES.both + CHANCES.blackout + CHANCES.patrol ? ['patrol'] : [];
}

export function drawPlan(place, seed, asked = []) {
  const rng = { rng: (Math.imul(seed, 7919) + 17) | 0 }; // its own chance: the job's is not touched
  const graph = makeGraph(rng, place);
  furnish(rng, place, graph);
  const { rooms, pairs } = graph;
  rooms.forEach((o, i) => (o.index = i));
  const [w, h] = measure(rooms);
  const chance = chooseConditions(rng); // always drawn, so asking changes nothing else in the building
  const conditions = asked.length ? asked : chance;
  const plan = { w, h, conditions, ways: [], doors: [], cold: [], floor: new Uint8Array(w * h) };
  pairs.forEach(([a, b], link) => {
    const { ways, doors } = corridor(link, rooms[a], rooms[b], sideOf(rooms[a], rooms[b]));
    plan.ways.push(...ways);
    plan.doors.push(...doors.map((d) => ({ ...d, auto: true, strong: !!rooms[d.room].strong })));
  });
  for (const r of plan.ways) for (let y = r.y; y < r.y + r.h; y++) plan.floor.fill(1, y * w + r.x, y * w + r.x + r.w);
  for (const o of rooms) o.drawing.cells.forEach((row, y) => plan.floor.set(row, (o.top + y) * w + o.left));
  plan.rooms = rooms.map((o) => settleRoom(rng, place, o, conditions));
  const gate = rooms[0];
  const [ex, ey] = [gate.left + gate.drawing.exit, gate.top];
  plan.exit = { x: ex - 1.5, y: ey, w: 3, h: 1.1 };
  plan.start = [ex, ey + 5, Math.PI / 2];
  if (conditions.includes('blackout')) for (const r of plan.rooms) plan.cold.push(...r.lamps.splice(0));
  if (conditions.length) for (const r of plan.ways.filter((o) => o.lamp)) (plan.cold.push(r.lamp), delete r.lamp);
  return plan;
}
