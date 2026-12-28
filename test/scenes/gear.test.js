// The 32 pieces, one scene each, and what grades do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GEAR, makeLoadout } from '../../src/rules.js';
import { scene } from './scene.js';
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const calm = (s) => s.do('cheat', 'peace', 1);
const attack = (s, type = 'headsman', hx = 13, hy = 12) => s.room('empty').guard(type, 13, 5).hero(hx, hy).until((o) => o.q.st === 'commit', 30); // prettier-ignore
const hurt = (s, type) => attack(s, type).until((o) => o.events.some((e) => e.k === 'hurt'), 4);
/** Beside the lane by a hand. */
const graze = (s) => {
  attack(s);
  const { ang } = s.q;
  s.hero(s.q.x + Math.cos(ang) * 6 - Math.sin(ang) * 1.15, s.q.y + Math.sin(ang) * 6 + Math.cos(ang) * 1.15).until((o) => o.g.stats.grazes > 0, 3); // prettier-ignore
};
const loot = (s) => s.room('chest').hero(85, 8).walk(0, -1).until((o) => o.g.value > 0, 3).tick(); // prettier-ignore
const noises = (s, kind) => (s.g.wits?.noises || []).filter((n) => n.kind === kind && n.by === -1);
const PLAY = {
  hem: (s) => calm(s.room('empty')).guard('headsman', 13, 5).hero(8, 14).walk(1, 0).run(1).expect((o) => noises(o, 'step').every((n) => n.loud < 2)), // prettier-ignore
  dusk: (s) =>
    calm(s.room('empty'))
      .hero(13, 14)
      .run(1.5)
      .guard('headsman', 13, 5)
      .run(3)
      .expect((o) => o.q.mind.mood === 'calm'),
  afterimage: (s) => hurt(s).expect((o) => o.g.decoys.length === 1),
  lasthood: (s) => {
    attack(s);
    s.g.armor = 1;
    s.run(1.5).expect((o) => o.g.armor === 1 && o.g.worn.saved === 1);
  },
  burr: (s) => hurt(s, 'ram').saw('tool', 'push'),
  moth: (s) => graze(s) || s.expect((o) => o.g.worn.veil > 0),
  smoke: (s) => calm(s.room('empty')).guard('headsman', 13, 5).hero(13, 12).until((o) => o.q.mind.sees).tool('swap', 13, 5).run(0.1).expect((o) => !o.q.mind.sees), // prettier-ignore
  drape: (s) => {
    calm(s.room('empty')).hero(13, 14).tool('barrier', 5, 14).guard('headsman', 13, 5).run(3);
    s.expect((o) => o.q.mind.mood === 'calm');
  },
  loose: (s) =>
    hurt(s)
      .walk(1, 0)
      .run(0.3)
      .expect((o) => !!o.g.fallen),
  magnet: (s) =>
    s
      .room('chest')
      .hero(85, 8)
      .run(1)
      .expect((o) => o.g.value > 0),
  padded: (s) => calm(s.room('chest')).guard('headsman', 77, 15) && loot(s).expect((o) => noises(o, 'chest').every((n) => n.loud < 5)),
  buckler: (s) => {
    attack(s);
    s.g.p.ang = s.q.ang;
    s.run(1.5).didNotSee('hurt').expect((o) => o.g.worn.back); // prettier-ignore
  },
  spring: (s) => s.room('chest').tool('barrier') && loot(s).expect((o) => o.g.cd.barrier < 4),
  clockwork: (s) => {
    calm(s.room('chest'))
      .guard('headsman', 85, 12)
      .hero(85, 8)
      .until((o) => o.q.mind.sees, 5);
    s.walk(0, -1).until((o) => o.g.value > 0, 3).tick().expect((o) => o.q.still > 0); // prettier-ignore
  },
  stitched: (s) => {
    s.room('chest');
    s.g.armor = 1;
    s.g.worn.chests = 4;
    s.hero(85, 7).walk(0, -1).until((o) => o.g.value > 0, 3).tick().expect((o) => o.g.armor === 2); // prettier-ignore
  },
  belt: (s) => {
    s.room('empty')
      .hero(13, 10)
      .run(0.1)
      .walk(1, 0)
      .until((o) => o.g.room === 1, 9)
      .tick()
      .tool('barrier');
    s.expect((o) => o.g.cd.barrier === 0).run(0.1).tool('barrier').expect((o) => o.g.cd.barrier > 6); // prettier-ignore
  },
  landing: (s) =>
    calm(s.room('empty'))
      .guard('headsman', 13, 5)
      .hero(13, 12)
      .tool('swap', 13, 5)
      .expect((o) => o.g.p.inv > 0.6),
  stride: (s) =>
    s
      .room('empty')
      .hero(5, 15)
      .walk(1, 0)
      .run(3)
      .expect((o) => o.g.p.vx > 5),
  coldsole: (s) => calm(s.room('empty')).guard('headsman', 13, 5).hero(5, 15).hold(true).walk(1, 0).run(2).expect((o) => o.g.p.vx > 4.7), // prettier-ignore
  dancer: (s) => graze(s) || s.expect((o) => o.g.worn.quick > 0),
  heel: (s) => {
    attack(s, 'lodestar', 13, 10).until((o) => o.q.st === 'fire');
    const { y } = s.g.p;
    s.run(1).expect((o) => y - o.g.p.y < 1.4);
  },
  wrongshoes: (s) => calm(s.room('empty')).guard('lodestar', 13, 4).hero(5, 15).walk(1, 0).run(1.6).expect((o) => noises(o, 'step').every((n) => n.x < o.g.p.x - 2)), // prettier-ignore
  start: (s) =>
    s
      .room('empty')
      .hero(5, 15)
      .walk(1, 0)
      .run(0.1)
      .expect((o) => o.g.p.vx > 4),
  doorstep: (s) => s.room('empty').hero(13, 10).walk(1, 0).until((o) => o.g.room === 1, 9).tick().expect((o) => o.g.worn.veil > 1), // prettier-ignore
  watch: (s) => {
    attack(s).tool('barrier', 3, 12);
    s.g.bars = [];
    const { cd } = s.g;
    const was = cd.barrier;
    const { ang } = s.q;
    s.hero(s.q.x + Math.cos(ang) * 6 - Math.sin(ang) * 1.15, s.q.y + Math.sin(ang) * 6 + Math.cos(ang) * 1.15).until((o) => o.g.stats.grazes > 0, 3); // prettier-ignore
    s.expect((o) => o.g.cd.barrier < was - 1.5);
  },
  breath: (s) => {
    calm(s.room('empty')).guard('headsman', 13, 5).run(0.1).hold(true);
    s.g.focus = 9;
    s.run(0.6).expect((o) => o.g.focus > 20);
  },
  fool: (s) => {
    s.room('empty').tool('barrier').tick();
    s.g.stats.breaks++;
    s.tick().expect((o) => o.g.cd.barrier < 3.5);
  },
  heart: (s) => {
    s.room('empty');
    s.g.armor = 1;
    s.g.strong[0] = 'clear';
    s.tick().expect((o) => o.g.armor === 2);
  },
  ventriloquist: (s) => calm(s.room('empty')).guard('lodestar', 13, 4).hero(13, 14).tool('barrier', 13, 4).expect((o) => noises(o, 'tool')[0].y > 18), // prettier-ignore
  candle: (s) =>
    s
      .room('empty')
      .tool('barrier')
      .expect((o) => o.g.bars[0].full > 6.9),
  dice: (s) => {
    s.room('empty');
    let free = 0;
    for (let i = 0; i < 60; i++) {
      s.tool('barrier', 13, 5);
      if (!s.g.cd.barrier) free++;
      s.g.cd.barrier = 0;
      s.g.bars = [];
    }
    s.expect(() => free > 4 && free < 24);
  },
  lastmoment: (s) => {
    calm(s.room('empty')).guard('headsman', 13, 5).run(0.1).hold(true);
    s.g.armor = 1;
    s.run(9).expect((o) => o.g.focusOn);
  },
};
test('every piece has a scene', () => assert.deepEqual(Object.keys(PLAY).sort(), Object.keys(GEAR).sort()));
for (const [id, play] of Object.entries(PLAY))
  scene(`${GEAR[id].name}: ${GEAR[id].line}`, (s) => {
    const room = s.room.bind(s);
    s.room = (to) => room(to).wear(id);
    play(s);
  });
scene('Grade 3 lends the rule of another piece, grade 2 does not', (s) => {
  s.room('empty').wear('start', 2).hero(5, 15);
  const speed = () => s.hero(5, 15).do('cheat', 'focus', 1).guard('headsman', 13, 5).run(0.1).hold(true).walk(1, 0).run(2).g.p.vx; // prettier-ignore
  calm(s);
  assert.ok(speed() < 4.6);
  s.wear('start', 3);
  assert.ok(speed() > 5, 'Cold Soles come with Quick Start');
});
test('a loadout is made whole: three tools, one piece per place, nothing unknown', () => {
  const made = makeLoadout({
    tools: ['decoy', 'decoy', 'nonsense'],
    changes: { decoy: 'twins', swap: 'nonsense', push: 'pull' },
    gear: [
      { id: 'hem', grade: 1 },
      { id: 'dusk', grade: 9 },
      { id: 'nonsense', grade: 1 },
    ],
  });
  assert.deepEqual(made, {
    tools: ['decoy', 'swap', 'barrier'],
    changes: { decoy: 'twins' },
    gear: [{ id: 'dusk', grade: 4 }],
    relics: [],
  });
});
