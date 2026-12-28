// The hostile list of docs/spec/testing.md, the part that needs no page: every tool at the worst moment.
import { scene } from './scene.js';
import { GUARDS, TOOLS, blockedBy } from '../../src/rules.js';
const STRONG = 1;
const count = (s, k) => s.events.filter((e) => e.k === k).length;
const well = (o) => !blockedBy(o.g, o.g.p.x, o.g.p.y, o.g.p.r);

for (const id of Object.keys(TOOLS)) {
  scene(`${id} in the same tick as death, and as the retry`, (s) => {
    s.room('empty').guard('headsman', 13, 5).guard('shade', 9, 5).hero(13, 14);
    s.g.armor = 1;
    s.until((o) => {
      if (o.g.guards.some((q) => q.st === 'fire')) o.do('cast', id, 64); // in every tick of the blow, so also in the last one
      return o.g.state === 'dead';
    }, 90);
    s.do('cast', id, 64).do('retry').do('cast', id, 64).tick();
    s.expect((o) => o.g.state === 'play' && o.g.armor === 3 && well(o)).run(1);
  });
  scene(`${id} in the tick in which a strongroom shuts, and in every tick around it`, (s) => {
    s.setup.seed = 5;
    s.place('vault').do('cheat', 'god', 1).tick();
    const d = s.g.doors.find((o) => o.room === STRONG);
    const [dx, dy] = [Math.sign(d.inside[0] - d.x), Math.sign(d.inside[1] - d.y)];
    for (let late = -4; late <= 24; late += 2) {
      s.do('cheat', 'cooldown', 1).hero(d.x - dx * 2.2, d.y - dy * 2.2);
      s.walk(dx, dy).until((o) => (o.g.p.x - d.x) * dx + (o.g.p.y - d.y) * dy > 1.5 + late * 0.05, 9);
      const before = count(s, 'shut');
      s.tool(id, d.x, d.y).run(0.5).tool(id, d.x, d.y).run(1.5).walk(0, 0);
      s.expect((o) => well(o) && count(o, 'shut') - before <= 2);
      s.expect((o) => (o.g.level.roomAt(o.g.p.x, o.g.p.y) === STRONG) === (o.g.strong[STRONG] === 'shut') || o.g.room === -1);
    }
  });
}
scene('Every tool at once, in every tick, with Focus held', (s) => {
  s.room('two-columns').guard('ram', 33, 6).guard('headsman', 41, 6).guard('lodestar', 37, 5).do('cheat', 'cooldown', 1).hold(true);
  for (let i = 0; i < 900; i++) {
    for (const id of Object.keys(TOOLS)) s.do('cast', id, (i * 37) % 256);
    s.walk(Math.cos(i / 40), Math.sin(i / 25)).tick();
    if (s.g.state === 'dead') s.do('retry');
  }
});
for (const type of Object.keys(GUARDS))
  scene(`Two of the ${type} on one spot part`, (s) => {
    s.room('empty').do('cheat', 'god', 1).guard(type, 13, 6).guard(type, 13, 6).takeGuard(13, 6);
    const [a, b] = s.g.guards.slice(-2);
    const gap = () => Math.hypot(a.x - b.x, a.y - b.y);
    let close = 0;
    for (let i = 0; i < 60 * 20; i++) {
      s.tick();
      if (gap() < 0.3 && a.st === 'idle' && b.st === 'idle') close++;
    }
    s.expect(() => close < 90);
  });
scene('With its guards lured into another room a strongroom is not opened for good, and shuts when one is back', (s) => {
  s.setup.seed = 5;
  s.place('vault').do('cheat', 'god', 1).tick();
  const d = s.g.doors.find((o) => o.room === STRONG);
  const [x, y] = s.g.level.rooms[0].entry;
  const own = s.g.guards.filter((q) => q.room === STRONG);
  for (const q of own) s.do('move', q.id, Math.round(x * 100), Math.round(y * 100));
  s.run(0.2).expect((o) => o.g.strong[STRONG] === 'waiting');
  s.hero(...d.inside).run(0.2);
  s.expect((o) => o.g.strong[STRONG] === 'waiting').didNotSee('shut');
  const [a, b] = s.g.level.rooms[STRONG].spots[0];
  s.do('move', own.find((q) => GUARDS[q.type].spaced).id, Math.round(a * 100), Math.round(b * 100)).run(0.2);
  s.saw('shut').expect((o) => o.g.strong[STRONG] === 'shut');
});
