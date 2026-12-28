// npm run sim:economy [target]: 50 jobs in a row for a weak, an average and a good player, and what they own after each.
// The jobs were played by the bots of the balance run (outcomes.json; npm run sim:record plays them again, about two minutes). With "target" the chance to get out is the one docs/spec/balance.md asks for.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { begin } from '../../src/growth/index.js';
import { fillGaps } from './fixtures.js';
import { TASTES, day } from './player.js';

export const PEOPLE = {
  weak: { group: 'weak,careful,0', target: 0.65 },
  average: { group: 'average,usual,0', target: 0.5 },
  good: { group: 'good,greedy,2', target: 0.5, bold: true },
};
/** What is new after a job: ways to play (tools, changes, pieces, second effects, steps) and other firsts. */
export function newness() {
  const known = new Set();
  const first = (id) => !known.has(id) && !!known.add(id);
  return () => {
    const n = { ways: 0, tools: 0, new: 0, opened: 0, bought: [] };
    const see = (kind, x) => {
      if (kind === 'open') n.opened++;
      if (kind === 'buy') n.bought.push(x.id);
      const thing = x.item || x;
      let way = kind === 'buy' && !x.item;
      if (kind === 'keep' || x.item) way = thing.type !== 'goods' && thing.type !== 'relic' && first(thing.id);
      if ((kind === 'keep' && thing.type === 'gear') || kind === 'merge') way = (thing.grade >= 3 && first(`${thing.id} 3`)) || way;
      if (way) n.ways++;
      if (way && thing.type === 'tool') n.tools++;
      if (way || (thing.type === 'relic' && first(thing.id)) || (kind === 'set' && first(x)) || kind === 'merge') n.new++;
    };
    return { n, see };
  };
}

/** The 50 recorded jobs of a player: [{ out, chests }]. target: he gets out as often as balance.md asks for, shuffled by the seed. */
export function played(name, target = false, seed = 0) {
  const all = JSON.parse(readFileSync(new URL('./outcomes.json', import.meta.url), 'utf8'))[name];
  return all.map((_, i) => {
    const [out, ...chests] = all[(i + seed * 7) % all.length];
    const luck = ((i + 1 + seed * 3) * 0.618034 + ((i * i * (seed + 1)) % 7) / 7) % 1;
    return { out: target ? luck < PEOPLE[name].target : !!out, chests: chests.map(([kind, v]) => ({ kind, v })) };
  });
}

function main() {
  fillGaps();
  const target = process.argv[2] === 'target';
  for (const [name, p] of Object.entries(PEOPLE)) {
    const who = { name, taste: TASTES.even, bold: p.bold };
    const mine = played(name, target).map((j, i) => ({ ...j, seed: i + 1 }));
    let owned = begin(11);
    let ways = 0;
    let dry = 0;
    let driest = 0;
    const tools = [];
    let done = null;
    const next = newness();
    console.log(
      `\n${name} (${p.group})${target ? `, gets out of ${p.target * 100}%` : ''}\njob  out chests opened  new ways  coin  bought`,
    );
    for (const j of mine) {
      const out = j.out;
      const { n, see } = next();
      owned = day(who, owned, j, see);
      ways += n.ways;
      dry = n.new ? 0 : dry + 1;
      if (j.seed <= 30) driest = Math.max(driest, dry);
      if (n.tools) tools.push(j.seed);
      if (!done && owned.home.length >= 30) done = j.seed;
      const cells = [
        [j.seed, 3],
        [out ? 'yes' : '-', 5],
        [j.chests.length, 7],
        [n.opened, 7],
        [`+${n.ways}`, 5],
        [ways, 5],
        [owned.coin, 6],
      ];
      console.log(`${cells.map(([v, w]) => String(v).padStart(w)).join('')}  ${n.bought.join(', ')}`);
    }
    console.log(
      `${name}: new tools after jobs ${tools.join(', ')}; most jobs in a row without anything new, first 30: ${driest}; hideout ${owned.home.length} steps${done ? `, full after job ${done}` : ''}; sets ${Object.values(owned.sets).reduce((a, b) => a + b, 0)}; relics ${Object.keys(owned.relics).length}`,
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
