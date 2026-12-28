// Swap: trade places with a guard, a chest or his own running shape. Without a direction it takes the nearest guard or chest.
import { dist } from '../core/math.js';
import { emit } from '../core/events.js';
import { burst } from '../core/forces.js';
import { changed } from '../core/loadout.js';
import { placeSafe } from '../core/move.js';
import { jumped } from '../core/worn.js';
import { gesture, lineTo, nearest, pick, point, ringAt, seenHere } from './targets.js';
const tune = { cd: 7, range: 13, window: 1, drag: 7, beside: 1.3, wave: 3, throw: 2.6 };

const target = (g, ang) => pick(g, [...seenHere(g), ...g.loot, ...(ang === null ? [] : g.decoys)], ang, tune.range);
function dragChest(g, from, not) {
  const c = nearest(g.loot.filter((o) => o !== not), from.x, from.y, tune.drag); // prettier-ignore
  if (!c) return;
  const at = point(g, g.p.ang, tune.beside);
  placeSafe(g, c, at.x, at.y);
}

export default {
  id: 'swap',
  name: 'Swap',
  line: 'Trade places with a guard or a chest',
  icon: '<g transform="translate(0 0) scale(1.15)"><path d="M6 0l4 2 3 5-1 6H0l1-7z"/><path class="d" d="M3 6h2.500v4.500H3zM7.500 6H10v4.500H7.500z"/></g><g transform="translate(17 16) scale(1.12)"><path class="t" d="M0 0h13v10.500L9.500 14h-6L0 10.500z"/><path class="d" d="M2 4.500h9v3H2z"/></g><path d="M19 2h9.500v5H32l-5.500 6L21 7h2.500H19z"/><path class="t" d="M13 30H3.500v-5H0l5.500-6L11 25H8.500H13z"/>',
  changes: [
    { id: 'twice', name: 'Twice', line: 'Works a second time within a second' },
    { id: 'drag', name: 'Long Arm', line: 'The nearest chest comes along' },
    { id: 'wave', name: 'Thunderclap', line: 'Whoever is where you were is thrown back' },
  ],
  cd: tune.cd,
  held: true,
  ready: (g) => g.swapAgain > 0,
  active: (g) => g.swapAgain > 0,
  reset(g) {
    g.swapAgain = 0;
  },
  use(g, ang) {
    const { p } = g;
    const o = target(g, ang);
    if (!o) return false;
    const { x, y } = p;
    const { x: x2, y: y2 } = o;
    placeSafe(g, p, x2, y2);
    placeSafe(g, o, x, y);
    p.vx = 0;
    p.vy = 0;
    jumped(g);
    gesture(g);
    g.stop = 0.05;
    g.swapAgain = changed(g, 'swap', 'twice') && !(g.swapAgain > 0) ? tune.window : 0;
    g.cd.swap = tune.cd;
    emit(g, 'swap', x, y, { x2, y2 });
    if (changed(g, 'swap', 'drag') && dist(x - x2, y - y2) > tune.beside) dragChest(g, { x, y }, o);
    if (changed(g, 'swap', 'wave')) burst(g, x, y, tune.wave, tune.throw);
  },
  tick(g, dt) {
    g.swapAgain = Math.max(0, g.swapAgain - dt);
  },
  aim(g, ang) {
    const o = target(g, ang);
    if (o) return [lineTo(g, o), ringAt(o)];
    return ang === null ? [] : [lineTo(g, point(g, ang, 5))];
  },
};
