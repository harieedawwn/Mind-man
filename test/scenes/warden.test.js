// The Warden: his entrance cannot hurt, trap or be used; his duel is fair; and every way it can end.
import assert from 'node:assert/strict';
import { scene } from './scene.js';
import { GUARDS, blockedBy } from '../../src/rules.js';
import { TUNE } from '../../src/content/tuning.js';
const count = (s, k, what = () => true) => s.events.filter((e) => e.k === k && what(e)).length;
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const carry = (s, ...list) => s.carry(...list);
const worth = [300, 200, 200];
/** A common room of a real building, with whoever lives there; he carries enough for the Warden. */
function called(s, seed = 5) {
  s.setup.seed = seed;
  s.place('vault');
  const r = s.g.level.rooms.find((o) => o.depth === 1 && !o.strong);
  s.hero(...r.entry);
  carry(s, ...worth);
  return s.until((o) => o.g.scene, 20);
}
/** Alone with him on the bench, the entrance over. */
function duel(s, x = 13, y = 6) {
  s.room('empty').hero(x, y);
  carry(s, ...worth).until((o) => o.g.scene, 5);
  s.until((o) => !o.g.scene, 4);
  s.q = s.g.hunt.warden;
  return s;
}
const aim = (s) => [s.q.x, s.q.y];
/** Every tool is ready again. */
const ready = (s) => {
  for (const id in s.g.cd) s.g.cd[id] = 0;
  return s.tick();
};

