// Anchor: plant a spike, press again to be back at it. If its time runs out the tool returns sooner.
import art from './art/anchor.js';
import { emit } from '../core/events.js';
import { changed } from '../core/loadout.js';
import { addDecoy } from '../core/lures.js';
import { dist } from '../core/math.js';
import { placeSafe } from '../core/move.js';
import { jumped, lasting } from '../core/worn.js';
import { gesture, nearest, seenHere } from './targets.js';
const tune = { cd: 7, life: 6, pause: 1, ghost: 2.2, beside: 2.4 };

/** Brings a body along: it stands to the spike as it stood to him. */
function bring(g, o, from) {
  placeSafe(g, o, g.p.x + o.x - from.x, g.p.y + o.y - from.y);
}

export default {
  id: 'anchor',
  name: 'Anchor',
  line: 'Plant it, press again to be back there',
  icon: art,
  changes: [
    { id: 'stays', name: 'Deep Spike', line: 'It stays: jump back until its time is up' },
    { id: 'ghost', name: 'Left Behind', line: 'Your shape runs on from where you vanish' },
    { id: 'along', name: 'Company', line: 'Whoever or whatever is beside you comes too' },
  ],
  cd: tune.cd,
  held: false,
  ready: (g) => !!g.anchor && !(g.anchor.wait > 0),
  active: (g) => !!g.anchor,
  reset(g) {
    g.anchor = null;
  },
  use(g) {
    const { p } = g;
    if (!g.anchor) {
      const life = tune.life * lasting(g);
      g.anchor = { x: p.x, y: p.y, life, full: life, wait: 0 };
      gesture(g, null, 'plant');
      emit(g, 'plant', p.x, p.y);
      return;
    }
    if (g.anchor.wait > 0) return false;
    const { x, y } = p;
    placeSafe(g, p, g.anchor.x, g.anchor.y);
    if (changed(g, 'anchor', 'stays')) g.anchor.wait = tune.pause;
    else {
      g.anchor = null;
      g.cd.anchor = tune.cd;
    }
    p.vx = 0;
    p.vy = 0;
    jumped(g);
    emit(g, 'recall', x, y, { x2: p.x, y2: p.y });
    if (changed(g, 'anchor', 'ghost')) addDecoy(g, x, y, p.ang, tune.ghost);
    const o = changed(g, 'anchor', 'along') && nearest([...seenHere(g), ...g.loot], x, y, tune.beside);
    if (o && dist(p.x - x, p.y - y) > 0.5) bring(g, o, { x, y });
  },
  tick(g, dt) {
    if (!g.anchor) return;
    g.anchor.wait = Math.max(0, g.anchor.wait - dt);
    if ((g.anchor.life -= dt) > 0) return;
    g.anchor = null;
    g.cd.anchor = changed(g, 'anchor', 'stays') ? tune.cd : tune.cd * 0.5;
  },
};
