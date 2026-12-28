// Decoy: his shape runs on. Guards who see it believe it; a blow that finds it finds smoke, and he feels a fool.
import art from './art/decoy.js';
import { cos, sin } from '../core/math.js';
import { changed } from '../core/loadout.js';
import { addDecoy, tickDecoys } from '../core/lures.js';
import { placeSafe } from '../core/move.js';
import { emit } from '../core/events.js';
import { jumped, lasting } from '../core/worn.js';
import { gesture, lineTo, point } from './targets.js';
const tune = { cd: 9, life: 3.2, twin: 0.6 };
const mine = (g) => changed(g, 'decoy', 'trade') && g.decoys.find((d) => d.own);

export default {
  id: 'decoy',
  name: 'Decoy',
  line: 'Your shape runs on and guards go for it',
  icon: art,
  changes: [
    { id: 'trade', name: 'Second Self', line: 'Press again to be where it is' },
    { id: 'twins', name: 'Twins', line: 'Two run, one to each side' },
    { id: 'burst', name: 'Firecracker', line: 'Throws everyone back when it is struck' },
  ],
  cd: tune.cd,
  held: true,
  ready: (g) => !!mine(g),
  active: (g) => !!mine(g),
  reset(g) {
    g.decoys = [];
  },
  use(g, ang) {
    const { p } = g;
    const self = mine(g);
    if (self) {
      const { x, y } = p;
      placeSafe(g, p, self.x, self.y);
      placeSafe(g, self, x, y);
      self.own = false;
      jumped(g);
      return emit(g, 'swap', x, y, { x2: p.x, y2: p.y });
    }
    const a = ang ?? p.ang;
    const more = { own: changed(g, 'decoy', 'trade'), burst: changed(g, 'decoy', 'burst') };
    const sides = changed(g, 'decoy', 'twins') ? [-tune.twin, tune.twin] : [0];
    for (const by of sides) addDecoy(g, p.x + cos(a + by) * 0.3, p.y + sin(a + by) * 0.3, a + by, tune.life * lasting(g), more);
    gesture(g);
    g.cd.decoy = tune.cd;
  },
  tick: tickDecoys,
  aim: (g, ang) => [lineTo(g, point(g, ang ?? g.p.ang, 6))],
};
