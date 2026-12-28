// Opening: a chest shows three things, one is kept, the rest is sold at the price shown. The chest's seed and what he owns decide;
// what lies on the bench is written down at once, so shutting the game or shopping in between changes nothing.
import { GOODS } from '../content/goods/index.js';
import { RELICS } from '../content/relics/index.js';
import { GEAR } from '../core/registry.js';
import { add, dressed, has, slots, units } from './owned.js';
import { TOP, changesOf, dice, item, laterTools, ofSet } from './shelves.js';

/** Bad luck ends here. A tool may be seen from the second job he brings chests home from and lies in a strongbox or reliquary of the third,
 *  in anything from the fourth on. A better piece of gear comes in at least every eighth chest. */
export const LUCK = { toolFrom: 2, toolSure: 3, toolAnywhere: 4, fine: 8 };
const FINE = 1 / 8; // chance of a better piece; twice that in a heavy chest
/** Worth this much on his back, a chest is a heavy one of its kind. */
export const HEAVY = { crate: 90, strongbox: 150, reliquary: 400 };
const SPARE = 3; // relics of one kind on the shelf

/** What each of the things in a chest may be. The last place is the open one: a tool that is due or a wish goes there. */
const HOLDS = {
  crate: [['goods'], ['gear'], ['goods', 'gear']],
  strongbox: [['gear'], ['change'], ['goods', 'gear', 'change']],
  reliquary: [['relic'], ['gear'], ['change', 'relic']],
};
export const wishes = ['goods', 'gear', 'change', 'relic'];

const missing = (owned) => laterTools().filter((id) => !owned.tools.includes(id));
export const nextTool = (owned) => {
  const left = missing(owned);
  return has(owned, 'blueprint') && left.includes(owned.wish.tool) ? owned.wish.tool : left[0];
};
/** Half of the time what goes with things he has, so that threes and sets come together; else anything he can still use. */
const lean = (d, all, started) => {
  const some = all.filter(started);
  return d.pick(some.length && d.next() < 0.5 ? some : all);
};
const DRAW = {
  goods(owned, d, free) {
    const there = GOODS.filter((e) => free('goods', e.id));
    const others = there.filter((e) => !owned.goods.includes(e.id));
    const all = others.length ? others : there; // a second one waits for the next set
    const e = lean(d, all, (g) => ofSet(g.set).some((id) => owned.goods.includes(id)));
    return e && item('goods', e.id);
  },
  gear(owned, d, free, grade) {
    const open = slots(owned);
    const all = Object.values(GEAR).filter((e) => open.includes(e.slot) && units(owned, e.id) < 27 && free('gear', e.id));
    const e = lean(d, all, (g) => units(owned, g.id) > 0);
    return e && item('gear', e.id, Math.min(grade, TOP));
  },
  change(owned, d, free) {
    const all = owned.tools.flatMap(changesOf).filter((id) => !owned.changes.includes(id) && free('change', id));
    const mine = has(owned, 'pattern-book') ? all.filter((id) => id.startsWith(`${owned.wish.changes}.`)) : [];
    const id = d.pick(mine.length ? mine : all);
    return id && item('change', id);
  },
  relic(owned, d, free) {
    const all = RELICS.filter((e) => (owned.relics[e.id] || 0) < SPARE && free('relic', e.id));
    const e = lean(d, all, (r) => !owned.relics[r.id]);
    return e && item('relic', e.id);
  },
};
/** One thing of the first type in the list that he has a use for. Goods never run out, so no chest is ever empty. */
export function draw(owned, types, d, things = [], grade = 1) {
  const free = (type, id) => !things.some((i) => i.type === type && i.id === id);
  for (const type of [...types, 'goods', 'gear']) {
    const found = DRAW[type](owned, d, free, grade);
    if (found) return found;
  }
  return null;
}
function toolDue({ luck }, kind, d) {
  const chance = d.next() < 0.5;
  if (luck.tool >= LUCK.toolAnywhere) return true;
  return kind !== 'crate' && (luck.tool >= LUCK.toolSure || (luck.tool >= LUCK.toolFrom && chance));
}
function fill(chest, owned, draws) {
  const d = dice(chest.seed, chest.kind, draws);
  const places = [...HOLDS[chest.kind]];
  if (chest.kind === 'reliquary' && has(owned, 'wide-tray')) places.splice(1, 0, ['relic', 'change', 'gear']);
  const wish = has(owned, 'standing-order') && owned.wish.kind;
  if (places.at(-1).includes(wish)) places[places.length - 1] = [wish];
  const lucky = d.next() < FINE * (chest.v >= HEAVY[chest.kind] ? 2 : 1);
  const fine = lucky || owned.luck.fine >= LUCK.fine - 1;
  const grade = (chest.kind === 'reliquary' ? 2 : 1) + (fine ? 1 : 0);
  const tool = toolDue(owned, chest.kind, d) && nextTool(owned);
  const items = [];
  places.forEach((types, i) => {
    if (tool && i === places.length - 1) items.push(item('tool', tool));
    else {
      const [first, ...rest] = types.length > 1 ? [d.pick(types), ...types] : types;
      items.push(draw(owned, [first, ...rest], d, items, grade));
    }
  });
  return { items: items.filter(Boolean), fine: fine && items.some((i) => i?.type === 'gear'), tool: !!tool };
}
function lay(chest, owned, draws, luck) {
  const { items, fine, tool } = fill(chest, { ...owned, luck }, draws);
  return {
    ...owned,
    bench: { chest, items, draws, before: luck },
    luck: { ...luck, fine: fine ? 0 : luck.fine + 1, tool: tool ? 0 : luck.tool },
  };
}

