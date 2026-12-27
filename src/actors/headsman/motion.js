// The Headsman's blow, scrubbed by hand: slow gather, held breath, snap, heavy recovery.
import { easeIn, easeOut, lerp } from '../ease.js';
import { guardPose } from '../guard.js';
const SLAM = 'two-handed-overhead-slam';

function act(a, { st, p }) {
  if (st === 'lock') a.only(SLAM, lerp(0.02, 0.47, easeOut(p)), 6);
  if (st === 'commit') a.only(SLAM, 0.47 + 0.05 * p, 12);
  if (st === 'fire') a.only(SLAM, p < 0.24 ? lerp(0.52, 0.86, easeIn(p / 0.24)) : lerp(0.86, 1.02, easeOut((p - 0.24) / 0.76)), 60);
  if (st === 'rest' && p < 0.92) a.only(SLAM, p < 0.4 ? 1.02 + p * 0.1 : lerp(1.06, 1.78, (p - 0.4) / 0.52), 20);
}
export const pose = guardPose({ idle: 'idle-sword', walk: 'walk-formal', stride: 1.75, act });
