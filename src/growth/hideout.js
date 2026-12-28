// The shop side of home: which steps and wares he can buy now, and buying them.
import { HIDEOUT } from '../content/hideout/index.js';
import { GEAR } from '../core/registry.js';
import { draw, nextTool } from './chests.js';
import { add, dressed, has } from './owned.js';
import { STEPS, changesOf, dice, item, laterTools } from './shelves.js';

const waits = (owned) => laterTools().filter((id) => !owned.tools.includes(id)).length;
/** Steps that only make sense while there is something left for them: never sold when they would do nothing. */
const USE = {
  blueprint: (owned) => waits(owned) > 1,
  'pattern-book': (owned) => owned.tools.flatMap(changesOf).some((id) => !owned.changes.includes(id)),
  toolsmith: (owned) => !!ware('toolsmith', owned),
  tailor: (owned) => !!ware('tailor', owned),
  'merge-table': () => Object.keys(GEAR).length > 0,
  'odd-third': () => Object.keys(GEAR).length > 0,
  recast: () => Object.keys(GEAR).length > 0,
};
const useful = (owned, step) => (step.gear ? Object.values(GEAR).some((e) => e.slot === step.gear) : !USE[step.id] || USE[step.id](owned));

/** Dealers: one ware each after every job, dearer than a chest pays for it. */
const DEALERS = {
  tailor: (owned, d) => draw(owned, ['gear'], d, [], d.next() < 0.3 ? 3 : 2),
  toolsmith: (owned, d) => {
    const next = nextTool(owned);
    return next && d.next() < 0.3 ? item('tool', next) : draw(owned, ['change'], d);
  },
  'relic-dealer': (owned, d) => draw(owned, ['relic'], d),
};
const SELLS = { tailor: ['gear'], toolsmith: ['tool', 'change'], 'relic-dealer': ['relic'] };
const DEARER = 3;
function ware(id, owned) {
  if (owned.used.includes(id)) return null;
  const found = DEALERS[id](owned, dice(owned.seed, id, owned.jobs));
  // he may shop while a chest lies open: what he could keep from it is not sold to him a second time
  const onBench = owned.bench?.items.some((i) => i.type === found?.type && i.id === found.id);
  const once = ['tool', 'change'].includes(found?.type);
  return found && SELLS[id].includes(found.type) && !(once && onBench) ? found : null;
}

/** All he could buy, cheapest first: { id, station, price } for a step, with item for a ware. Whether he has the coin is not asked. */
export function offers(owned) {
  const steps = HIDEOUT.filter((s) => !has(owned, s.id) && [s.after || []].flat().every((id) => has(owned, id)) && useful(owned, s));
  const wares = Object.keys(DEALERS)
    .filter((id) => has(owned, id))
    .map((id) => ({ id, station: STEPS[id].station, item: ware(id, owned) }))
    .filter((w) => w.item);
  return [
    ...steps.map(({ id, station, price }) => ({ id, station, price })),
    ...wares.map((w) => ({ ...w, price: w.item.price * DEARER })),
  ].sort((a, b) => a.price - b.price);
}
/** The one thing to look forward to: the cheapest step he cannot pay yet, or null. */
export const goal = (owned) => offers(owned).find((o) => !o.item && o.price > owned.coin) || null;
/** Buys a step, or the ware of a dealer he already has, by the id of the offer. */
export function buy(id, owned) {
  const offer = offers(owned).find((o) => o.id === id);
  if (!offer || offer.price > owned.coin) return owned;
  const paid = { ...owned, coin: owned.coin - offer.price };
  return offer.item ? dressed(add({ ...paid, used: [...paid.used, id] }, offer.item)) : { ...paid, home: [...paid.home, id] };
}
