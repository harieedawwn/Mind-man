// What he owns: one plain record. Every function of growth takes it last and returns a new one, or the very same when nothing happened.
import { SLOTS, STEPS, TOP, entry, firstTools } from './shelves.js';

export const KINDS = ['crate', 'strongbox', 'reliquary'];
/** A new thief. The seed is the only chance in his life at home. */
export const begin = (seed = 1) => ({
  seed: seed | 0,
  jobs: 0, // jobs finished, either way
  coin: 40, // with whatever the first job leaves him this pays the first step
  chests: [], // brought home, still shut
  bench: null, // { chest, items, draws }: the open one, fixed until he has chosen
  tools: firstTools(),
  changes: [], // 'tool.change'
  gear: {}, // id: [how many of grade 1, 2, 3, 4]
  relics: {}, // id: how many
  goods: [], // on the shelf until their set is full
  sets: {}, // full sets handed in, by name
  home: [], // steps of the hideout
  worn: { tools: firstTools(), changes: {}, gear: [], relics: [] }, // the loadout of contracts.md
  outfits: [null, null, null],
  wish: { kind: null, tool: null, changes: null },
  /** Bad luck has an end. tool: jobs brought home since a tool was seen. fine: chests since a better piece. lost: lost jobs in a row. */
  luck: { tool: 0, fine: 0, lost: 0 },
  used: [], // what may be done once after each job and was
  job: null, // the job he is out on
  last: null, // { place, seed, out }: where he was last
  lost: null, // the bag that waits for a rescue
});

export const has = (owned, step) => owned.home.includes(step);
export const units = (owned, id) => (owned.gear[id] || []).reduce((sum, n, i) => sum + n * [1, 3, 9, 27][i], 0);
export const count = (owned, { id, grade }) => owned.gear[id]?.[grade - 1] || 0;
/** Places of the body he can dress. */
export const slots = (owned) => SLOTS.filter((s) => s === 'cloak' || owned.home.some((id) => STEPS[id].gear === s));
export const highest = (owned, id) => (owned.gear[id] || []).findLastIndex((n) => n > 0) + 1;

/** n more (or fewer) of a piece. */
export function piece(owned, { id, grade }, n) {
  const have = [...(owned.gear[id] || [0, 0, 0, 0])];
  have[grade - 1] += n;
  const gear = { ...owned.gear, [id]: have };
  if (!have.some(Boolean)) delete gear[id];
  return { ...owned, gear };
}
export function relic(owned, id, n) {
  const relics = { ...owned.relics, [id]: (owned.relics[id] || 0) + n };
  if (!relics[id]) delete relics[id];
  return { ...owned, relics };
}
/** Puts an item where it belongs. */
export function add(owned, { type, id, grade }) {
  if (type === 'gear') return piece(owned, { id, grade }, 1);
  if (type === 'relic') return relic(owned, id, 1);
  if (type === 'goods') return { ...owned, goods: [...owned.goods, id] };
  if (type === 'change') return { ...owned, changes: [...owned.changes, id] };
  return { ...owned, tools: [...owned.tools, id], luck: { ...owned.luck, tool: 0 } };
}

/** What he wears, cut down to what he has. A worn piece that was merged or handed in goes on in its best grade, or comes off. */
export function fitting(owned, worn) {
  const tools = [...new Set(worn.tools)].filter((id) => owned.tools.includes(id)).slice(0, 3);
  for (const id of owned.tools) if (tools.length < 3 && !tools.includes(id)) tools.push(id);
  const changes = Object.fromEntries(Object.entries(worn.changes).filter(([tool, c]) => owned.changes.includes(`${tool}.${c}`)));
  const open = new Set(slots(owned));
  const gear = [];
  for (const g of worn.gear) {
    const grade = count(owned, g) ? g.grade : highest(owned, g.id);
    if (grade && open.delete(entry('gear', g.id).slot)) gear.push({ id: g.id, grade });
  }
  const left = { ...owned.relics };
  const relics = worn.relics.filter((id) => left[id]-- > 0).slice(0, 2);
  return { tools, changes, gear, relics };
}
export const dressed = (owned) => ({ ...owned, worn: fitting(owned, owned.worn) });

