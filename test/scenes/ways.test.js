// Guards on their way: a shut door, a friend in the way. Both used to leave them standing for good.
import assert from 'node:assert/strict';
import { withinReach } from '../../src/guards/nav.js';
import { scene } from './scene.js';

scene('A guard who hunts someone behind a closed door walks up to the door', (s) => {
  s.room('one-seal').guard('headsman', 55, 5);
  const [x, y] = withinReach(s.g, s.q, 85, 10); // the door stands at 73, 10
  assert.ok(x > 69 && x < 73 && Math.abs(y - 10) < 2, `${x}, ${y}`);
  assert.deepEqual(withinReach(s.g, s.q, 61, 12), [61, 12]);
});
scene('Two guards who meet face to face pass each other', (s) => {
  s.room('empty').guard('lodestar', 11.4, 8).guard('shade', 14, 8).hero(35, 16);
  const [a, b] = s.g.guards;
  const walk = (q, x) => Object.assign(q.mind, { mood: 'curious', goal: 'search', left: 9, gx: x, gy: 8, plan: 9, wayT: 0, due: null });
  s.until(() => {
    walk(a, 20);
    walk(b, 5);
    return a.x > b.x;
  }, 4);
});
