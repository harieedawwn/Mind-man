// Growth over a long time: many people with different tastes, 50 jobs each. Is there always something new, and always a choice?
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { begin, mend } from '../../src/growth/index.js';
import { fillGaps } from '../../tools/economy/fixtures.js';
import { TASTES, day } from '../../tools/economy/player.js';
import { PEOPLE, newness, played } from '../../tools/economy/run.js';

fillGaps();
const lives = [];
for (const [level, p] of Object.entries(PEOPLE))
  for (const [taste, likes] of Object.entries(TASTES))
    for (let seed = 1; seed <= 12; seed++) {
      const who = { name: `${taste}${seed}`, taste: likes, bold: p.bold };
      const life = { level, taste, seed, days: [], kept: [] };
      let owned = begin(seed);
      const next = newness();
      const jobs = played(level, true, seed);
      for (const job of jobs) {
        const { n, see } = next();
        owned = day(who, owned, job, (kind, x) => {
          see(kind, x);
          if (kind === 'keep') life.kept.push(x);
        });
        life.days.push(n);
      }
      life.owned = owned;
      lives.push(life);
    }

test('nothing is always the best of three, and nothing is never worth keeping', () => {
  const seen = {};
  for (const { kept } of lives)
    for (const k of kept)
      for (const i of k.from) {
        const s = (seen[`${i.type} ${i.id}`] ||= { offered: 0, kept: 0 });
        s.offered++;
        if (i.id === k.id && i.type === k.type) s.kept++;
      }
  const share = Object.entries(seen).map(([id, s]) => [id, s.kept / s.offered, s.offered]);
  assert.ok(share.length > 90, `${share.length} things seen`);
  if (process.env.SHOW)
    console.log(
      share
        .sort((a, b) => a[1] - b[1])
        .map(([id, p, n]) => `${id} ${Math.round(p * 100)}/${n}`)
        .join('  '),
    );
  for (const [id, part, n] of share) assert.ok(n >= 20 && part > 0.05 && part < 0.95, `${id}: kept ${Math.round(part * 100)} % of ${n}`);
});
test('no three jobs in a row without something new in the first 30, and a first purchase after the first', () => {
  const dry = [];
  for (const { level, taste, seed, days } of lives) {
    assert.ok(days[0].bought.length, `${level} ${taste} ${seed} bought nothing`);
    for (let i = 2; i < 30; i++)
      if (!days.slice(i - 2, i + 1).some((n) => n.new)) dry.push(`${level} ${taste} ${seed}: jobs ${i - 1} to ${i + 1}`);
  }
  assert.ok(dry.length <= 2, `${dry.length} of ${lives.length} lives: ${dry}`); // three caught bags in a row happen; this is one life in ninety
});
test('what 50 jobs left behind survives a save as it is', () => {
  for (const { owned } of lives) assert.deepEqual(mend(JSON.parse(JSON.stringify(owned))), owned);
});
