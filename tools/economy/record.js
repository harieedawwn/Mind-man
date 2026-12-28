// npm run sim:record: the balance bots play 50 jobs per player of the economy run; what they brought or lost goes to outcomes.json.
// Do it again when jobs changed much. One job is [out, [kind, worth], ...], chests in the order they were taken.
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { play } from '../../test/bots/balance.js';
import { PEOPLE } from './run.js';

const JOBS = 50;
/** Until chests on the floor have a kind of their own (P11): the prize of a strongroom is a reliquary, a heavy chest a strongbox. */
const kindOf = (c) => c.kind || (c.prize ? 'reliquary' : c.v >= 90 ? 'strongbox' : 'crate');

async function jobs() {
  const all = Object.entries(PEOPLE).flatMap(([who, p]) => Array.from({ length: JOBS }, (_, i) => [who, p.group, i + 1]));
  const n = availableParallelism();
  const file = fileURLToPath(import.meta.url);
  const parts = Array.from({ length: n }, (_, k) => {
    const worker = new Worker(file, { workerData: { jobs: all.filter((_, i) => i % n === k) } });
    return new Promise((resolve, reject) => worker.once('message', resolve).once('error', reject));
  });
  return (await Promise.all(parts)).flat();
}

if (!isMainThread)
  parentPort.postMessage(
    workerData.jobs.map(([who, group, seed]) => {
      const o = play(group, seed);
      return [who, seed, [o.state === 'out' ? 1 : 0, ...o.got.map((c) => [kindOf(c), c.v])]];
    }),
  );
else {
  const played = await jobs();
  const lines = Object.keys(PEOPLE).map((who) => {
    const mine = played.filter((j) => j[0] === who).sort((a, b) => a[1] - b[1]);
    return `"${who}": [\n${mine.map((j) => JSON.stringify(j[2])).join(',\n')}\n]`;
  });
  writeFileSync(new URL('./outcomes.json', import.meta.url), `{${lines.join(',\n')}}\n`);
}
