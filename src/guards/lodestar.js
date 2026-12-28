// The Lodestar: pulls everyone toward him, and bends a charge that passes by.
import { PI, angDiff, atan2, dist } from '../core/math.js';
import { isHidden } from '../core/combat.js';
import { moveBody } from '../core/move.js';
import { shareOf } from '../core/perks.js';
import { brain, toHero, turn } from './brain.js';
const tune = { idle: 2.4, lock: 0.9, commit: 0.35, fire: 2.6, rest: 1.6, radius: 6.2, pull: 3.1, ramp: 0.7, fade: 0.5, bend: 1.6 };

export default brain({
  id: 'lodestar',
  name: 'The Lodestar',
  r: 0.6,
  falls: PI, // on his back, seen from where he faces
  keep: 5,
  pace: 1.2,
  tune,
  // Timid and clever: always a friend between him and trouble. Hit once, he runs and lets the ring cover him.
  temper: {
    pace: { calm: 0.8, curious: 0.9, hunting: 1.7, furious: 1.7, shaken: 2.7 },
    round: [[0, 0], [1.5, 1.5], [0, 0], [-1.5, 1.5]], // prettier-ignore
    dwell: 2.2,
    glance: 1.7,
    sway: [0.3, 2.2],
    patience: 6,
    wait: 0.3,
    tricked: 'shaken',
    friend: 'shaken',
    hurt: 'shaken',
    roles: { shield: 3, back: 1.5, press: -1.5, cut: 0.4 },
    lock: { shaken: 0.7 },
  },
  tricked(g, q) {
    q.mind.ready = 0;
  },
  dare(g, q, d) {
    const m = q.mind;
    if (m.mood === 'shaken') return m.again && d < tune.radius + 3 ? 'cover me, I am leaving' : '';
    if (m.unseen > 0.6 || d > tune.radius - 0.4) return '';
    return m.role === 'shield' ? 'hold him there for the others' : 'keep him off';
  },
  track(g, q, dt) {
    turn(q, toHero(g, q), q.p < 0.8 ? 6 : 2.5, dt);
  },
  begin: () => ({ r: tune.radius }),
  fire(g, q, dt) {
    const power = Math.min(1, (q.p * tune.fire) / tune.ramp, ((1 - q.p) * tune.fire) / tune.fade);
    for (const o of [g.p, ...g.guards]) {
      const hero = o === g.p;
      if (o === q || (!hero && (o.felled || o.still > 0 || o.room !== q.room || isHidden(o)))) continue;
      const dx = q.x - o.x;
      const dy = q.y - o.y;
      const d = dist(dx, dy);
      if (hero && d < tune.radius) q.hit = true; // he had him, so the ring was not thrown for nothing
      if (d > tune.radius || d < 1.5) continue;
      const f = tune.pull * power * (1 - (d / tune.radius) * 0.35) * (hero ? shareOf(g, 'heel') : 0.6) * dt;
      moveBody(g, o, (dx / d) * f, (dy / d) * f);
      if (o.type === 'ram' && o.st === 'fire') o.ang += angDiff(atan2(dy, dx), o.ang) * dt * tune.bend * power;
    }
  },
  warn: (q) => ({ k: 'field', x: q.x, y: q.y, r: tune.radius }),
});
