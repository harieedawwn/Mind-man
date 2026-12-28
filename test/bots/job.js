// One bot job: a character plays a whole building, the watcher looks on. A failure carries its replay code.
import { GEAR, TOOLS, makeLoadout, newRun, step, packMove, Recorder, playback, decode, hashState, PLACES } from '../../src/rules.js';
import { BOTS, dice } from './brains.js';
import { watch } from './watch.js';
const JOB_LIMIT = 1500; // seconds; a finishing bot that needs longer has found a dead end
const PLAY_TIME = 60; // seconds for characters that never finish

/** What the n-th job brings: any three tools, mostly with a change, any gear of any grade. The same n, the same things. */
export function loadoutAt(n) {
  const rnd = dice(n * 31 + 7);
  const any = (list) => list[Math.floor(rnd() * list.length)];
  const tools = Object.keys(TOOLS).sort(() => rnd() - 0.5).slice(0, 3); // prettier-ignore
  const changes = Object.fromEntries(tools.filter(() => rnd() < 0.7).map((id) => [id, any(TOOLS[id].changes).id]));
  const pieces = Object.values(GEAR).sort(() => rnd() - 0.5).slice(0, 6); // prettier-ignore
  return makeLoadout({ tools, changes, gear: pieces.map(({ id }) => ({ id, grade: 1 + Math.floor(rnd() * 4) })) });
}
/** The n-th job of a set: every seed is another building; every heat and every character come round. Job 0 is the building made by hand. */
export function jobAt(n) {
  const names = Object.keys(BOTS);
  return {
    place: 'vault',
    seed: n,
    heat: Math.floor(n / 5) % 3,
    bot: n ? names[n % 5] : 'wanderer',
    room: 0,
    loadout: n ? loadoutAt(n) : undefined,
  };
}
/** Counts seconds and blows per room, for the table of test/bots/run.js. */
function stopwatch() {
  const rooms = new Map();
  return {
    rooms,
    tick(g) {
      if (g.room < 0) return;
      const { id, strong } = g.level.rooms[g.room];
      const o = rooms.get(g.room) || { id, strong: !!strong, ticks: 0, blows: 0 };
      o.ticks++;
      o.blows += g.ev.filter((e) => e.k === 'hurt').length;
      rooms.set(g.room, o);
    },
  };
}

/** job.room > 0 begins in that room and stays there. plant: acts to add at a tick, for tests that break something on purpose. */
export function runJob(job, plant = {}) {
  const setup = { place: job.place, seed: job.seed, heat: job.heat, ...(job.loadout && { loadout: job.loadout }) };
  const g = newRun({ ...setup, place: PLACES[job.place] });
  const rec = new Recorder(setup);
  const watchTime = stopwatch();
  const rnd = dice(job.seed);
  const check = watch();
  const bot = BOTS[job.bot];
  const memory = { side: 1, tick: 0 };
  const limit = (bot.finishes ? JOB_LIMIT : PLAY_TIME) * 60;
  let problem = null;
  let move = 0;
  for (; memory.tick < limit && !problem && g.state !== 'out'; memory.tick++) {
    let input;
    if (g.state === 'dead') input = { move: 0, focus: false, acts: [['retry']] };
    else {
      const want = bot.play(g, job, memory, rnd);
      move = packMove(want.x, want.y, move);
      input = { move, focus: want.focus, acts: want.acts };
    }
    if (memory.tick === 0 && job.room > 0) input.acts = [['jump', job.room]];
    if (plant[memory.tick]) input.acts = [...input.acts, ...plant[memory.tick]];
    rec.add(input);
    step(g, input);
    problem = check(g);
    watchTime.tick(g);
    g.ev.length = 0;
  }
  if (!problem && bot.finishes && g.state !== 'out') problem = `the job was not finished in ${limit / 60}s`;
  const code = rec.code(g);
  if (!problem && job.seed % 8 === 0 && replay(code).hash !== hashState(g)) problem = 'the replay ended differently';
  return { job, problem, code, deaths: check.deaths(), ticks: memory.tick, rooms: [...watchTime.rooms.values()], value: g.value, g };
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
