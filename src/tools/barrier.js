// Barrier: a short stone wall in front of the hero. Stops strikes, charges and bodies until it sinks.
import { cos, sin } from '../core/math.js';
import { emit } from '../core/events.js';
const tune = { cd: 7, life: 5, ahead: 1.4, half: 1.5 };

function wall(g, ang) {
  const a = ang ?? g.p.ang;
  const x = g.p.x + cos(a) * tune.ahead;
  const y = g.p.y + sin(a) * tune.ahead;
  const nx = -sin(a) * tune.half;
  const ny = cos(a) * tune.half;
  return { x1: x + nx, y1: y + ny, x2: x - nx, y2: y - ny, ang: a, x, y };
}

export default {
  id: 'barrier',
  name: 'Barrier',
  key: 'KeyE',
  icon: '<path d="M1 2h13v28H1z"/><path class="d" d="M1 10h13v2.500H1zM1 19.500h13V22H1zM6 2h2.500v8H6zM6 22h2.500v8H6zM9 12h2.500v8H9z"/><path class="t" d="M31 1v6l-8 8 3 6 4-2-2 12-11-5 4-2-5-9L27 1z"/>',
  cd: tune.cd,
  held: true,
  use(g, ang) {
    const { x1, y1, x2, y2, ang: a, x, y } = wall(g, ang);
    g.bars.push({ x1, y1, x2, y2, life: tune.life, full: tune.life });
    g.p.ang = a;
    g.p.act = 'cast';
    g.p.actT = 0;
    g.cd.barrier = tune.cd;
    emit(g, 'barrier', x, y, { ang: a });
  },
  aim(g, ang) {
    const { x1, y1, x2, y2 } = wall(g, ang);
    return [{ k: 'line', x: x1, y: y1, x2, y2 }];
  },
};
