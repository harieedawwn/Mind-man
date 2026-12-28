// The Warden's acting. He has all the time in the world and a load on his back: heavy, level, eyes on the bag. He asks for it with an open
// hand, nods to a good trick with the hilt on his chest, and picks up what falls like something that was always his.
// Data only, for any model on these bones. His blows: a cut thrown along the floor, a sweep all round.
import { easeIn, easeOut, lerp } from '../ease.js';
import { guardPose } from '../guard.js';
const THROW = 'two-handed-overhead-slam';
const SWEEP = 'two-handed-horizontal-swing';
const LOW = [-0.35, -0.55, 0.75]; // the blade hangs before him, its point near the floor
const BEHIND = [-0.3, -0.45, -0.85]; // it trails: he is not here to use it

const poses = {
  // he has what he wanted: both arms round it, the head down over it
  calm: {
    hz: 1.4, y: -0.08, lean: 0.2, nod: 0.42, shrug: 0.4, wide: 0.06, flare: 0.5, breath: [0.16, 1.4],
    r: [-0.16, 1.12, 0.36], l: [0.16, 1.16, 0.38], blade: [0.7, 0.5, 0.3],
    go: { lean: 0.24, wide: 0.02 },
  }, // prettier-ignore
  curious: {
    hz: 2, y: -0.06, lean: 0.34, nod: -0.16, stagger: 0.16, breath: [0.2, 0.7],
    r: [-0.34, 0.92, 0.12], blade: LOW, l: [0.24, 1.5, 0.36],
    loop: [[1.2, { tip: 0.3, twist: 0.3 }], [2.4, { tip: -0.3, twist: -0.3 }]],
  }, // prettier-ignore
  // square and open: the blade low behind him, the free hand half out toward the bag
  hunting: {
    hz: 2, y: -0.1, lean: 0.16, nod: 0.12, wide: 0.13, stagger: -0.12, flare: 0.4, breath: [0.24, 1.1],
    r: [-0.44, 0.94, 0.02], blade: [-0.5, -0.3, 0.8], l: [0.3, 1.2, 0.4],
    go: { lean: 0.24, stagger: 0, r: [-0.42, 0.9, -0.04], blade: [-0.4, -0.35, -0.8], l: [0.32, 1.02, 0.2] },
  }, // prettier-ignore
  // stops holding back: the blade high in both hands, the whole load leaning forward with him
  furious: {
    hz: 3.4, y: -0.14, lean: 0.36, nod: -0.06, shrug: 0.5, wide: 0.2, stagger: 0.2, flare: 0.8, shake: 0.2, breath: [0.7, 2.2],
    r: [-0.3, 1.62, 0.18], l: [-0.1, 1.7, 0.22], blade: [0.35, 0.75, -0.5],
    loop: [[0.8, { twist: -0.25 }], [1.5, { twist: 0.2, y: -0.2 }]],
  }, // prettier-ignore
  shaken: {
    hz: 4, y: -0.3, lean: 0.4, nod: 0.3, shrug: 0.9, wide: 0.02, shake: 0.6, breath: [1.4, 1.6],
    r: [-0.12, 1.2, 0.4], l: [0.12, 1.24, 0.4], blade: [0.5, 0.8, 0.1],
  }, // prettier-ignore
  trudge: {
    hz: 1.4,
    y: -0.06,
    lean: 0.34,
    nod: 0.4,
    breath: [0.2, 1.6],
    r: [-0.3, 0.86, 0.02],
    blade: [-0.1, -0.5, -0.85],
    l: [0.26, 0.84, 0.06],
  },
};
const beats = {
  // give it back: the arm goes out slowly, the palm opens, he waits
  want: [
    [0.22, { hz: 4, y: -0.02, lean: -0.08, twist: -0.3, l: [0.34, 1.1, 0.05], r: [-0.42, 0.9, -0.05], blade: BEHIND }],
    [9, { hz: 5, y: -0.05, lean: 0.3, twist: 0.4, nod: 0.05, tip: 0.14, stagger: 0.2, l: [0.34, 1.45, 0.8], r: [-0.44, 0.88, -0.15], blade: BEHIND }],
  ], // prettier-ignore
  // well done: hilt to the chest, blade upright before his face, the head goes down and comes up
  salute: [
    [0.25, { hz: 7, y: 0.02, lean: -0.1, wide: -0.04, r: [-0.04, 1.36, 0.32], l: [0.22, 0.9, -0.05], blade: [0, 1, 0.05] }],
    [0.7, { hz: 5, y: -0.06, lean: 0.34, nod: 0.5, wide: -0.04, r: [-0.04, 1.3, 0.34], l: [0.26, 0.92, -0.1], blade: [0, 1, 0.1] }],
    [1.1, { hz: 9, y: -0.1, lean: 0.1, nod: -0.1, wide: 0.16, r: [-0.62, 1.2, 0.1], l: [0.4, 1.2, 0.2], blade: [-0.8, -0.3, 0.4] }],
  ],
  // down to the chest, and up with it against him
  claim: [
    [0.4, { hz: 5, y: -0.42, lean: 0.9, nod: -0.1, wide: 0.12, l: [0.1, 0.86, 0.5], r: [-0.4, 1.0, -0.05], blade: [-0.6, 0.1, -0.7] }],
    [1, { hz: 3, y: -0.06, lean: 0.05, nod: 0.35, twist: -0.2, l: [0.04, 1.26, 0.36], r: [-0.36, 0.95, 0.05], blade: LOW }],
  ],
  double: [
    [0.14, { hz: 7, lean: -0.02, tip: -0.12 }],
    [0.5, { hz: 5, y: 0.02, lean: -0.14, tip: 0.2, r: [-0.42, 1.0, 0.1], blade: LOW }],
  ],
  point: [[0.6, { hz: 8, twist: 0.3, lean: 0.12, r: [-0.2, 1.4, 0.52], blade: [0, 0.05, 1], l: [0.2, 1.0, -0.1] }]],
  stamp: [
    [0.2, { hz: 8, y: 0.02, lean: -0.1, lift: 0.2 }],
    [0.6, { hz: 12, y: -0.12, lean: 0.16 }],
  ],
};
/** The load pulls him back onto a knee; the blade in the floor holds him. */
const dazed = [
  [0.07, { hz: 10, y: -0.06, z: -0.12, lean: -0.5, nod: -0.4, twist: -0.3, l: [0.55, 1.5, 0.1], r: [-0.6, 1.3, 0.1], blade: [-0.7, 0.6, 0.2] }],
  [0.72, { hz: 2.6, y: -0.46, z: -0.06, lean: 0.5, nod: 0.45, wide: 0.1, stagger: 0.24, r: [-0.14, 1.2, 0.42], blade: [0, -1, 0.1], l: [0.24, 1.0, 0.24] }],
  [1.1, { hz: 2.2, y: -0.1, lean: 0.16, nod: 0.05, r: [-0.44, 0.94, 0.02], l: [0.3, 1.2, 0.4], blade: LOW }],
]; // prettier-ignore
/** He reaches for the bag once more, then its weight takes him over. */
const fall = [
  [0.4, { hz: 6, y: -0.2, lean: 0.4, nod: -0.3, l: [0.2, 1.4, 0.6], r: [-0.4, 1.0, 0.1], blade: [-0.6, -0.4, 0.5] }],
  [0.9, { hz: 2.4, y: -0.4, lean: 0.6, nod: 0.5, tilt: 0.12, l: [0.2, 0.9, 0.4], r: [-0.3, 0.86, 0.1], blade: [-0.3, -0.6, 0.6] }],
  [99, { rise: 0.18, hz: 1.2, lean: 0.06, nod: 0, tip: 0.4, tilt: 1.5, l: [0.42, 1.2, 0.3], r: [-0.55, 1.1, 0.05], blade: [-0.6, 0.75, 0] }],
]; // prettier-ignore

