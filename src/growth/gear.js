// What he does with what he has: merge, recast, trade relics, dress, and name what should turn up.
import { wishes } from './chests.js';
import { count, dressed, fitting, has, piece, relic, slots } from './owned.js';
import { TOP, changesOf, entry, laterTools } from './shelves.js';

const place = (g) => entry('gear', g.id)?.slot;
/** Every merge he could do now: { id, grade, with: the third piece, or null when all three are equal }. */
export function merges(owned) {
  if (!has(owned, 'merge-table')) return [];
  const have = Object.keys(owned.gear).flatMap((id) =>
    [1, 2, 3].filter((grade) => count(owned, { id, grade })).map((grade) => ({ id, grade })),
  );
  return have.flatMap((g) => {
    if (count(owned, g) >= 3) return [{ ...g, with: null }];
    if (count(owned, g) < 2 || !has(owned, 'odd-third')) return [];
    return have.filter((o) => o.id !== g.id && o.grade === g.grade && place(o) === place(g)).map((o) => ({ ...g, with: o.id }));
  });
}
/** Three pieces become one of the next grade. */
export function merge({ id, grade, with: odd = null }, owned) {
  if (!merges(owned).some((m) => m.id === id && m.grade === grade && m.with === odd)) return owned;
  let next = piece(owned, { id, grade }, odd ? -2 : -3);
  if (odd) next = piece(next, { id: odd, grade }, -1);
  next = piece(next, { id, grade: grade + 1 }, 1);
  // what he wears of it grows with it
  const grown = owned.worn.gear.map((g) => (g.id === id && g.grade === grade ? { id, grade: grade + 1 } : g));
  return dressed({ ...next, worn: { ...next.worn, gear: grown } });
}
/** Recast: two pieces of one place and grade become the one he names. */
export function recast([a, b], id, owned) {
  const fits = has(owned, 'recast') && a?.grade === b?.grade && entry('gear', id) && [a, b].every((g) => place(g) === place({ id }));
  const there = a?.id === b?.id ? count(owned, a || {}) >= 2 : [a, b].every((g) => g && count(owned, g));
  if (!fits || !there || a.grade > TOP) return owned;
  return dressed(piece(piece(piece(owned, a, -1), b, -1), { id, grade: a.grade }, 1));
}
/** Two for One: gives two relics for the one he names. */
export function exchange([a, b], id, owned) {
  const there = a === b ? owned.relics[a] >= 2 : owned.relics[a] && owned.relics[b];
  if (!has(owned, 'two-for-one') || !there || !entry('relic', id)) return owned;
  return dressed(relic(relic(relic(owned, a, -1), b, -1), id, 1));
}

/** Changes what he takes along. Any of: { tools: [id, id, id] }, { changes: { tool: change or null } }, { gear: [{ id, grade }] } puts pieces
 *  on in place of what is there, { off: slot }, { relics: [id, id] }, { outfit: 0 to 2 }. What he does not own is refused as a whole. */
export function equip(what, owned) {
  let worn = owned.worn;
  if (what.outfit !== undefined) {
    if (!has(owned, 'outfits') || !owned.outfits[what.outfit]) return owned;
    return { ...owned, worn: fitting(owned, owned.outfits[what.outfit]) };
  }
  if (what.tools) {
    const good = what.tools.length === 3 && new Set(what.tools).size === 3 && what.tools.every((id) => owned.tools.includes(id));
    if (!good) return owned;
    worn = { ...worn, tools: [...what.tools] };
  }
  if (what.changes) {
    const wanted = Object.entries(what.changes);
    if (!wanted.every(([tool, c]) => c === null || owned.changes.includes(`${tool}.${c}`))) return owned;
    const all = Object.entries({ ...worn.changes, ...what.changes }).filter(([, c]) => c !== null);
    worn = { ...worn, changes: Object.fromEntries(all) };
  }
  if (what.off) worn = { ...worn, gear: worn.gear.filter((g) => place(g) !== what.off) };
  for (const g of what.gear || []) {
    if (!count(owned, g) || !slots(owned).includes(place(g))) return owned;
    worn = { ...worn, gear: [...worn.gear.filter((o) => place(o) !== place(g)), { id: g.id, grade: g.grade }] };
  }
  if (what.relics) {
    const left = { ...owned.relics };
    if (what.relics.length > 2 || !what.relics.every((id) => left[id]-- > 0)) return owned;
    worn = { ...worn, relics: [...what.relics] };
  }
  return { ...owned, worn };
}
/** Keeps what he wears now as outfit 0, 1 or 2. */
export function remember(n, owned) {
  if (!has(owned, 'outfits') || ![0, 1, 2].includes(n)) return owned;
  return { ...owned, outfits: owned.outfits.map((o, i) => (i === n ? owned.worn : o)) };
}

const MAY = {
  kind: (owned, v) => has(owned, 'standing-order') && wishes.includes(v),
  tool: (owned, v) => has(owned, 'blueprint') && laterTools().includes(v) && !owned.tools.includes(v),
  changes: (owned, v) => has(owned, 'pattern-book') && owned.tools.includes(v) && changesOf(v).some((id) => !owned.changes.includes(id)),
};
/** What should turn up: { kind }, { tool } or { changes: tool }; null takes it back. */
export function wish(what, owned) {
  const all = Object.entries(what);
  if (!all.length || !all.every(([k, v]) => MAY[k] && (v === null || MAY[k](owned, v)))) return owned;
  return { ...owned, wish: { ...owned.wish, ...what } };
}
