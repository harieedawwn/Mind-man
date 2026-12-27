// One bot job: a character plays one room (or the whole place), the watcher looks on. A failure carries its replay code.
import { newRun, step, packMove, Recorder, playback, decode, hashState, PLACES } from '../../src/rules.js';
import { BOTS, dice } from './brains.js';
import { watch } from './watch.js';
const ROOM_LIMIT = 300; // seconds; a finishing bot that needs longer has found a dead end
const PLAY_TIME = 45; // seconds for characters that never finish

/** The n-th job of a set: every room, every heat and every character come round. */
export function jobAt(n) {
  const names = Object.keys(BOTS);
  const rooms = PLACES.vault.rooms.length;
  return {
    place: 'vault',
    seed: n + 1,
    heat: Math.floor(n / 5) % 3,
    bot: names[n % 5],
    room: n % 50 === 7 ? 1 : 1 + ((n + Math.floor(n / 5)) % (rooms - 1)),
    whole: n % 50 === 7,
  };
}
const finished = (g, job) => g.state === 'out' || (g.room > job.room && !job.whole);

/** plant: acts to add at a tick, for tests that break something on purpose. */
export function runJob(job, plant = {}) {
  const setup = { place: job.place, seed: job.seed, heat: job.heat };
  const g = newRun({ ...setup, place: PLACES[job.place] });
  const rec = new Recorder(setup);
  const rnd = dice(job.seed);
  const check = watch();
  const bot = BOTS[job.bot];
  const at = { room: job.room };
  const memory = { side: 1, tick: 0 };
  const limit = (bot.finishes ? ROOM_LIMIT * (job.whole ? 4 : 1) : PLAY_TIME) * 60;
  let problem = null;
  let move = 0;
  for (; memory.tick < limit && !problem && !finished(g, job); memory.tick++) {
    if (job.whole) at.room = Math.max(at.room, g.room);
    let input;
    if (g.state === 'dead') input = { move: 0, focus: false, acts: [['retry']] };
    else {
      const want = bot.play(g, at, memory, rnd);
      move = packMove(want.x, want.y, move);
      input = { move, focus: want.focus, acts: want.acts };
    }
    if (memory.tick === 0 && job.room > 0) input.acts = [['jump', job.room]];
    if (plant[memory.tick]) input.acts = [...input.acts, ...plant[memory.tick]];
    rec.add(input);
    step(g, input);
    problem = check(g);
    g.ev.length = 0;
  }
  if (!problem && bot.finishes && !finished(g, job)) problem = `the job was not finished in ${limit / 60}s`;
  const code = rec.code(g);
  if (!problem && job.seed % 8 === 0 && replay(code).hash !== hashState(g)) problem = 'the replay ended differently';
  return { job, problem, code, deaths: check.deaths(), ticks: memory.tick, g };
}
/** Plays a code to its end. Returns the state, its fingerprint, and whether that is the recorded one. */
export function replay(code) {
  const rec = decode(code);
  const g = newRun({ ...rec.setup, place: PLACES[rec.setup.place] });
  const next = playback(rec);
  for (let input = next(); input; input = next()) {
    step(g, input);
    g.ev.length = 0;
  }
  const hash = hashState(g);
  return { g, hash, same: hash === rec.hash };
}
