// The same seed and inputs give the same game, and a code carries all of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, step, packMove, Recorder, decode, encode, hashState, PLACES } from '../../src/rules.js';
import { BOTS, dice } from '../bots/brains.js';
import { jobAt, replay, runJob } from '../bots/job.js';
const MINUTES = 60 * 60;

/** Someone who plays on for a fixed time, whatever happens. */
function play(ticks, seed) {
  const setup = { place: 'vault', seed, heat: 1 };
  const g = newRun({ ...setup, place: PLACES.vault });
  const rec = new Recorder(setup);
  const rnd = dice(seed);
  const m = { side: 1, tick: 0 };
  let move = 0;
  for (; m.tick < ticks; m.tick++) {
    const bot = m.tick % 1200 < 300 ? BOTS.masher : BOTS.coward;
    const want = bot.play(g, { room: Math.max(1, g.checkpoint) }, m, rnd);
    move = packMove(want.x, want.y, move);
    const input = { move, focus: want.focus, acts: g.state === 'dead' ? [['retry']] : want.acts };
    rec.add(input);
    step(g, input);
    g.ev.length = 0;
  }
  return { g, rec, code: rec.code(g) };
}

test('five minutes of play end in the same state, twice and through a code', () => {
  const a = play(5 * MINUTES, 11);
  const b = play(5 * MINUTES, 11);
  assert.equal(hashState(a.g), hashState(b.g));
  const c = replay(a.code);
  assert.ok(c.same);
  assert.deepEqual(c.g, { ...a.g, ev: [] });
  assert.ok(a.g.seen.filter((o) => o === 2).length > 1 && a.g.t > 100, 'something was played');
});
test('the fingerprint notices the smallest difference', () => {
  const g = newRun({ place: PLACES.vault });
  const before = hashState(g);
  g.guards[2].time += 1e-12;
  assert.notEqual(hashState(g), before);
});
test('two minutes fit in a chat message', () => {
  const { code } = play(2 * MINUTES, 5);
  assert.ok(code.length < 4000, `${code.length} characters`);
});
test('a code survives being pasted inside other text, and odd commands', () => {
  const rec = new Recorder({ place: 'bench', seed: 0, heat: 4 });
  rec.add({
    move: 512,
    focus: true,
    acts: [
      ['spawn', 'ram', 1300, -5],
      ['spawn', 'ram', 0, 99999],
    ],
  });
  rec.add({ move: 0, focus: false, acts: [['cast', 'swap', -1]] });
  const back = decode(`Mind-man bug, build abc\n?dev&replay=${encode(rec, 0xfedcba98)} thanks`);
  assert.deepEqual(back.changes, rec.changes);
  assert.deepEqual([back.setup, back.ticks, back.hash], [rec.setup, 2, 0xfedcba98]);
  assert.throws(() => decode('hello'), /no replay code/);
});
test('a planted bug is caught by a bot, and its code brings back the same moment', () => {
  const job = { ...jobAt(0), room: 4 };
  const r = runJob(job, { 60: [['shove', 4, 6600, 2640]] }); // the sleeping Shade, into the wall behind it
  assert.match(r.problem, /inside a wall: shade/);
  const again = replay(r.code);
  assert.ok(again.same);
  assert.equal(again.g.p.x, r.g.p.x);
  assert.equal(again.g.guards[4].y, 26.4);
});
