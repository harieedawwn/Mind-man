// The Ram: short fuse. He cannot stand still, everything goes through the shoulders and the horns, and it shows at once.
// His charge is recorded: stamps while he aims, leans into the run, folds when he hits stone.
import { easeOut, lerp } from '../ease.js';
import { guardPose } from '../guard.js';
const STRIDE = 3.9;

const REST = { hz: 3, lean: 0.3, nod: -0.12, rise: -0.72, breath: [0.1, 0], wide: 0.02, r: [-0.6, 0.95, 0.02], l: [0.6, 0.95, 0.02] }; // prettier-ignore
const poses = {
  // a plinth among plinths: upright, his legs drawn in under the stone, so it stands on the floor; then it trembles and gets up
  rest: REST,
  stir: { ...REST, shake: 1, rise: REST.rise + 0.06 },
  // fists on his hips, square and level, bored
  calm: {
    hz: 2, wide: 0.12, flare: 1.2, nod: -0.06, sway: [0.35, 0.014], breath: [0.3, 1.4], r: [-0.34, 0.98, 0.06], l: [0.34, 0.98, 0.06],
    go: { lean: 0.1, flare: 0.5, r: null, l: null, sway: [0, 0], nod: 0.1 },
  }, // prettier-ignore
  // one big step forward, a hand over his eyes, neck stretched; he searches from side to side
  curious: {
    hz: 3, y: -0.12, lean: 0.55, nod: -0.45, wide: 0.1, stagger: 0.3, flare: 0.8, r: [-0.13, 1.86, 0.34], l: [0.42, 1.0, -0.24], breath: [0.9, 0.8],
    loop: [[0.9, { tip: 0.45, twist: 0.45 }], [1.8, { tip: -0.35, twist: -0.4 }]],
    go: { y: -0.06, lean: 0.42, stagger: 0 },
  }, // prettier-ignore
  // a sprinter on his mark: one fist on the floor, the other arm back, horns at you
  hunting: {
    hz: 4, y: -0.3, lean: 0.92, nod: -0.62, wide: 0.12, stagger: 0.24, flare: 0.4, breath: [0.7, 1], r: [-0.2, 0.92, 0.5], l: [0.46, 1.32, -0.3],
    go: { y: -0.18, lean: 0.62, nod: -0.25, stagger: 0, flare: 0.8, r: [-0.5, 1.1, 0.36], l: [0.5, 1.1, 0.36] },
  }, // prettier-ignore
  // roars at the ceiling and beats the air with both fists
  furious: {
    hz: 6, wide: 0.22, flare: 1.1, shake: 0.7, breath: [1.8, 2.4], shrug: 0.8,
    loop: [
      [0.42, { y: -0.02, lean: -0.24, nod: -0.4, r: [-0.52, 1.86, 0.1], l: [0.52, 1.86, 0.1], lift: 0.0 }],
      [0.6, { hz: 10, y: -0.22, lean: 0.42, nod: -0.04, r: [-0.4, 1.12, 0.36], l: [0.4, 1.12, 0.36] }],
      [0.86, { y: -0.18, lean: 0.4, nod: -0.08, r: [-0.44, 1.16, 0.32], l: [0.44, 1.16, 0.32], lift: 0.16 }],
    ],
    go: { y: -0.1, lean: 0.4, loop: null },
  }, // prettier-ignore
  // holds his ringing head in both hands and reels
  shaken: {
    hz: 3, y: -0.2, lean: 0.34, nod: 0.5, shrug: 0.6, flare: 0.9, sway: [0.7, 0.09], shake: 0.35, breath: [1.1, 1.6],
    r: [-0.19, 1.66, 0.16], l: [0.19, 1.66, 0.16],
  }, // prettier-ignore
  trudge: { hz: 2, lean: 0.36, nod: 0.45, y: -0.06, shrug: -0.5, breath: [0.5, 2], r: [-0.3, 0.84, 0.16], l: [0.3, 0.84, 0.16] },
};
const beats = {
  double: [
    [0.12, { hz: 9, nod: 0.1, lean: 0.1 }],
    [0.5, { hz: 8, y: -0.1, lean: 0.35, nod: -0.4, tip: 0.2, shrug: 0.7, flare: 1, r: [-0.5, 1.1, 0.25], l: [0.5, 1.1, 0.25] }],
  ],
  // thumps his chest, then throws the arm out
  point: [
    [0.16, { hz: 11, lean: -0.1, twist: 0.3, r: [-0.02, 1.32, 0.24], flare: 1 }],
    [0.6, { hz: 10, y: -0.06, lean: 0.2, twist: 0.5, r: [-0.2, 1.46, 0.55], l: [0.4, 1.1, -0.2] }],
  ],
  // the knee comes up, the whole man comes down
  stamp: [
    [0.2, { hz: 9, y: 0.03, x: 0.07, lean: -0.16, roll: -0.12, nod: 0.2, lift: 0.36, flare: 1, r: [-0.5, 1.5, 0.1], l: [0.5, 1.5, 0.1] }],
    [0.6, { hz: 13, y: -0.24, lean: 0.55, nod: -0.4, wide: 0.2, flare: 1, r: [-0.52, 1.05, 0.2], l: [0.52, 1.05, 0.2] }],
  ],
};
const dazed = [
  [0.06, { hz: 12, y: -0.06, z: -0.16, lean: -0.5, nod: -0.5, wide: 0.1, r: [-0.6, 1.5, 0.3], l: [0.6, 1.5, 0.3] }],
  [0.26, { hz: 4, y: -0.46, lean: 0.8, nod: 0.3, wide: 0.16, r: [-0.34, 0.96, 0.46], l: [0.34, 0.96, 0.46] }],
  [0.5, { hz: 5, y: -0.42, lean: 0.6, nod: 0.2, tip: 0.5, wide: 0.16, r: [-0.34, 0.96, 0.42], l: [0.27, 1.68, 0.2] }],
  [0.72, { hz: 5, y: -0.42, lean: 0.6, nod: 0.2, tip: -0.5, wide: 0.16, r: [-0.34, 0.96, 0.42], l: [0.27, 1.68, 0.2] }],
  [1.1, { hz: 3, y: -0.12, lean: 0.4, nod: 0, wide: 0.12, r: [-0.4, 1.0, 0.2], l: [0.4, 1.0, 0.2] }],
];
/** Knees first, then the shoulder, all of him. */
const fall = [
  [0.2, { hz: 10, lean: -0.36, nod: -0.5, wide: 0.1, r: [-0.6, 1.6, 0.2], l: [0.6, 1.6, 0.2] }],
  [0.6, { hz: 3, y: -0.5, lean: 0.3, nod: 0.5, wide: 0.12, side: 0.08, r: [-0.3, 0.9, 0.2], l: [0.3, 0.9, 0.2] }],
  [99, { rise: 0.3, hz: 1.4, y: -0.34, lean: 0.35, nod: 0.2, tip: 0.3, side: 1.42, tilt: 0.25, r: [-0.2, 1.1, 0.5], l: [0.3, 1.3, 0.5] }],
];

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
}
export const pose = guardPose({
  idle: 'idle-subtle', walk: 'walk-large', clips: ['angry', 'power-up', 'run-anime'], act, head: 4, stride: 1.6, feet: { splay: 0.4 },
  poses, beats, dazed, fall,
}); // prettier-ignore

/** Dust kicked back while he scrapes the floor. */
export function aura(q, clock, puff) {
  if (q.st !== 'lock') return;
  const k = (clock * 1.6) % 1;
  if (k < 0.5) puff(q.x - Math.cos(q.ang) * (0.6 + k), 0.2 + k * 0.3, q.y - Math.sin(q.ang) * (0.6 + k), 0.5 + k, 0.7 - k);
}
