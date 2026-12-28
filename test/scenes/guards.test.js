// What each guard's attack does to the hero, to stone and to other guards.
import assert from 'node:assert/strict';
import { scene } from './scene.js';
import { breakGuard } from '../../src/core/combat.js';
import { GUARDS, blockedBy } from '../../src/rules.js';
const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) < d;
const state = (st) => (s) => s.q.st === st;

scene('A ram that hits a column stuns himself', (s) =>
  s
    .room('two-columns')
    .hero(39, 14)
    .guard('ram', 41, 5)
    .until(state('commit'))
    .hero(41, 14)
    .takeGuard(41, 6)
    .until((x) => x.q.crash > 0)
    .saw('crash')
    .expect((x) => x.g.armor === 3),
);
scene('A ram that reaches the hero costs one armour', (s) =>
  s
    .room('empty')
    .guard('ram', 13, 5)
    .hero(13, 14)
    .until((x) => x.g.armor === 2)
    .saw('hurt'),
);
scene('A ram who misses by a hand counts as a near miss, once he is past', (s) =>
  s
    .room('empty')
    .guard('ram', 13, 5)
    .hero(13, 11)
    .until(state('fire'))
    .hero(14.5, 11)
    .until((x) => x.q.crash > 0)
    .saw('graze')
    .didNotSee('hurt'),
);
scene('A barrier raised after the aim is fixed still stops the blow', (s) =>
  s
    .room('empty')
    .guard('headsman', 13, 5)
    .hero(13, 11)
    .until(state('commit'))
    .run(0.4)
    .tool('barrier', 13, 5)
    .until(state('rest'))
    .saw('strike', 'headsman')
    .didNotSee('hurt'),
);
scene('The headsman breaks a seal the hero stood in front of, and the door opens', (s) =>
  s
    .room('one-seal')
    .guard('headsman', 61, 14)
    .hero(61, 6.8)
    .until(state('commit'))
    .walk(1, 0)
    .run(1.5)
    .saw('seal')
    .saw('door')
    .expect((x) => x.g.armor === 3),
);
scene('A barrier raised while the headsman still aims stops the blow', (s) =>
  s
    .room('empty')
    .guard('headsman', 13, 5)
    .hero(13, 11)
    .until(state('lock'))
    .tool('barrier', 13, 5)
    .until(state('rest'))
    .saw('strike', 'headsman')
    .didNotSee('hurt'),
);
scene('The shade bursts out where the hero was, not where he is', (s) =>
  s
    .room('empty')
    .guard('shade', 13, 5)
    .hero(8, 14)
    .walk(1, 0)
    .until((x) => x.events.some((e) => e.k === 'strike'))
    .expect((x) => x.q.x < x.g.p.x - 2)
    .didNotSee('hurt'),
);
scene('A borrowed blow staggers a guard', (s) =>
  s
    .room('empty')
    .guard('headsman', 13, 10)
    .guard('shade', 6, 5)
    .hero(13, 12)
    .do('cheat', 'god', 1)
    .run(0.1)
    .until((x) => x.events.some((e) => e.k === 'break'), 40),
);
scene('The lodestar pulls the hero closer', (s) =>
  s
    .room('empty')
    .guard('lodestar', 13, 6)
    .hero(13, 11)
    .until(state('fire'))
    .run(1.5)
    .expect((x) => near(x.g.p, x.q, 3.5)),
);
scene('Two guards never land blows closer than the gap', (s) =>
  s.room('empty').guard('headsman', 8, 5).guard('shade', 18, 5).guard('ram', 13, 5).do('cheat', 'god', 1).run(40),
);
scene('Every guard comes back to idle from a stagger', (s) =>
  s.room('empty').guard('ram', 13, 6).guard('headsman', 9, 6).do('cheat', 'god', 1).run(40).saw('wake', 'ram'),
);
scene('A guard who ends up in another room, behind a wall, comes home', (s) =>
  s
    .room('empty')
    .guard('headsman', 13, 5)
    .run(3)
    .takeGuard(37, 5)
    .until((x) => x.g.level.roomAt(x.q.x, x.q.y) === 0, 40),
);
for (const type of Object.keys(GUARDS))
  scene(`A ${type} who falls beside a wall falls away from it, wherever he looked`, (s) => {
    for (const ang of [0, 1.6, 3.1, -1.6]) {
      s.room('empty').guard(type, 4.2, 4.2);
      s.q.ang = ang;
      for (let i = 0; i < 3; i++, s.q.hurt = 9) breakGuard(s.g, s.q, 0);
      s.run(1);
      const a = s.q.ang + (GUARDS[type].falls || 0);
      for (const d of [0.8, 1.4, 2])
        assert.equal(blockedBy(s.g, s.q.x + Math.cos(a) * d, s.q.y + Math.sin(a) * d, 0.25), null, `${ang} at ${d} m`);
      s.do('remove', s.q.id).tick();
    }
  });
scene('The headsman aims ahead of a hero who runs across, and one who turns back is safe', (s) => {
  for (const [turns, blows] of [
    [false, 1],
    [true, 0],
  ]) {
    s.room('empty').do('cheat', 'god', 0).hero(5, 14).guard('headsman', 13, 6);
    s.events = [];
    s.until(state('lock'), 12).hero(5, 14).walk(1, 0).until(state('commit'), 4);
    if (turns) s.run(0.2).walk(-1, 0);
    s.until(state('rest'), 4).walk(0, 0);
    s.expect((o) => o.events.filter((e) => e.k === 'hurt').length === blows);
    s.do('remove', s.q.id).run(2);
  }
});
scene('The flash of the last blow leaves a fallen guard again', (s) => {
  s.room('empty').guard('ram', 13, 8);
  for (let i = 0; i < 3; i++, s.q.hurt = 9) breakGuard(s.g, s.q, 0);
  s.q.hurt = 0;
  s.run(1).expect((o) => o.q.felled && o.q.hurt > 0.5);
});

scene('A guard who meets him in a corridor strikes there too', (s) => {
  s.setup.place = 'vault';
  s.setup.seed = 3;
  s.begin();
  const { ways } = s.g.level;
  const w = ways.filter((r) => Math.max(r.w, r.h) >= 6)[0];
  const long = w.w > w.h;
  const [cx, cy] = [w.x + w.w / 2, w.y + w.h / 2];
  s.g.guards = [];
  s.do('jump', 2)
    .guard('headsman', 1, 1)
    .hero(cx - (long ? 1.5 : 0), cy - (long ? 0 : 1.5));
  s.takeGuard(cx + (long ? 2 : 0), cy + (long ? 0 : 2))
    .do('cheat', 'god', 1)
    .run(9);
  s.saw('strike');
});
scene('A tool that finds nobody says so', (s) => {
  s.room('two-columns');
  s.g.guards = [];
  s.g.loot = [];
  s.tool('swap').run(0.5).saw('refuse');
  assert.equal(s.g.cd.swap || 0, 0);
});
