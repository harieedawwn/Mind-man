// Every Plinth move meets Barrier, Swap, Stasis and Decoy (docs/spec/moves.md law 4).
import assert from 'node:assert/strict';
import { scene } from '../scene.js';

const hurtBy = (s) => s.events.some((e) => e.k === 'hurt');

/** Bring a Plinth guard to lock or commit in the empty room. */
function ready(s, who, state, hx = 11, hy = 6, faceEast = false) {
  s.room('empty').do('cheat', 'peace', 1).guard(who, 8, 6).hero(hx, hy);
  if (faceEast) s.walk(1, 0).run(0.3).walk(0, 0);
  s.run(1)
    .do('cheat', 'peace', 0)
    .until((o) => o.q.st === state, 15);
  return s;
}

/* ---------- Topple vs tools ---------- */
scene('Topple meets Barrier: barrier shortens the fall and saves the hero behind it', (s) => {
  ready(s, 'headsman.plinths', 'commit', 11.5, 6);
  const pillar = s.q;
  s.hero(pillar.x + Math.cos(pillar.ang) * 3.8, pillar.y + Math.sin(pillar.ang) * 3.8);
  s.tool('barrier', pillar.x, pillar.y);
  s.events = [];
  s.until(() => pillar.st === 'rest', 3);
  assert.equal(hurtBy(s), false);
});

scene('Topple meets Swap: trades places while blow stays aimed', (s) => {
  ready(s, 'headsman.plinths', 'commit', 10.5, 6);
  const pillar = s.q;
  const ang = pillar.ang;
  s.tool('swap', pillar.x, pillar.y);
  s.events = [];
  s.until(() => pillar.st === 'rest', 3);
  assert.ok(Math.abs(pillar.ang - ang) < 0.05);
  assert.equal(hurtBy(s), false);
});

scene('Topple meets Stasis: blow hangs while frozen', (s) => {
  ready(s, 'headsman.plinths', 'commit', 10.5, 6);
  const pillar = s.q;
  s.tool('stasis');
  s.run(1.0);
  assert.equal(pillar.st, 'commit', 'Pillar should stay frozen in commit');
});

scene('Topple meets Decoy: aims at Decoy and pops it', (s) => {
  ready(s, 'headsman.plinths', 'lock', 10.5, 6);
  const pillar = s.q;
  s.hero(pillar.x + 2.5, 4.2).tool('decoy', pillar.x + 2.5, 3); // stops against north wall inside 5 m reach
  s.hero(15, 13);
  s.until(() => pillar.st === 'rest', 5);
  assert.ok(
    s.events.some((e) => e.k === 'tool' && e.type === 'pop'),
    'Topple should pop the Decoy',
  );
});

/* ---------- Hurl vs tools ---------- */
scene('Hurl meets Barrier: high arc flies over a Barrier and still lands', (s) => {
  s.room('empty').do('cheat', 'peace', 1).guard('lodestar.plinths', 6, 6).hero(12, 6).run(1).do('cheat', 'peace', 0);
  const bracket = s.q;
  s.until(() => bracket.st === 'commit', 15);
  s.hero(bracket.tx, bracket.ty);
  s.tool('barrier', bracket.x, bracket.y); // Barrier stands between Bracket and hero
  s.events = [];
  s.until(() => bracket.st === 'rest', 3);
  assert.equal(hurtBy(s), true, 'high-arcing slab must fly over the Barrier and hit');
});

scene('Hurl meets Swap: trades places, slab lands at committed spot', (s) => {
  s.room('empty').do('cheat', 'peace', 1).guard('lodestar.plinths', 6, 6).hero(11, 6).run(1).do('cheat', 'peace', 0);
  const bracket = s.q;
  s.until(() => bracket.st === 'commit', 15);
  const [tx, ty] = [bracket.tx, bracket.ty];
  s.tool('swap', bracket.x, bracket.y);
  s.events = [];
  s.until(() => bracket.st === 'rest', 3);
  assert.equal(hurtBy(s), false);
  const slab = s.g.things.find((o) => o.k === 'slab' && o.post);
  assert.ok(slab && Math.hypot(slab.x - tx, slab.y - ty) < 0.3);
});

scene('Hurl meets Stasis: hangs in commit before throwing', (s) => {
  s.room('empty').do('cheat', 'peace', 1).guard('lodestar.plinths', 6, 6).hero(11, 6).run(1).do('cheat', 'peace', 0);
  const bracket = s.q;
  s.until(() => bracket.st === 'commit', 15);
  s.tool('stasis');
  s.run(1.0);
  assert.equal(bracket.st, 'commit');
  assert.equal(s.g.things.length, 0);
});

scene('Hurl meets Decoy: aims at Decoy and pops it', (s) => {
  s.room('empty').do('cheat', 'peace', 1).guard('lodestar.plinths', 6, 6).hero(11, 6).run(1).do('cheat', 'peace', 0);
  const bracket = s.q;
  s.until(() => bracket.st === 'lock', 15);
  s.hero(10, 4.2).tool('decoy', 10, 3); // stops against north wall inside 11 m reach
  s.hero(15, 13);
  s.until(() => bracket.st === 'rest', 5);
  assert.ok(
    s.events.some((e) => e.k === 'tool' && e.type === 'pop'),
    'Hurl should pop the Decoy',
  );
});

/* ---------- Creep vs tools ---------- */
scene('Creep meets Barrier: barrier blocks the fan', (s) => {
  ready(s, 'shade.plinths', 'commit', 9.4, 6, true);
  const herm = s.q;
  s.hero(herm.x + Math.cos(herm.ang) * 1.9, herm.y + Math.sin(herm.ang) * 1.9);
  s.tool('barrier', herm.x, herm.y);
  s.events = [];
  s.until(() => herm.st === 'rest', 3);
  assert.equal(hurtBy(s), false, 'Barrier should block Creep fan');
});

scene('Creep meets Swap: trades places while fan stays aimed', (s) => {
  ready(s, 'shade.plinths', 'commit', 9.4, 6, true);
  const herm = s.q;
  const ang = herm.ang;
  s.tool('swap', herm.x, herm.y);
  s.events = [];
  s.until(() => herm.st === 'rest', 3);
  assert.ok(Math.abs(herm.ang - ang) < 0.05);
  assert.equal(hurtBy(s), false);
});

scene('Creep meets Stasis: fan hangs while frozen', (s) => {
  ready(s, 'shade.plinths', 'commit', 9.4, 6, true);
  const herm = s.q;
  s.tool('stasis');
  s.run(1.0);
  assert.equal(herm.st, 'commit');
});

scene('Creep meets Decoy: unseen Herm aims at Decoy and pops it', (s) => {
  s.room('empty').do('cheat', 'peace', 1).guard('shade.plinths', 8, 4.5).hero(9.4, 4.5).walk(1, 0).run(0.3).walk(0, 0).run(1);
  const herm = s.q;
  s.do('cheat', 'peace', 0).until(() => herm.st === 'lock', 15);
  s.hero(herm.x + 1.1, 4.0).tool('decoy', herm.x + 1.1, 3); // stops against north wall inside 2.2 m fan
  s.hero(16, 13);
  s.until(() => herm.st === 'rest', 5);
  assert.ok(
    s.events.some((e) => e.k === 'tool' && e.type === 'pop'),
    'Creep should pop the Decoy',
  );
});
