// The save of a thief who owns something: old versions open, broken ones do not stop the game, nothing is lost or doubled.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SETTINGS, VERSION, openSave } from '../../src/core/save.js';
import { GEAR } from '../../src/core/registry.js';
import { begin, keep, mend, open } from '../../src/growth/index.js';
import { fillGaps } from '../../tools/economy/fixtures.js';

fillGaps();
const store = (data = {}) => ({ getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v), data });
const KEY = 'mindman.save';
test('versions 0, 1 and 2 open and start with an empty home', () => {
  for (const old of [
    { 'mm2.best': '750', 'mm2.mute': '1' },
    { [KEY]: '{"v":1,"best":750,"mute":true}' },
    { [KEY]: '{"v":2,"best":750,"mute":true,"measured":null,"settings":{}}' },
  ])
    assert.deepEqual(openSave(store(old)).data, { v: VERSION, best: 750, mute: true, measured: null, owned: null, settings: SETTINGS });
  assert.deepEqual(mend(null, 4), begin(4));
});
test('the page closed at any point of an opening: the same things, once', () => {
  const s = store();
  const step = (act) => {
    const save = openSave(s); // the page was opened again
    save.set({ owned: act(mend(save.data.owned, 4)) });
    return save.data.owned;
  };
  const chests = [{ kind: 'crate', v: 50, seed: 1 }];
  step((o) => ({ ...o, chests }));
  const opened = step((o) => open(o.chests[0], o));
  assert.deepEqual(
    step((o) => open(chests[0], o)),
    opened,
  );
  const kept = step((o) => keep(0, o));
  assert.deepEqual([kept.chests, kept.bench], [[], null]);
  assert.deepEqual(
    step((o) => keep(0, o)),
    kept,
  );
});
test('a broken home is mended, not fatal', () => {
  const good = begin(4);
  const odd = [null, 7, 'x', [], {}, [null], { id: 'swap' }, NaN, -3];
  for (const key of Object.keys(good))
    for (const v of odd) {
      const o = mend({ ...good, [key]: v }, 4);
      assert.deepEqual(Object.keys(o), Object.keys(good));
      assert.deepEqual(mend(JSON.parse(JSON.stringify(o)), 4), o, `${key}: ${JSON.stringify(v)}`);
    }
  const some = mend(
    { ...good, coin: 80, home: ['boot-rack', 'gone', '__proto__'], tools: ['swap', 'constructor'], goods: ['desk-bell', 'desk-bell'] },
    4,
  );
  assert.deepEqual(
    [some.coin, some.home, some.tools, some.goods],
    [80, ['boot-rack'], ['swap', 'barrier', 'anchor'], ['desk-bell', 'desk-bell']],
  );
  const cloak = Object.keys(GEAR)[0];
  assert.deepEqual(mend({ ...good, gear: { [cloak]: [1, 0, 0, 0] } }, 4).gear, { [cloak]: [1, 0, 0, 0] }, 'a single first piece stays');
  const spoiled = mend({ ...good, bench: { chest: { kind: 'crate', v: 1, seed: 2 }, items: [{ type: 'goods', id: 'gone' }] } }, 4);
  assert.deepEqual([spoiled.chests.length, spoiled.bench], [1, null], 'the chest is shut again');
});
test('a record nobody can read is put aside before it is written over', () => {
  for (const text of ['{broken', '{"v":99,"owned":{"coin":5}}']) {
    const s = store({ [KEY]: text });
    openSave(s).set({ best: 1 });
    assert.equal(s.data[`${KEY}.unread`], text);
  }
});
