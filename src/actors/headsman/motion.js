// The Headsman: cold and proud. Everything he does is slow, upright and exact; the sword says what he thinks. Even fear is a stance.
// His blow is recorded: slow gather, held breath, snap, heavy recovery.
import { easeIn, easeOut, lerp } from '../ease.js';
import { guardPose } from '../guard.js';
const SLAM = 'two-handed-overhead-slam';
const DOWN = [0.02, -1, 0.1];

const REST = { hz: 3, lean: 0.12, nod: -0.16, rise: -0.42, breath: [0.1, 0], r: [-0.05, 1.2, 0.36], l: [0.07, 1.25, 0.37], blade: [0.02, -1, 0.05] }; // prettier-ignore
const poses = {
  // a plinth among plinths: upright, his legs drawn in under the stone, so it stands on the floor; then it trembles and gets up
  rest: REST,
  stir: { ...REST, shake: 1, rise: REST.rise + 0.06 },
  // both hands on the pommel, the point in the stone, chin up
  calm: {
    hz: 1.6, lean: -0.06, nod: -0.04, wide: 0.05, flare: 0.55, breath: [0.18, 0.8],
    r: [-0.05, 1.2, 0.36], l: [0.07, 1.25, 0.37], blade: DOWN,
    // on his round the sword lies on his shoulder, the other hand behind his back
    go: { lean: -0.04, wide: 0, flare: 0.2, r: [-0.24, 1.22, 0.24], blade: [-0.12, 0.62, -0.8], l: [0.06, 1.0, -0.2] },
  }, // prettier-ignore
  // the sword sleeps on his shoulder; he bends past his own feet and shades the visor with a hand
  curious: {
    hz: 2.2, y: -0.05, lean: 0.55, nod: -0.36, stagger: 0.2, breath: [0.15, 0.5], flare: 0.7,
    l: [0.07, 1.84, 0.3], r: [-0.26, 1.2, 0.2], blade: [-0.2, 0.3, -0.93],
    loop: [[1, { tip: 0.45, roll: 0.1 }], [2, { tip: -0.35, roll: -0.08 }]],
  }, // prettier-ignore
  // low, square, the sword levelled at you like a finger
  hunting: {
    hz: 2.6, y: -0.13, lean: 0.24, nod: 0.06, wide: 0.1, stagger: 0.16, breath: [0.3, 0.8],
    r: [-0.24, 1.06, 0.42], l: [-0.02, 1.02, 0.46], blade: [0.03, 0.06, 1],
  }, // prettier-ignore
  // cuts the air to the left and to the right, the free hand a claw, the head down between the shoulders
  furious: {
    hz: 4, y: -0.08, lean: 0.3, nod: 0.26, shrug: 0.7, wide: 0.2, flare: 0.7, shake: 0.55, breath: [1.1, 2.6],
    r: [-0.66, 1.34, 0.1], blade: [-0.9, 0.3, 0.2], l: [0.62, 1.3, 0.2],
    loop: [
      [0.7, {}],
      [0.95, { hz: 6, lean: 0.42, twist: 0.6, y: -0.16, r: [-0.1, 1.2, 0.54], blade: [0.95, 0.05, 0.35], l: [0.6, 1.3, -0.2] }],
      [1.5, { twist: 0.4, r: [-0.1, 1.24, 0.5], blade: [0.9, 0.25, 0.25], l: [0.6, 1.3, -0.2] }],
      [1.75, { hz: 6, lean: 0.42, twist: -0.4, y: -0.16 }],
    ],
  }, // prettier-ignore
  // hugs his sword like a post and shrinks behind it; every breath is a flinch
  shaken: {
    hz: 5, y: -0.36, z: -0.08, lean: 0.36, nod: 0.3, shrug: 1, wide: -0.02, stagger: -0.12, shake: 1, breath: [2, 1.6], flare: 0,
    r: [-0.05, 1.22, 0.43], l: [0.05, 1.46, 0.43], blade: [0.12, 0.99, 0.05],
    loop: [[0.6, {}], [0.8, { hz: 9, y: -0.44, lean: 0.5, twist: 0.35 }], [1.5, { twist: -0.15 }]],
  }, // prettier-ignore
  trudge: { hz: 1.6, lean: 0.22, nod: 0.42, breath: [0.2, 1.6], r: [-0.27, 0.9, -0.08], blade: [-0.1, -0.44, -0.9], l: [0.24, 0.84, 0.02] },
};
const beats = {
  // the head goes, comes back, and only then the body follows
  double: [
    [0.14, { hz: 7, lean: -0.02, tip: -0.1, r: [-0.05, 1.2, 0.36], l: [0.07, 1.25, 0.37], blade: DOWN }],
    [0.5, { hz: 5, y: 0.03, lean: -0.2, tip: 0.3, shrug: 0.5, r: [-0.3, 1.16, 0.2], l: [0.2, 1.1, 0.2], blade: [-0.2, -0.8, 0.4] }],
  ],
  point: [
    [0.14, { hz: 8, twist: -0.4, lean: -0.1, r: [-0.3, 1.3, 0.05], blade: [-0.2, 0.7, 0.6], l: null }],
    [0.6, { hz: 9, y: -0.04, twist: 0.35, lean: 0.12, r: [-0.14, 1.42, 0.55], blade: [0, 0.08, 1], l: [0.08, 1.0, -0.2] }],
  ],
  stamp: [
    [0.2, { hz: 8, y: 0.02, lean: -0.1, r: [-0.06, 1.5, 0.34], l: [0.06, 1.55, 0.34], blade: DOWN }],
    [0.6, { hz: 12, y: -0.1, lean: 0.14, r: [-0.05, 1.1, 0.36], l: [0.07, 1.15, 0.37], blade: DOWN }],
  ],
};
/** On one hand, the other on the sword: he does not let go of it. p: share of the time he is out of it. */
const dazed = [
  [0.05, { hz: 11, y: -0.04, z: -0.1, lean: -0.42, nod: -0.4, twist: 0.4, l: [0.5, 1.5, 0.1], r: [-0.6, 1.2, 0.1], blade: [-0.8, 0.5, 0.1] }],
  [0.78, { hz: 3, y: -0.42, lean: 0.72, nod: 0.3, tip: 0.2, wide: 0.08, stagger: 0.18, r: [-0.16, 1.24, 0.42], blade: [0.05, -1, 0.05], l: [0.1, 1.62, 0.22] }],
  [1.1, { hz: 2.4, y: -0.12, lean: 0.24, nod: 0.1, r: [-0.1, 1.2, 0.36], l: [0.07, 1.25, 0.37], blade: DOWN }],
]; // prettier-ignore
/** A tree: he sways, the knees lock, and he goes over in one piece. */
const fall = [
  [0.22, { hz: 9, lean: -0.3, nod: -0.4, tilt: -0.06, l: [0.4, 1.5, 0.2], r: [-0.4, 1.3, 0.2], blade: [-0.6, 0.6, 0.4] }],
  [0.62, { hz: 2, lean: 0.05, nod: 0.3, tilt: 0.1, l: [0.26, 0.86, 0.02], r: [-0.26, 0.86, 0.02], blade: [-0.3, -0.6, 0.6] }],
  [
    99,
    {
      rise: 0.16,
      hz: 1.15,
      lean: 0.03,
      nod: -0.1,
      tip: 0.5,
      tilt: 1.5,
      l: [0.5, 0.95, 0.06],
      r: [-0.55, 1.2, 0.05],
      blade: [-0.6, 0.75, 0],
    },
  ],
];

function act(a, { st, p }) {
  if (st === 'lock') a.only(SLAM, lerp(0.02, 0.47, easeOut(p)), 6);
  if (st === 'commit') a.only(SLAM, 0.47 + 0.05 * p, 12);
  if (st === 'fire') a.only(SLAM, p < 0.24 ? lerp(0.52, 0.86, easeIn(p / 0.24)) : lerp(0.86, 1.02, easeOut((p - 0.24) / 0.76)), 60);
  if (st === 'rest' && p < 0.92) a.only(SLAM, p < 0.4 ? 1.02 + p * 0.1 : lerp(1.06, 1.78, (p - 0.4) / 0.52), 20);
}
export const pose = guardPose({
  idle: 'idle-sword', walk: 'walk-formal', clips: [SLAM], act, head: 2.6, stride: 1.35, feet: { splay: 0.3 }, poses, beats, dazed, fall,
}); // prettier-ignore
