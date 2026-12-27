// The Lodestar never touches the floor: he hangs, sinks to gather, rises to pull. His ring spins with his power.
import { easeOut } from '../ease.js';
import { guardPose } from '../guard.js';
const SPIN = { fire: 5.5, lock: 2.5, commit: 2.5 };

function act(a, { st, p }, out) {
  out.y = 0.1 + Math.sin(a.loop * 1.7) * 0.07;
  if (st === 'lock') {
    out.y -= easeOut(p) * 0.12;
    out.lean = -0.12 * p;
  }
  if (st === 'commit' || st === 'fire') {
    const power = st === 'fire' ? Math.min(1, (1 - p) * 5) : p;
    a.want('two-hand-blast', 0.2, power * 1.6, 9);
    out.y += power * 0.28;
  }
}
function after(a, { st }, dt) {
  const ring = a.decor;
  ring.userData.speed += ((SPIN[st] || 0.4) - ring.userData.speed) * (1 - Math.exp(-dt * 2.5));
  ring.rotation.z += ring.userData.speed * dt;
}
export const pose = guardPose({ idle: 'levitate-idle', act, after });
