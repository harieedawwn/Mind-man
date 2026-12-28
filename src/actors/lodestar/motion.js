// The Lodestar: timid and clever. He never touches the floor: height, hands and the ring say what he feels.
// Calm he prays; hunting he keeps you off with an open palm; frightened he rolls up like a hedgehog. The ring spins with his power.
import { easeOut } from '../ease.js';
import { guardPose } from '../guard.js';
const SPIN = { fire: 5.5, lock: 2.5, commit: 2.5 };
const MOOD_SPIN = { calm: 0.35, curious: 0.12, hunting: 1.4, furious: 6, shaken: -0.8 };
const HANG = 0.1;

const REST = { hz: 3, lean: 0, nod: 0, rise: 0.06, breath: [0.1, 0], r: [-0.3, 1.0, 0.05], l: [0.3, 1.0, 0.05] }; // prettier-ignore
const poses = {
  // a plinth among plinths: upright, his legs drawn in under the stone, so it stands on the floor; then it trembles and gets up
  rest: REST,
  stir: { ...REST, shake: 1, rise: REST.rise + 0.06 },
  // open hands low at his sides, face up, at peace
  calm: {
    hz: 1.2, lean: -0.08, nod: -0.12, flare: 0.3, breath: [0.2, 1.4], r: [-0.5, 1.12, 0.2], l: [0.5, 1.12, 0.2],
    go: { lean: 0.08 },
  }, // prettier-ignore
  // drifts forward head first, a hand over the mask, the other held back at his heart; peeks left and right
  curious: {
    hz: 1.9, rise: 0.12, lean: 0.62, nod: -0.4, breath: [0.3, 1], flare: 0.7, r: [-0.09, 1.84, 0.27], l: [0.3, 0.98, -0.2],
    loop: [[1.1, { twist: 0.35, tip: 0.5, roll: 0.12 }], [2.2, { twist: -0.35, tip: -0.4, roll: -0.12 }]],
  }, // prettier-ignore
  // both palms at you, arms straight, the robe streaming behind: he pushes you where he wants you
  hunting: {
    hz: 2.6, rise: 0.04, lean: 0.42, nod: -0.36, tuck: -0.35, breath: [0.5, 1], flare: 0.2, r: [-0.26, 1.66, 0.54], l: [0.26, 1.66, 0.54],
  }, // prettier-ignore
  // up and wide, a small man with a big sky
  furious: {
    hz: 3, rise: 0.4, lean: -0.3, nod: 0.36, flare: 0.8, shake: 1, breath: [1.6, 2.4], r: [-0.56, 1.8, 0.06], l: [0.56, 1.8, 0.06],
    loop: [[0.7, {}], [0.95, { hz: 8, rise: 0.3, lean: 0.2, r: [-0.66, 1.4, 0.16], l: [0.66, 1.4, 0.16] }], [1.3, {}]],
  }, // prettier-ignore
  // rolls up in the air, knees to his chest, arms crossed over the hood; the ring rattles
  shaken: {
    hz: 5, rise: -0.06, y: -0.3, lean: 0.3, nod: 0.5, shrug: 1, tuck: 1.5, shake: 1, breath: [2, 1.4], sway: [1.3, 0.06], flare: 0.2,
    r: [0.12, 1.8, 0.1], l: [-0.12, 1.74, 0.16],
    loop: [[0.5, {}], [0.75, { hz: 9, rise: -0.16, lean: 0.55, roll: 0.2 }], [1.4, { roll: -0.1 }]],
  }, // prettier-ignore
  trudge: { hz: 1.4, rise: -0.04, lean: 0.3, nod: 0.5, breath: [0.25, 2], r: [-0.22, 0.92, 0.06], l: [0.22, 0.92, 0.06] },
};
const beats = {
  // jumps half a metre into the air
  double: [
    [0.12, { hz: 8, tuck: 0.2 }],
    [0.5, { hz: 7, rise: 0.4, lean: -0.35, tuck: 0.7, shrug: 1, flare: 1, r: [-0.4, 1.5, 0.3], l: [0.4, 1.5, 0.3] }],
  ],
  // waves the others on, from behind
  point: [
    [0.2, { hz: 9, lean: -0.2, twist: -0.4, r: [-0.4, 1.7, -0.1] }],
    [0.6, { hz: 9, rise: 0.15, lean: 0.25, twist: 0.4, r: [-0.16, 1.46, 0.56], l: [0.36, 1.2, -0.2] }],
  ],
};
/** The ring lets go of him: he hangs like washing, toes on the floor. */
const dazed = [
  [0.06, { hz: 12, rise: 0.3, lean: -0.6, nod: -0.6, tuck: 0.5, r: [-0.5, 1.5, 0.4], l: [0.5, 1.5, 0.4] }],
  [
    0.78,
    { hz: 2.6, rise: -0.06, y: -0.05, lean: 0.85, nod: 0.6, roll: 0.35, tip: 0.3, tuck: 0.45, r: [-0.4, 0.92, 0.2], l: [0.42, 0.92, 0.16] },
  ],
  [1.1, { hz: 2.2, rise: 0.05, lean: 0.2, nod: 0.3, r: [-0.1, 1.2, 0.27], l: [0.1, 1.2, 0.27] }],
];
/** Whatever held him up is gone. */
const fall = [
  [0.3, { hz: 8, rise: 0.5, lean: -0.5, nod: -0.5, tuck: 0.4, r: [-0.56, 1.8, 0], l: [0.56, 1.8, 0] }],
  [99, { rise: 0.16, hz: 1.7, lean: -0.1, nod: 0.3, tip: 0.5, tilt: -1.45, tuck: 0.35, r: [-0.6, 1.5, 0], l: [0.56, 1.1, 0.05] }],
];

function act(a, { st, p }, out) {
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
function after(a, { st, mood, stance, wounds }, dt, m) {
  const up = m.down < 0 ? 1 : Math.max(0, 1 - m.down * 2);
  a.g.position.y += (stance === 'rest' ? 0 : HANG + Math.sin(a.loop * 1.7) * 0.07) * up;
  const ring = a.decor?.userData.spins;
  if (!ring) return;
  const { userData: d } = ring;
  const power = m.down >= 0 || st === 'broken' ? 0 : SPIN[st] || (MOOD_SPIN[mood] ?? 0.4);
  d.speed += (power - d.speed) * (1 - Math.exp(-dt * 2.5));
  ring.rotation.z += d.speed * dt;
  // whole it lies level; hurt it limps, and when he shakes it rattles
  const limp = (wounds > 1 ? 0.3 : 0) + (st === 'broken' ? 0.3 : 0);
  d.tilt = (d.tilt || 0) + (limp - (d.tilt || 0)) * (1 - Math.exp(-dt * 4));
  ring.rotation.x = d.tilt + (mood === 'shaken' && up ? Math.sin(a.loop * 40) * 0.05 : 0);
}
export const pose = guardPose({
  idle: 'levitate-idle',
  clips: ['two-hand-blast'],
  act,
  after,
  head: 5,
  stride: 1.6,
  poses,
  beats,
  dazed,
  fall,
});
