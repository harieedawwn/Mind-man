// What guards notice, believe, feel and want (docs/spec/guards.md). One rule per scene.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scene } from './scene.js';
import { hashState, newRun, step, GUARDS, IDLE, PLACES } from '../../src/rules.js';
import { breakGuard } from '../../src/core/combat.js';
import { placeSafe } from '../../src/core/move.js';
import { sight } from '../../src/core/senses.js';
import { exitsOf, toward } from '../../src/guards/nav.js';
const far = (a, x, y) => Math.hypot(a.x - x, a.y - y);
const sure = (s) => ['hunting', 'furious', 'shaken'].includes(s.q.mind.mood);
const events = (s, k, id) => s.events.filter((e) => e.k === k && (id === undefined || e.id === id));
const peace = (s) => s.tick().do('cheat', 'peace', 1).tick();
/** Every tick for some seconds, a thing that must hold. */
const always = (s, seconds, what) => {
  for (let n = 0; n < seconds * 60; n++) s.tick().expect(what);
  return s;
};

scene('Hears a chest behind a wall and goes to look there, not to the hero', (s) => {
  peace(s).room('one-seal').guard('headsman', 69, 15).room('chest'); // jumping there opens the door between
  s.hero(76.5, 15.5).tool('swap', 85, 6).run(1).hero(76.5, 15.5).hero(93, 5);
  s.saw('loot')
    .until(() => s.q.mind.mood === 'curious')
    .saw('notice', 'headsman')
    .until(() => far(s.q, 76.5, 15.5) < 2, 25)
    .didNotSee('spot');
});
scene('Loses the hero behind a column and goes to where he believed him, not to him', (s) => {
  peace(s)
    .room('two-columns')
    .hero(44, 14)
    .guard('headsman', 41, 5)
    .until(() => sure(s))
    .run(1);
  s.hero(32, 10.6).run(6);
  s.expect((x) => far(x.q, 44, 14) < 3.5)
    .expect((x) => far(x.q, x.g.p.x, x.g.p.y) > 10)
    .until(() => s.q.mind.mood === 'curious', 15)
    .saw('lose', 'headsman')
    .hero(85, 14)
    .until(() => s.q.mind.goal === 'search' && far(s.q, 44, 14) > 2, 10);
});
scene('Gives up after a while and walks back to his post', (s) => {
  peace(s)
    .room('empty')
    .hero(13, 14)
    .guard('ram', 13, 6)
    .until(() => sure(s));
  s.hero(85, 14)
    .until(() => s.q.mind.mood === 'calm', 30)
    .until(() => far(s.q, 13, 6) < 4.2, 20);
});
scene('A calm guard does not notice who creeps behind his back', (s) => {
  peace(s).room('empty').guard('headsman', 13, 13).hero(13, 15.9).run(0.3);
  s.walk(-0.35, 0).run(2).didNotSee('notice');
});
scene('One who has seen him calls the other, who looks at his friend a moment later', (s) => {
  peace(s).room('empty').hero(20, 14).guard('headsman', 13, 6).guard('lodestar', 6, 14).run(4);
  s.saw('signal').expect((x) => x.g.guards.filter((q) => q.mind?.mood === 'hunting').length === 2);
});
scene('The second guard takes the other door', (s) => {
  peace(s).room('two-columns').hero(44, 12).guard('headsman', 40, 5).guard('ram', 36, 6).run(8.5);
  const hunters = s.g.guards.filter((q) => q.mind.role);
  const cut = hunters.find((q) => q.mind.role === 'cut');
  const press = hunters.find((q) => q.mind.role === 'press');
  assert.ok(cut && press && cut !== press, 'one presses, one cuts off');
  const e = exitsOf(s.g.level, s.g.room).find((o) => far(cut, o.x, o.y) < 2);
  assert.ok(e, `the ${cut.type} stands in a way out: ${cut.x}, ${cut.y}`);
  assert.ok(far(press, e.x, e.y) > 4, 'and not in the one his friend covers');
});
scene('Eight guards never share a part, and blows stay apart', (s) => {
  s.room('empty').hero(13, 14).do('cheat', 'god', 1);
  for (let i = 0; i < 8; i++) s.guard(['headsman', 'ram', 'lodestar', 'shade'][i % 4], 6 + (i % 4) * 4, 5 + (i > 3 ? 3 : 0));
  always(s, 25, (x) => {
    const roles = x.g.guards.map((q) => q.mind?.role).filter(Boolean);
    return new Set(roles).size === roles.length;
  }).saw('strike');
});
scene('Two guards never react in the same frame, and never at once', (s) => {
  peace(s).room('empty').hero(13, 14);
  for (const x of [6, 10, 14, 18]) s.do('spawn', 'headsman', x * 100, 500);
  s.run(3);
  const times = s.events.filter((e) => e.k === 'spot').map((e) => e.t);
  assert.equal(times.length, 4);
  assert.equal(new Set(times.map((t) => t.toFixed(3))).size, 4);
});
scene('A tricked ram is furious for six seconds and charges again, blind', (s) => {
  s.room('empty')
    .hero(13, 14)
    .guard('ram', 13, 5)
    .until((x) => x.q.st === 'commit')
    .tool('barrier', 13, 5);
  s.until((x) => x.q.mind.mood === 'furious').saw('crash');
  const { x, y } = s.g.p;
  s.until(() => s.q.st === 'lock', 4)
    .walk(-1, 0)
    .until(() => s.q.st === 'fire', 3)
    .walk(0, 0);
  assert.ok(Math.abs(Math.atan2(y - s.q.y, x - s.q.x) - s.q.ang) < 0.12, 'aims at where the hero was when he got up');
  s.until(() => s.q.mind.mood === 'hunting', 12);
});
scene('A tricked headsman drops the pause between two blows, once', (s) => {
  s.room('empty')
    .do('cheat', 'god', 1)
    .hero(13, 11)
    .guard('headsman', 13, 5)
    .until((x) => x.q.st === 'commit')
    .tool('barrier', 13, 5);
  s.until((x) => x.q.mind.mood === 'furious', 3).run(9);
  const t = events(s, 'windup').map((e) => e.t);
  const strikes = events(s, 'strike').map((e) => e.t);
  assert.ok(t[1] - strikes[0] < 1.5, 'the second blow follows at once');
  assert.ok(t[2] - strikes[1] > 2, 'the third takes its time');
});
scene('A lodestar who is hit runs away behind his ring', (s) => {
  s.room('empty')
    .do('cheat', 'god', 1)
    .hero(13, 9)
    .guard('lodestar', 13, 6)
    .until(() => sure(s))
    .run(0.2);
  breakGuard(s.g, s.q, 0);
  const { x, y } = s.g.p;
  s.expect(() => s.q.mind.mood === 'shaken').until(() => s.q.st === 'fire', 8);
  s.until(() => far(s.q, x, y) > 6.5, 12);
});
scene('A shade that is watched too long comes up behind him', (s) => {
  peace(s).room('empty').guard('shade', 13, 8).hero(13, 13).walk(0, -0.2).run(0.2).walk(0, 0);
  s.until(() => s.q.mind.gone > 0, 8).until(() => s.q.mind.gone <= 0, 3);
  s.expect((x) => x.q.y > x.g.p.y);
});
scene('Follows into the next room, and goes home when it is far enough', (s) => {
  peace(s)
    .room('empty')
    .hero(20, 10)
    .guard('headsman', 12, 8)
    .until(() => sure(s));
  s.walk(1, 0).run(3.5).walk(0, 0);
  s.until((x) => x.q.room === 1, 15)
    .until(() => s.q.mind.homeward, 40)
    .until((x) => x.q.room === 0, 30);
});
scene('The aim is fixed for the same time in every mood', (s) => {
  s.room('empty').hero(13, 13).do('cheat', 'god', 1).guard('ram', 9, 5).guard('headsman', 13, 5).guard('shade', 17, 5).run(60);
  for (const q of s.g.guards) {
    const [from, to] = [events(s, 'commit', q.id), events(s, 'strike', q.id)];
    assert.ok(to.length > 2, `${q.type} struck ${to.length} times`);
    for (const e of to) {
      const c = from.filter((o) => o.t < e.t).at(-1);
      assert.ok(Math.abs(e.t - c.t - GUARDS[q.type].tune.commit) < 0.03, `${q.type}: ${(e.t - c.t).toFixed(3)}`);
    }
  }
});
scene('No attack starts outside the picture', (s) => {
  s.room('two-columns').hero(30, 14).guard('ram', 43, 9).guard('headsman', 42, 13).do('cheat', 'god', 1);
  for (let n = 0; n < 60 * 20; n++) {
    s.tick();
    for (const q of s.g.guards)
      if (q.st === 'lock' && q.p === 0) assert.ok(Math.abs(q.x - s.g.p.x) <= 11 && Math.abs(q.y - s.g.p.y) <= 7.5, `${q.type} from afar`);
  }
  s.saw('strike');
});
scene('With attacks switched off nobody strikes, but they still hunt', (s) =>
  peace(s)
    .room('empty')
    .hero(13, 13)
    .guard('ram', 9, 5)
    .guard('shade', 17, 5)
    .run(20)
    .didNotSee('windup')
    .expect((x) => x.g.guards.every((q) => q.mind.mood === 'hunting')),
);
test('three borrowed blows: staggered, armour broken, out for the job; the last one down frees the seals', () => {
  const g = newRun({ place: PLACES.bench });
  const tick = (...acts) => step(g, { ...IDLE, acts });
  const run = (n) => Array.from({ length: n }, () => tick());
  tick(['jump', 2]);
  tick(['spawn', 'headsman', 6100, 1000]);
  tick(['cheat', 'god', 1]);
  const [q] = g.guards;
  breakGuard(g, q, 0);
  breakGuard(g, q, 0); // the same blow counts once
  assert.equal(q.wounds, 1);
  run(60);
  breakGuard(g, q, 0);
  assert.equal(q.wounds, 2);
  assert.ok(!q.felled && g.seals[0].hp > 0);
  run(400);
  g.ev.length = 0;
  breakGuard(g, q, 0);
  assert.ok(q.felled && g.ev.some((e) => e.k === 'felled'));
  assert.ok(g.seals[0].hp <= 0 && g.doors[0].open);
  const { x, y } = q;
  run(600);
  g.state = 'dead';
  tick(['retry']);
  run(5);
  assert.deepEqual([q.x, q.y, q.st], [x, y, 'sleep']);
});
test('a first blow long ago does not count toward the second', () => {
  const g = newRun({ place: PLACES.bench });
  step(g, { ...IDLE, acts: [['spawn', 'headsman', 1300, 600]] });
  step(g, IDLE);
  breakGuard(g, g.guards[0], 0);
  for (let n = 0; n < 60 * 14; n++) step(g, IDLE);
  breakGuard(g, g.guards[0], 0);
  assert.equal(g.guards[0].wounds, 1);
});
test('two hunts with one seed are identical, with another seed they are not', () => {
  const hunt = (seed) => {
    const g = newRun({ place: PLACES.bench, seed });
    const acts = [['cheat', 'god', 1], ...['ram', 'headsman', 'shade', 'lodestar'].map((t, i) => ['spawn', t, 600 + i * 400, 500])]; // prettier-ignore
    for (let n = 0; n < 60 * 40; n++) step(g, { ...IDLE, move: 1 + (Math.floor(n / 70) * 97) % 512, acts: n ? [] : acts }); // prettier-ignore
    return hashState(g);
  };
  assert.equal(hunt(3), hunt(3));
  assert.notEqual(hunt(3), hunt(4));
});
test('eight guards think in under half a millisecond per tick', () => {
  const g = newRun({ place: PLACES.bench });
  const kinds = ['headsman', 'ram', 'lodestar', 'shade'];
  step(g, { ...IDLE, acts: [['jump', 1], ['cheat', 'god', 1]] }); // prettier-ignore
  step(g, { ...IDLE, acts: Array.from({ length: 8 }, (_, i) => ['spawn', kinds[i % 4], 3000 + (i % 4) * 400, i > 3 ? 1300 : 600]) });
  const ms = [];
  for (let n = 0; n < 60 * 30; n++) {
    const t = performance.now();
    step(g, { ...IDLE, move: 1 + ((Math.floor(n / 90) * 97) % 512) });
    ms.push(performance.now() - t);
    g.ev.length = 0;
  }
  const mean = ms.slice(300).reduce((a, b) => a + b, 0) / (ms.length - 300);
  assert.ok(mean < 0.5, `${mean.toFixed(3)} ms`);
  console.log(`eight guards: ${mean.toFixed(3)} ms per tick`);
});
/** A place where the floor goes on behind one to four cells of hole. */
function overHole(level) {
  for (let y = 1; y < level.h; y++)
    for (let x = 1; x < level.w - 6; x++) {
      if (!level.isFloor(x, y) || !level.isHole(x + 1, y)) continue;
      let to = x + 1;
      while (level.isHole(to, y)) to++;
      if (level.isFloor(to, y)) return [x + 0.5, y + 0.5, to + 0.5, y + 0.5];
    }
  return null;
}
test('a guard sees over a hole but does not walk into it', () => {
  for (let seed = 1; seed < 60; seed++) {
    const g = newRun({ place: PLACES.vault, seed });
    const line = overHole(g.level);
    if (!line) continue;
    const [x1, y1, x2, y2] = line;
    assert.ok(sight(g, x1, y1, x2, y2), 'seen');
    const way = toward(g, { x: x1, y: y1, r: 0.5 }, x2, y2);
    assert.ok(!way || Math.hypot(way[0] - x2, way[1] - y2) > 0.1, 'walks round');
    return;
  }
  assert.fail('no building with a hole');
});
test('guards who trade rooms at the change of patrol call the new room home', () => {
  const g = newRun({ place: PLACES.bench });
  step(g, { ...IDLE, acts: [['spawn', 'headsman', 1300, 600]] });
  const [q] = g.guards;
  Object.assign(q, { st: 'sleep', room: 1, hx: 37, hy: 6 }); // what core/rooms.js does
  placeSafe(g, q, 37, 6);
  for (let n = 0; n < 60; n++) step(g, IDLE);
  assert.deepEqual([q.home, q.room], [1, 1]);
});
