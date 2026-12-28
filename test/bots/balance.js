// The balance table: npm run balance [jobs]. People with human limits (people.js) play until they are out or down; targets of
// docs/spec/balance.md stand beside what was measured, and beside the last run (docs/balance-last.json, written every time).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { GUARDS, IDLE, PLACES, Recorder, makeLoadout, newRun, packMove, step } from '../../src/rules.js';
import { dice } from './brains.js';
import { FIRST } from '../../src/core/loadout.js';
import { LEVELS, PLANS, TOOL_IDS, person } from './people.js';
import { setsTable } from './sets.js';
const LAST = 'docs/balance-last.json';
const LIMIT = 600; // seconds of play; nobody stays longer
/** Who plays what. The heat is the one a player of that level has reached. */
const GROUPS = {
  first: ['weak', 'careful', 0], // always building 0, the one made by hand: there the game begins
  usual: ['average', 'usual', 0],
  expert: ['good', 'usual', 2],
  weakGreed: ['weak', 'usual', 0],
  weakMore: ['weak', 'reckless', 0], // one who stopped in time would never reach the strongrooms that catch him
  goodGreed: ['good', 'usual', 0],
  goodMore: ['good', 'greedy', 0],
};

/** job: what he left home for, when he has a home (career.js). see(g): called after every tick, may stop the job with a problem. */
export function play(group, seed, job, see) {
  const [level, plan, heat, tools] = GROUPS[group] || group.split(','); // or three words, for a question of the moment; a fourth: swap+push+ping
  const loadout = tools && { loadout: makeLoadout({ tools: tools.split('+') }) };
  const setup = job || { place: 'vault', seed: group === 'first' ? 0 : seed, heat: Number(heat), ...loadout };
  const g = newRun({ ...setup, place: PLACES.vault });
  const rec = new Recorder(setup);
  const act = person(LEVELS[level], PLANS[plan]);
  const m = { tick: 0 };
  const rnd = dice(seed);
  const o = { group, seed, rooms: {}, tools: {}, emptied: 0, got: [], killer: null, with: [], ring: false, t: 0, duel: 0 };
  let move = 0;
  let focus = 0;
  let pulled = -9;
  for (; m.tick < LIMIT * 60 && g.state === 'play' && !o.problem; m.tick++) {
    const want = act(g, null, m, rnd);
    move = packMove(want.x, want.y, move);
    const input = { ...IDLE, move, focus: !!want.focus, acts: want.acts };
    rec.add(input);
    const was = g.t;
    const before = { ...g.cd };
    const spike = !!g.anchor;
    step(g, input);
    o.problem = see?.(g);
    for (const id of g.loadout.tools) if (g.cd[id] > before[id]) o.tools[id] = 1;
    if (spike !== !!g.anchor) o.tools.anchor = 1;
    const r = g.room >= 0 && g.level.rooms[g.room].depth ? (o.rooms[g.room] ||= room(g)) : null;
    if (g.guards.some((q) => q.type === 'lodestar' && q.st === 'fire' && q.hit)) pulled = g.t;
    for (const e of g.ev) {
      if (e.k === 'loot' || e.k === 'prize') o.got.push({ kind: e.kind, prize: e.k === 'prize', v: e.v });
      if (e.k === 'shut') o.rooms[e.room].shut = g.t;
      if (r && e.k === 'hurt') r.blows++;
      if (r && (e.k === 'loot' || e.k === 'prize')) r.took++;
    }
    if (g.hunt.stage === 'duel') o.duel += g.t - was;
    if (r) {
      r.t += g.t - was;
      if (r.shut && !r.open && g.strong[g.room] === 'clear') r.open = g.t - r.shut;
      if (r.strong && focus > 0 && g.focus <= 0) o.emptied++;
    }
    focus = g.focus;
    g.ev.length = 0;
  }
  o.state = g.state;
  o.value = g.state === 'out' ? g.value : 0;
  o.bag = g.value;
  o.t = g.t;
  if (g.state === 'dead') {
    o.killer = Object.values(GUARDS).find((d) => g.cause.includes(d.name.replace('The ', '')))?.id;
    o.with = [...new Set(g.guards.filter((q) => q.room === g.room && !q.felled).map((q) => q.type))];
    o.ring = g.t - pulled < 2;
  }
  o.rooms = Object.values(o.rooms);
  if (job) Object.assign(o, { g, code: rec.code(g) });
  else if (process.env.CODES) o.code = rec.code(g);
  return o;
}
const room = (g) => {
  const { id, strong, pressure } = g.level.rooms[g.room];
  return { id, strong, pressure, t: 0, blows: 0, took: 0, shut: 0, open: 0 };
};

