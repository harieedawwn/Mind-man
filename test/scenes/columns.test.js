// Columns a charging Ram smashes: gone as cover, gone as an obstacle, never all of them, and the same in every replay.
import assert from 'node:assert/strict';
import test from 'node:test';
import { blockedBy, hashState, newRun, PLACES } from '../../src/rules.js';
import { sight } from '../../src/core/senses.js';
import { toward } from '../../src/guards/nav.js';
import { breakColumn } from '../../src/core/columns.js';
import { replay } from '../bots/job.js';
import { scene } from './scene.js';
const state = (st) => (s) => s.q.st === st;
const [X, Y] = [41, 10]; // the right one of two columns

/** A ram north of the column, the hero behind it. */
const smash = (s) =>
  s
    .room('two-columns')
    .hero(39, 14)
    .guard('ram', X, 5)
    .until(state('commit'))
    .hero(X, 14)
    .takeGuard(X, 6)
    .until((x) => x.q.crash > 0);

scene('A charging ram breaks a column and stuns himself on it', (s) =>
  smash(s)
    .saw('crash')
    .saw('column')
    .expect((x) => x.g.columns[1].hp === 0 && x.g.columns[0].hp === 1),
);
scene('A broken column hides nobody and stops nobody', (s) => {
  s.room('two-columns');
  assert.ok(!sight(s.g, X, Y - 3, X, Y + 3) && blockedBy(s.g, X, Y, 0.4) === 'post');
  assert.notDeepEqual(toward(s.g, { x: X, y: Y - 3, r: 0.6 }, X, Y + 3), [X, Y + 3]);
  smash(s);
  assert.ok(sight(s.g, X, Y - 3, X, Y + 3) && !blockedBy(s.g, X, Y, 0.4));
  assert.deepEqual(toward(s.g, { x: X, y: Y - 3, r: 0.6 }, X, Y + 3), [X, Y + 3]);
  s.hero(X, 12).do('cheat', 'god', 1).walk(0, -1).run(0.6);
  s.expect((x) => x.g.p.y < Y);
});
scene('The last column of a room holds', (s) => {
  smash(s);
  s.expect((x) => x.g.spare[1] === 0 && !breakColumn(x.g, 33, 9, 0.75, 1) && x.g.columns[0].hp === 1);
});
scene('Columns break the same way in a replay, and stay broken after a retry', (s) => {
  smash(s).run(2);
  const again = replay(s.rec.code(s.g));
  assert.equal(again.hash, hashState(s.g));
  assert.equal(again.g.columns[1].hp, 0);
  s.g.state = 'dead';
  s.do('retry').tick();
  s.expect((x) => x.g.columns[1].hp === 0);
});
test('no building lets a room lose more than half of its columns', () => {
  for (let seed = 1; seed < 40; seed++) {
    const g = newRun({ place: PLACES.vault, seed });
    g.level.rooms.forEach((r, i) => assert.ok(g.spare[i] <= r.posts.length / 2 && (r.posts.length < 2 || g.spare[i] > 0)));
    assert.ok(g.columns.every((c) => c.room >= 0));
  }
});
