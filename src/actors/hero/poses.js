// What the thief does with his body, as data: each act is a list of moments, each moment a set of channel targets.
// Channels (metres, radians): y z hips; lean roll twist torso; nod tip head; r l = [x, y, z] hands on the floor's scale from his feet;
// hz: how fast the body follows (a snap is 9, a sigh is 1); eyes: a name from EYES. Anything not named rests.
export const REST = { y: 0, z: 0, lean: 0, roll: 0, twist: 0, nod: 0, tip: 0, bag: 0, sit: 0 };

/** wide, tall: size of the eye; lid: how far it covers; tilt: + droops outward (tired), - inward (set on something). */
export const EYES = {
  neutral: { wide: 1, tall: 1, lid: 0.02, tilt: 0 },
  narrow: { wide: 1.12, tall: 0.78, lid: 0.5, tilt: -0.42 },
  wide: { wide: 1.24, tall: 1.2, lid: 0, tilt: 0 },
  tired: { wide: 1.04, tall: 0.95, lid: 0.6, tilt: 0.16 },
  blink: { wide: 1.15, tall: 0.07, lid: 0.02, tilt: 0 },
};

/** [until (seconds, or share of the act for death), targets] */
export const ACTS = {
  // barrier, swap: the rules act at once, so the hand is out within three frames; the weight follows
  cast: [
    [0.05, { y: -0.05, lean: -0.1, twist: -0.6, hz: 12, r: [-0.06, 0.56, 0.32], eyes: 'narrow' }],
    [0.3, { y: -0.075, z: 0.05, lean: 0.24, twist: 0.42, nod: -0.05, hz: 9, r: [-0.05, 0.72, 0.52], eyes: 'narrow' }],
    [0.5, { y: -0.03, z: 0.02, lean: 0.1, twist: 0.1, hz: 4, r: [-0.05, 0.62, 0.42], eyes: 'neutral' }],
  ],
  plant: [
    [0.06, { y: -0.06, lean: 0.1, nod: 0.1, hz: 9, r: [-0.05, 0.56, 0.36], eyes: 'narrow' }],
    [0.32, { y: -0.2, z: 0.03, lean: 0.62, nod: -0.05, hz: 8, r: [-0.02, 0.17, 0.4], eyes: 'narrow', bag: 0.03 }],
    [0.5, { y: -0.08, lean: 0.25, hz: 5, r: [-0.05, 0.4, 0.3], eyes: 'neutral' }],
  ],
  arrive: [
    [0.09, { y: -0.17, lean: 0.28, twist: 0.7, nod: 0.12, hz: 14, eyes: 'wide' }],
    [0.3, { y: -0.1, lean: 0.1, twist: -0.16, tip: 0.1, hz: 5, eyes: 'wide' }],
    [0.5, { y: 0.01, lean: -0.04, hz: 3.5, eyes: 'neutral' }],
  ],
  take: [
    [0.15, { y: -0.17, z: 0.02, lean: 0.55, nod: 0.05, hz: 8, r: [-0.07, 0.26, 0.4], l: [0.03, 0.26, 0.4], eyes: 'wide' }],
    [0.32, { y: -0.03, lean: -0.1, twist: 0.35, nod: -0.05, hz: 7, eyes: 'wide', bag: 0.05 }],
    [0.6, { y: -0.05, lean: 0.12, tip: 0.06, hz: 4, eyes: 'neutral' }],
  ],
  hurt: [
    [0.08, { y: -0.03, z: 0.02, lean: -0.27, twist: -0.35, nod: -0.26, tip: -0.2, hz: 14, eyes: 'blink' }],
    [0.24, { y: -0.13, z: -0.04, lean: 0.3, twist: 0.12, nod: 0.24, tip: 0.1, hz: 6, eyes: 'wide' }],
    [0.45, { y: -0.07, lean: 0.24, nod: 0.05, hz: 4, eyes: 'wide' }],
  ],
  /** Hit, knees go, the load pushes him down. Time here is the share of the fall, 0 to 1. */
  dead: [
    [0.13, { y: -0.03, z: 0.03, lean: -0.17, nod: -0.16, tip: -0.18, hz: 11, eyes: 'wide' }],
    [0.36, { y: -0.21, z: 0.0, lean: 0.12, nod: 0.28, tip: 0.12, hz: 4.5, eyes: 'wide', sit: 0.6 }],
    [0.5, { y: -0.235, z: -0.02, lean: 0.4, nod: 0.3, tip: 0.2, hz: 4, eyes: 'tired', sit: 1 }],
    [1.01, { y: -0.27, z: -0.06, lean: 0.85, nod: 0.38, tip: 0.3, roll: 0.12, hz: 3.4, eyes: 'blink', sit: 1, bag: 0.02 }],
  ],
  /** The way out: hands on the knees, two breaths, then up and a look at the sky. */
  relief: [
    [0.5, { y: -0.09, lean: 0.55, nod: 0.12, hz: 3, r: [-0.08, 0.34, 0.33], l: [0.05, 0.34, 0.33], eyes: 'tired' }],
    [0.95, { y: -0.06, lean: 0.42, nod: 0.05, hz: 2, r: [-0.08, 0.34, 0.33], l: [0.05, 0.34, 0.33], eyes: 'blink' }],
    [1.4, { y: -0.1, lean: 0.56, nod: 0.12, hz: 2, r: [-0.08, 0.34, 0.33], l: [0.05, 0.34, 0.33], eyes: 'tired' }],
    [1.9, { y: 0.015, lean: -0.16, nod: -0.2, hz: 2.2, eyes: 'wide' }],
    [99, { y: 0, lean: -0.1, nod: -0.22, tip: 0.1, hz: 1.4, eyes: 'tired' }],
  ],
};
/** Leaning back on the bag, its foot on the floor, legs out. Looped as long as nothing happens. */
export const LEAN = { y: -0.2, z: -0.07, lean: -0.3, nod: 0.18, tip: 0.1, hz: 1.6, eyes: 'tired', sit: -1 };
/** A shrug that settles the load. */
export const HOP = [
  [0.14, { y: -0.055, lean: 0.12, hz: 6 }],
  [0.24, { y: 0.03, lean: -0.04, hz: 9, bag: 0.045 }],
  [0.5, { y: -0.03, lean: 0.07, hz: 5 }],
];
export const momentOf = (list, t) => (list.find(([until]) => t < until) || list[list.length - 1])[1];
