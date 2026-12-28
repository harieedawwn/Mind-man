// Growth: what he owns, played with stand-ins for gear and tools until the real ones arrive.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { GOODS } from '../../src/content/goods/index.js';
import { RELICS } from '../../src/content/relics/index.js';
import { GEAR, TOOLS } from '../../src/core/registry.js';
import * as growth from '../../src/growth/index.js';
import { fillGaps } from '../../tools/economy/fixtures.js';

const { begin, buy, equip, handIn, jobFor, keep, leave, merge, merges, mend, offers, open, redraw, settle } = growth;
const realGear = Object.keys(GEAR).length;
fillGaps();
const chest = (kind, seed = 5, v = 0) => ({ kind, v, seed });
const live = (changes) => ({ ...begin(3), jobs: 1, ...changes });
const cloak = Object.values(GEAR).find((e) => e.slot === 'cloak').id;
const other = Object.values(GEAR).filter((e) => e.slot === 'cloak')[1].id;
/** Leaves for a job and comes back from it. */
const trip = (owned, out, chests, choice = {}) => {
  const job = jobFor({ place: 'vault', ...choice }, owned);
  return settle({ out, chests, seed: job.seed }, leave(job, owned));
};

test('gear that exists is registered, or no chest would ever hold it', () => {
  if (existsSync('src/content/gear/index.js')) assert.ok(realGear, 'register(GEAR, ...) is missing');
  for (const e of Object.values(GEAR)) assert.ok(['cloak', 'pack', 'boots', 'charm'].includes(e.slot), `${e.id} has no slot`);
});
test('an opened chest is the same whatever happens before he chooses', () => {
  const start = live({ coin: 500, chests: [chest('strongbox'), chest('crate', 6)] });
  const opened = open(start.chests[0], start);
  assert.deepEqual(opened, open(start.chests[0], start));
  assert.equal(start.chests.length, 2, 'the record given stays as it was');
  assert.equal(new Set(opened.bench.items.map((i) => i.type + i.id)).size, 3);
  const later = mend(JSON.parse(JSON.stringify(buy('boot-rack', opened))));
  assert.deepEqual(later.bench, opened.bench);
  assert.equal(open(later.chests[0], later), later, 'one at a time');
  const kept = keep(0, later);
  assert.equal(kept.coin, later.coin + opened.bench.items[1].price + opened.bench.items[2].price);
  assert.equal(kept.chests.length, 1);
  assert.equal(keep(0, kept), kept, 'nothing is given twice');
});
test('a job is settled once, and only the one he left for', () => {
  const out = begin(9);
  const job = jobFor({ place: 'vault' }, out);
  assert.deepEqual(job, jobFor({ place: 'vault' }, out));
  const result = { out: true, chests: [chest('crate', 1), chest('crate', 1), { kind: 'odd', seed: 'x' }], seed: job.seed };
  assert.equal(settle(result, out), out, 'he never left');
  const away = leave(job, out);
  assert.equal(settle({ ...result, seed: job.seed + 1 }, away), away);
  const home = settle(result, away);
  assert.equal(new Set(home.chests.map((c) => c.seed)).size, 3, 'every chest is its own');
  assert.equal(settle(result, home), home);
  assert.notEqual(jobFor({ place: 'vault' }, home).seed, job.seed);
});
test('relics go to the Big Job only, and come back when he never came back', () => {
  const owned = equip({ relics: ['glass-key'] }, live({ relics: { 'glass-key': 1 } }));
  assert.deepEqual(jobFor({ place: 'vault' }, owned).loadout.relics, []);
  const big = jobFor({ place: 'vault', big: true }, owned);
  const away = leave(big, owned);
  assert.deepEqual(away.relics, {});
  assert.deepEqual(leave(jobFor({ place: 'vault' }, away), away).relics, { 'glass-key': 1 });
});
test('whatever the first job brings, the first step can be paid after it', () => {
  for (let seed = 1; seed <= 200; seed++)
    for (const [out, chests] of [
      [false, []],
      [true, [chest('crate', seed)]],
    ]) {
      let owned = trip(begin(seed), out, chests);
      while (owned.chests.length) {
        owned = open(owned.chests[0], owned);
        const dearest = owned.bench.items.reduce((a, b) => (b.price > a.price ? b : a));
        owned = keep(owned.bench.items.indexOf(dearest), owned);
      }
      assert.ok(offers(owned)[0].price <= owned.coin, `seed ${seed}, ${out}: ${owned.coin}`);
    }
});
test('lost jobs: pocket, rescue and the friend at the door', () => {
  const bag = [chest('crate', 1), chest('reliquary', 2), chest('strongbox', 3)];
  assert.deepEqual(trip(live(), false, bag).chests, []);
  assert.equal(trip(live({ luck: { tool: 0, fine: 0, lost: 1 } }), false, bag).chests[0].kind, 'strongbox', 'every second loss');
  assert.deepEqual(
    trip(live({ home: ['doorstep'], luck: { tool: 0, fine: 0, lost: 1 } }), false, []).chests,
    [],
    'nothing lost, nothing given',
  );
  const pocket = trip(live({ home: ['inside-pocket'] }), false, bag);
  assert.deepEqual([pocket.chests[0].seed, pocket.lost], [1, null]);
  const all = trip(live({ home: ['inside-pocket', 'deep-pocket', 'rescue-job'] }), false, bag);
  assert.deepEqual([all.chests[0].seed, all.lost.map((c) => c.seed)], [2, [1, 3]]);
  assert.deepEqual(trip(all, true, []).chests.slice(-2), all.lost);
  assert.equal(trip(all, false, []).lost, null, 'it waits once');
  assert.equal(trip({ ...all, home: [...all.home, 'long-memory'] }, false, []).lost.length, 2);
});
test('asking for a harder job pays on top; what he may not ask for is dropped', () => {
  const ask = { heat: 2, conditions: ['blackout', 'patrol'] };
  const bare = jobFor({ place: 'vault', ...ask }, live());
  assert.deepEqual([bare.heat, bare.conditions], [0, []]);
  const home = ['dark-job', 'night-shift', 'both-at-once', 'hard-door', 'harder-door'];
  const kinds = (owned, chests) => trip(owned, true, chests, ask).chests.map((c) => c.kind);
  assert.deepEqual(kinds(live({ home }), [chest('crate')]), ['crate', 'reliquary', 'reliquary']);
  assert.deepEqual(kinds(live({ home }), []), [], 'nothing brought, nothing paid');
  assert.deepEqual(kinds(live({ home: ['dark-job', 'hard-door'] }), [chest('crate')]), ['crate', 'strongbox', 'strongbox']);
  const lost = trip(live({ home: ['grudge'] }), false, []);
  assert.equal(jobFor({ place: 'vault', grudge: true }, lost).seed, lost.last.seed);
});
test('three equal pieces merge, what he wears grows with them', () => {
  const bare = live({ gear: { [cloak]: [3, 0, 0, 0], [other]: [2, 0, 0, 0] } });
  assert.deepEqual(merges(bare), [], 'needs the table');
  const worn = equip({ gear: [{ id: cloak, grade: 1 }] }, { ...bare, home: ['merge-table'] });
  const next = merge({ id: cloak, grade: 1 }, worn);
  assert.deepEqual([next.gear[cloak], next.worn.gear], [[0, 1, 0, 0], [{ id: cloak, grade: 2 }]]);
  assert.equal(merge({ id: cloak, grade: 1 }, next), next);
  const odd = { ...worn, home: ['merge-table', 'odd-third'] };
  assert.deepEqual(merge({ id: other, grade: 1, with: cloak }, odd).gear, { [cloak]: [2, 0, 0, 0], [other]: [0, 1, 0, 0] });
  const re = growth.recast(
    [
      { id: cloak, grade: 1 },
      { id: cloak, grade: 1 },
    ],
    other,
    { ...worn, home: ['merge-table', 'recast'] },
  );
  assert.deepEqual(re.gear, { [cloak]: [1, 0, 0, 0], [other]: [3, 0, 0, 0] });
});
test('what he does not own is neither worn nor taken', () => {
  const o = live({ changes: ['swap.a'] });
  for (const no of [
    { tools: ['swap', 'swap', 'anchor'] },
    { tools: ['swap', 'anchor', 'decoy'] },
    { changes: { swap: 'b' } },
    { gear: [{ id: cloak, grade: 1 }] },
    { relics: ['glass-key'] },
    { outfit: 0 },
  ])
    assert.equal(equip(no, o), o);
  assert.deepEqual(equip({ changes: { swap: 'a' } }, o).worn.changes, { swap: 'a' });
});
test('a full set leaves for a reliquary, sooner or for more with the right steps', () => {
  const goods = ['salt-cellar', 'gravy-boat', 'royal-spoon', 'desk-bell'];
  assert.equal(handIn('dinner', live({ goods })).chests.length, 0);
  const three = handIn('dinner', live({ goods, home: ['loose-set'] }));
  assert.deepEqual([three.goods, three.chests[0].kind, three.sets], [['desk-bell'], 'reliquary', { dinner: 1 }]);
  assert.equal(handIn('dinner', live({ goods, home: ['loose-set', 'fair-trade'] }), true).chests.length, 2);
});
test('sets cannot feed themselves: what a full set pays never brings the next one', () => {
  const goods = ['salt-cellar', 'gravy-boat', 'royal-spoon'];
  const paid = handIn('dinner', live({ goods, home: ['loose-set', 'fair-trade'] }), true).chests;
  assert.ok(paid.length < goods.length);
});
test('the other steps do what their line says', () => {
  const first = open(chest('strongbox'), live({ home: ['second-look'], chests: [chest('strongbox')] }));
  const second = redraw(first);
  assert.notDeepEqual(second.bench.items, first.bench.items);
  assert.equal(redraw(second), second, 'once a job');
  const relics = live({ relics: { 'glass-key': 2 }, home: ['two-for-one', 'wide-tray', 'standing-order', 'blueprint'] });
  assert.deepEqual(growth.exchange(['glass-key', 'glass-key'], 'long-thread', relics).relics, { 'long-thread': 1 });
  assert.equal(open(chest('reliquary'), { ...relics, chests: [chest('reliquary')] }).bench.items.length, 4);
  const wished = growth.wish({ kind: 'goods', tool: 'ping' }, relics);
  for (let seed = 1; seed < 40; seed++) {
    const box = chest('strongbox', seed);
    assert.ok(open(box, { ...wished, chests: [box] }).bench.items.some((i) => i.type === 'goods'));
    const due = { ...wished, luck: { ...wished.luck, tool: 3 }, chests: [box] };
    assert.equal(open(box, due).bench.items.at(-1).id, 'ping');
  }
  const two = open(chest('crate'), live({ home: ['two-hands'], chests: [chest('crate'), chest('crate', 8)] }));
  const kept = keep([0, 1], two);
  assert.equal(kept.coin, two.coin + two.bench.items[2].price);
  const again = open(kept.chests[0], kept);
  assert.equal(keep([0, 1], again), again, 'once after each job');
});
test('bad luck ends: a tool by the fourth job at the latest, even out of crates', () => {
  for (let seed = 1; seed < 60; seed++) {
    let owned = begin(seed);
    for (let i = 0; i < 4; i++) {
      owned = trip(owned, true, [chest('crate', seed * 10 + i)]);
      owned = open(owned.chests[0], owned);
      if (i < 3) owned = keep(0, owned);
    }
    assert.ok(owned.bench.items.some((x) => x.type === 'tool'));
  }
});
test('a game that has everything still opens chests, and sells nothing that would do nothing', () => {
  const full = live({
    coin: 1e6,
    tools: Object.keys(TOOLS),
    changes: Object.entries(TOOLS).flatMap(([id, t]) => Object.values(t.changes).map((c) => `${id}.${c.id}`)),
    gear: Object.fromEntries(Object.keys(GEAR).map((id) => [id, [0, 0, 0, 1]])),
    home: ['boot-rack', 'pack-hook', 'charm-box', 'merge-table'],
  });
  const ids = offers(full).map((o) => o.id);
  for (const id of ['blueprint', 'pattern-book', 'toolsmith', 'tailor']) assert.ok(!ids.includes(id), id);
  for (const kind of ['crate', 'strongbox', 'reliquary'])
    assert.equal(open(chest(kind), { ...full, chests: [chest(kind)] }).bench.items.length, 3);
});
