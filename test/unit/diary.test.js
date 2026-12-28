// The diary of played jobs: what a person's job leaves behind, and what it survives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDiary } from '../../src/core/diary.js';
import { IDLE, PLACES, newRun, step } from '../../src/rules.js';
const storage = (first) => {
  const data = first ? { 'mindman.diary': first } : {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v), removeItem: (k) => delete data[k] };
};
/** One job on the page: `acts` first, then n ticks. */
function play(diary, g, n, acts = []) {
  for (let i = 0; i < n; i++) {
    step(g, { ...IDLE, acts: i ? [] : acts });
    diary.hear(g.ev.splice(0), g);
  }
}
const die = (diary, g) => {
  Object.assign(g, { state: 'dead', cause: 'Run over by the Ram' });
  diary.hear([{ k: 'hurt' }, { k: 'dead' }], g);
};

test('a job is written when he dies and again when he gets out, as one entry', () => {
  const s = storage();
  const diary = openDiary(s);
  const g = newRun({ place: PLACES.vault, seed: 5 });
  play(diary, g, 120, [['cast', 'barrier', -1]]);
  assert.equal(diary.jobs.length, 0);
  die(diary, g);
  step(g, { ...IDLE, acts: [['retry']] });
  g.value = 120;
  const { exit } = g.level;
  Object.assign(g.p, { x: exit.x + 1.5, y: exit.y + 0.6 });
  play(diary, g, 1);
  const [job, more] = openDiary(s).jobs;
  assert.equal(more, undefined);
  assert.deepEqual([job.end, job.value, job.deaths.length, job.tools.barrier], ['out', 120, 1, 1]);
  assert.ok(job.rooms[0].t > 1.8 && job.rooms[0].blows === 1);
  assert.match(diary.text(), /1 jobs, 1 got out, 0 of them without dying/);
});
test('jobs with cheats are left out, old ones make room', () => {
  const diary = openDiary(storage());
  const g = newRun({ place: PLACES.vault, seed: 5 });
  play(diary, g, 2, [['cheat', 'god', 1]]);
  die(diary, g);
  assert.equal(diary.jobs.length, 0);
  for (let seed = 1; seed < 50; seed++) die(diary, newRun({ place: PLACES.vault, seed }));
  assert.deepEqual([diary.jobs.length, diary.jobs.at(-1).seed], [40, 49]);
});
test('a spoiled record or a blocked device costs nothing', () => {
  for (const bad of ['{', '7', '[null, 3, {}]']) assert.deepEqual(openDiary(storage(bad)).jobs, []);
  const blocked = () => {
    throw new Error('blocked');
  };
  const diary = openDiary({ getItem: blocked, setItem: blocked, removeItem: blocked });
  die(diary, newRun({ place: PLACES.vault, seed: 3 }));
  assert.equal(diary.jobs.length, 1);
  diary.clear();
});
