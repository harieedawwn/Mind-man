// The Ram: stamps while he aims, leans into the charge, folds when he hits stone.
import { easeOut, lerp } from '../ease.js';
import { guardPose } from '../guard.js';
const STRIDE = 3.9;

function act(a, { st, p, walk }, out) {
  if (st === 'lock') {
    a.begin();
    a.want('angry', a.loopT('angry', 0.8), 1 - p, 6);
    a.want('power-up', a.loopT('power-up', 0.4), p, 6);
    out.lean = p * 0.25;
  }
  if (st === 'commit') {
    a.only('power-up', 0.3, 10);
    out.lean = 0.25 + easeOut(p) * 0.25;
  }
  if (st === 'fire') {
    a.only('run-anime', a.strideT('run-anime', walk, STRIDE), 14);
    out.lean = 0.55;
  }
  if (st === 'crash') {
    if (p < 0.16) a.only('hit-knockback', lerp(0.02, 0.3, p / 0.16), 40);
    else if (p < 0.72) a.only('tired-kneeling', a.loopT('tired-kneeling', 0.5), 7);
  }
}
export const pose = guardPose({ idle: 'idle-subtle', walk: 'walk-large', stride: 1.55, act });

/** Dust kicked back while he scrapes the floor. */
export function aura(q, clock, puff) {
  if (q.st !== 'lock') return;
  const k = (clock * 1.6) % 1;
  if (k < 0.5) puff(q.x - Math.cos(q.ang) * (0.6 + k), 0.2 + k * 0.3, q.y - Math.sin(q.ang) * (0.6 + k), 0.5 + k, 0.7 - k);
}
