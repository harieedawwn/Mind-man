// The Lodestar: pulls everyone toward him, and bends a charge that passes by.
import { angDiff, atan2, dist } from '../core/math.js';
import { isHidden } from '../core/combat.js';
import { moveBody } from '../core/move.js';
import { brain, toHero, turn } from './brain.js';
const tune = { idle: 2.4, lock: 0.9, commit: 0.35, fire: 2.6, rest: 1.6, radius: 6.2, pull: 3.1, ramp: 0.7, fade: 0.5, bend: 1.6 };

export default brain({
  id: 'lodestar',
  name: 'The Lodestar',
  r: 0.6,
  keep: 5,
  pace: 1.2,
  tune,
  track(g, q, dt) {
    turn(q, toHero(g, q), q.p < 0.8 ? 6 : 2.5, dt);
  },
  begin: () => ({ r: tune.radius }),
  fire(g, q, dt) {
    const power = Math.min(1, (q.p * tune.fire) / tune.ramp, ((1 - q.p) * tune.fire) / tune.fade);
    for (const o of [g.p, ...g.guards]) {
      const hero = o === g.p;
      if (o === q || (!hero && (o.room !== q.room || isHidden(o)))) continue;
      const dx = q.x - o.x;
      const dy = q.y - o.y;
      const d = dist(dx, dy);
      if (d > tune.radius || d < 1.5) continue;
      const f = tune.pull * power * (1 - (d / tune.radius) * 0.35) * (hero ? 1 : 0.6) * dt;
      moveBody(g, o, (dx / d) * f, (dy / d) * f);
      if (o.type === 'ram' && o.st === 'fire') o.ang += angDiff(atan2(dy, dx), o.ang) * dt * tune.bend * power;
    }
  },
  warn: (q) => ({ k: 'field', x: q.x, y: q.y, r: tune.radius }),
});
