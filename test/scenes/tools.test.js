// What the tools do, at good and at bad moments.
import { scene } from './scene.js';
const at = (o, x, y, d = 0.1) => Math.hypot(o.x - x, o.y - y) < d;

scene('Swap trades places with the chest he points at, without picking it up', (s) =>
  s
    .room('chest')
    .hero(85, 14)
    .tool('swap', 85, 6)
    .expect((x) => at(x.g.p, 85, 6) && at(x.g.loot[0], 85, 14))
    .didNotSee('loot'),
);
scene('Swap with nothing in reach costs nothing', (s) =>
  s
    .room('empty')
    .tool('swap')
    .expect((x) => x.g.cd.swap === 0)
    .didNotSee('swap'),
);
scene('Swap from beside a column leaves the big guard outside the stone', (s) =>
  s
    .room('two-columns')
    .guard('ram', 37, 5)
    .hero(33, 11.03)
    .until((x) => x.q.st !== 'sleep')
    .tool('swap', 37, 5)
    .saw('swap')
    .run(0.2),
);
scene('A chest swapped onto a door line stays reachable', (s) =>
  s
    .room('chest')
    .hero(75.5, 10)
    .tool('swap', 85, 6)
    .run(0.1)
    .expect((x) => x.g.level.isFloor(x.g.loot[0].x, x.g.loot[0].y)),
);
scene('The anchor brings him back, once', (s) =>
  s
    .room('empty')
    .hero(8, 8)
    .tool('anchor')
    .hero(18, 14)
    .tool('anchor')
    .expect((x) => at(x.g.p, 8, 8) && !x.g.anchor && x.g.cd.anchor > 6)
    .saw('recall'),
);
scene('A forgotten anchor gives the tool back sooner', (s) =>
  s
    .room('empty')
    .tool('anchor')
    .run(6.1)
    .expect((x) => !x.g.anchor && x.g.cd.anchor < 3.6),
);
scene('A barrier raised against a wall never squeezes him into the stone', (s) =>
  s.room('empty').hero(3.41, 8).tool('barrier', 20, 8).walk(-1, 0).run(1),
);
scene('A tool pressed a moment too early still works', (s) =>
  s
    .room('empty')
    .tool('barrier')
    .until((x) => x.g.cd.barrier < 0.1)
    .tool('barrier')
    .run(0.3)
    .expect((x) => x.events.filter((e) => e.k === 'barrier').length === 2),
);
scene('Tools do nothing after death', (s) =>
  s
    .room('empty')
    .guard('headsman', 13, 5)
    .hero(13, 14)
    .until((x) => x.g.state === 'dead', 60)
    .tool('barrier')
    .expect((x) => !x.g.bars.length)
    .do('retry')
    .tick()
    .expect((x) => x.g.state === 'play' && x.g.armor === 3),
);
scene('Focus slows the game while a guard is awake', (s) => {
  s.room('empty').guard('headsman', 13, 5).run(0.1).hold(true).run(0.5);
  const t = s.g.t;
  s.run(1)
    .expect((x) => x.g.t - t < 0.3)
    .saw('focus');
  s.hold(false).run(0.1).saw('unfocus');
});
scene('A guard outside of time cannot be stopped again before time goes on for him', (s) => {
  s.room('empty').do('cheat', 'peace', 1).do('cheat', 'cooldown', 1).guard('headsman', 13, 5).hero(13, 12).tool('stasis', 13, 5).run(2);
  s.tool('stasis', 13, 5)
    .run(0.8)
    .expect((x) => !(x.q.still > 0));
});
scene('The Warden, too, strikes at his running shape and not at him', (s) => {
  s.room('empty').guard('warden', 13, 5).hero(18, 12);
  s.until((x) => x.q.st === 'lock' && x.q.p > 0.3, 30).tool('decoy', 23, 12);
  s.until((x) => x.events.some((e) => e.type === 'pop'), 4).didNotSee('hurt');
});
