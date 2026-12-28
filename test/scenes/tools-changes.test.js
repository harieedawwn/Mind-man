// The three changes of every tool: each is another rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS } from '../../src/rules.js';
import { scene } from './scene.js';
const at = (o, x, y, d = 0.3) => Math.hypot(o.x - x, o.y - y) < d;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const calm = (s) => s.do('cheat', 'peace', 1);
const attack = (s, type, x = 13, y = 5, hx = 13, hy = 12) => s.room('empty').guard(type, x, y).hero(hx, hy).until((o) => o.q.st === 'commit', 30); // prettier-ignore
const wounded = (o) => o.q.wounds === 1;
const PLAY = {
  'swap twice': (s) =>
    s.room('chest').hero(85, 14).tool('swap', 85, 6).tool('swap', 85, 14).expect((o) => at(o.g.p, 85, 14) && o.g.cd.swap > 4).tool('swap', 85, 6).expect((o) => at(o.g.p, 85, 14)), // prettier-ignore
  'swap drag': (s) => {
    calm(s.room('chest')).guard('headsman', 78, 14).hero(88, 8).tool('swap', 78, 14).run(0.1);
    s.expect((o) => !o.g.loot.length || gap(o.g.loot[0], o.g.p) < 2);
  },
  'swap wave': (s) => calm(s.room('empty')).guard('headsman', 13, 5).hero(13, 10).tool('swap', 13, 5).run(0.4).expect((o) => gap(o.q, o.g.p) > 4.9), // prettier-ignore
  'barrier mirror': (s) => attack(s, 'headsman').tool('barrier', 13, 5).until(wounded, 2).run(0.2).expect((o) => o.g.bars.length === 0).didNotSee('hurt'), // prettier-ignore
  'barrier heave': (s) => calm(s.room('empty')).guard('headsman', 13, 10).hero(11.4, 10).tool('barrier', 13, 10).run(0.4).expect((o) => o.q.x > 14.5), // prettier-ignore
  'barrier patient': (s) => {
    s.room('empty')
      .hero(13, 14)
      .tool('barrier', 13, 5)
      .run(9)
      .expect((o) => o.g.bars.length === 1);
    s.g.cd.barrier = 0;
    s.g.bars = []; // he would not run at a wall he cannot see past
    s.guard('ram', 13, 5).until((o) => o.q.st === 'commit', 30).tool('barrier', s.q.x, s.q.y).until((o) => o.q.crash > 0, 3).run(1).expect((o) => o.g.bars.length === 0); // prettier-ignore
  },
  'anchor stays': (s) => {
    s.room('empty').hero(8, 8).tool('anchor').hero(18, 14).tool('anchor').hero(18, 14).run(1.1).tool('anchor');
    s.expect((o) => at(o.g.p, 8, 8) && !!o.g.anchor)
      .run(6)
      .expect((o) => !o.g.anchor && o.g.cd.anchor > 4);
  },
  'anchor ghost': (s) =>
    s
      .room('empty')
      .hero(8, 8)
      .tool('anchor')
      .hero(18, 14)
      .tool('anchor')
      .expect((o) => at(o.g.decoys[0], 18, 14)),
  'anchor along': (s) => s.room('chest').hero(78, 14).tool('anchor').hero(85, 7.5).tool('anchor').run(0.1).expect((o) => !o.g.loot.length || gap(o.g.loot[0], o.g.p) < 2.5), // prettier-ignore
  'decoy trade': (s) => s.room('empty').hero(8, 10).tool('decoy', 20, 10).run(1).tool('decoy').expect((o) => o.g.p.x > 11 && o.g.decoys[0].x < 9), // prettier-ignore
  'decoy twins': (s) =>
    s
      .room('empty')
      .hero(8, 10)
      .tool('decoy', 20, 10)
      .run(1)
      .expect((o) => o.g.decoys.length === 2 && gap(...o.g.decoys) > 3),
  'decoy burst': (s) => {
    s.room('empty')
      .guard('ram', 13, 5)
      .hero(18, 12)
      .until((o) => o.q.st === 'lock' && o.q.p > 0.3, 30)
      .tool('decoy', 23, 12);
    s.until((o) => o.events.some((e) => e.type === 'pop'), 4).saw('tool', 'push');
  },
  'tether reel': (s) => {
    calm(s.room('empty')).guard('headsman', 8, 5);
    s.a = s.q;
    s.guard('headsman', 14, 5)
      .hero(11, 9)
      .tool('tether')
      .run(2)
      .expect((o) => gap(o.a, o.q) < 2.2);
  },
  'tether self': (s) => s.room('chest').hero(85, 9).tool('tether', 85, 6).hero(78, 14).run(0.5).expect((o) => gap(o.g.p, o.g.loot[0] || o.g.p) < 4), // prettier-ignore
  'tether fate': (s) => {
    s.room('empty').guard('lodestar', 8, 5);
    s.a = s.q;
    s.guard('headsman', 9, 7);
    s.b = s.q;
    s.hero(12, 6)
      .tool('tether', 8, 6)
      .expect((o) => o.g.rope.a !== o.g.p && o.g.rope.b !== o.g.p);
    s.guard('ram', 20, 6).takeGuard(20, 6);
    s.until((o) => (o.a.wounds && o.b.wounds) || !o.g.rope, 9).expect((o) => !o.g.rope);
  },
  'push round': (s) => calm(s.room('empty')).guard('headsman', 13, 8).hero(13, 10).tool('push', 13, 16).run(0.4).expect((o) => o.q.y < 6), // prettier-ignore
  'push pull': (s) =>
    s
      .room('chest')
      .hero(85, 12)
      .tool('push', 85, 6)
      .run(0.4)
      .expect((o) => o.g.loot[0].y > 9.5),
  'push kick': (s) =>
    s
      .room('empty')
      .hero(13, 8)
      .tool('push', 13, 3)
      .run(0.5)
      .expect((o) => o.g.p.y > 11.5),
  'ping echo': (s) => s.room('empty').hero(13, 10).tool('ping', 20, 10).run(4).expect((o) => o.events.filter((e) => e.type === 'ping').length === 3), // prettier-ignore
  'ping cat': (s) => {
    calm(s.room('empty')).guard('headsman', 8, 6);
    s.a = s.q;
    s.guard('ram', 13, 5)
      .hero(13, 14)
      .until((o) => o.a.mind.sees && o.q.mind.sees);
    s.tool('ping', s.q.x, s.q.y)
      .run(0.2)
      .expect((o) => o.g.ring.by === o.q.id && gap({ x: o.a.mind.ax, y: o.a.mind.ay }, o.q) < 1);
  },
  'ping fuse': (s) => s.room('empty').hero(13, 10).tool('ping', 20, 10).run(1).didNotSee('tool').tool('ping').saw('tool', 'ping'), // prettier-ignore
  'stasis wide': (s) => {
    calm(s.room('empty')).guard('headsman', 13, 5);
    s.a = s.q;
    s.guard('ram', 15, 5)
      .hero(13, 12)
      .tool('stasis', 13, 5)
      .expect((o) => o.a.still > 0 && o.q.still > 0);
  },
  'stasis self': (s) => {
    attack(s, 'headsman').tool('stasis').walk(1, 0).run(1).expect((o) => at(o.g.p, 13, 12)).didNotSee('hurt'); // prettier-ignore
    s.run(1).expect((o) => o.g.p.x > 13.5);
  },
  'stasis stare': (s) => {
    calm(s.room('empty'))
      .guard('headsman', 13, 5)
      .hero(13, 12)
      .tool('stasis', 13, 5)
      .run(3)
      .expect((o) => o.q.still > 0);
    s.walk(1, 0)
      .run(0.6)
      .expect((o) => !(o.q.still > 0));
  },
};
test('every change has a scene', () => {
  const all = Object.values(TOOLS).flatMap((t) => t.changes.map((c) => `${t.id} ${c.id}`));
  assert.deepEqual(Object.keys(PLAY).sort(), all.sort());
});
for (const [name, play] of Object.entries(PLAY)) {
  const [tool, change] = name.split(' ');
  scene(`${name}: ${TOOLS[tool].changes.find((c) => c.id === change).line}`, (s) => {
    const room = s.room.bind(s);
    s.room = (id) => room(id).change(tool, change);
    play(s);
  });
}
