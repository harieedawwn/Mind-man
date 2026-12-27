// Buildings made from seeds: whatever the seed, the job can be played and left.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GUARDS, PLACES, newRun, hashState } from '../../src/rules.js';
import { clearOf, makeLevel } from '../../src/core/level.js';
import { readRoom } from '../../src/core/template.js';
const SEEDS = 2000;
const N = 2; // cells per metre for walking
const vault = PLACES.vault;

/** Every half metre the body can walk to from the start; closed doors count as open, stones stand. */
function walkable(level, r) {
  const w = level.w * N;
  const seals = level.rooms.flatMap((o) => o.seals);
  const free = (k) => {
    const x = ((k % w) + 0.5) / N;
    const y = (Math.floor(k / w) + 0.5) / N;
    return level.isFloor(x, y) && clearOf(level, x, y, r) && seals.every(([a, b]) => Math.hypot(a - x, b - y) > 0.6 + r);
  };
  const seen = new Uint8Array(w * level.h * N);
  const at = (x, y) => Math.floor(y * N) * w + Math.floor(x * N);
  const queue = [at(...level.start)];
  seen[queue[0]] = 1;
  for (let n = 0; n < queue.length; n++) {
    for (const by of [1, -1, w, -w]) {
      const to = queue[n] + by;
      if (seen[to] || !free(to)) continue;
      seen[to] = 1;
      queue.push(to);
    }
  }
  /** Can he come this close to a point? */
  return (x, y, near = 0.75) => {
    const m = Math.ceil(near * N);
    for (let j = -m; j <= m; j++)
      for (let i = -m; i <= m; i++) if (Math.hypot(i, j) / N <= near && seen[at(x + i / N, y + j / N)]) return true;
    return false;
  };
}
/** Directions from which a blow can come: a clear lane of five metres that ends in the stone. */
function lanes(level, [x, y]) {
  let n = 0;
  for (let k = 0; k < 24; k++) {
    const [c, s] = [Math.cos((k / 24) * 6.2832), Math.sin((k / 24) * 6.2832)];
    let clear = true;
    for (let d = 0.8; d < 5 && clear; d += 0.4) clear = clearOf(level, x + c * d, y + s * d, 0.3);
    if (clear) n++;
  }
  return n;
}
function faults(level) {
  const { rooms, doors, exit } = level;
  const out = [];
  const say = (ok, what) => ok || out.push(what);
  const hero = walkable(level, 0.42);
  const strong = rooms.filter((r) => r.strong);
  const joined = doors.length / 2;
  say(rooms.length >= 7 && rooms.length <= 11, `${rooms.length} rooms`);
  say(joined === rooms.length, `${joined} corridors for ${rooms.length} rooms is not one loop`);
  say(rooms.filter((r) => r.next.length === 1).length <= 2, 'more than two dead ends');
  say(strong.length === 1 || strong.length === 2, `${strong.length} strongrooms`);
  say(hero(exit.x + exit.w / 2, exit.y + exit.h / 2), 'no way out');
  for (const d of doors) say(hero(d.x, d.y), `door at ${d.x}, ${d.y} cannot be reached`);
  for (const r of rooms) {
    say(hero(...r.entry), `${r.id}: no way in`);
    for (const [x, y] of [...r.loot, ...r.big]) say(hero(x, y), `${r.id}: chest out of reach`);
    for (const s of r.seals) say(hero(...s, 1.6) && lanes(level, s) >= 3, `${r.id}: seal out of reach, ${lanes(level, s)} lanes`);
    say(
      !r.strong || (r.seals.length && r.big.length && r.next.length === 1),
      `${r.id}: a strongroom needs seals, a big chest and one door`,
    );
    for (const [x, y] of r.big) {
      const near = Math.min(...doors.map((d) => Math.hypot(d.x - x, d.y - y)));
      say(near >= 5, `${r.id}: the big chest is ${near.toFixed(1)} m from a door`);
    }
    say(!r.strong || r.guards.some(([type]) => GUARDS[type].spaced), `${r.id}: nobody can break the seals`);
    say(r.depth === 0 || r.guards.length > 0, `${r.id}: nobody here`);
    const spots = new Set(r.guards.map(([, x, y]) => `${x},${y}`));
    say(spots.size === r.guards.length, `${r.id}: two guards on one spot`);
    for (const [type, x, y] of r.guards) {
      say(clearOf(level, x, y, GUARDS[type].r), `${r.id}: ${type} inside a wall`);
      say(
        doors.every((d) => Math.hypot(d.x - x, d.y - y) > 3.5),
        `${r.id}: ${type} on a door`,
      );
    }
  }
  return out;
}

test(`${SEEDS} seeds: connected, seals and chests in reach, nobody on a door, a way out`, () => {
  const bad = [];
  const seen = { templates: new Set(), conditions: new Set(), rooms: new Set() };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const level = makeLevel(vault, seed);
    level.rooms.forEach((r) => seen.templates.add(r.id));
    seen.conditions.add(level.conditions.join('+'));
    seen.rooms.add(level.rooms.length);
    for (const what of faults(level)) bad.push(`seed ${seed}: ${what}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} faults`);
  assert.equal(seen.templates.size, vault.templates.length, 'every room file is used');
  assert.equal(seen.conditions.size, 4, 'no condition, each, both');
  assert.equal(seen.rooms.size, 5, '7 to 11 rooms');
});
test('the same seed gives the same building, another seed another one', () => {
  const plan = (seed) => JSON.stringify(newRun({ place: vault, seed }).level.rooms);
  const one = plan(77);
  for (let s = 100; s < 110; s++) makeLevel(vault, s); // pushes it out of memory
  assert.equal(plan(77), one);
  assert.notEqual(plan(78), one);
  assert.equal(hashState(newRun({ place: vault, seed: 5 })), hashState(newRun({ place: vault, seed: 5 })));
});
test('a place can list jobs made by hand', () => {
  assert.equal(makeLevel(vault, 0).id, 'vault-first');
});
test('room files: fourteen or more, five families, drawings that add up', () => {
  const rooms = vault.templates;
  assert.ok(rooms.length >= 14);
  assert.deepEqual([...new Set(rooms.map((r) => r.family))].sort(), ['bridge', 'columns', 'open', 'ring', 'split']);
  for (const r of rooms) {
    assert.ok(
      r.grid.every((row) => row.length === r.grid[0].length && /^[#+=.~o*GS$B]+$/.test(row)),
      r.id,
    );
    const d = readRoom(r);
    for (const side in d.doors)
      if (d.doors[side] !== undefined) assert.equal(d.doors[side] % 1, 0.5, `${r.id} ${side}: a door is three signs wide`);
    assert.ok(d.w * d.h < 270, `${r.id} is too large`);
  }
});
