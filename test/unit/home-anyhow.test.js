// Home used in any order by somebody who presses everything, with the page closed at any moment: nothing doubled, nothing lost, nothing below zero.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as growth from '../../src/growth/index.js';
import { HIDEOUT } from '../../src/content/hideout/index.js';
import { GOODS } from '../../src/content/goods/index.js';
import { RELICS } from '../../src/content/relics/index.js';
import { GEAR, TOOLS } from '../../src/core/registry.js';
import { dice } from '../bots/brains.js';
import { wrong } from '../bots/career.js';

const kinds = ['crate', 'strongbox', 'reliquary'];
function meddle(seed, turns) {
  const rnd = dice(seed);
  const any = (list) => list[Math.floor(rnd() * list.length)];
  let owned = { ...growth.begin(seed), coin: seed % 3 ? 40 : 30000 };
  const ids = Object.keys(GEAR);
  const grade = () => 1 + Math.floor(rnd() * 4);
  const act = {
    job() {
      const job = growth.jobFor(
        { place: 'vault', heat: 2, conditions: ['blackout', 'patrol'], grudge: rnd() < 0.5, big: rnd() < 0.5 },
        owned,
      );
      return growth.leave(job, owned);
    },
    home() {
      const chests = Array.from({ length: Math.floor(rnd() * 5) }, (_, i) => ({
        kind: any(kinds),
        v: 50,
        seed: (owned.job?.seed || 0) + i,
      }));
      return growth.settle({ out: rnd() < 0.5, chests, seed: owned.job?.seed }, owned);
    },
    open: () => growth.open(any(owned.chests), owned),
    keep: () => growth.keep(any([0, 1, 2, 3, [0, 1], [1, 1]]), owned),
    redraw: () => growth.redraw(owned),
    buy: () => growth.buy(any(growth.offers(owned))?.id, owned),
    merge: () => growth.merge(any(growth.merges(owned)) || {}, owned),
    recast: () => growth.recast([{ id: any(ids), grade: 1 }, { id: any(ids), grade: 1 }], any(ids), owned), // prettier-ignore
    exchange: () => growth.exchange([any(RELICS).id, any(RELICS).id], any(RELICS).id, owned),
    set: () => growth.handIn(any(GOODS).set, owned, rnd() < 0.5),
    dress: () => growth.equip({ gear: [{ id: any(ids), grade: grade() }] }, owned),
    change: () => growth.equip({ changes: { [any(owned.tools)]: any(['a', ...Object.values(TOOLS)[0].changes.map((c) => c.id), null]) } }, owned), // prettier-ignore
    relics: () => growth.equip({ relics: [any(RELICS).id, any(RELICS).id] }, owned),
    outfit: () => (rnd() < 0.5 ? growth.remember(1, owned) : growth.equip({ outfit: 1 }, owned)),
    reload: () => growth.mend(JSON.parse(JSON.stringify(owned))),
  };
  const names = [...Object.keys(act), 'open', 'keep', 'open', 'keep', 'buy', 'job', 'home', 'home'];
  for (let i = 0; i < turns; i++) {
    const what = any(names);
    const before = owned;
    owned = act[what]();
    const problem = wrong(owned);
    assert.equal(problem, null, `person ${seed}, turn ${i}, ${what}: ${problem}`);
    if (what === 'reload') assert.deepEqual(owned, before);
  }
  return owned;
}
test('home in any order: every record is sound, and a save keeps it as it is', () => {
  const homes = Array.from({ length: 60 }, (_, i) => meddle(i + 1, 400));
  assert.ok(homes.some((o) => o.home.length === HIDEOUT.length), 'somebody bought everything'); // prettier-ignore
});
test('shopping while a chest lies open: what lies on the bench is not for sale', () => {
  for (let seed = 1; seed < 4000; seed++) {
    const rich = { ...growth.begin(seed), coin: 9999, home: ['toolsmith'], luck: { tool: 9, fine: 0, lost: 0 }, jobs: seed };
    const owned = growth.open({ kind: 'strongbox', v: 60, seed }, { ...rich, chests: [{ kind: 'strongbox', v: 60, seed }] });
    const ware = growth.offers(owned).find((o) => o.item)?.item;
    if (ware) assert.ok(!owned.bench.items.some((i) => i.type === ware.type && i.id === ware.id), `${ware.id} twice, seed ${seed}`);
  }
});
test('Long Memory: a second lost bag does not push out the first', () => {
  const lose = (owned, seed) => {
    const out = growth.leave(growth.jobFor({ place: 'vault' }, owned), owned);
    return growth.settle({ out: false, chests: [{ kind: 'crate', v: 50, seed }], seed: out.job.seed }, out);
  };
  const start = { ...growth.begin(3), jobs: 2, home: ['inside-pocket', 'rescue-job', 'long-memory'] };
  const two = (o, n) => growth.settle({ out: false, chests: [n, n + 1].map((seed) => ({ kind: 'crate', v: 50, seed })), seed: o.job.seed }, o); // prettier-ignore
  const go = (o) => growth.leave(growth.jobFor({ place: 'vault' }, o), o);
  const twice = two(go(two(go(start), 11)), 21);
  assert.deepEqual(twice.lost.map((c) => c.seed), [12, 22]); // prettier-ignore
  assert.equal(lose({ ...start, home: ['rescue-job'] }, 5).lost.length, 1);
});
