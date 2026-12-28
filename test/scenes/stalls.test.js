// Nobody waits for ever: moments in which a hunt once stood still, found by the balance bots.
import assert from 'node:assert/strict';
import test from 'node:test';
import { jobAt, runJob } from '../bots/job.js';
import { scene } from './scene.js';
import { PLACES } from '../../src/rules.js';
import { makeLevel } from '../../src/core/level.js';
import { isSure } from '../../src/core/senses.js';

for (const type of ['shade', 'headsman', 'ram'])
  scene(`A ${type} comes for a hero who hugs the wall at the other end of the room`, (s) => {
    s.room('empty').do('cheat', 'god', 1).hero(4, 16.6).guard(type, 4.5, 11);
    s.until((o) => isSure(o.q.mind) && o.q.st === 'idle', 20).takeGuard(21, 16.2);
    s.until((o) => Math.hypot(o.g.p.x - o.q.x, o.g.p.y - o.q.y) < 10, 12).until((o) => o.q.st === 'commit', 20);
  });
scene('A shade and a lodestar left alone with him do not hold their places for ever: the one who can strike steps forward', (s) => {
  s.room('empty').do('cheat', 'god', 1).hero(13, 5).guard('lodestar', 9, 8);
  const ring = s.q;
  s.guard('shade', 9, 5).until(() => isSure(ring.mind) && isSure(s.q.mind), 20);
  s.do('move', ring.id, 2100, 1400).takeGuard(21, 15.5);
  s.events = [];
  s.q.mind.role = 'cut'; // he already holds the way out, at the far end
  s.until((o) => o.events.some((e) => e.k === 'strike' && e.type === 'shade'), 25);
});
/** Did this blow end at the edge of a hole? */
const isEdge = (level, { x, y, ang, len }) => level.isHole(x + Math.cos(ang) * (len + 0.3), y + Math.sin(ang) * (len + 0.3));
for (const type of ['headsman', 'ram'])
  scene(`A ${type} walks round a hole instead of striking into it for ever`, (s) => {
    s.setup.seed = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((n) => makeLevel(PLACES.vault, n).rooms[1].id === 'strong-well');
    s.place('vault').do('cheat', 'god', 1).do('jump', 1).tick();
    const r = s.g.level.rooms[1];
    for (const q of s.g.guards.filter((o) => o.room === 1)) s.do('remove', q.id);
    s.g.strong[1] = 'clear'; // no door in this scene
    const [x, y] = [r.x + r.w / 2, r.y + r.h / 2];
    s.guard(type, x, y + 4)
      .hero(x, y - 4)
      .until((o) => isSure(o.q.mind), 20);
    s.events = [];
    s.run(40);
    const strikes = s.events.filter((e) => e.k === 'strike');
    const blows = s.events
      .filter((e) => e.k === 'crash')
      .map((e) => ({ ...e, over: s.g.level.isHole(e.x + Math.cos(e.ang), e.y + Math.sin(e.ang)) }));
    const wasted = type === 'ram' ? blows.filter((e) => e.over).length : strikes.filter((e) => isEdge(s.g.level, e)).length;
    assert.ok(strikes.length > 3 && wasted <= strikes.length / 3, `${wasted} of ${strikes.length} ended at the hole`);
  });
test('A guard on the far side of a door makes up his mind: 14 m from him he does not turn back and forth', () => {
  assert.equal(runJob(jobAt(126)).problem, null);
});
test('A guard who meets a plinth at rest on his way gets round it', () => {
  assert.equal(runJob(jobAt(41)).problem, null);
});
test('A Ram who runs into the Warden during his entrance does not leave him on his knees', () => {
  assert.equal(runJob(jobAt(811)).problem, null);
});
for (const [wounds, how] of [
  [2, 'felled'],
  [0, 'broken'],
])
  // prettier-ignore
  scene(`Shared Fate: a Ram ${how} by the blow he gives a friend tied to him stays so, his own crash does not undo it`, (s) => {
    s.room('empty').do('cheat', 'god', 1).guard('headsman', 13, 9);
    const friend = s.q;
    s.guard('ram', 13, 5).hero(13, 14).until((o) => o.q.st === 'fire', 30);
    const ram = s.q;
    Object.assign(ram, { wounds, open: wounds ? 9 : 0 });
    s.g.rope = { a: ram, b: friend, len: 9, life: 9, full: 9, reels: false, shared: true };
    s.do('move', friend.id, Math.round(ram.x * 100 + Math.cos(ram.ang) * 160), Math.round(ram.y * 100 + Math.sin(ram.ang) * 160));
    s.until(() => friend.wounds > 0, 3).expect(() => !(ram.crash > 0) && (wounds ? ram.felled : ram.broken > 0));
    s.run(5);
  });
