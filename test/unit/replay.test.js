// The same seed and inputs give the same game, and a code carries all of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, step, packMove, Recorder, decode, encode, hashState, PLACES } from '../../src/rules.js';
import { BOTS, dice } from '../bots/brains.js';
import { jobAt, loadoutAt, replay, runJob } from '../bots/job.js';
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
test('a code holds the whole job, loadout included', () => {
  const setup = { place: 'bench', seed: 3, heat: 1, conditions: ['blackout'], loadout: loadoutAt(12) };
  setup.loadout.relics = ['key'];
  assert.deepEqual(decode(encode({ setup, ticks: 0, changes: [] })).setup, setup);
});
test('a code from before the loadout still plays, one from a newer game says so', () => {
  // prettier-ignore
  const old = 'MM1.KJeO1ycltsbiLUABZL8A4XLp36tw9qDJC460PfbhnHnVrACe0WFG02pEI6IwphMPq7jKo62jKTJtSmaj3rpY4gJwLt0r2RQGRepbsWYsgvSilCxwSoo6MEO8tdPfYImuxbSwC-1YFP1_Va-rxrNirJduS60ZqiGWjTeVBNuDSbN4cL2RIsYBsxAQ9MXBEoUjLD6u2jD8Pj6BR6Peo0GdUOxkO19Bji3tGFLbdvSHbtwJ99fTIdsEjQDrXFxutzcA-50gTRrsBlat5pnk8qtIK3R2h3FKNBkriQver0_8XCNc0tiVYVz3ku603BLorE1Jph5T3k4QjCwQQ2wx363GQsYJeqv0weLoGf6v7LFkrISDEx1g21Xr578KmIvWHiuyZQCyDy80G3vgwDab15uOrAP9vQoyItw_3nteepOockprHy67CwvTRh7g2YPZ7EG0X138ynFeyeL-MBjWT4BdsMFKy-XR8gInWpxfIeUxzCq1lVqJ3Hq7mEs-M62B31CZrpYeAYGI-qfw2rle5JA3RTv57L6l7fwg6i6YkE3dAmvd2w6oCnylAv17Rvh-Wi9hGPYX005rhIJ0XtJ_opotFj9KGZT3Dnno6gutVMuEfS6QOaDjBxQoFYY0y8NDQndkXmwRnK6skDV-twVvFwQwNIZ6WrL7TpXb-5hxGwq6caRc89iv5ngLKNC7WDNohbI7YyKFG2RVE5Uup3ezlOaylTUS5MZzJvE6gMtECOBJdVzhIyONMFbTW1Q5oKxF5C7BlVrxEmJ41RDnSaEiA4BRoe2aeWwpS0DrGiePC63meW-NL9YZQbMm1eV0T8hxkBkAY3JBnJ1mJ3P7RzmgvP2gs486UhNuCC_fkkqt0UdA7uKBgYUsrpe3Y1KbcaD93xl7dljgIdKM9boYNd1Ttk4NI_6T4_6d9P_6VXN4uNRJ3SaxRnjoW5zarIYX2FZM9bdyCpereFpVcvdlx5YpUYF76I5cfTk-DmXW09JHwSJX8AFGozY6';
  const { g } = replay(old);
  assert.deepEqual(g.loadout.tools, ['swap', 'barrier', 'anchor']);
  assert.ok(g.t > 20);
  assert.throws(() => decode('MM9.abc'), /newer version/);
});
