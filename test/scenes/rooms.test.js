// Doors, strongrooms, conditions and the way out, in buildings made from seeds.
import { scene } from './scene.js';
import { makeLevel } from '../../src/core/level.js';
import { breakSeal } from '../../src/core/combat.js';
import { GUARDS, PLACES, blockedBy } from '../../src/rules.js';
const STRONG = 1; // strongrooms come right after the gate in the list of rooms
const count = (s, k) => s.events.filter((e) => e.k === k).length;
const door = (s, room = STRONG) => s.g.doors.find((d) => d.room === room);
/** This many metres from the door: above 0 inside its room, below 0 in the corridor. */
const from = (d, metres) => {
  const [dx, dy] = [Math.sign(d.inside[0] - d.x), Math.sign(d.inside[1] - d.y)];
  return [d.x + dx * metres, d.y + dy * metres];
};
function building(s, seed = 5) {
  s.setup.seed = seed;
  s.place('vault').do('cheat', 'god', 1).tick();
  return s;
}
const seedWith = (condition) => {
  for (let seed = 1; ; seed++) if (makeLevel(PLACES.vault, seed).conditions.join() === condition) return seed;
};
/** In front of the strongroom, then through its door on foot. */
function enter(s) {
  const d = door(s);
  const [x, y] = from(d, 1);
  return s
    .hero(...from(d, -2.2))
    .walk(x - s.g.p.x, y - s.g.p.y)
    .until((o) => o.g.strong[STRONG] === 'shut', 4)
    .walk(0, 0);
}
const breakStones = (s) => {
  for (const o of s.g.seals.filter((q) => q.room === STRONG)) breakSeal(s.g, o, 0);
  return s;
};