function act(a, { st, p, close }) {
  if (close) {
    if (st === 'lock') a.only(SWEEP, a.lengthOf(SWEEP) * lerp(0, 0.3, easeOut(p)), 7);
    if (st === 'commit') a.only(SWEEP, a.lengthOf(SWEEP) * lerp(0.3, 0.36, p), 12);
    if (st === 'fire') a.only(SWEEP, a.lengthOf(SWEEP) * lerp(0.36, 0.66, easeOut(Math.min(1, p * 5.5))), 50);
    if (st === 'rest' && p < 0.8) a.only(SWEEP, a.lengthOf(SWEEP) * lerp(0.66, 0.97, p / 0.8), 14);
    return;
  }
  if (st === 'lock') a.only(THROW, lerp(0.02, 0.47, easeOut(p)), 6);
  if (st === 'commit') a.only(THROW, 0.47 + 0.05 * p, 12);
  if (st === 'fire') a.only(THROW, p < 0.08 ? lerp(0.52, 0.86, easeIn(p / 0.08)) : lerp(0.86, 1.04, easeOut((p - 0.08) / 0.92)), 60);
  if (st === 'rest' && p < 0.9) a.only(THROW, lerp(1.04, 1.78, p / 0.9), 20);
}
export const pose = guardPose({
  idle: 'idle-sword', walk: 'walk-large', clips: [THROW, SWEEP], act, head: 2.2, stride: 1.9, feet: { splay: 0.35 }, poses, beats, dazed, fall,
}); // prettier-ignore
