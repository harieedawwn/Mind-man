// Moves of the Plinths: Topple (Pillar), Hurl (Bracket), Creep (Herm), temporary stone, and tick performance.
import assert from 'node:assert/strict';
import test from 'node:test';
import { scene } from '../scene.js';
import { blockedBy, hashState, IDLE, newRun, playback, PLACES, step } from '../../../src/rules.js';
import { reach } from '../../../src/core/combat.js';
import { sight } from '../../../src/core/senses.js';
import { clearRoom } from '../../../src/core/state.js';
import { addThing, isLying } from '../../../src/core/things.js';

const hurtBy = (s) => s.events.some((e) => e.k === 'hurt');

/** Place a guard at (8, 6) in empty room, wake him, wait for commit, then position hero relative to his aim. */
function aimInEmpty(s, who, awayX, awayY = 0) {
  s.room('empty').do('cheat', 'peace', 1).guard(who, 8, 6).hero(11, 6).run(1).do('cheat', 'peace', 0);
  s.until((o) => o.q.st === 'commit', 15);
  const c = Math.cos(s.q.ang);
  const sn = Math.sin(s.q.ang);
  s.hero(s.q.x + c * awayX - sn * awayY, s.q.y + sn * awayX + c * awayY);
  s.events = [];
  return s;
}

/* ---------- Topple (headsman.plinths — The Pillar) ---------- */
for (const [dx, dy, hit, label] of [
  [3.0, 0, true, 'inside lane'],
  [5.8, 0, false, 'past lane'],
  [2.5, 1.5, false, 'beside lane'],
  [-1.5, 0, false, 'behind pillar'],
])
  scene(`Topple: ${label} is ${hit ? 'struck' : 'safe'}`, (s) => {
    aimInEmpty(s, 'headsman.plinths', dx, dy).until((o) => o.q.st === 'rest', 3);
    assert.equal(hurtBy(s), hit);
    if (hit) assert.equal(s.g.cause, 'Pinned by the Pillar');
  });

scene('Topple: breaks a friend in its lane', (s) => {
  aimInEmpty(s, 'headsman.plinths', 3, 2.5);
  const pillar = s.q;
  s.guard('ram.watch', pillar.x + Math.cos(pillar.ang) * 2.6, pillar.y + Math.sin(pillar.ang) * 2.6);
  const friend = s.q;
  s.until(() => pillar.st === 'rest', 3);
  assert.ok(friend.wounds > 0, 'friend should be broken by Topple');
});

scene('Topple: lies as a wall for 60% of rest (blocks body, sight and reach) and never falls into a wall', (s) => {
  s.room('empty').do('cheat', 'peace', 1).guard('headsman.plinths', 5.5, 6).hero(8.5, 6).run(1).do('cheat', 'peace', 0);
  s.until((o) => o.q.st === 'commit', 15).hero(8.5, 10);
  const pillar = s.q;
  s.until(() => pillar.st === 'rest', 3);
  assert.ok(isLying(pillar), 'pillar should be lying at start of rest');
  const mx = pillar.x + Math.cos(pillar.ang) * (pillar.reach * 0.5);
  const my = pillar.y + Math.sin(pillar.ang) * (pillar.reach * 0.5);
  const nx = -Math.sin(pillar.ang);
  const ny = Math.cos(pillar.ang);
  assert.equal(blockedBy(s.g, mx, my, 0.3), 'bar');
  assert.equal(sight(s.g, mx + nx * 2, my + ny * 2, mx - nx * 2, my - ny * 2), false);
  assert.ok(reach(s.g, mx + nx * 3, my + ny * 3, Math.atan2(-ny, -nx), 8, 1.1) < 3.5);
  s.until(() => pillar.st === 'rest' && pillar.p >= 0.62, 4);
  assert.equal(isLying(pillar), false);
  assert.equal(blockedBy(s.g, mx, my, 0.3), null);
});

scene('Topple: a Ram charge ends at a lying Pillar and breaks him', (s) => {
  s.room('empty').do('cheat', 'god', 1).do('cheat', 'peace', 1).guard('headsman.plinths', 8, 6).hero(11, 6).run(1);
  const pillar = s.q;
  s.do('cheat', 'peace', 0).until(() => pillar.st === 'rest', 15);
  assert.ok(isLying(pillar), 'pillar should be lying');
  const mx = pillar.x + Math.cos(pillar.ang) * (pillar.reach * 0.55);
  const my = pillar.y + Math.sin(pillar.ang) * (pillar.reach * 0.55);
  const nx = -Math.sin(pillar.ang);
  const ny = Math.cos(pillar.ang);
  s.guard('ram.watch', mx + nx * 4, my + ny * 4);
  const ram = s.q;
  s.hero(mx - nx * 2, my - ny * 2);
  ram.st = 'fire';
  ram.time = 3;
  ram.p = 0.2;
  ram.mind.full = 4;
  ram.ang = Math.atan2(-ny, -nx);
  ram.near = 9;
  ram.grazed = false;
  s.until(() => ram.crash > 0, 3);
  assert.ok(pillar.wounds > 0, 'lying Pillar should be broken by the charging Ram');
  assert.ok(Math.hypot(ram.x - (mx - nx * 2), ram.y - (my - ny * 2)) > 1.5, 'charge should stop at the lying Pillar');
});

