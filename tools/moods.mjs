// Pictures of the guards' acting, from the game's camera. node tools/moods.mjs [--who ram] [--times 1.2,1.6] [--ang 1.1] [--view game] [--set moods|gestures|down|walk|rest] [--size 220] [--names no: for a blind test] --out sheet.png
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ACTORS } from '../src/actors/index.js';
import { shoot } from './clipcheck/shoot.mjs';
const o = { times: '1.4', ang: '1.05', view: 'game', set: 'moods', size: '220', names: 'yes', out: 'moods.png' };
process.argv.slice(2).forEach((k, i, all) => k.startsWith('--') && (o[k.slice(2)] = all[i + 1]));

/** --who takes jobs, families or whole names: "ram", "locks", "ram.locks,warden". */
const who = o.who ? o.who.split(',') : Object.keys(ACTORS);
const WHO = Object.values(ACTORS)
  .filter((d) => d.job && who.some((w) => [d.id, d.job, d.family === 'stayed' && d.job === 'warden' ? '' : d.family].includes(w)))
  .map((d) => d.id);
const calm = { st: 'idle', mood: 'calm', stance: 'stand' };
const mood = (m, more) => [m, { st: 'idle', mood: m, stance: m === 'shaken' ? 'cower' : m === 'curious' ? 'search' : 'stalk', ...more }];
// what the rules make him do meanwhile: glance, search, close in, back off
const MOVES = { calm: { sweep: [0.7, 0.5] }, curious: { sweep: [2.2, 1.3] }, hunting: { v: 0.75 }, shaken: { v: -0.6 } };
const SETS = {
  moods: ['calm', 'curious', 'hunting', 'furious', 'shaken'].map((m) =>
    m === 'calm' ? [m, { ...calm, ...MOVES.calm }] : mood(m, MOVES[m]),
  ),
  walk: ['calm', 'curious', 'hunting', 'furious', 'shaken'].map((m, i) =>
    mood(m, { v: [1.4, 1.4, 2, 2.6, 2.4][i], ...(m === 'calm' && { stance: 'walk' }) }),
  ),
  rest: [
    ['rest', { ...calm, stance: 'rest' }],
    ['stir', { ...calm, stance: 'stir' }],
  ],
  gestures: ['double', 'point', 'stamp', 'scream', 'still', 'trudge'].map((g) => mood(g, { mood: 'hunting', stance: g })),
  // --set blow --move quake: the four phases of a move, on any body (actors/moves.js)
  blow: [
    ['lock', { st: 'lock', runs: 1.3 }],
    ['commit', { st: 'commit', runs: 1.4 }],
    ['fire', { st: 'fire', runs: 2.2 }],
    ['fire2', { st: 'fire', runs: 1.3 }],
    ['rest', { st: 'rest', runs: 2.6 }],
  ].map(([n, s]) => [n, { mood: 'hunting', stance: 'stalk', move: o.move, ...s }]),
  down: [
    ['dazed', { st: 'broken', mood: 'hunting', stance: 'dazed', runs: 2.2 }],
    ['armour', { st: 'broken', mood: 'hunting', stance: 'dazed', wounds: 2, runs: 2.2 }],
    ['felled', { st: 'sleep', stance: 'felled', wounds: 2 }],
  ],
};
const shots = [];
for (const id of WHO) {
  for (const [name, state] of SETS[o.set]) {
    for (const t of o.times.split(',').map(Number)) {
      shots.push({
        id,
        name: o.names === 'yes' ? `${id} ${name} ${t}` : `${shots.length + 1}`,
        from: calm,
        stay: o.set === 'moods',
        state,
        t,
        ang: Number(o.ang),
        view: o.view,
        size: Number(o.size),
        tall: id === 'warden' ? 2.6 : 1.75,
        middle: id === 'warden' ? 1.9 : 1.15,
        torch: 0,
      });
    }
  }
}
const files = await shoot(shots, mkdtempSync(path.join(tmpdir(), 'moods-')));
const cols = SETS[o.set].length * o.times.split(',').length;
console.log(
  execFileSync('python3', ['tools/contact_sheet.py', ...files, '--cols', String(o.cols || cols), '--out', o.out])
    .toString()
    .trim(),
);