scene('The entrance: he comes through a door, stops in front of the hero, and nobody else moves against him', (s) => {
  for (const seed of [5, 9, 14, 23, 31]) {
    called(s, seed).walk(1, 0);
    const { x, y } = s.g.p;
    const armour = s.g.armor;
    const from = s.events.length;
    const t = s.g.t;
    while (s.g.scene) s.tick().expect((o) => !o.g.guards.some((q) => q.room === o.g.room && ['commit', 'fire'].includes(q.st)));
    s.walk(0, 0);
    s.expect((o) => o.g.t - t > 2 && o.g.t - t < 3.2 && o.g.armor === armour);
    s.expect((o) => Math.hypot(o.g.p.x - x, o.g.p.y - y) < 0.8 && !blockedBy(o.g, o.g.p.x, o.g.p.y, 0.4));
    s.expect((o) => o.g.hunt.stage === 'duel' && far(o.g.hunt.warden, o.g.p) > 3 && far(o.g.hunt.warden, o.g.p) < 14);
    assert.ok(!s.events.slice(from).some((e) => ['hurt', 'strike', 'windup'].includes(e.k)));
  }
});
scene('No tool works in the entrance, and none runs out', (s) => {
  s.room('empty').hero(13, 6).tool('anchor');
  carry(s, ...worth).until((o) => o.g.scene, 5);
  const { life } = s.g.anchor;
  const { x, y } = s.g.hunt.warden;
  for (const id of ['swap', 'barrier', 'anchor']) s.tool(id, x, y);
  s.hold(true).run(0.5).hold(false);
  s.expect((o) => o.g.anchor.life === life && !o.g.bars.length && !o.g.focusOn)
    .didNotSee('swap')
    .didNotSee('recall');
  s.until((o) => !o.g.scene, 4)
    .tool('anchor')
    .saw('recall');
});
scene('It can be shortened and left out, and he stands where he would have stood', (s) => {
  const place = (all) => {
    s.begin();
    called(s);
    const t = s.g.t;
    if (all !== null) s.do('hurry', all).tick();
    s.until((o) => !o.g.scene, 4);
    return [s.g.t - t, s.g.hunt.warden];
  };
  const [full, a] = place(null);
  const [brief] = place(0);
  const [none, c] = place(1);
  assert.ok(brief < full - 1 && none < 0.1, `${full}, ${brief}, ${none}`);
  assert.ok(far(a, c) < 0.4, 'the same place');
});
scene('He waits: not in the gate, not in a shut strongroom, not into a blow, not while a chest is being lifted', (s) => {
  s.setup.seed = 5;
  s.place('vault').do('cheat', 'god', 1).tick();
  carry(s, ...worth)
    .run(4)
    .expect((o) => o.g.threat === 3 && !o.g.scene && o.g.hunt.stage === 'called');
  s.hero(...s.g.level.rooms[1].entry).run(5);
  s.expect((o) => o.g.strong[1] === 'shut').didNotSee('warden');
});
scene('Death in the duel: he comes in again, sooner, with his wounds', (s) => {
  called(s).until((o) => !o.g.scene, 4);
  s.q = s.g.hunt.warden;
  s.q.wounds = 1;
  s.g.armor = 1;
  s.until((o) => o.g.state === 'dead', 60)
    .do('retry')
    .tick();
  s.expect((o) => o.g.state === 'play' && !o.g.guards.includes(o.q));
  s.do('cheat', 'god', 1).until((o) => o.g.scene, 15);
  const { t } = s.g;
  s.until((o) => !o.g.scene, 4).expect((o) => o.g.t - t < 1.6 && o.q.wounds === 1 && o.g.guards.filter((q) => q === o.q).length === 1);
});
scene('The others stand back and watch while he fights, and hunt again when it is over', (s) => {
  s.room('empty').do('cheat', 'god', 1).hero(13, 6).guard('ram', 7, 6).guard('headsman', 19, 6).run(1);
  carry(s, ...worth).until((o) => o.g.hunt.stage === 'duel', 12);
  s.events = [];
  s.run(12);
  const w = s.g.hunt.warden;
  s.expect((o) => count(o, 'windup', (e) => e.type !== 'warden') === 0 && count(o, 'windup', (e) => e.type === 'warden') > 1);
  s.expect((o) => o.g.guards.filter((q) => q !== w).every((q) => far(q, w) > 1.5));
  s.g.hunt.stage = 'over';
  s.until((o) => count(o, 'windup', (e) => e.type !== 'warden') > 0, 10);
});
scene(
  'Barrier: his own blow comes back, he staggers and salutes; the same trick twice he stops with stone of his own, until he has seen another',
  (s) => {
    duel(s).do('cheat', 'god', 1);
    const throwBack = () => {
      ready(s)
        .until((o) => o.q.st === 'commit' && !o.q.close, 25)
        .tool('barrier', ...aim(s));
      s.until((o) => o.q.st !== 'commit' && o.q.st !== 'fire', 4);
      s.g.bars = [];
    };
    throwBack();
    s.saw('return').expect((o) => o.q.wounds === 1);
    s.until((o) => o.q.mind.beat === 'salute', 6).expect((o) => o.q.mind.mood === 'furious');
    throwBack();
    s.expect((o) => o.q.wounds === 1 && count(o, 'copy', (e) => e.tool === 'barrier') === 1);
    ready(s)
      .until((o) => o.q.st === 'idle', 6)
      .tool('swap', ...aim(s))
      .until((o) => count(o, 'copy', (e) => e.tool === 'swap') === 1, 25);
    throwBack();
    s.expect((o) => o.q.wounds === 2);
  },
);
scene('Swap into his own blow: he is hit by it. Later he takes the hero’s place himself', (s) => {
  duel(s).do('cheat', 'god', 1);
  s.until((o) => o.q.st === 'fire' && o.q.front > 1.2 && !o.q.close, 25).tool('swap', ...aim(s));
  s.run(1).expect((o) => o.q.wounds === 1);
  s.until((o) => count(o, 'copy', (e) => e.tool === 'swap') === 1, 15);
  s.expect((o) => !blockedBy(o.g, o.g.p.x, o.g.p.y, 0.4) && o.q.st === 'lock'); // the aim is taken anew, with its full warning
});
scene('Anchor: he comes close to strike and is back at his mark afterwards', (s) => {
  duel(s).do('cheat', 'god', 1).tool('anchor');
  s.until((o) => count(o, 'copy', (e) => e.tool === 'anchor') === 1, 25);
  const { mark } = s.q;
  s.until((o) => count(o, 'copy', (e) => e.tool === 'anchor') === 2, 6).expect((o) => Math.hypot(o.q.x - mark.x, o.q.y - mark.y) < 0.8);
});
scene('His blow knocks a chest loose, and the hero can take it back', (s) => {
  duel(s);
  s.until((o) => count(o, 'spill') === 1, 30).expect((o) => o.g.armor === 2 && o.g.value === 400);
  const c = s.g.loot.find((o) => o.loose);
  s.run(0.8).hero(c.x, c.y).tick();
  s.expect((o) => o.g.value === 700);
});
scene('Left to him, he picks it up; a third of the bag contents him, and he lets the hero go', (s) => {
  duel(s);
  s.until((o) => count(o, 'spill') === 1, 30)
    .do('cheat', 'god', 1)
    .hero(6, 15);
  s.until((o) => o.q.paid, 20).tick();
  s.expect((o) => count(o, 'claim') === 1 && o.g.hunt.stage === 'over' && o.g.threat === 4);
  s.events = [];
  s.hero(s.q.x + 2, s.q.y + 1).run(8);
  s.expect((o) => count(o, 'windup', (e) => e.type === 'warden') === 0);
});
scene('Beaten, he drops everything he took and what he carried himself', (s) => {
  duel(s).do('cheat', 'god', 1);
  s.q.took = [{ kind: 'reliquary', v: 300, seed: 4 }];
  s.until((o) => {
    o.g.cd.barrier = 0;
    o.q.knows = o.q.learning = ''; // he forgets, or he would stop it
    if (o.q.st === 'commit' && !o.q.close)
      o.do('cast', 'barrier', Math.round((Math.atan2(o.q.y - o.g.p.y, o.q.x - o.g.p.x) / 6.28319) * 256 + 256) % 256);
    return o.q.felled;
  }, 120);
  s.tick().expect((o) => o.g.loot.filter((c) => c.loose).length === 2 && o.g.hunt.stage === 'over');
});
scene('Outrunning him is a way out: his fastest walk is slower than the heaviest bag', () => {
  const least = TUNE.speed * (1 - TUNE.slowed);
  assert.ok(Math.max(...Object.values(GUARDS.warden.temper.pace)) < least * 0.95);
});
scene('The dev page can fill his bag, and the Warden comes for it', (s) => {
  s.room('empty')
    .hero(13, 6)
    .do('worth', 700)
    .until((o) => o.g.scene, 5);
  s.expect((o) => o.g.value === 700 && o.g.carried.length === 3);
});
