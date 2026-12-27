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
  icon: '<path d="M4 20V9l3-3v14M10 20V6l4-3v17M17 20V8l3 3v9M2 20h20"/>',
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
