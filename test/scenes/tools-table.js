// The table of what every tool does to every other tool and to every guard. A string alone means: nothing, on purpose, and why.
// tools-table.test.js plays it; node test/scenes/tools-table.js prints it for the docs.
import { fileURLToPath } from 'node:url';
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const at = (o, x, y, d = 0.3) => Math.hypot(o.x - x, o.y - y) < d;
const locked = (s) => s.q.st === 'lock' && s.q.p > 0.3;
/** A guard who hunts him and starts his blow. */
const attack = (s, type, x = 13, y = 5, hx = 13, hy = 12) => s.room('empty').guard(type, x, y).hero(hx, hy).until(locked, 30); // prettier-ignore
const calm = (s) => s.do('cheat', 'peace', 1);
/** Two guards in the empty room who only look. */
function pair(s, a, b) {
  calm(s.room('empty')).guard(a[0], a[1], a[2]);
  s.a = s.q;
  s.guard(b[0], b[1], b[2]);
  return s;
}

export const PAIRS = {
  'swap barrier': [
    'the wall does not stop a trade: he changes sides',
    (s) =>
      calm(s.room('empty')).hero(8, 10).guard('headsman', 13, 10).tool('barrier', 13, 10).run(0.1).tool('swap', 13, 10).expect((x) => x.g.p.x > 11 && x.q.x < 9), // prettier-ignore
  ],
  'swap anchor': [
    'trade with a chest, jump back, and the chest is where you stood',
    (s) => s.room('chest').hero(85, 14).tool('anchor').tool('swap', 85, 6).hero(80, 6).tool('anchor').run(0.1).expect((x) => x.g.value > 0), // prettier-ignore
  ],
  'swap decoy': [
    'aimed at it, he trades places with his shape',
    (s) => s.room('empty').hero(8, 10).tool('decoy', 20, 10).run(1).tool('swap', 20, 10).expect((x) => x.g.p.x > 11 && x.g.decoys[0].x < 9), // prettier-ignore
  ],
  'swap tether': [
    'the guard he trades with drags his partner along',
    (s) => {
      pair(s, ['headsman', 6, 5], ['ram', 9, 5]).hero(16, 12).tool('tether', 9, 5).saw('tool', 'tie');
      const from = far(s.a, { x: 16, y: 12 });
      s.tool('swap', s.q.x, s.q.y).run(1).expect((x) => far(x.a, { x: 16, y: 12 }) < from - 4); // prettier-ignore
    },
  ],
  'swap push': 'both move bodies, each in its own way',
  'swap ping': 'a sound has no place to trade',
  'swap stasis': [
    'a guard outside of time can be carried and stays there',
    (s) =>
      calm(s.room('empty')).guard('headsman', 13, 5).hero(13, 14).tool('stasis', 13, 5).tool('swap', 13, 5).run(1).expect((x) => x.q.still > 0 && at(x.q, 13, 14)), // prettier-ignore
  ],
  'barrier anchor': [
    'no wall stops the jump back',
    (s) => s.room('empty').hero(8, 10).tool('anchor').hero(14, 10).tool('barrier', 8, 10).tool('anchor').expect((x) => at(x.g.p, 8, 10)), // prettier-ignore
  ],
  'barrier decoy': [
    'his shape runs into the wall and stands there',
    (s) => s.room('empty').hero(8, 10).tool('barrier', 20, 10).tool('decoy', 20, 10).run(2).expect((x) => x.g.decoys[0].x < 9.5 && !x.g.decoys[0].v), // prettier-ignore
  ],
  'barrier tether': [
    'a rope pulls nobody through a wall',
    (s) => {
      pair(s, ['headsman', 6, 10], ['lodestar', 13, 10]).hero(8.6, 10).tool('barrier', 13, 10).change('tether', 'reel');
      s.hero(9, 15).tool('tether', 13, 10).run(0.8).expect((x) => x.a.x < 10 && x.q.x > 10 && far(x.a, x.q) < 5); // prettier-ignore
    },
  ],
  'barrier push': [
    'the wall slides and takes along whoever is behind it',
    (s) => {
      calm(s.room('empty')).hero(8, 10).guard('headsman', 11, 10).tool('barrier', 20, 10).tool('push', 20, 10).run(0.5);
      s.expect((x) => x.g.bars[0].x1 > 11 && x.q.x > 11.5);
    },
  ],
  'barrier ping': [
    'the bell falls down at the wall',
    (s) => s.room('empty').hero(8, 10).tool('barrier', 20, 10).tool('ping', 20, 10).expect((x) => x.g.ring.x < 9.5), // prettier-ignore
  ],
  'barrier stasis': [
    'the wall does not sink meanwhile',
    (s) => s.room('empty').hero(8, 10).tool('barrier', 20, 10).tool('stasis', 20, 10).run(6).expect((x) => x.g.bars.length === 1), // prettier-ignore
  ],
  'anchor decoy': 'alone they do enough: the shape draws them off, the spike brings him home',
  'anchor tether': [
    'holding the rope himself (Own End), the jump drags what is tied',
    (s) => {
      s.room('chest').hero(78, 14).tool('anchor').change('tether', 'self').hero(85, 9).tool('tether', 85, 6);
      s.tool('anchor')
        .run(0.6)
        .expect((x) => !x.g.loot.length || x.g.loot[0].x < 82);
    },
  ],
  'anchor push': 'the spike is deep in the floor',
  'anchor ping': 'the spike makes no sound',
  'anchor stasis': 'the spike is already still',
  'decoy tether': 'a rope does not hold smoke',
  'decoy push': [
    'his shape is thrown like anybody else',
    (s) => {
      s.room('empty').hero(8, 10).tool('decoy', 20, 10).run(0.3).tool('push', 20, 10).run(0.4);
      s.expect((x) => x.g.decoys[0].x > 12.5);
    },
  ],
  'decoy ping': [
    'whoever hears the bell looks at the bell, then at the shape again',
    (s) => {
      calm(s.room('empty'))
        .guard('headsman', 13, 5)
        .hero(13, 14)
        .until((x) => x.q.mind.sees);
      s.tool('decoy', 23, 14)
        .run(0.5)
        .expect((x) => x.q.mind.lured && x.q.mind.ax > 14.5);
      s.tool('ping', 3, 14)
        .run(0.1)
        .expect((x) => x.q.mind.ax < 5);
      s.run(1).expect((x) => x.q.mind.ax > 16);
    },
  ],
  'decoy stasis': [
    'his shape stands still and lasts longer',
    (s) => s.room('empty').hero(8, 10).tool('decoy', 20, 10).run(0.5).tool('stasis', 20, 10).run(4).expect((x) => x.g.decoys.length === 1), // prettier-ignore
  ],
  'tether push': [
    'who is pushed pulls the other after him',
    (s) => {
      pair(s, ['headsman', 9, 10], ['lodestar', 13, 10]).hero(11, 10).do('move', 0, 600, 1000).tick().tool('tether', 13, 10);
      s.hero(11.2, 10).tool('push', 13, 10).run(0.6).expect((x) => x.a.x > 8 && x.q.x > 13.5); // prettier-ignore
    },
  ],
  'tether ping': 'the rope hears nothing',
  'tether stasis': [
    'a guard outside of time is a post: the charge falls at the end of the rope',
    (s) => {
      s.room('empty').guard('lodestar', 6, 4);
      s.a = s.q;
      s.guard('ram', 7, 7)
        .hero(13, 12)
        .until((x) => x.q.st === 'commit', 30);
      s.tool('tether', s.q.x, s.q.y).tool('stasis', s.a.x, s.a.y).until((x) => x.q.wounds === 1, 4).expect((x) => !x.a.wounds); // prettier-ignore
    },
  ],
  'push ping': 'one moves bodies, the other heads',
  'push stasis': [
    'nothing moves a guard who is outside of time',
    (s) =>
      calm(s.room('empty')).guard('headsman', 13, 10).hero(11, 10).tool('stasis', 13, 10).tool('push', 13, 10).run(0.5).expect((x) => at(x.q, 13, 10, 0.6)), // prettier-ignore
  ],
  'ping stasis': [
    'he hears nothing until time goes on for him',
    (s) => {
      calm(s.room('empty'))
        .guard('headsman', 13, 5)
        .hero(13, 14)
        .until((x) => x.q.mind.sees);
      s.tool('stasis', 13, 5)
        .tool('ping', 3, 14)
        .run(0.3)
        .expect((x) => x.q.mind.ax > 12);
    },
  ],
};
const hits = (s, seconds = 4) => s.run(seconds).expect((x) => !x.events.some((e) => e.k === 'hurt'));
export const GUARDS_TABLE = {
  'swap headsman': ['in the middle of his aim he stands where you stood and cuts the wrong way', (s) => hits(attack(s, 'headsman').until((x) => x.q.st === 'commit').tool('swap', 13, 5), 1.5)], // prettier-ignore
  'swap ram': ['a charge goes on from where you stood', (s) => hits(attack(s, 'ram').until((x) => x.q.st === 'fire').tool('swap', 13, 7), 1)], // prettier-ignore
  'swap lodestar': [
    'you change ends of his ring',
    (s) => calm(s.room('empty')).guard('lodestar', 13, 5).hero(13, 12).tool('swap', 13, 5).saw('swap'),
  ],
  'swap shade': 'under the floor there is nobody to trade with; above it, it is a guard like the others',
  'barrier headsman': ['the blow stops at the wall', (s) => hits(attack(s, 'headsman').until((x) => x.q.st === 'commit').tool('barrier', 13, 5), 1.5)], // prettier-ignore
  'barrier ram': ['the charge ends at the wall', (s) => hits(attack(s, 'ram').until((x) => x.q.st === 'commit').tool('barrier', 13, 5), 1.5).saw('crash')], // prettier-ignore
  'barrier lodestar': [
    'the wall holds him against the pull',
    (s) => {
      attack(s, 'lodestar', 13, 5, 13, 9.5).tool('barrier', 13, 5).until((x) => x.q.st === 'fire').run(1.5); // prettier-ignore
      s.expect((x) => x.g.p.y > 8.2);
    },
  ],
  'barrier shade': 'it comes from below, no wall helps',
  'anchor headsman': 'leaving the lane is all there is to it',
  'anchor ram': 'leaving the lane is all there is to it',
  'anchor lodestar': [
    'the jump leaves his ring',
    (s) => {
      s.room('empty').guard('lodestar', 6, 5).hero(20, 15).tool('anchor').hero(8, 8);
      s.until((x) => x.q.st === 'fire' || x.g.anchor?.life < 0.3, 6).tool('anchor').expect((x) => far(x.g.p, x.q) > 6.2); // prettier-ignore
    },
  ],
  'anchor shade': ['it comes up where he was', (s) => hits(attack(s, 'shade').tool('anchor').hero(20, 14).run(0.2).tool('anchor').walk(-1, 0).run(0.3), 0.6)], // prettier-ignore
  'decoy headsman': [
    'he cuts smoke and is furious',
    (s) => attack(s, 'headsman').tool('decoy', 23, 12).until((x) => x.events.some((e) => e.type === 'pop') || !x.g.decoys.length).saw('tool', 'pop').until((x) => x.q.mind.mood === 'furious', 2), // prettier-ignore
  ],
  'decoy ram': [
    'he runs through smoke and into the wall',
    (s) => attack(s, 'ram', 13, 5, 18, 12).tool('decoy', 23, 12).until((x) => !x.g.decoys.length).saw('tool', 'pop').until((x) => x.q.crash > 0).didNotSee('hurt'), // prettier-ignore
  ],
  'decoy lodestar': [
    'his ring closes on smoke and he runs',
    (s) => {
      attack(s, 'lodestar', 13, 6, 13, 11).tool('decoy', 13, 6).hero(20, 15);
      s.until((x) => x.events.some((e) => e.type === 'pop'), 5).until((x) => x.q.mind.mood === 'shaken', 4);
    },
  ],
  'decoy shade': [
    'it comes up under the shape',
    (s) => attack(s, 'shade').tool('decoy', 23, 12).walk(-1, 0).until((x) => x.q.st === 'fire', 4).expect((x) => x.q.x > x.g.p.x + 3), // prettier-ignore
  ],
  'tether headsman': [
    'the Ram he is tied to pulls him off his feet',
    (s) => {
      s.room('empty').guard('headsman', 6, 5);
      s.a = s.q;
      s.guard('ram', 9, 6).hero(16, 14).until((x) => x.q.st === 'commit', 30).tool('tether', s.q.x, s.q.y).until((x) => x.a.wounds === 1, 4); // prettier-ignore
    },
  ],
  'tether ram': [
    'tied to a column he falls at the end of his rope and the column with him',
    (s) =>
      s.room('two-columns').guard('ram', 34, 12).hero(43, 14).until((x) => x.q.st === 'commit', 30).tool('tether', s.q.x, s.q.y).until((x) => x.q.wounds === 1, 4), // prettier-ignore
  ],
  'tether lodestar': [
    'he cannot run from what he is tied to',
    (s) => pair(s, ['lodestar', 13, 5], ['headsman', 15, 5]).hero(13, 12).tool('tether', 13, 5).run(5).expect((x) => far(x.a, x.q) < 5), // prettier-ignore
  ],
  'tether shade': [
    'it drags the other to where it comes up',
    (s) => {
      s.room('empty').guard('lodestar', 5, 4);
      s.a = s.q;
      calm(s).guard('shade', 7, 5).hero(9, 8).tool('tether', 7, 5).do('move', 1, 1400, 1000).run(1.2);
      s.expect((x) => far(x.a, { x: 5, y: 4 }) > 3);
    },
  ],
  'push headsman': [
    'thrown against a wall he loses his blow',
    (s) => attack(s, 'headsman', 13, 5, 13, 7).hero(13, 6.6).tool('push', 13, 4).run(0.4).saw('tool', 'thud').expect((x) => x.q.broken > 0), // prettier-ignore
  ],
  'push ram': [
    'his charge is turned aside',
    (s) => hits(attack(s, 'ram', 13, 5, 13, 14).until((x) => x.q.st === 'fire' && x.q.y > 11).tool('push', 13, 5), 1), // prettier-ignore
  ],
  'push lodestar': 'in his ring he stands like a tree; outside of it he flies like the others',
  'push shade': 'there is nothing to push under the floor; above it, it flies like the others',
  'ping headsman': ['he turns to the bell and cuts there', (s) => hits(attack(s, 'headsman').until((x) => x.q.p > 0.6).tool('ping', 3, 9).until((x) => x.q.st === 'commit'), 1.2)], // prettier-ignore
  'ping ram': ['he charges the bell', (s) => hits(attack(s, 'ram').until((x) => x.q.p > 0.6).tool('ping', 3, 9).until((x) => x.q.st === 'commit'), 1.2)], // prettier-ignore
  'ping lodestar': 'he looks away, but his ring has no direction',
  'ping shade': [
    'it comes up at the bell',
    (s) => attack(s, 'shade').until((x) => x.q.p > 0.5).tool('ping', 3, 12).until((x) => x.q.st === 'commit').expect((x) => x.q.tx < 11), // prettier-ignore
  ],
  'stasis headsman': [
    'his blow hangs over the floor and goes on later',
    (s) => attack(s, 'headsman').until((x) => x.q.st === 'fire' && x.q.front > 0.7).tool('stasis', 13, 5).run(1).expect((x) => x.q.st === 'fire' && x.q.still > 0), // prettier-ignore
  ],
  'stasis ram': [
    'he hangs in the middle of his charge',
    (s) => attack(s, 'ram').until((x) => x.q.st === 'fire' && x.q.v > 5).tool('stasis', 13, 7).walk(1, 0).run(1.5).expect((x) => x.q.st === 'fire' && x.q.still > 0).run(2).didNotSee('hurt'), // prettier-ignore
  ],
  'stasis lodestar': [
    'his ring lets go',
    (s) => {
      attack(s, 'lodestar', 13, 5, 13, 10)
        .until((x) => x.q.st === 'fire')
        .tool('stasis', 13, 5)
        .tick();
      const { y } = s.g.p;
      s.run(1).expect((x) => Math.abs(x.g.p.y - y) < 0.05);
    },
  ],
  'stasis shade': [
    'it is held under the floor',
    (s) => attack(s, 'shade').tool('stasis').walk(1, 0).run(1.5).expect((x) => x.q.still > 0 && x.q.st === 'lock'), // prettier-ignore
  ],
};

export const TOOL_ORDER = ['swap', 'barrier', 'anchor', 'decoy', 'tether', 'push', 'ping', 'stasis'];
export const GUARD_ORDER = ['headsman', 'ram', 'lodestar', 'shade'];
export const cell = (table, a, b) => table[`${a} ${b}`] ?? table[`${b} ${a}`];
export const says = (c) => (Array.isArray(c) ? c[0] : `*nothing:* ${c}`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const line = (cells) => `| ${cells.join(' | ')} |`;
  console.log(line(['', ...GUARD_ORDER]) + `\n|---|---|---|---|---|`);
  for (const t of TOOL_ORDER) console.log(line([`**${t}**`, ...GUARD_ORDER.map((q) => says(cell(GUARDS_TABLE, t, q)))]));
  console.log(`\n| pair | what happens |\n|---|---|`);
  TOOL_ORDER.forEach((a, i) => TOOL_ORDER.slice(i + 1).forEach((b) => console.log(line([`${a} + ${b}`, says(cell(PAIRS, a, b))]))));
}
