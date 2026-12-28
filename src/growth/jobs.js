// The way out of the door and back: which job he may take, and what a finished one changes at home.
import { KINDS, dressed, has, relic } from './owned.js';
import { dice } from './shelves.js';

const CONDITION = { blackout: 'dark-job', patrol: 'night-shift' };
/** What he may ask for at the map table. */
export const asks = (owned) => ({
  conditions: Object.keys(CONDITION).filter((c) => has(owned, CONDITION[c])),
  both: has(owned, 'both-at-once'),
  heat: has(owned, 'harder-door') ? 2 : has(owned, 'hard-door') ? 1 : 0,
  grudge: has(owned, 'grudge') && !!owned.last && !owned.last.out,
});
/** A job as in contracts.md. choice: { place, conditions, heat, grudge, big }, all but place may be left out; what he may not ask for is dropped.
 *  Without a seed a new building is drawn, the same one until he has played it. Relics go along only to the Big Job (big: true). */
export function jobFor(choice, owned) {
  const may = asks(owned);
  const { place, big = false } = choice;
  const conditions = may.conditions.filter((c) => choice.conditions?.includes(c)).slice(0, may.both ? 2 : 1);
  const again = choice.grudge && may.grudge && owned.last.place === place;
  const seed = again ? owned.last.seed : (choice.seed ?? dice(owned.seed, 'job', owned.jobs).seed());
  const { tools, changes, gear, relics } = owned.worn;
  const loadout = { tools: [...tools], changes: { ...changes }, gear: gear.map((g) => ({ ...g })), relics: big ? [...relics] : [] };
  return { place, seed, heat: Math.max(0, Math.min(may.heat, choice.heat | 0)), conditions, loadout };
}
/** He goes. Relics he takes are gone from the shelf. Only a job that was left for can be settled, and only once.
 *  Leaving again without having come back (the page was closed) takes the place of the first time: those relics are his again. */
export function leave(job, owned) {
  let next = { ...owned, job };
  for (const id of owned.job?.loadout.relics || []) next = relic(next, id, 1);
  for (const id of job.loadout.relics) if (next.relics[id]) next = relic(next, id, -1);
  return dressed(next);
}

/** What the job he asked for pays on top, when he brings anything home. */
export function fee({ conditions, heat }) {
  const pay = [];
  if (conditions.length) pay.push(conditions.length > 1 ? 'reliquary' : 'strongbox');
  if (heat) pay.push(heat > 1 ? 'reliquary' : 'strongbox');
  return pay;
}
const finest = (chests) => chests.reduce((a, b) => ((KINDS.indexOf(b.kind) - KINDS.indexOf(a.kind) || b.v - a.v) > 0 ? b : a));
/** The job is over. result.chests is what was on his back at the end, in the order he took it, whether he got out or not.
 *  Told twice, or of a job he never left for, it changes nothing. */
export function settle(result, owned) {
  const { job } = owned;
  if (!job || result?.seed !== job.seed) return owned;
  const d = dice(owned.seed, 'home', owned.jobs, job.seed);
  // a building played again holds the same chests: one that still waits at home or in the lost bag keeps its content for itself
  const waiting = [...owned.chests, ...(owned.lost || []), ...(owned.bench ? [owned.bench.chest] : [])];
  const seeds = new Set(waiting.map((c) => c.seed));
  const carried = (result.chests || []).map(({ kind, v, seed }) => {
    const own = Number.isInteger(seed) && !seeds.has(seed) ? seed : d.seed();
    seeds.add(own);
    return { kind: KINDS.includes(kind) ? kind : 'crate', v: v || 0, seed: own };
  });
  const extra = (kinds) => kinds.map((kind) => ({ kind, v: 0, seed: d.seed() }));
  const next = { ...owned, job: null, jobs: owned.jobs + 1, used: [], last: { place: job.place, seed: job.seed, out: !!result.out } };
  if (result.out) {
    const paid = carried.length ? extra(fee(job)) : [];
    next.chests = [...owned.chests, ...carried, ...paid, ...(owned.lost || [])];
    next.lost = null;
    next.luck = { ...owned.luck, lost: 0, tool: owned.luck.tool + (next.chests.length > owned.chests.length ? 1 : 0) };
    return next;
  }
  const pocket = !carried.length || !has(owned, 'inside-pocket') ? null : has(owned, 'deep-pocket') ? finest(carried) : carried[0];
  const gone = carried.filter((c) => c !== pocket);
  const lost = owned.luck.lost + 1;
  // Help without shame: at every second lost job in a row, and at the very first job of all, somebody leaves a strongbox.
  // Only when he had something to lose: walking in to be caught brings nothing.
  const help = extra([
    ...(has(owned, 'doorstep') && carried.length ? ['crate'] : []),
    ...(!owned.jobs || (lost % 2 === 0 && carried.length) ? ['strongbox'] : []),
  ]);
  next.chests = [...owned.chests, ...(pocket ? [pocket] : []), ...help];
  const bag = [...(has(owned, 'long-memory') ? owned.lost || [] : []), ...(has(owned, 'rescue-job') ? gone : [])];
  next.lost = bag.length ? bag : null;
  next.luck = { ...owned.luck, lost, tool: owned.luck.tool + (next.chests.length > owned.chests.length ? 1 : 0) };
  return next;
}
