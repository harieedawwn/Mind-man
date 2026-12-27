// Runs many bot jobs on all cores: node test/bots/run.js [jobs] [first]. Every failure prints a replay code.
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { jobAt, runJob } from './job.js';

function work({ first, jobs, every }) {
  const out = { jobs: 0, ticks: 0, deaths: 0, failed: [], done: [] };
  for (let n = first; n < jobs; n += every) {
    const r = runJob(jobAt(n));
    out.jobs++;
    out.ticks += r.ticks;
    out.deaths += r.deaths;
    out.done.push({ bot: r.job.bot, ticks: r.ticks, value: r.value, deaths: r.deaths, out: r.g.state === 'out', rooms: r.rooms });
    if (r.problem) out.failed.push({ n, problem: r.problem, job: r.job, code: r.code });
  }
  return out;
}
export async function runJobs(jobs, first = 0) {
  const every = Math.min(jobs, availableParallelism());
  const file = fileURLToPath(import.meta.url);
  const parts = await Promise.all(
    Array.from({ length: every }, (_, i) => {
      const worker = new Worker(file, { workerData: { first: first + i, jobs: first + jobs, every } });
      return new Promise((resolve, reject) => {
        worker.once('message', resolve);
        worker.once('error', reject);
      });
    }),
  );
  const sum = (k) => parts.reduce((a, p) => a + p[k], 0);
  return {
    jobs: sum('jobs'),
    ticks: sum('ticks'),
    deaths: sum('deaths'),
    failed: parts.flatMap((p) => p.failed),
    done: parts.flatMap((p) => p.done),
  };
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1] || 0;
const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);
/** Seconds per job by character, seconds and blows per visited room by drawing. */
function table(done) {
  const lines = ['character   jobs  median s  value  deaths'];
  for (const bot of new Set(done.filter((d) => d.out).map((d) => d.bot))) {
    const own = done.filter((d) => d.bot === bot);
    const cols = [own.length, middle(own.map((d) => d.ticks / 60)), mean(own.map((d) => d.value)), mean(own.map((d) => d.deaths))];
    lines.push(`${bot.padEnd(10)}  ${cols.map((v, i) => v.toFixed(i === 3 ? 1 : 0).padStart(6)).join('  ')}`);
  }
  lines.push('', 'room              visits  median s  blows');
  const visits = done.filter((d) => d.out).flatMap((d) => d.rooms);
  const row = (name, own) =>
    `${name.padEnd(16)}  ${String(own.length).padStart(6)}  ${middle(own.map((r) => r.ticks / 60))
      .toFixed(1)
      .padStart(8)}  ${mean(own.map((r) => r.blows))
      .toFixed(1)
      .padStart(5)}`;
  const ids = [...new Set(visits.map((r) => r.id))].sort();
  for (const id of ids)
    lines.push(
      row(
        id,
        visits.filter((r) => r.id === id),
      ),
    );
  for (const strong of [false, true])
    lines.push(
      row(
        strong ? 'all strongrooms' : 'all common',
        visits.filter((r) => r.strong === strong),
      ),
    );
  return lines.join('\n');
}

if (!isMainThread) parentPort.postMessage(work(workerData));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = performance.now();
  const r = await runJobs(Number(process.argv[2] || 40), Number(process.argv[3] || 0));
  for (const f of r.failed.slice(0, 20))
    console.log(`FAIL job ${f.n} ${f.job.bot} in building ${f.job.seed}, heat ${f.job.heat}: ${f.problem}\n     ?dev&replay=${f.code}`);
  if (process.argv.includes('--table')) console.log(table(r.done));
  const seconds = ((performance.now() - t) / 1000).toFixed(1);
  console.log(
    `${r.failed.length ? 'FAILED' : 'ok'}  ${r.jobs} bot jobs, ${r.failed.length} failed, ${r.deaths} deaths, ${Math.round(r.ticks / 3600)} min of play in ${seconds}s`,
  );
  process.exitCode = r.failed.length ? 1 : 0;
}
