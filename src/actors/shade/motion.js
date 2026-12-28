// The Shade: patient and cruel. He is still, or he is somewhere else; between the two there is a snap.
// His leap is recorded: sinks out of sight, bursts from the floor, hangs a moment too long.
import * as T from 'three';
import { easeIn, easeOut, lerp } from '../ease.js';
import { guardPose } from '../guard.js';
const LEAP = 'jump-attack';
const chest = new T.Quaternion();
const HANG = [0.05, -1, 0.12];

const REST = { hz: 3, lean: 0.02, nod: 0.25, rise: -0.62, breath: [0.1, 0], wide: -0.05, r: [-0.13, 0.98, 0.02], l: [0.13, 0.98, 0.02], blade: [0.12, 1, -0.05], bladeL: [-0.12, 1, -0.05] }; // prettier-ignore
const poses = {
  // a plinth among plinths: upright, his legs drawn in under the stone, so it stands on the floor; then it trembles and gets up
  rest: REST,
  stir: { ...REST, shake: 1, rise: REST.rise + 0.06 },
  // hangs like a coat on a nail: narrow, head bowed, blades straight down
  calm: {
    hz: 1.4, nod: 0.45, wide: -0.04, shrug: -0.4, sway: [0.16, 0.04], breath: [0.12, 0.6], flare: 0,
    r: [-0.22, 0.9, 0.04], l: [0.22, 0.9, 0.04], blade: HANG, bladeL: HANG,
  }, // prettier-ignore
  // the blades sleep behind his back; the neck cranes out and the head turns slowly over, like an owl
  curious: {
    hz: 2.4, y: -0.08, lean: 0.6, nod: -0.72, stagger: 0.12, breath: [0.1, 0.2], flare: 0,
    r: [-0.14, 0.98, -0.24], blade: [0.1, -0.7, -0.7], l: [0.14, 0.98, -0.24], bladeL: [-0.1, -0.7, -0.7],
    loop: [[1.2, { tip: 1.15, twist: 0.15 }], [2.6, { tip: -1.0, twist: -0.15 }]],
  }, // prettier-ignore
  // an insect: belly near the floor, elbows high, both hooks spread behind
  hunting: {
    hz: 4.5, y: -0.42, lean: 1.02, nod: -0.72, wide: 0.16, stagger: 0.2, flare: 1, breath: [0.4, 0.6],
    r: [-0.56, 1.36, -0.2], blade: [-0.62, 0.25, -0.74], l: [0.56, 1.36, -0.2], bladeL: [0.62, 0.25, -0.74],
    go: { y: -0.36, stagger: 0 },
  }, // prettier-ignore
  // bends over backwards and screams, then claws at the floor
  furious: {
    hz: 7, wide: 0.12, flare: 0.9, shake: 1, breath: [2.2, 2],
    loop: [
      [0.75, { y: -0.08, lean: -0.55, nod: -0.5, r: [-0.6, 1.62, -0.1], blade: [-0.7, 0.72, 0], l: [0.6, 1.62, -0.1], bladeL: [0.7, 0.72, 0] }],
      [1.15, { hz: 10, y: -0.26, lean: 0.62, nod: -0.4, r: [-0.36, 1.3, 0.48], blade: [-0.5, 0.3, 0.8], l: [0.36, 1.3, 0.48], bladeL: [0.5, 0.3, 0.8] }],
    ],
  }, // prettier-ignore
  // rolled up small, both arms over the hood, the blades forgotten along his back; twitches
  shaken: {
    hz: 7, y: -0.46, z: -0.06, lean: 0.62, nod: 0.3, shrug: 1, wide: -0.04, shake: 1, breath: [2, 1], flare: 0,
    r: [0.02, 1.76, 0.12], blade: [0.25, 0.1, -1], l: [-0.02, 1.7, 0.18], bladeL: [-0.25, 0.1, -1],
    loop: [[0.5, { twist: 0.2 }], [0.7, { hz: 12, twist: -0.3, y: -0.38 }], [1.4, { twist: -0.1 }]],
  }, // prettier-ignore
  // lying in wait: he folds down and does not even breathe
  still: {
    hz: 3, y: -0.4, lean: 0.55, nod: -0.3, wide: 0.02, breath: [0.1, 0], r: [-0.2, 1.0, 0.3], blade: [0.5, -0.5, 0.7], l: [0.2, 1.0, 0.3], bladeL: [-0.5, -0.5, 0.7],
  }, // prettier-ignore
  trudge: {
    hz: 2,
    lean: 0.4,
    nod: 0.5,
    y: -0.08,
    r: [-0.24, 0.86, 0.08],
    l: [0.24, 0.86, 0.08],
    blade: [0, -0.5, -0.86],
    bladeL: [0, -0.5, -0.86],
  },
};
const beats = {
  double: [
    [0.3, { hz: 14, tip: 0, nod: 0 }],
    [0.5, { hz: 14, tip: 0.9, nod: -0.2, y: -0.04, r: [-0.24, 1.0, 0.1], blade: [-0.3, 0.3, 0.9] }],
  ],
  // one long arm, the hook crooked like a finger
  point: [[0.6, { hz: 3.5, lean: 0.2, twist: 0.4, r: [-0.16, 1.5, 0.57], blade: [0.3, -0.3, 0.9], l: [0.24, 0.9, 0], bladeL: HANG }]],
  scream: [
    [0.22, { hz: 9, y: -0.34, lean: 0.8, nod: 0.5, r: [0.1, 1.2, 0.3], l: [-0.1, 1.2, 0.3] }],
    [0.9, { hz: 11, y: 0.02, lean: -0.7, nod: -0.7, wide: 0.14, flare: 1, r: [-0.62, 1.5, -0.12], blade: [-0.7, 0.7, 0], l: [0.62, 1.5, -0.12], bladeL: [0.7, 0.7, 0] }],
  ],
}; // prettier-ignore
const dazed = [
  [0.05, { hz: 13, lean: -0.6, nod: -0.5, twist: -0.5, r: [-0.6, 1.5, 0.2], l: [0.6, 1.4, 0], blade: [-0.7, 0.7, 0], bladeL: [0.7, 0.7, 0] }],
  [0.78, { hz: 3.5, y: -0.5, lean: 0.9, nod: 0.3, roll: 0.2, wide: 0.06, stagger: 0.14, r: [-0.3, 1.0, 0.44], blade: [-0.7, -0.1, 0.7], l: [-0.1, 1.24, 0.2], bladeL: [-0.6, 0.6, 0.3] }],
  [1.1, { hz: 4, y: -0.16, lean: 0.3, nod: 0.2, r: [-0.22, 0.95, 0.1], l: [0.22, 0.95, 0.1], blade: HANG, bladeL: HANG }],
]; // prettier-ignore
/** Nothing inside any more: he folds straight down, and the heap tips over. */
const fall = [
  [0.24, { hz: 12, lean: -0.7, nod: -0.7, r: [-0.62, 1.6, 0], l: [0.62, 1.6, 0], blade: [-0.7, 0.7, 0], bladeL: [0.7, 0.7, 0] }],
  [0.7, { hz: 3, y: -0.6, lean: 0.7, nod: 0.6, r: [-0.4, 0.9, 0.2], l: [0.4, 0.9, 0.2], blade: [-0.9, 0, 0.2], bladeL: [0.9, 0, 0.2] }],
  [99, { rise: 0.14, hz: 1.8, y: -0.5, lean: 0.9, nod: 0.5, side: -1.35, tilt: 0.2, r: [-0.5, 1.2, 0.3], l: [0.3, 1.4, 0.4], blade: [-0.9, 0.2, 0.2], bladeL: [0.2, 0.4, 0.8] }],
]; // prettier-ignore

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
const after = (a, q, dt, m) => {
  const at = a.rig.id.spine_03 * 4;
  const { Q } = m.figure;
  a.cape(dt, q.st === 'fire' ? 5 : Math.abs(q.v), chest.set(Q[at], Q[at + 1], Q[at + 2], Q[at + 3]));
};
export const pose = guardPose({
  idle: 'idle-subtle', walk: 'walk-cautious', clips: [LEAP, 'crouch-idle'], act, after, head: 8, stride: 1.8, feet: { splay: 0.15 }, poses, beats, dazed, fall,
}); // prettier-ignore

/** Dust circling the spot where he will come out. */
export function aura(q, clock, puff) {
  if ((q.st !== 'lock' && q.st !== 'commit') || q.p <= 0.3) return;
  const k = (clock * 1.3) % 1;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + clock;
    puff(q.tx + Math.cos(a) * 0.9, 0.15 + k * 0.4, q.ty + Math.sin(a) * 0.9, 0.4 + k * 0.5, (1 - k) * 0.5);
  }
}