async function playAll(per, groups = Object.keys(GROUPS), first = 1) {
  const list = groups.flatMap((group) => Array.from({ length: per }, (_, i) => [group, i + first]));
  const every = availableParallelism();
  const file = fileURLToPath(import.meta.url);
  const parts = await Promise.all(
    Array.from({ length: every }, (_, i) => {
      const worker = new Worker(file, { workerData: list.filter((_, n) => n % every === i) });
      return new Promise((resolve, reject) => {
        worker.once('message', resolve);
        worker.once('error', reject);
      });
    }),
  );
  return parts.flat();
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] || 0;
const share = (list, what) => (100 * list.filter(what).length) / (list.length || 1);
/** [name, target in words, lowest, highest, measured] */
function measures(all) {
  const of = (group) => all.filter((o) => o.group === group);
  const out = (group) => share(of(group), (o) => o.state === 'out');
  const usual = of('usual');
  const rooms = usual.flatMap((o) => o.rooms);
  const common = rooms.filter((r) => !r.strong && r.took);
  const strong = rooms.filter((r) => r.shut);
  const dead = [...usual, ...of('expert')].filter((o) => o.killer);
  const rows = [
    ['first job, careful: gets out', '60-70 %', 60, 70, out('first')],
    ['usual job, average: gets out', '45-55 %', 45, 55, out('usual')],
    ['usual job, good, heat 2: gets out', '45-55 %', 45, 55, out('expert')],
    ['strongroom opened by those who enter', '60 %', 55, 65, share(strong, (r) => r.open)],
    ['common room he searches, seconds', '10-15', 10, 15, middle(common.map((r) => r.t))],
    ['common room, blows', '0-1', 0, 1, mean(common.map((r) => r.blows))],
    ['strongroom, seconds until open', '40-75', 40, 75, middle(strong.filter((r) => r.open).map((r) => r.open))],
    ['duel with the Warden, seconds, good and greedy', '40-60', 40, 60, middle(of('goodMore').filter((o) => o.duel).map((o) => o.duel))], // prettier-ignore
    ['Focus empty per strongroom', 'about 1', 0.6, 1.4, usual.reduce((n, o) => n + o.emptied, 0) / (strong.length || 1)],
  ];
  for (const { id, spaced } of Object.values(GUARDS)) {
    const own = dead.filter((o) => (spaced ? o.killer === id : o.ring));
    const where = dead.filter((o) => o.with.includes(id));
    if (spaced) rows.push([`deaths by the ${id}`, 'under 40 %', 0, 40, (100 * own.length) / (dead.length || 1)]);
    const says = spaced ? `deaths by the ${id} where he is` : `deaths in the pull of the ${id}`;
    rows.push([says, 'over 10 %', 10, 100, (100 * own.filter((o) => o.with.includes(id)).length) / (where.length || 1)]);
  }
  for (const id of FIRST) rows.push([`${id} used, average player`, 'over 25 %', 25, 100, share(usual, (o) => o.tools[id])]);
  for (const [who, a, b, lowest, highest] of [
    ['weak', 'weakGreed', 'weakMore', 0, 1],
    ['good', 'goodGreed', 'goodMore', 1, 9],
  ]) {
    const pays = mean(of(b).map((o) => o.value)) / (mean(of(a).map((o) => o.value)) || 1);
    rows.push([`${who}: chance to get out, greedy / usual`, 'about 0.5', 0.35, 0.65, out(b) / (out(a) || 1)]);
    rows.push([`${who}: worth brought home, greedy / usual`, lowest ? 'over 1' : 'under 1', lowest, highest, pays]);
  }
  return rows;
}

if (!isMainThread && Array.isArray(workerData)) parentPort.postMessage(workerData.map(([group, seed]) => play(group, seed)));
else if (process.argv[2] === 'sets' && process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(await setsTable(playAll, TOOL_IDS, Number(process.argv[3] || 100)));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = performance.now();
  const per = Math.ceil(Number(process.argv[2] || 1000) / Object.keys(GROUPS).length);
  const all = await playAll(per);
  const last = existsSync(LAST) ? JSON.parse(readFileSync(LAST, 'utf8')) : { rows: {} };
  const rows = measures(all);
  console.log(`${''.padEnd(42)}${'target'.padStart(11)}${'now'.padStart(8)}${'last'.padStart(8)}`);
  for (const [name, target, lowest, highest, now] of rows) {
    const was = last.rows[name];
    const show = (v) => (v === undefined ? '-' : v.toFixed(v < 10 ? 2 : 0)).padStart(8);
    console.log(`${name.padEnd(42)}${target.padStart(11)}${show(now)}${show(was)}  ${now >= lowest && now <= highest ? '' : 'MISSED'}`);
  }
  const late = all.filter((o) => o.state === 'play');
  if (late.length) console.log(`${late.length} never finished: ${late.slice(0, 5).map((o) => `${o.group} ${o.seed}`)}`);
  console.log(
    `${all.length} jobs, ${per} per group, in ${((performance.now() - t) / 1000).toFixed(0)}s. One group is sure to about ${Math.round(100 / Math.sqrt(per))} points.`,
  );
  writeFileSync(
    LAST,
    `${JSON.stringify({ per, rows: Object.fromEntries(rows.map((r) => [r[0], Math.round(r[4] * 100) / 100])) }, null, 2)}\n`,
  );
}
