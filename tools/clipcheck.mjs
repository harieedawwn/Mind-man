// Is the picture inside the body? node tools/clipcheck.mjs [character] [--sheet out.png]
// Prints the worst number of every measure for every character, fails when a strict one breaks a limit (docs/spec/motion.md).
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ACTORS } from '../src/actors/index.js';
import { jobs } from './clipcheck/jobs.js';
import { LIMITS, NAMES, measure } from './clipcheck/measure.js';
const args = process.argv.slice(2);
const at = args.indexOf('--sheet');
const sheet = at < 0 ? null : args.splice(at, 2)[1];

const found = [];
for (const job of jobs(args[0])) {
  const worst = measure(ACTORS[job.id], job);
  for (const k in worst) found.push({ job, k, ...worst[k], over: worst[k].cm / LIMITS[k] });
}
found.sort((a, b) => b.over - a.over);
const who = [...new Set(found.map((f) => f.job.id))];
console.log(
  `cm (limit)  ${Object.entries(LIMITS)
    .map(([k, n]) => `${k} ${n}`)
    .join('  ')}`,
);
for (const id of who) {
  const cells = Object.keys(LIMITS).map((k) => {
    const f = found.find((o) => o.job.id === id && o.k === k);
    return `${k} ${f.cm.toFixed(1)}${f.over > 1 ? '!' : ''} (${f.job.name})`;
  });
  console.log(`${id.padEnd(9)} ${cells.join(' | ')}`);
}
const broken = found.filter((f) => f.over > 1 && (f.job.strict === true || (f.job.strict && f.job.strict.includes(f.k))));
for (const f of broken)
  console.log(
    `FAIL ${f.job.id} ${f.job.name} at ${f.t.toFixed(2)} s: ${NAMES[f.k]}, ${f.cm.toFixed(1)} cm ${f.bone || ''}, limit ${LIMITS[f.k]}`,
  );

if (sheet) {
  const { shoot } = await import('./clipcheck/shoot.mjs');
  const eight = [];
  for (const f of found) if (eight.length < 8 && !eight.some((o) => o.job === f.job)) eight.push(f);
  const shots = eight.map(({ job, k, t, cm }) => ({
    ...job,
    name: `${job.id} ${job.name} ${k} ${cm.toFixed(0)}cm`,
    t,
    view: 'three',
    size: 380,
    tall: job.take ? 0.95 : 1.7,
    middle: job.take ? 0.7 : 1.2,
  }));
  const files = await shoot(shots, mkdtempSync(path.join(tmpdir(), 'clipcheck-')));
  console.log(
    execFileSync('python3', ['tools/contact_sheet.py', ...files, '--cols', '4', '--out', sheet])
      .toString()
      .trim(),
  );
}
console.log(broken.length ? `${broken.length} over the limit` : 'ok  every strict character stays inside its body');
process.exitCode = broken.length ? 1 : 0;
