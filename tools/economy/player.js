// Somebody who lives at home the way people do: opens, chooses by taste, merges, hands sets in, buys. Calls growth and nothing else.
import {
  buy,
  fullSets,
  handIn,
  keep,
  leave,
  jobFor,
  asks,
  merge,
  merges,
  offers,
  open,
  settle,
  equip,
  slots,
  entry,
} from '../../src/growth/index.js';

/** What a thing is worth to somebody of this taste, in coin. */
export const TASTES = {
  even: { goods: 1, gear: 1, change: 1, relic: 1, tool: 1 },
  tinker: { goods: 0.6, gear: 0.6, change: 1.7, relic: 0.8, tool: 1.6 },
  dresser: { goods: 0.7, gear: 1.8, change: 0.8, relic: 0.8, tool: 0.8 },
  collector: { goods: 1.8, gear: 0.7, change: 0.7, relic: 1.7, tool: 0.7 },
  saver: { goods: 0.8, gear: 0.7, change: 0.7, relic: 0.6, tool: 0.9 },
};
const USE = { goods: 26, gear: 26, change: 75, relic: 80, tool: 170 };
/** A favourite of his own for every thing: 0.6 to 1.4. */
function liking(who, id) {
  let h = 7;
  for (const c of `${who.name}${id}`) h = Math.imul(h ^ c.charCodeAt(0), 0x5bd1e995) >>> 0;
  return 0.6 + ((h >>> 8) % 1000) / 1250;
}
function worth(who, owned, { type, id, grade }) {
  let use = USE[type];
  if (type === 'gear') {
    const equal = owned.gear[id]?.[grade - 1] || 0;
    use *= [0, 1, 3, 9, 27][grade] * (equal === 2 ? 2 : equal || !owned.gear[id] ? 1.2 : 0.8);
  }
  if (type === 'goods') {
    const mine = new Set(owned.goods.filter((g) => g !== id && entry('goods', g).set === entry('goods', id).set)).size;
    use *= owned.goods.includes(id) ? 0.5 : [0.8, 1.2, 2, 4][mine];
  }
  if (type === 'change' && !owned.worn.tools.includes(id.split('.')[0])) use *= 0.7;
  if (type === 'relic' && owned.relics[id]) use *= 0.6;
  return use * who.taste[type] * liking(who, id);
}
/** Which thing on the bench he keeps: what it is worth to him less the coin he would have got. */
export function choose(who, owned) {
  const gain = owned.bench.items.map((i) => worth(who, owned, i) - i.price);
  if (!gain.every(Number.isFinite)) throw new Error('a chest he cannot judge');
  return gain.indexOf(Math.max(...gain));
}

/** One evening at home. Returns what he owns then, and calls see(kind, thing) for everything he did. */
export function evening(who, start, see = () => {}) {
  let owned = start;
  const did = (next, kind, thing) => {
    if (next === owned) return false;
    owned = next;
    see(kind, thing);
    return true;
  };
  for (let more = true; more;) {
    more = false;
    while (owned.chests.length) {
      did(open(owned.chests[0], owned), 'open', owned.chests[0]);
      const at = choose(who, owned);
      const items = owned.bench.items;
      did(keep(at, owned), 'keep', { ...items[at], from: items });
    }
    for (let m = merges(owned)[0]; m; m = merges(owned)[0]) did(merge(m, owned), 'merge', { ...m, grade: m.grade + 1 });
    for (const set of fullSets(owned)) more = did(handIn(set, owned), 'set', set) || more;
    const next = offers(owned).find((o) => o.price <= owned.coin && (!o.item || !offers(owned).some((s) => !s.item)));
    if (next) more = did(buy(next.id, owned), 'buy', next) || more;
  }
  for (const slot of slots(owned)) {
    const best = Object.keys(owned.gear)
      .filter((id) => entry('gear', id).slot === slot)
      .map((id) => ({ id, grade: owned.gear[id].findLastIndex(Boolean) + 1 }))
      .sort((a, b) => b.grade - a.grade)[0];
    if (best) owned = equip({ gear: [best] }, owned);
  }
  const tools = [...owned.tools].sort((a, b) => liking(who, b) - liking(who, a)).slice(0, 3);
  const mine = tools.map((id) => [
    id,
    owned.changes.filter((c) => c.startsWith(`${id}.`)).sort((a, b) => liking(who, b) - liking(who, a))[0],
  ]);
  const changes = Object.fromEntries(mine.filter(([, c]) => c).map(([id, c]) => [id, c.split('.')[1]]));
  return equip({ tools, changes }, owned);
}
/** The job he asks for: a bold one takes the hardest he may. The first is the building made by hand, as in src/evening.js. */
export function wanted(who, owned) {
  const may = asks(owned);
  const harder = who.bold ? may : { heat: 0, conditions: [] };
  return jobFor({ place: 'vault', ...harder, seed: owned.jobs ? undefined : 0 }, owned);
}
/** A job from the door to the end of the evening. outcome: { out, chests: [{ kind, v }] }. */
export function day(who, owned, outcome, see) {
  const job = wanted(who, owned);
  const chests = outcome.chests.map((c, i) => ({ ...c, seed: job.seed + i + 1 }));
  return evening(who, settle({ ...outcome, chests, seed: job.seed }, leave(job, owned)), see);
}
