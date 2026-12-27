// The Shade: sinks out of sight, bursts from the floor, hangs a moment too long.
import { easeIn, easeOut, lerp } from '../ease.js';
import { guardPose } from '../guard.js';
const LEAP = 'jump-attack';

function act(a, { st, p }, out) {
  if (st === 'lock') {
    a.want('crouch-idle', a.loopT('crouch-idle'), 1, 8);
    out.y = -easeIn(p) * 3.4;
  }
  if (st === 'commit') out.y = -4;
  if (st === 'fire') {
    a.only(LEAP, lerp(1.02, 1.3, easeOut(p)), 80);
    out.y = p < 0.35 ? lerp(-1.6, 0, easeOut(p / 0.35)) : 0;
  }
  if (st === 'rest' && p < 0.95) a.only(LEAP, p < 0.4 ? 1.3 : lerp(1.3, 2.4, (p - 0.4) / 0.55), 20);
}
const after = (a, q, dt) => a.cape(dt, q.st === 'fire' ? 5 : Math.abs(q.v));
export const pose = guardPose({ idle: 'crouch-idle', walk: 'walk-cautious', stride: 2.6, act, after });

/** Dust circling the spot where he will come out. */
export function aura(q, clock, puff) {
  if ((q.st !== 'lock' && q.st !== 'commit') || q.p <= 0.3) return;
  const k = (clock * 1.3) % 1;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + clock;
    puff(q.tx + Math.cos(a) * 0.9, 0.15 + k * 0.4, q.ty + Math.sin(a) * 0.9, 0.4 + k * 0.5, (1 - k) * 0.5);
  }
}
