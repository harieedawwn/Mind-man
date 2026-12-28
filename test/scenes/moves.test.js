// One blow for every guard: what each move does to the hero and to friends (docs/spec/moves.md).
import assert from 'node:assert/strict';
import { scene } from './scene.js';
/** The guard at (6, 5) in an empty room, the hero `away` metres to his right, until the blow has landed. */
const struck = (s, who, away) => {
  s.room('empty')
    .do('cheat', 'peace', 1)
    .guard(who, 8, 6)
    .hero(8 + away, 6)
    .run(1)
    .do('cheat', 'peace', 0);
  s.until((o) => o.q.st === 'commit', 12).hero(s.q.x + away, s.q.y);
  return s;
};
const hurtBy = (s) => s.events.some((e) => e.k === 'hurt');
for (const [away, hit] of [[1.6, true], [2.9, false], [4.6, true]])
  scene(`Quake: ${away} m away he is ${hit ? 'struck' : 'safe'}`, (s) => {
    struck(s, 'ram.plinths', away).until((o) => o.q.st === 'rest', 3);
    assert.equal(hurtBy(s), hit);
  }); // prettier-ignore
