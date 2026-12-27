// What each guard's attack does to the hero, to stone and to other guards.
import { scene } from './scene.js';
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
