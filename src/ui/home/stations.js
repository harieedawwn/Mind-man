// What each station of the hideout offers when he stands before it. One function per station: what he owns in, page elements out.
// Everything that changes something goes through app.act(name of the sound, function of growth, ...arguments).
import { GOODS } from '../../content/goods/index.js';
import { RELICS } from '../../content/relics/index.js';
import { PLACES } from '../../content/rooms/index.js';
import { TOOLS } from '../../core/registry.js';
import * as growth from '../../growth/index.js';
import { element } from '../dom.js';
import { CHEST, STEP, disc, face, has, item, picture, price, row, stepFace, thing, told, toolOf } from './bits.js';
import { merge, tools, wardrobe } from './dress.js';

/** What can be bought here. A ware shows itself, not its dealer. */
export function wares(app, station) {
  const { owned } = app;
  return growth
    .offers(owned)
    .filter((o) => o.station === station)
    .map((o) => {
      const e = o.item ? thing(o.item) : STEP[o.id];
      const name = o.item?.type === 'change' ? `${toolOf(o.item.id).name}: ${e.name}` : e.name;
      const pay = price(o.price, owned.coin, `Buy ${name}`, () => (o.price > owned.coin ? app.refuse(pay) : app.buy(o)));
      pay.dataset.buy = o.id;
      return told(o.item ? face(o.item) : stepFace(o.id), { name, line: e.line }, pay);
    });
}
/** What he has already bought here: small, it says what it does when it is pressed. */
export const bought = (app, station) => {
  const mine = app.owned.home.filter((id) => STEP[id].station === station);
  if (!wares(app, station).length) return element('div', { className: 'wish' }, ...mine.map((id) => told(stepFace(id), STEP[id])));
  return (
    mine.length > 0 &&
    element(
      'div',
      { className: 'line bought' },
      ...mine.map((id) => disc(stepFace(id), STEP[id].name, () => (app.tell(STEP[id]), app.with({})))),
    )
  );
};
const ASKS = [
  ['blackout', 'dark-job'],
  ['patrol', 'night-shift'],
];
function map(app) {
  const { owned, choice } = app;
  const may = growth.asks(owned);
  const set = (changes) => app.choose(changes);
  const conditions = ASKS.filter(([c]) => may.conditions.includes(c)).map(([c, step]) => {
    const on = choice.conditions.includes(c);
    const rest = may.both ? choice.conditions.filter((o) => o !== c) : [];
    return disc(stepFace(step), STEP[step].name, () => (app.tell(STEP[step]), set({ conditions: on ? rest : [...rest, c] })), {
      on,
      extra: { ask: c },
    });
  });
  const heat = ['hard-door', 'harder-door'].slice(0, may.heat).map((step, i) =>
    disc(stepFace(step), STEP[step].name, () => (app.tell(STEP[step]), set({ heat: choice.heat === i + 1 ? 0 : i + 1 })), {
      on: choice.heat === i + 1,
      extra: { heat: i + 1 },
    }),
  );
  const again =
    may.grudge &&
    disc(stepFace('grudge'), STEP.grudge.name, () => (app.tell(STEP.grudge), set({ grudge: !choice.grudge })), {
      on: choice.grudge,
      extra: { ask: 'grudge' },
    });
  const pays = growth
    .fee(growth.jobFor(choice, owned))
    .map((kind) => element('span', { className: 'disc pays', innerHTML: picture(kind), ariaLabel: CHEST[kind] }));
  return [
    row(
      element('span', { className: 'disc big', innerHTML: picture(choice.place) }),
      element('b', { textContent: PLACES[choice.place].name }),
      pays,
    ),
    row(conditions, heat, again),
    app.said(),
  ];
}

function shelf(app) {
  const { owned, state } = app;
  const sets = [...new Set(GOODS.map((g) => g.set))].filter((set) => GOODS.some((g) => g.set === set && owned.goods.includes(g.id)));
  const full = growth.fullSets(owned);
  const hand = (set, boxes) =>
    disc(
      picture(boxes ? 'strongbox' : 'reliquary'),
      boxes ? 'Hand in for two strongboxes' : 'Hand in for a reliquary',
      () => app.act('buy', (o) => growth.handIn(set, o, boxes)),
      {
        kind: 'gold',
        count: boxes ? 2 : 1,
        extra: { set },
      },
    );
  const goods = sets.map((set) =>
    row(
      GOODS.filter((g) => g.set === set).map((g) => {
        const n = owned.goods.filter((id) => id === g.id).length;
        return item(app, { type: 'goods', id: g.id }, { dim: !n, count: n });
      }),
      full.includes(set) && hand(set, false),
      full.includes(set) && has(owned, 'fair-trade') && hand(set, true),
    ),
  );
  const trade = has(owned, 'two-for-one');
  const picked = (state.relics ||= []);
  const relics = Object.entries(owned.relics).map(([id, n]) =>
    item(app, { type: 'relic', id }, { count: n, ...(trade && { on: picked.includes(id) }) }, () => {
      if (!trade) return;
      if (picked.length > 1) state.relics = [];
      if (state.relics.filter((r) => r === id).length < n) state.relics.push(id);
      app.with({});
    }),
  );
  const into =
    trade &&
    picked.length === 2 &&
    row(
      RELICS.map((r) =>
        item(app, { type: 'relic', id: r.id }, { kind: 'gold' }, () => {
          state.relics = [];
          app.act('merge', growth.exchange, picked, r.id);
        }),
      ),
    );
  return [...goods, relics.length && row(relics), into, app.said()];
}

function ledger(app) {
  const { owned } = app;
  const lost = owned.lost?.map((c) => element('span', { className: 'disc', innerHTML: picture(c.kind), ariaLabel: CHEST[c.kind] }));
  return [lost && element('div', { className: 'wish' }, told(stepFace('rescue-job'), STEP['rescue-job']), row(lost)), app.said()];
}
const KIND = { goods: ['Goods', 'silver-comb'], gear: ['Gear', 'drape'], change: ['Changes', null], relic: ['Relics', 'glass-key'] };
function bench(app) {
  const { owned } = app;
  const first = Object.values(TOOLS)[0];
  const kinds = Object.entries(KIND).map(([kind, [name, id]]) => {
    const on = owned.wish.kind === kind;
    const what = { type: kind, id: id || `${first.id}.${Object.values(first.changes)[0].id}` };
    return disc(face(what), name, () => app.act('wear', growth.wish, { kind: on ? null : kind }), { on, extra: { wish: kind } });
  });
  return [
    has(owned, 'standing-order') &&
      element('div', { className: 'wish' }, told(stepFace('standing-order'), STEP['standing-order']), row(kinds)),
    app.said(),
  ];
}

/** id: [name, what stands there]. The merge table is a drawing on the floor until it is bought. */
export const STATIONS = {
  bench: ['Bench', bench],
  tools: ['Tool Wall', tools],
  shelf: ['Shelf', shelf],
  map: ['Map Table', map],
  wardrobe: ['Wardrobe', wardrobe],
  ledger: ['Ledger', ledger],
  merge: ['Merge Table', merge],
};
