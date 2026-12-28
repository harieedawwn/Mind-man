// The three families: who stands where, and the one trait each of them has.
import assert from 'node:assert/strict';
import test from 'node:test';
import { newRun, step, hashState, IDLE, PLACES } from '../../src/rules.js';
import { atRest, STIR } from '../../src/core/families.js';
import { scene } from './scene.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Building 3 with one guard of the given job in its strongroom, whose doors stay open. */
function vault(s, type) {
  s.setup.seed = 3;
  s.place('vault').do('cheat', 'god', 1).do('jump', 1).tick();
  for (const q of s.g.guards.filter((o) => o.room === 1)) s.do('remove', q.id);
  s.g.strong[1] = 'clear';
  const r = s.g.level.rooms[1];
  return s.guard(`${type}.locks`, r.x + r.w / 2, r.y + r.h / 2 + 3);
}

test('no strongroom and no common room mixes families, whatever the seed, the heat and the change of patrol', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const g = newRun({ place: PLACES.vault, seed, heat: seed % 5, conditions: seed % 3 ? [] : ['patrol'] });
    const check = () => {
      g.level.rooms.forEach((r, room) => {
        const own = new Set(g.guards.filter((q) => !q.outsider && (q.home ?? q.room) === room).map((q) => q.family));
        assert.ok(own.size <= 1, `seed ${seed} room ${room}: ${[...own]}`);
        for (const f of own) assert.ok(r.strong ? f === 'locks' : f === 'plinths' || f === 'watch');
      });
      assert.ok([g.hunt.warden, ...g.hunt.pairs.flatMap((o) => o.who)].every((q) => q.family === 'stayed'));
    };
    check();
    if (seed % 3) continue;
    for (let i = 0; i < 60 * 80; i++) step(g, IDLE);
    check();
  }
});
for (const type of ['headsman', 'ram', 'lodestar', 'shade'])
  scene(`Plinths: a ${type} at rest does not move, and stone grinds before he does`, (s) => {
    s.room('empty').hero(21, 15).do('cheat', 'peace', 1).guard(`${type}.plinths`, 6, 5).run(0.2);
    const at = { x: s.q.x, y: s.q.y, ang: s.q.ang };
    s.hero(s.q.x, s.q.y - 1.3); // one step away, behind his back
    for (let i = 0; i < 600 && !s.events.some((e) => e.k === 'wake' && e.stir); i++) {
      assert.ok(atRest(s.q) && far(s.q, at) < 0.01 && Math.abs(s.q.ang - at.ang) < 1e-9, 'he moved without a sound');
      s.tick();
    }
    const ground = s.events.find((e) => e.k === 'wake' && e.stir);
    s.until((o) => o.q.mind.mood !== 'calm', 3);
    assert.ok(s.g.t - ground.t > STIR, `${(s.g.t - ground.t).toFixed(2)} s after the sound`);
  });
for (const type of ['headsman', 'ram'])
  scene(`Locks: a ${type} hunts him to the door and no step further, and goes home when he was put outside`, (s) => {
    const { q } = vault(s, type);
    const { level } = s.g;
    const door = level.doors.find((d) => d.room === 1);
    const [ix, iy] = door.inside;
    s.hero(ix, iy).until((o) => o.q.mind.sees, 20);
    const out = [door.x + (door.x - ix) * 1.6, door.y + (door.y - iy) * 1.6];
    s.hero(...out);
    for (let i = 0; i < 60 * 12; i++) {
      s.tick();
      assert.equal(level.roomAt(q.x, q.y), 1, `he left his room at ${q.x.toFixed(1)}, ${q.y.toFixed(1)}`);
    }
    s.do('cheat', 'peace', 1).tick();
    s.takeGuard(...out)
      .hero(...level.rooms[0].entry)
      .until((o) => level.roomAt(o.q.x, o.q.y) === 1, 25);
  });
scene('Thieves who stayed: one who is taken out drops the chest he carried, once', (s) => {
  s.setup.seed = 3;
  s.place('vault').do('cheat', 'god', 1).do('jump', 3).tick();
  const { g } = s;
  const thief = g.hunt.pairs[0].who[0];
  g.hunt.stage = 'over';
  g.threat = 4;
  g.hunt.next = 0;
  s.until(() => g.guards.includes(thief), 30);
  assert.equal(thief.family, 'stayed');
  const before = g.loot.length;
  Object.assign(thief, { felled: { x: thief.x, y: thief.y, ang: thief.ang }, st: 'sleep', wounds: 2 });
  s.run(3).saw('spill');
  assert.equal(g.loot.length, before + 1);
  assert.equal(g.loot.at(-1).v, 75);
});
test('two runs of a building with all three families are the same to the last bit', () => {
  const run = () => {
    const g = newRun({ place: PLACES.vault, seed: 5, heat: 2 });
    for (let i = 0; i < 60 * 20; i++) step(g, i ? IDLE : { ...IDLE, acts: [['cheat', 'god', 1], ['worth', 700], ['jump', 3]] }); // prettier-ignore
    return hashState(g);
  };
  assert.equal(run(), run());
});
