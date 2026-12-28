// Threat: what each step changes, the three kinds of chest, and the way that shuts at the end.
import assert from 'node:assert/strict';
import { scene } from './scene.js';
import { makeLevel } from '../../src/core/level.js';
import { PLACES } from '../../src/rules.js';
import { TUNE } from '../../src/content/tuning.js';
import { spill } from '../../src/core/chests.js';
const count = (s, k) => s.events.filter((e) => e.k === k).length;
const carry = (s, ...worth) => s.carry(...worth);
/** Nobody comes: the Warden is behind him. */
const settle = (s) => {
  s.g.hunt.stage = 'over';
  return s;
};
const vault = (s, seed = 5) => {
  s.setup.seed = seed;
  return s.place('vault').do('cheat', 'god', 1).tick();
};

scene('Threat follows what he carries, step by step, and never falls again', (s) => {
  s.room('empty').expect((o) => o.g.threat === 0);
  for (const [i, v] of TUNE.threat.slice(0, 3).entries()) {
    carry(s, v - 1).tick();
    s.expect((o) => o.g.threat === i);
    carry(s, v).tick();
    s.expect((o) => o.g.threat === i + 1);
  }
  carry(s, 0).tick();
  s.expect((o) => o.g.threat === 3 && count(o, 'threat') === 3);
});
scene('However much he carries, the fourth step waits for the Warden', (s) => {
  carry(s.room('empty'), 3000).run(0.5);
  s.expect((o) => o.g.threat === 3);
  settle(s).tick();
  s.expect((o) => o.g.threat === 5);
});
const secondsToBeSure = (s, worth) => {
  carry(s.room('empty').do('cheat', 'peace', 1), worth)
    .tick()
    .hero(13, 15.5)
    .guard('headsman', 13, 5);
  const from = s.g.t;
  s.until((o) => o.q.mind?.mood === 'hunting', 8);
  return s.g.t - from;
};
scene('Step 1 and 2: he is sure sooner, and searches longer', (s) => {
  const light = secondsToBeSure(s, 0);
  s.begin();
  const heavy = secondsToBeSure(s, 400);
  assert.ok(heavy < light - 0.05, `${heavy} against ${light}`);
});
scene('Step 1: a full bag rattles, so steps behind his back are heard from further off', (s) => {
  const heard = (worth) => {
    s.begin();
    carry(s.room('empty').do('cheat', 'peace', 1), worth)
      .tick()
      .guard('headsman', 13, 11)
      .hero(6, 15.5);
    s.q.ang = -1.57;
    s.q.mind.look = -1.57;
    s.events = [];
    s.walk(1, 0).run(1.1).walk(0, 0).run(0.5);
    return s.events.some((e) => e.k === 'notice' || e.k === 'spot');
  };
  assert.deepEqual([heard(0), heard(400)], [false, true]);
});
scene('Step 2: whoever finds him sends the nearest guard next door to look', (s) => {
  const asked = (worth) => {
    vault(s).do('cheat', 'peace', 1).tick();
    const { rooms } = s.g.level;
    const here = rooms.findIndex((r) => r.depth && !r.strong && r.next.some((i) => rooms[i].depth && !rooms[i].strong));
    carry(s, worth).tick();
    const [x, y] = rooms[here].entry;
    s.hero(x, y).run(4);
    const beside = s.g.guards.filter((q) => rooms[here].next.includes(q.room) || rooms[here].next.includes(q.home));
    return s.events.some((e) => e.k === 'notice' && beside.some((q) => q.id === e.id));
  };
  assert.deepEqual([asked(0), asked(300)], [false, true]);
});
scene('Step 4: a pair comes out of another room; one strikes at a time, and the other is ready when he has struck', (s) => {
  settle(carry(vault(s), 700)).tick();
  const room = s.g.level.rooms.findIndex((r) => r.depth === 1 && !r.strong);
  const [x, y] = s.g.level.rooms[room].entry;
  s.hero(x, y).run(12);
  const pair = s.g.guards.filter((q) => q.outsider);
  s.expect((o) => o.g.threat === 4 && pair.length === 2 && pair[0].mate === pair[1].id);
  s.expect((o) => o.events.every((e) => e.k !== 'warden'));
  for (let i = 0; i < 60 * 40; i++) {
    s.tick();
    const busy = pair.filter((q) => ['lock', 'commit', 'fire'].includes(q.st));
    s.expect(() => busy.length < 2);
  }
});
scene('Step 5: one corridor shuts for good, every room can still be reached, and nobody is ever locked into it', (s) => {
  for (const seed of [2, 3, 5, 8, 11]) {
    settle(carry(vault(s, seed), 2000)).tick();
    const { level } = s.g;
    const deep = level.rooms.findIndex(
      (r) => r.depth === Math.max(...level.rooms.filter((o) => !o.strong).map((o) => o.depth)) && !r.strong,
    );
    s.hero(...level.rooms[deep].entry).run(1);
    const link = s.g.shutWay;
    s.expect(() => link >= 0).saw('barred');
    const seen = new Set([deep]);
    for (const i of seen)
      for (const d of level.doors)
        if (d.room === i && d.link !== link) for (const o of level.doors) if (o.link === d.link) seen.add(o.room);
    s.expect(() => seen.size === level.rooms.length);
    const [a, b] = s.g.doors.filter((d) => d.link === link);
    const out = (d, m) => [d.x + Math.sign(d.x - d.inside[0]) * m, d.y + Math.sign(d.y - d.inside[1]) * m];
    s.hero(...a.inside).run(1);
    s.expect(() => a.lift === 0 && !a.open); // from the room: shut
    s.hero(...out(a, 1.2)).run(1);
    s.expect(() => a.lift === 1 && b.lift === 0); // from inside: it lets him out
    s.hero(...a.inside).hero(a.inside[0] - Math.sign(a.x - a.inside[0]) * 2, a.inside[1] - Math.sign(a.y - a.inside[1]) * 2);
    s.run(1).expect(() => a.lift === 0);
  }
});
scene('Step 5: a room he enters knows him already', (s) => {
  settle(carry(vault(s), 2000)).tick();
  const room = s.g.level.rooms.findIndex((r) => r.depth === 1 && !r.strong);
  s.hero(...s.g.level.rooms[room].entry).run(1);
  s.expect((o) =>
    o.g.guards.filter((q) => q.room === room && !q.outsider).every((q) => ['hunting', 'furious', 'shaken'].includes(q.mind.mood)),
  );
});

