// Runs many bot jobs on all cores: node test/bots/run.js [jobs] [first]. Every failure prints a replay code.
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { jobAt, runJob } from './job.js';

function work({ first, jobs, every }) {
  const out = { jobs: 0, ticks: 0, deaths: 0, failed: [] };
  for (let n = first; n < jobs; n += every) {
    const r = runJob(jobAt(n));
    out.jobs++;
    out.ticks += r.ticks;
    out.deaths += r.deaths;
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
  return { jobs: sum('jobs'), ticks: sum('ticks'), deaths: sum('deaths'), failed: parts.flatMap((p) => p.failed) };
}

if (!isMainThread) parentPort.postMessage(work(workerData));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = performance.now();
  const r = await runJobs(Number(process.argv[2] || 40), Number(process.argv[3] || 0));
  for (const f of r.failed.slice(0, 20))
    console.log(`FAIL job ${f.n} ${f.job.bot} in room ${f.job.room}, heat ${f.job.heat}: ${f.problem}\n     ?dev&replay=${f.code}`);
  const seconds = ((performance.now() - t) / 1000).toFixed(1);
  console.log(
    `${r.failed.length ? 'FAILED' : 'ok'}  ${r.jobs} bot jobs, ${r.failed.length} failed, ${r.deaths} deaths, ${Math.round(r.ticks / 3600)} min of play in ${seconds}s`,
  );
  process.exitCode = r.failed.length ? 1 : 0;
}
