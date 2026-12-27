// The Ram: a charge that ends in the first solid thing. Slow to start, then unstoppable.
import { cos, dist, pow16, sin } from '../core/math.js';
import { emit } from '../core/events.js';
import { TUNE } from '../content/tuning.js';
import { breakGuard, breakSeal, graze, hurt, isHidden, reach } from '../core/combat.js';
import { moveBody } from '../core/move.js';
import { brain, toHero, turn } from './brain.js';
const tune = { idle: 1.7, lock: 1.15, commit: 0.55, fire: 4, rest: 1.3, width: 1.5, speed: 13.5, ramp: 0.42, crash: 2.3, stride: 1.6 };

function crash(g, q) {
  q.st = 'rest';
  q.time = 0.5;
  q.crash = tune.crash;
  q.hurt = 0;
  q.v = 0;
  emit(g, 'crash', q.x + cos(q.ang) * q.r, q.y + sin(q.ang) * q.r, { ang: q.ang });
}
function touchHero(g, q) {
  if (q.hit) return;
  const d = dist(g.p.x - q.x, g.p.y - q.y);
  if (d >= q.r + TUNE.radius + 0.6) return;
  if (d < q.r + TUNE.radius * 0.7) hurt(g, 'Run over by the Ram', q.ang);
  else graze(g);
  q.hit = true;
}

export default brain({
  id: 'ram',
  name: 'The Ram',
  r: 0.75,
  keep: 7,
  pace: 1.4,
  spaced: true,
  steers: true,
  tune,
  track(g, q, dt) {
    turn(q, toHero(g, q), q.p < 0.8 ? 6 : 2.5, dt);
    q.reach = reach(g, q.x, q.y, q.ang, 30, tune.width);
  },
  begin(g, q) {
    q.v = 0;
  },
  fire(g, q, dt) {
    const t = q.p * tune.fire;
    q.v = tune.speed * Math.min(1, pow16(Math.max(0, t / tune.ramp)) + 0.08);
    const before = q.walk;
    const hit = moveBody(g, q, cos(q.ang) * q.v * dt, sin(q.ang) * q.v * dt);
    q.walk += q.v * dt;
    if (Math.floor(before / tune.stride) !== Math.floor(q.walk / tune.stride)) emit(g, 'hoof', q.x, q.y, { ang: q.ang });
    touchHero(g, q);
    for (const o of g.guards) {
      if (o === q || o.room !== q.room || isHidden(o) || dist(o.x - q.x, o.y - q.y) >= o.r + q.r) continue;
      breakGuard(g, o, q.ang);
      return crash(g, q);
    }
    for (const s of g.seals) {
      if (s.hp <= 0 || dist(s.x - q.x, s.y - q.y) >= s.r + q.r + 0.12) continue;
      breakSeal(g, s, q.ang);
      return crash(g, q);
    }
    if (hit || q.time <= 0) crash(g, q);
  },
  warn: (q, ph) => (ph < 2 ? { k: 'lane', x: q.x, y: q.y, ang: q.ang, len: q.reach, w: tune.width } : null),
});