const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const list = (v) => (Array.isArray(v) ? v : []);
const whole = (v, most = 1e9) => (Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0);
const word = (v) => (typeof v === 'string' ? v : null);
const known = (type, ids) => [...new Set(list(ids))].filter((id) => typeof id === 'string' && entry(type, id));
const chests = (v) =>
  list(v)
    .filter((c) => KINDS.includes(c?.kind) && Number.isInteger(c.seed))
    .map((c) => ({ kind: c.kind, v: Number(c.v) || 0, seed: c.seed }));
const loadout = (v) => {
  const { tools, changes, gear, relics } = plain(v);
  const names = Object.entries(plain(changes)).filter(([, c]) => typeof c === 'string');
  return {
    tools: known('tool', tools),
    changes: Object.fromEntries(names),
    gear: list(gear)
      .filter((g) => word(g?.id) && entry('gear', g.id) && whole(g.grade))
      .map(({ id, grade }) => ({ id, grade: whole(grade, TOP) })),
    relics: list(relics).filter((id) => entry('relic', id)),
  };
};
const luck = (v) => ({ tool: whole(plain(v).tool), fine: whole(plain(v).fine), lost: whole(plain(v).lost) });
const trip = (v) => (word(v?.place) && Number.isInteger(v.seed) ? v : null);

/** Whatever a save holds becomes a record the game can go on with. A sound one stays as it is; what this game does not know is left out. */
export function mend(raw, seed) {
  const o = plain(raw);
  const fresh = begin(Number.isInteger(o.seed) ? o.seed : seed);
  const counts = (v, fits) =>
    Object.fromEntries(
      Object.entries(plain(v))
        .filter(([id]) => fits(id))
        .map(([id, n]) => [id, whole(n)])
        .filter(([, n]) => n),
    );
  const pieces = Object.entries(plain(o.gear)).filter(([id, n]) => entry('gear', id) && list(n).some((v) => whole(v)));
  const items = list(o.bench?.items)
    .filter((i) => entry(i?.type, i?.id) && whole(i.price) && whole(i.grade))
    .map((i) => ({ type: i.type, id: i.id, grade: whole(i.grade, TOP), price: i.price }));
  const [chest] = chests([o.bench?.chest]);
  const shut = chests(o.chests);
  const owned = {
    ...fresh,
    jobs: whole(o.jobs),
    coin: Number.isInteger(o.coin) ? whole(o.coin) : fresh.coin,
    chests: chest && !items.length ? [chest, ...shut] : shut, // a spoiled opening starts again
    bench: chest && items.length ? { chest, items, draws: whole(o.bench.draws), before: luck(o.bench.before) } : null,
    tools: [...new Set([...fresh.tools, ...known('tool', o.tools)])],
    changes: known('change', o.changes),
    gear: Object.fromEntries(pieces.map(([id, n]) => [id, [0, 1, 2, 3].map((i) => whole(n[i]))])),
    relics: counts(o.relics, (id) => entry('relic', id)),
    goods: list(o.goods).filter((id) => typeof id === 'string' && entry('goods', id)),
    sets: counts(o.sets, word),
    home: [...new Set(list(o.home))].filter((id) => typeof id === 'string' && Object.hasOwn(STEPS, id)),
    wish: Object.fromEntries(Object.keys(fresh.wish).map((k) => [k, word(plain(o.wish)[k])])),
    luck: luck(o.luck),
    used: list(o.used).filter(word),
    job: trip(o.job) && {
      ...o.job,
      heat: whole(o.job.heat),
      conditions: list(o.job.conditions).filter(word),
      loadout: loadout(o.job.loadout),
    },
    last: trip(o.last) && { place: o.last.place, seed: o.last.seed, out: o.last.out === true },
    lost: chests(o.lost).length ? chests(o.lost) : null,
  };
  owned.worn = fitting(owned, loadout(o.worn || fresh.worn));
  owned.outfits = [0, 1, 2].map((i) => (list(o.outfits)[i] ? loadout(o.outfits[i]) : null));
  return owned;
}