/* ---------- Hurl (lodestar.plinths — The Bracket) ---------- */
for (const [away, hit] of [
  [0.6, true],
  [2.4, false],
])
  scene(`Hurl: ${away} m from target is ${hit ? 'struck' : 'safe'}`, (s) => {
    s.room('empty').do('cheat', 'peace', 1).guard('lodestar.plinths', 6, 6).hero(11, 6).run(1).do('cheat', 'peace', 0);
    s.until((o) => o.q.st === 'commit', 15);
    s.hero(s.q.tx + away, s.q.ty);
    s.events = [];
    s.until((o) => o.q.st === 'rest', 3);
    assert.equal(hurtBy(s), hit);
  });

scene('Hurl: breaks a friend and leaves a slab post (9 s, max 2 per Bracket, hashed and cleared)', (s) => {
  s.room('empty').do('cheat', 'peace', 1).guard('lodestar.plinths', 6, 6).hero(11, 6).run(1).do('cheat', 'peace', 0);
  const bracket = s.q;
  s.until(() => bracket.st === 'commit', 15);
  const [tx, ty] = [bracket.tx, bracket.ty];
  s.hero(tx, ty + 3.5);
  s.guard('headsman.watch', tx, ty);
  const friend = s.q;
  const hBefore = hashState(s.g);
  s.until(() => bracket.st === 'rest', 3);
  assert.ok(friend.wounds > 0, 'friend at landing circle should be broken');
  const slabs = s.g.things.filter((o) => o.k === 'slab' && o.post);
  assert.equal(slabs.length, 1);
  assert.notEqual(hashState(s.g), hBefore);
  assert.equal(blockedBy(s.g, slabs[0].x, slabs[0].y, 0.3), 'bar');
  assert.equal(sight(s.g, slabs[0].x - 2, slabs[0].y, slabs[0].x + 2, slabs[0].y), false);
  // Add two more slabs from same owner -> cap stays at 2
  for (const x of [14, 16]) {
    addThing(s.g, {
      k: 'slab',
      x,
      y: 6,
      sx: 6,
      sy: 6,
      tx: x,
      ty: 6,
      arc: 3,
      t: 0.02,
      dur: 0.5,
      blast: 1.5,
      postR: 0.65,
      postLife: 9,
      maxSlabs: 2,
      owner: bracket.id,
    });
    s.run(0.1);
  }
  assert.equal(s.g.things.filter((o) => o.k === 'slab' && o.post && o.owner === bracket.id).length, 2);
  clearRoom(s.g);
  assert.equal(s.g.things.length, 0);
});

scene('Hurl: a landed slab saves the hero from a Headsman lane and shatters at one blow', (s) => {
  s.room('empty').do('cheat', 'peace', 1).guard('headsman.watch', 6, 8).hero(14, 8).run(1);
  const headsman = s.q;
  addThing(s.g, { k: 'slab', x: 10, y: 8, z: 0.17, r: 0.65, t: 9, full: 9, post: true, owner: 99 });
  s.do('cheat', 'peace', 0).until(() => headsman.st === 'commit', 15);
  s.events = [];
  s.until(() => headsman.st === 'rest', 3);
  assert.equal(hurtBy(s), false, 'slab should block the lane and save the hero');
  assert.equal(s.g.things.filter((o) => o.k === 'slab' && o.post).length, 0, 'slab should shatter at one blow');
});

/* ---------- Creep (shade.plinths — The Herm) ---------- */
scene('Creep: freezes as invulnerable stone when looked at, rushes unseen from across the room with a grind', (s) => {
  s.room('empty').do('cheat', 'peace', 1).guard('shade.plinths', 6, 8).hero(14, 8);
  const herm = s.q;
  s.walk(-1, 0).run(0.3).walk(0, 0); // hero faces left, straight at Herm
  const [x0, y0] = [herm.x, herm.y];
  s.run(2);
  assert.ok(Math.hypot(herm.x - x0, herm.y - y0) < 0.05, 'Herm must not move while looked at');
  // A friend's blow cannot hurt the Herm while he is stone
  s.guard('headsman.watch', 6, 4);
  const friend = s.q;
  s.do('cheat', 'peace', 0);
  s.hero(14, 8); // keep looking at Herm (ang ~ PI)
  s.g.p.ang = Math.PI;
  friend.ang = Math.PI / 2;
  friend.st = 'commit';
  friend.time = 0.05;
  friend.mind.full = 0.6;
  friend.reach = 8;
  s.until(() => friend.st === 'rest', 2);
  assert.equal(herm.wounds, 0, 'Herm as stone cannot be hurt');
  // Now hero looks away (east) from across the room -> Herm wakes/grinds and rushes at ~4.6 m/s
  s.do('remove', friend.id).do('cheat', 'peace', 1);
  s.events = [];
  s.hero(20, 8).walk(1, 0).run(0.3).walk(0, 0).run(2.5);
  assert.ok(
    s.events.some((e) => e.k === 'wake' && e.stir),
    'Herm should grind on start',
  );
  assert.ok(herm.x - x0 > 3, `Herm should rush across the room when unseen, moved ${(herm.x - x0).toFixed(2)} m`);
});

