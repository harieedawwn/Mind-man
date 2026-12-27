// Anchor: plant a spike, press again to be back at it. If its time runs out the tool returns sooner.
import { TUNE } from '../content/tuning.js';
import { emit } from '../core/events.js';
import { placeSafe } from '../core/move.js';
const tune = { cd: 7, life: 6 };

export default {
  id: 'anchor',
  name: 'Anchor',
  key: 'KeyR',
  icon: '<path d="M2 3h4l11 5L6 13v17H2z"/><path class="t" d="M31 13c0 9-6 14-13 14v4l-9-7 9-7v4c4 0 7-3 7-8z"/><path d="M25 1l4 2 3 5-1 6H19l1-7z"/><path class="d" d="M21.500 7H24v4.500h-2.500zM26 7h2.500v4.500H26z"/>',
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