scene('A common door opens for him, shows the room at once, and never shuts', (s) => {
  building(s);
  const i = s.g.level.rooms[0].next[0];
  const d = s.g.doors.find((o) => o.room === i);
  s.expect((o) => o.g.seen[i] === 0);
  s.hero(...from(d, -1.8)).run(0.4);
  s.expect((o) => o.g.seen[i] === 1 && d.lift === 1).didNotSee('room');
  s.hero(...from(d, 3)).tick();
  s.expect((o) => o.g.seen[i] === 2 && o.events.some((e) => e.k === 'room' && e.room === i && e.first));
  s.run(5)
    .expect(() => d.open)
    .didNotSee('shut');
});
scene('A room he comes back to is not new', (s) => {
  building(s);
  const i = s.g.level.rooms[0].next[0];
  const d = s.g.doors.find((o) => o.room === i);
  s.hero(...from(d, 3)).hero(...from(d, -2));
  s.hero(...from(d, 3)).expect((o) => {
    const firsts = o.events.filter((e) => e.k === 'room' && e.room === i).map((e) => e.first);
    return firsts.length === 2 && firsts[0] && !firsts[1];
  });
});
scene('A strongroom shuts behind him and opens when its stones are broken', (s) => {
  enter(building(s)).saw('door').saw('shut').run(1);
  s.expect((o) => door(o).lift === 0 && blockedBy(o.g, door(o).x, door(o).y, 0.4) === 'door');
  const doors = count(s, 'door');
  breakStones(s).run(1);
  s.expect((o) => o.g.strong[STRONG] === 'clear' && door(o).lift === 1 && count(o, 'door') === doors + 1);
  s.hero(...from(door(s), -3))
    .hero(...from(door(s), 3))
    .run(1);
  s.expect((o) => door(o).open && count(o, 'shut') === 1);
});
scene('With nobody left to break the stones, the strongroom lets him go', (s) => {
  enter(building(s));
  for (const q of s.g.guards.filter((o) => o.room === STRONG)) s.do('remove', q.id);
  s.tick().expect((o) => o.g.strong[STRONG] === 'clear' && door(o).open);
});
scene('A closing door waits for the hero who stands in it, and follows him once he leaves', (s) => {
  enter(building(s));
  s.g.doors.forEach((d) => d.room === STRONG && (d.lift = 1));
  s.hero(...from(door(s), 0.2)).tick();
  s.expect((o) => door(o).lift >= 0.7);
  s.hero(...from(door(s), 2)).run(0.5);
  s.expect((o) => door(o).lift === 0 && o.g.strong[STRONG] === 'shut');
});
scene('Swap through a shut door: he is out, the door opens for him, and shuts again behind him', (s) => {
  enter(building(s)).run(3);
  s.q = s.g.guards.find((q) => q.room === STRONG);
  const out = from(door(s), -1.6);
  s.hero(...from(door(s), 1.6));
  s.until((o) => o.q.st === 'idle' && o.takeGuard(...out).tool('swap', ...out) && count(o, 'swap') === 1, 20);
  s.expect((o) => o.g.level.roomAt(o.g.p.x, o.g.p.y) === -1).run(1);
  s.expect((o) => o.g.strong[STRONG] === 'waiting' && door(o).open);
  s.hero(...from(door(s), 2.5)).run(0.2);
  s.expect((o) => o.g.strong[STRONG] === 'shut' && count(o, 'shut') === 2);
});
scene('A chest swapped onto a door line can still be taken', (s) => {
  building(s);
  const i = s.g.level.rooms[0].next[0];
  const d = s.g.doors.find((o) => o.room === i);
  s.hero(...from(d, -1.5))
    .run(0.5)
    .hero(...from(d, 0));
  const chest = s.g.loot.find((c) => s.g.level.roomAt(c.x, c.y) === i);
  chest.x = d.inside[0]; // in plain reach of the tool
  chest.y = d.inside[1];
  s.tool('swap', chest.x, chest.y).run(0.1);
  s.expect((o) => o.g.loot.includes(chest) && Math.hypot(chest.x - d.x, chest.y - d.y) < 0.5);
  s.hero(d.x, d.y)
    .run(1)
    .expect((o) => o.g.value === chest.v);
});
scene('An anchor left on the door line brings him to one side of the shut door, never into it', (s) => {
  building(s)
    .hero(...from(door(s), -1.5))
    .run(0.7);
  s.hero(...from(door(s), 0))
    .tool('anchor')
    .hero(...from(door(s), 2.5));
  s.until((o) => door(o).lift === 0, 2)
    .tool('anchor')
    .saw('recall');
  s.expect((o) => !blockedBy(o.g, o.g.p.x, o.g.p.y, o.g.p.r)).run(0.5);
  s.expect((o) => (o.g.level.roomAt(o.g.p.x, o.g.p.y) === STRONG ? !door(o).open : door(o).open));
});
scene('A barrier on the door line does not trap him or hold the door', (s) => {
  enter(building(s));
  s.hero(...from(door(s), 1.5)).tool('barrier', door(s).x, door(s).y);
  s.run(0.6).expect((o) => door(o).lift === 0);
  breakStones(s).run(6);
  const [x, y] = from(door(s), -3);
  s.walk(x - s.g.p.x, y - s.g.p.y)
    .until((o) => o.g.level.roomAt(o.g.p.x, o.g.p.y) === -1, 4)
    .walk(0, 0);
});
scene('After death he stands inside the door he came through', (s) => {
  enter(building(s)).do('cheat', 'god', 0).tick();
  s.g.armor = 1;
  s.until((o) => o.g.state === 'dead', 90)
    .do('retry')
    .tick();
  s.expect((o) => Math.hypot(o.g.p.x - door(o).inside[0], o.g.p.y - door(o).inside[1]) < 0.5);
  s.run(0.5).expect((o) => o.g.strong[STRONG] === 'shut' && !door(o).open);
});
scene('The way out works as soon as he carries something', (s) => {
  building(s);
  const { exit } = s.g.level;
  const gate = [exit.x + exit.w / 2, exit.y + 0.6];
  s.hero(...gate)
    .run(0.2)
    .expect((o) => o.g.state === 'play');
  const c = s.g.loot[0];
  s.hero(c.x, c.y)
    .run(1)
    .expect((o) => o.g.value === c.v && o.g.bag === c.v);
  s.hero(...gate)
    .tick()
    .saw('out');
});
scene('Blackout: no torch burns, and the dark pays more', (s) => {
  building(s, seedWith('blackout')).expect((o) => !o.g.level.lamps.length && o.g.level.cold.length > 9);
  const worth = (o, room) => o.g.loot.filter((c) => o.g.level.roomAt(c.x, c.y) === room).reduce((n, c) => n + c.v, 0);
  s.expect((o) => o.g.level.rooms.every((r, i) => !r.depth || worth(o, i) >= 150)); // by torchlight the poorest room holds 105
});
scene('Patrol change: two rooms he cannot see trade guards', (s) => {
  building(s, seedWith('patrol'));
  const homes = (o) => o.g.guards.map((q) => q.room).join();
  const before = homes(s);
  s.until((o) => homes(o) !== before, 150);
  s.expect((o) => o.g.guards.every((q) => o.g.level.roomAt(q.x, q.y) === q.room));
});
scene('A swap from a shut strongroom to the edge of another room shuts the door once, not at every tick', (s) => {
  enter(building(s));
  const other = s.g.level.rooms.findIndex((r) => r.depth && !r.strong);
  const r = s.g.level.rooms[other];
  s.hero(r.x + 0.6, r.y + r.h / 2 + 3).run(1);
  s.expect((o) => count(o, 'shut') === 1 && o.g.strong[STRONG] === 'waiting' && o.g.room === -1);
});
scene('A strongroom stone cracks at the first blow and breaks at the second; one blow counts once', (s) => {
  enter(building(s));
  const [stone] = s.g.seals.filter((o) => o.room === STRONG);
  const by = s.g.guards.find((q) => q.room === STRONG);
  breakSeal(s.g, stone, 0, by);
  breakSeal(s.g, stone, 0, by);
  s.run(1).saw('chip').didNotSee('seal');
  s.expect(() => stone.hp === 1);
  breakSeal(s.g, stone, 0, by);
  s.tick()
    .saw('seal')
    .expect(() => stone.hp === 0);
});
scene('After three deaths in one room a guard is missing, but never the last who can break its stones', (s) => {
  enter(building(s));
  const here = () => s.g.guards.filter((q) => q.room === STRONG);
  const before = here().length;
  for (const [deaths, gone] of [
    [2, 0],
    [1, 1],
    [12, before - 1],
  ]) {
    for (let i = 0; i < deaths; i++) {
      s.g.state = 'dead';
      s.g.checkpoint = STRONG;
      s.do('retry').tick();
    }
    s.expect(() => here().length === before - gone);
  }
  s.expect(() => GUARDS[here()[0].type].spaced);
});
