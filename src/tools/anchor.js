// Anchor: plant a spike, press again to be back at it. If its time runs out the tool returns sooner.
import { TUNE } from '../content/tuning.js';
import { emit } from '../core/events.js';
import { placeSafe } from '../core/move.js';
const tune = { cd: 7, life: 6 };

export default {
  id: 'anchor',
  name: 'Anchor',
  key: 'KeyR',
  icon: '<path d="M12 3v18M7 7h10M12 21l-4-5M12 21l4-5"/>',
  cd: tune.cd,
  held: false,
  ready: (g) => !!g.anchor,
  active: (g) => !!g.anchor,
  reset(g) {
    g.anchor = null;
  },
  use(g) {
    const p = g.p;
    if (!g.anchor) {
      g.anchor = { x: p.x, y: p.y, life: tune.life, full: tune.life };
      p.act = 'plant';
      p.actT = 0;
      emit(g, 'plant', p.x, p.y);
      return;
    }
    const { x, y } = p;
    placeSafe(g, p, g.anchor.x, g.anchor.y);
    g.anchor = null;
    g.cd.anchor = tune.cd;
    p.inv = Math.max(p.inv, TUNE.safeAfterJump);
    p.vx = 0;
    p.vy = 0;
    emit(g, 'recall', x, y, { x2: p.x, y2: p.y });
  },
  tick(g, dt) {
    if (!g.anchor || (g.anchor.life -= dt) > 0) return;
    g.anchor = null;
    g.cd.anchor = tune.cd * 0.5;
  },
};
