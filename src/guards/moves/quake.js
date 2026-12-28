// Quake: he jumps and comes down with all his weight. First the circle under him, a moment later a wave further out; between them it is safe.
// The pattern for every move: a guard of his own (`<job>.<family>`), temper and habits of his job, another blow (docs/spec/moves.md).
import { emit } from '../../core/events.js';
import { dist } from '../../core/math.js';
import { strike } from '../../core/combat.js';
import { noise, sight } from '../../core/senses.js';
import { brain, toHero, turn } from '../brain.js';
import ram from '../ram.js';
const tune = { ...ram.tune, lock: 1.05, commit: 0.55, fire: 0.95, rest: 1.7, near: 2.2, inner: 3.5, far: 5.6, land: 0.42, wave: 0.8 };
const CAUSE = 'Flattened by the Altar';

export default brain({
  ...ram,
  id: 'ram.plinths',
  name: 'The Altar',
  move: 'quake',
  steers: false,
  keep: 3.4,
  tune,
  temper: { ...ram.temper, bluff: false, sway: [0.2, 1.4] },
  dare(g, q, d) {
    const m = q.mind;
    if (m.unseen > 1) return '';
    if (d < tune.near + 0.6) return 'he is under my feet';
    return d < tune.far && m.waited > 0.5 ? 'near enough to feel it' : '';
  },
  aimAt(_, q) {
    q.blind = false;
  },
  track(g, q, dt) {
    turn(q, toHero(g, q), 4, dt);
  },
  begin(_, q) {
    q.front = 0; // 1: landed, 2: the wave has passed
    return {};
  },
  fire(g, q) {
    const within = (from, to) => (o, r) => {
      const d = dist(o.x - q.x, o.y - q.y);
      if (from && !sight(g, q.x, q.y, o.x, o.y)) return 9; // stone stops the wave
      return Math.max(d - to, from - d) - r;
    };
    if (q.front < 1 && q.p >= tune.land) {
      q.front = 1;
      noise(g, 'crash', q.x, q.y, q.id);
      emit(g, 'land', q.x, q.y, { type: q.type, id: q.id, r: tune.near });
      strike(g, q, { gapTo: within(0, tune.near), cause: CAUSE, ang: q.ang });
    }
    if (q.front < 2 && q.p >= tune.wave) {
      q.front = 2;
      emit(g, 'wave', q.x, q.y, { type: q.type, id: q.id, r: tune.far, inner: tune.inner });
      strike(g, q, { gapTo: within(tune.inner, tune.far), cause: CAUSE, ang: q.ang });
    }
  },
  warn(q, ph) {
    const near = { k: 'circle', x: q.x, y: q.y, r: tune.near };
    const far = { k: 'band', x: q.x, y: q.y, r: tune.far, inner: tune.inner };
    if (ph < 2) return { k: 'many', x: q.x, y: q.y, parts: [near, far] };
    return q.front < 2 ? { k: 'many', x: q.x, y: q.y, parts: q.front < 1 ? [near, far] : [far] } : null;
  },
});
