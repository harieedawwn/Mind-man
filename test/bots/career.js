// Whole careers: the people of people.js play real jobs with what they own, spend at home as tools/economy/player.js does, and go again.
// node test/bots/career.js [careers] [jobs]. Everything watch.js forbids is forbidden here too, and every job must replay exactly.
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { hashState } from '../../src/rules.js';
import { begin, leave, mend, settle } from '../../src/growth/index.js';
import { TASTES, evening, wanted } from '../../tools/economy/player.js';
import { play } from './balance.js';
import { replay } from './job.js';
import { watch } from './watch.js';

const WHO = [
  ['average', 'usual', false],
  ['good', 'reckless', true],
  ['weak', 'careful', false],
  ['good', 'usual', true],
  ['average', 'greedy', false],
];
const twice = (list) => new Set(list).size !== list.length;
/** What must be true of everything he owns, always. */
export function wrong(o) {
  if (twice(o.tools)) return `a tool twice: ${o.tools}`;
  if (twice(o.changes)) return `a change twice: ${o.changes}`;
  if (twice(o.home)) return `a step twice: ${o.home}`;
  if (!Number.isInteger(o.coin) || o.coin < 0) return `${o.coin} coin`;
  if (o.worn.tools.length !== 3 || twice(o.worn.tools)) return `carries ${o.worn.tools}`;
  if (Object.values(o.gear).some((n) => n.some((v) => !Number.isInteger(v) || v < 0))) return 'pieces of gear below nothing';
  if (Object.values(o.relics).some((n) => !(n > 0))) return 'relics below nothing';
  if (twice([...o.chests, ...(o.lost || [])].map((c) => c.seed))) return 'one chest twice';
  try {
    assert.deepEqual(mend(JSON.parse(JSON.stringify(o))), o);
  } catch (e) {
    return `a save changes it: ${e.message.slice(0, 300)}`;
  }
  return null;
}

/** n: which career. Returns a line for each job, and the first problem if there is one. */
export function career(n, jobs) {
  const [level, plan, bold] = WHO[n % WHO.length];
  const who = { name: `career ${n}`, taste: Object.values(TASTES)[n % 5], bold };
  let owned = begin(n * 7919 + 3);
  const life = { n, level, plan, days: [], problem: null };
  const fail = (job, what, code) => (life.problem = `job ${job + 1}: ${what}${code ? `\n     ?dev&replay=${code}` : ''}`);
  for (let i = 0; i < jobs && !life.problem; i++) {
    owned = mend(JSON.parse(JSON.stringify(leave(wanted(who, owned), owned)))); // the page may close while he is out
    const { job } = owned;
    const o = play(`${level},${plan},0`, n * 1000 + i + 1, job, watch());
    if (o.problem || o.state === 'play') fail(i, o.problem || 'never finished', o.code);
    else if (replay(o.code).hash !== hashState(o.g)) fail(i, 'the replay ended differently', o.code);
    const out = o.state === 'out';
    const back = settle({ out, chests: o.g.carried, seed: o.g.seed }, owned);
    const lost = wrong(back) || (back === owned && 'not settled');
    owned = evening(who, back);
    const { heat, conditions, loadout } = job;
    const kit = { gear: loadout.gear.reduce((a, g) => a + g.grade, 0), changes: Object.keys(loadout.changes).length };
    life.days.push({ out, value: o.value, t: o.t, heat, conditions: conditions.length, ...kit, coin: owned.coin, home: owned.home.length });
    if (!life.problem && (lost || wrong(owned))) fail(i, lost || wrong(owned));
  }
  return life;
}

async function careers(count, jobs) {
  const file = fileURLToPath(import.meta.url);
  const every = Math.min(count, availableParallelism());
  const parts = await Promise.all(
    Array.from({ length: every }, (_, first) => {
      const worker = new Worker(file, { workerData: { career: { first, every, count, jobs } } });
      return new Promise((resolve, reject) => worker.once('message', resolve).once('error', reject));
    }),
  );
  return parts.flat().sort((a, b) => a.n - b.n);
}
const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);

if (!isMainThread && workerData?.career) {
  const { first, every, count, jobs } = workerData.career;
  const mine = [];
  for (let n = first; n < count; n += every) mine.push(career(n, jobs));
  parentPort.postMessage(mine);
} else if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const [count, jobs] = [Number(process.argv[2] || 10), Number(process.argv[3] || 30)];
  const lives = await careers(count, jobs);
  console.log('career                 jobs     out %  worth home  seconds  gear  changes  steps');
  const line = (name, days) => {
    const cells = [
      days.length,
      100 * mean(days.map((d) => +d.out)),
      mean(days.map((d) => d.value)),
      mean(days.map((d) => d.t)),
      mean(days.map((d) => d.gear)),
      mean(days.map((d) => d.changes)),
      mean(days.map((d) => d.home)),
    ];
    console.log(name.padEnd(20) + cells.map((v, i) => v.toFixed(i > 3 ? 1 : 0).padStart([7, 10, 12, 9, 6, 9, 7][i])).join(''));
  };
  for (const l of lives) line(`${l.n} ${l.level}, ${l.plan}`, l.days);
  for (let from = 0; from < jobs; from += 10)
    line(
      `jobs ${from + 1} to ${Math.min(jobs, from + 10)}`,
      lives.flatMap((l) => l.days.slice(from, from + 10)),
    );
  const bad = lives.filter((l) => l.problem);
  for (const l of bad) console.log(`FAIL career ${l.n} (${l.level}, ${l.plan}), ${l.problem}`);
  console.log(`${bad.length ? 'FAILED' : 'ok'}  ${lives.length} careers, ${lives.flatMap((l) => l.days).length} jobs`);
  process.exitCode = bad.length ? 1 : 0;
}