/** Puts one of his chests on the bench and opens it: owned.bench.items is what rises. One at a time. */
export function open(chest, owned) {
  const at = owned.chests.findIndex((c) => c === chest || (c.seed === chest?.seed && c.kind === chest.kind));
  if (owned.bench || at < 0) return owned;
  return lay(owned.chests[at], { ...owned, chests: owned.chests.filter((_, i) => i !== at) }, 0, owned.luck);
}
export const canRedraw = (owned) => !!owned.bench && has(owned, 'second-look') && !owned.used.includes('redraw');
/** Second Look: the things go back and others come. */
export function redraw(owned) {
  if (!canRedraw(owned)) return owned;
  const { chest, draws, before } = owned.bench;
  return lay(chest, { ...owned, used: [...owned.used, 'redraw'] }, draws + 1, before || owned.luck);
}
export const canKeepTwo = (owned) => has(owned, 'two-hands') && !owned.used.includes('two');
/** Keeps the thing at this place on the bench (or two places, once after each job, with Two Hands) and sells the others. */
export function keep(choice, owned) {
  const picks = [...new Set([choice].flat())];
  const items = owned.bench?.items || [];
  if (!picks.length || picks.length > (canKeepTwo(owned) ? 2 : 1) || !picks.every((i) => items[i])) return owned;
  let next = { ...owned, bench: null };
  if (picks.length > 1) next.used = [...next.used, 'two'];
  for (const [i, thing] of items.entries()) {
    if (picks.includes(i)) next = add(next, thing);
    else {
      next = { ...next, coin: next.coin + thing.price };
      // a tool he sold comes back soon, but not in the very next chest
      if (thing.type === 'tool') next.luck = { ...next.luck, tool: 1 };
    }
  }
  return dressed(next);
}

const enough = (owned) => (has(owned, 'loose-set') ? 3 : 4);
export const fullSets = (owned) =>
  [...new Set(GOODS.map((e) => e.set))].filter((set) => ofSet(set).filter((id) => owned.goods.includes(id)).length >= enough(owned));
/** Hands in a full set for a reliquary, or for two strongboxes with Fair Trade. */
export function handIn(set, owned, boxes = false) {
  if (!fullSets(owned).includes(set) || (boxes && !has(owned, 'fair-trade'))) return owned;
  const done = (owned.sets[set] || 0) + 1;
  const d = dice(owned.seed, 'set', set, done);
  const pay = boxes ? ['strongbox', 'strongbox'] : ['reliquary'];
  return {
    ...owned,
    goods: owned.goods.filter((id, i) => !ofSet(set).includes(id) || owned.goods.indexOf(id) !== i), // one of each goes
    sets: { ...owned.sets, [set]: done },
    chests: [...owned.chests, ...pay.map((kind) => ({ kind, v: 0, seed: d.seed() }))],
  };
}