/* ---------- chests ---------- */
scene('Kinds of chest: crates in common rooms, a strongbox deeper in, reliquaries only in strongrooms', () => {
  const seen = { common: new Set(), strong: new Set() };
  for (let seed = 1; seed < 60; seed++)
    for (const r of makeLevel(PLACES.vault, seed).rooms) {
      for (const [, , v, kind] of [...r.loot, ...r.big]) {
        assert.ok(v > 0);
        seen[r.strong ? 'strong' : 'common'].add(kind);
      }
      assert.equal(r.big.length > 0, r.strong);
    }
  assert.deepEqual(
    [[...seen.common].sort(), [...seen.strong].sort()],
    [
      ['crate', 'strongbox'],
      ['reliquary', 'strongbox'],
    ],
  );
});
const strongbox = (s) => {
  s.room('empty').hero(13, 12);
  s.g.loot.push({ x: 13, y: 9, v: 100, r: 0.4, prize: false, kind: 'strongbox', seed: 7 });
  return s;
};
scene('A crate is taken in passing, a strongbox only by standing still beside it', (s) => {
  strongbox(s)
    .walk(0, -1)
    .run(1.6)
    .walk(0, 0)
    .expect((o) => o.g.value === 0 && o.g.p.y < 8);
  s.hero(13, 9.5).run(0.4);
  s.saw('lift').expect((o) => o.g.value === 0 && o.g.lift.t > 0.1);
  s.walk(1, 0)
    .run(0.5)
    .walk(0, 0)
    .expect((o) => o.g.value === 0 && !o.g.lift);
  s.hero(13, 9.5).run(1);
  s.expect((o) => o.g.value === 100 && o.g.carried.length === 1);
  assert.deepEqual(s.g.carried[0], { kind: 'strongbox', v: 100, seed: 7 });
});
scene('A chest knocked off his back is the best one, lies in reach, and can be taken again at once', (s) => {
  carry(s.room('two-columns'), 50, 300, 80).hero(30, 6);
  spill(s.g, 3.14);
  const [c] = s.g.loot.filter((o) => o.loose);
  s.expect((o) => o.g.value === 130 && o.g.carried.length === 2 && c.v === 300);
  s.run(0.8).hero(c.x, c.y).tick();
  s.expect((o) => o.g.value === 430 && o.g.carried.length === 3 && !o.g.loot.includes(c));
});