for (const [dx, dy, hit, label] of [
  [1.4, 0, true, 'front of fan'],
  [0.7, 1.1, true, 'inside 150-deg fan edge'],
  [2.9, 0, false, 'beyond fan radius'],
  [-1.2, 0, false, 'behind Herm'],
])
  scene(`Creep: ${label} is ${hit ? 'struck' : 'safe'}`, (s) => {
    s.room('empty').do('cheat', 'peace', 1).guard('shade.plinths', 8, 8).hero(9.4, 8).walk(1, 0).run(0.3).walk(0, 0).run(1);
    const herm = s.q;
    s.do('cheat', 'peace', 0).until(() => herm.st === 'commit', 12);
    const c = Math.cos(herm.ang);
    const sn = Math.sin(herm.ang);
    s.hero(herm.x + c * dx - sn * dy, herm.y + sn * dx + c * dy);
    s.events = [];
    s.until(() => herm.st === 'rest', 3);
    assert.equal(hurtBy(s), hit);
  });

scene('Creep: breaks a friend in its fan, and a friend breaks the Herm while he strikes', (s) => {
  s.room('empty')
    .do('cheat', 'god', 1)
    .do('cheat', 'peace', 1)
    .guard('shade.plinths', 8, 8)
    .hero(9.5, 8)
    .walk(1, 0)
    .run(0.3)
    .walk(0, 0)
    .run(1);
  const herm = s.q;
  s.do('cheat', 'peace', 0).until(() => herm.st === 'commit', 12);
  s.guard('ram.watch', herm.x + Math.cos(herm.ang) * 1.3, herm.y + Math.sin(herm.ang) * 1.3);
  const friend = s.q;
  s.until(() => herm.st === 'rest', 3);
  assert.ok(friend.wounds > 0, 'Herm fan should break a friend');
  // While Herm is in rest (after TUNE.gap), even if hero looks at him, a friend's blow breaks him
  s.run(0.7).hero(14, 8);
  s.g.p.ang = Math.PI;
  s.guard('headsman.watch', herm.x, herm.y - 3);
  const ally = s.q;
  ally.ang = Math.PI / 2;
  ally.st = 'commit';
  ally.time = 0.05;
  ally.mind.full = 0.6;
  ally.reach = 6;
  s.until(() => ally.st === 'rest', 2);
  assert.ok(herm.wounds > 0, 'friend blow should break Herm during strike/rest');
});

/* ---------- Performance & Determinism ---------- */
test('Performance: 8 guards and 40 things run under 0.5 ms per tick, and replay is bit-exact', () => {
  const g = newRun({ place: PLACES.bench, seed: 3 });
  step(g, {
    ...IDLE,
    acts: [
      ['jump', 0],
      ['cheat', 'god', 1],
    ],
  });
  const types = ['headsman.plinths', 'ram.plinths', 'lodestar.plinths', 'shade.plinths'];
  for (let i = 0; i < 8; i++)
    step(g, {
      ...IDLE,
      acts: [['spawn', types[i % 4], Math.round((6 + (i % 4) * 3.5) * 100), Math.round((5 + Math.floor(i / 4) * 5) * 100)]],
    });
  for (let i = 0; i < 40; i++)
    addThing(g, {
      k: i < 4 ? 'slab' : 'coin',
      x: 5 + (i % 10),
      y: 12 + Math.floor(i / 10) * 0.5,
      z: 0.2,
      r: i < 4 ? 0.65 : 0.2,
      t: 30,
      full: 30,
      post: i < 4,
      vx: i >= 4 ? 0.2 : 0,
      vy: 0,
    });
  const ms = [];
  for (let n = 0; n < 60 * 30; n++) {
    const t = performance.now();
    step(g, IDLE);
    ms.push(performance.now() - t);
    g.ev.length = 0;
  }
  const mean = ms.slice(300).reduce((a, b) => a + b, 0) / (ms.length - 300);
  assert.ok(mean < 0.5, `tick took ${mean.toFixed(3)} ms (limit 0.5 ms)`);
  // Replay exactness with Creep stillness
  const recRun = () => {
    const g2 = newRun({ place: PLACES.bench, seed: 7 });
    step(g2, {
      ...IDLE,
      acts: [
        ['jump', 0],
        ['spawn', 'shade.plinths', 700, 800],
      ],
    });
    for (let i = 0; i < 240; i++) step(g2, IDLE);
    return hashState(g2);
  };
  assert.equal(recRun(), recRun());
});
