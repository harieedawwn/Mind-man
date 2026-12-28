// How the body does a move: one entry per move of the rules (docs/spec/moves.md), as data, for any body on the common skeleton.
// Each phase is a list of [until, pose]; until = share of that phase; channels are explained in pose.js. No clip is needed.
// The rules only say `move: 'quake'` in the guard's definition; without it he keeps the recorded blow of his job.
import { cast } from './pose.js';

const MOVES = {
  /** Falls full length like a pillar, lies there as a wall, pushes himself up. */
  topple: {
    lock: [
      [0.5, { hz: 2.4, lean: -0.22, nod: -0.3, r: [-0.4, 1.7, 0.1], l: [0.4, 1.7, 0.1], blade: [-0.3, 0.9, 0] }],
      [1.1, { hz: 2.4, lean: -0.42, nod: -0.4, tilt: -0.1, stagger: -0.12, r: [-0.34, 2.0, 0], l: [0.34, 2.0, 0], blade: [0, 1, 0] }],
    ],
    commit: [[1.1, { hz: 5, shake: 0.7, lean: -0.3, nod: 0, tilt: -0.12, r: [-0.24, 2.02, 0.1], l: [0.24, 2.02, 0.1], blade: [0, 1, 0.1] }]],
    fire: [[1.1, { hz: 9, rise: 0.16, tilt: 1.52, nod: -0.1, r: [-0.2, 1.9, 0.1], l: [0.2, 1.9, 0.1], blade: [0, 1, 0.1] }]],
    rest: [
      [0.62, { hz: 9, rise: 0.16, tilt: 1.52, r: [-0.4, 1.7, 0.1], l: [0.4, 1.7, 0.1], blade: [0, 1, 0.1] }],
      [0.85, { hz: 5, y: -0.3, lean: 0.9, tilt: 0.3, nod: 0.3, wide: 0.1, r: [-0.34, 0.8, 0.4], l: [0.34, 0.8, 0.4] }],
      [1.1, { hz: 4, lean: 0.2, r: [-0.3, 1.0, 0.2], l: [0.3, 1.0, 0.2] }],
    ],
  },
  /** Jumps as high as his weight lets him and comes down with all of it. */
  quake: {
    lock: [
      [0.35, { hz: 6, y: -0.12, lean: 0.2, wide: 0.16, r: [-0.6, 1.2, 0.2], l: [0.6, 1.2, 0.2] }],
      [1.1, { hz: 3.4, y: -0.42, lean: 0.5, nod: -0.4, wide: 0.24, flare: 0.6, r: [-0.6, 0.86, -0.2], l: [0.6, 0.86, -0.2] }],
    ],
    commit: [[1.1, { hz: 9, y: -0.5, shake: 0.8, lean: 0.55, nod: -0.5, wide: 0.24, r: [-0.62, 0.8, -0.3], l: [0.62, 0.8, -0.3] }]],
    fire: [
      [0.42, { hz: 11, rise: 1.25, lean: -0.25, nod: -0.2, tuck: 0.5, wide: 0.1, r: [-0.6, 1.95, 0], l: [0.6, 1.95, 0] }],
      [1.1, { hz: 20, rise: 0, y: -0.44, lean: 0.62, nod: 0.2, wide: 0.3, r: [-0.5, 0.72, 0.4], l: [0.5, 0.72, 0.4] }],
    ],
    rest: [
      [0.6, { hz: 4, y: -0.38, lean: 0.55, nod: 0.35, wide: 0.24, breath: [0.9, 2.4], r: [-0.4, 0.8, 0.42], l: [0.4, 0.8, 0.42] }],
      [1.1, { hz: 3, y: -0.08, lean: 0.2, wide: 0.12, r: [-0.5, 1.0, 0.1], l: [0.5, 1.0, 0.1] }],
    ],
  },
  /** Tears a slab out of the floor with both hands and throws it over everybody's heads. */
  hurl: {
    lock: [
      [0.4, { hz: 5, rise: 0.02, y: -0.3, lean: 0.95, nod: -0.3, r: [-0.22, 0.6, 0.45], l: [0.22, 0.6, 0.45] }],
      [1.1, { hz: 3.6, rise: 0.45, lean: -0.2, nod: -0.3, tuck: 0.15, r: [-0.3, 2.0, -0.02], l: [0.3, 2.0, -0.02] }],
    ],
    commit: [[1.1, { hz: 7, rise: 0.5, lean: -0.5, nod: 0.1, tuck: 0.25, shake: 0.4, r: [-0.28, 1.95, -0.3], l: [0.28, 1.95, -0.3] }]],
    fire: [[1.1, { hz: 16, rise: 0.4, lean: 0.75, nod: -0.3, r: [-0.2, 1.3, 0.6], l: [0.2, 1.3, 0.6] }]],
    rest: [[1.1, { hz: 2.4, rise: 0.12, lean: 0.35, nod: 0.3, breath: [0.7, 2], r: [-0.3, 0.86, 0.12], l: [0.3, 0.86, 0.12] }]],
  },
  /** Seen, he is a statue in the middle of a step. Then one wide cut. */
  creep: {
    lock: [[1.1, { hz: 7, y: -0.12, lean: 0.2, twist: -0.85, stagger: 0.25, r: [-0.7, 1.5, -0.2], blade: [-0.8, 0.5, -0.3], l: [-0.2, 1.3, 0.4], bladeL: [-0.9, 0.3, 0.2] }]],
    commit: [[1.1, { hz: 9, y: -0.16, lean: 0.24, twist: -1, stagger: 0.25, r: [-0.72, 1.55, -0.25], blade: [-0.7, 0.6, -0.4], l: [-0.3, 1.35, 0.35], bladeL: [-0.9, 0.4, 0] }]],
    fire: [[1.1, { hz: 20, y: -0.24, lean: 0.5, twist: 1, stagger: 0.3, r: [0.1, 1.05, 0.62], blade: [0.8, 0, 0.6], l: [0.7, 1.1, 0.2], bladeL: [0.95, 0.1, 0.1] }]],
    rest: [[1.1, { hz: 2.6, y: -0.18, lean: 0.55, nod: 0.3, twist: 0.4, r: [-0.1, 0.8, 0.4], blade: [0.2, -0.7, 0.6], l: [0.5, 0.8, 0.1], bladeL: [0.6, -0.7, 0.2] }]],
  },
  /** He is a door: swings round his hinge, and back again. */
  slam: {
    lock: [[1.1, { hz: 3, lean: -0.05, twist: -1.15, roll: 0.12, stagger: 0.2, r: [-0.66, 1.35, -0.2], blade: [-0.95, 0.1, -0.2], l: [0.2, 1.2, 0.4] }]],
    commit: [[1.1, { hz: 8, y: -0.08, lean: 0.05, twist: -1.35, roll: 0.16, stagger: 0.25, r: [-0.68, 1.3, -0.3], blade: [-0.95, 0.1, -0.3], l: [0.1, 1.2, 0.42] }]],
    fire: [
      [0.5, { hz: 18, y: -0.12, lean: 0.18, twist: 1.25, roll: -0.12, stagger: 0.25, r: [-0.1, 1.2, 0.62], blade: [0.5, 0, 0.85], l: [0.66, 1.2, -0.1] }],
      [1.1, { hz: 18, y: -0.12, lean: 0.18, twist: -1.2, roll: 0.12, stagger: 0.25, r: [-0.66, 1.2, -0.1], blade: [-0.95, 0, 0.2], l: [0.1, 1.2, 0.5] }],
    ],
    rest: [
      [0.7, { hz: 3, y: -0.2, lean: 0.4, nod: 0.3, twist: -0.3, r: [-0.3, 0.9, 0.35], blade: [0, -0.9, 0.4], l: [0.3, 0.9, 0.3] }],
      [1.1, { hz: 3, lean: 0.1, r: [-0.24, 1.05, 0.36], l: [0.2, 1.0, 0.2] }],
    ],
  },
  /** Throws the bow of his lock like a hook on a chain, and hauls. */
  shackle: {
    lock: [[1.1, { hz: 3.4, y: -0.1, lean: -0.3, twist: -0.6, wide: 0.14, stagger: -0.2, r: [-0.6, 1.75, -0.2], l: [0.5, 1.25, 0.35], loop: [[0.25, { roll: 0.16 }], [0.5, { roll: -0.16 }]] }]],
    commit: [[1.1, { hz: 9, y: -0.16, lean: -0.4, twist: -0.8, wide: 0.16, stagger: -0.2, r: [-0.6, 1.85, -0.35], l: [0.45, 1.3, 0.45] }]],
    fire: [[1.1, { hz: 18, y: -0.14, lean: 0.5, twist: 0.6, wide: 0.16, stagger: 0.3, r: [-0.1, 1.3, 0.66], l: [0.6, 1.0, -0.1] }]],
    rest: [
      [0.66, { hz: 6, y: -0.24, lean: -0.42, nod: 0.3, wide: 0.2, stagger: -0.3, shake: 0.4, r: [-0.16, 1.05, 0.4], l: [0.16, 1.12, 0.46], loop: [[0.3, {}], [0.6, { lean: -0.62, r: [-0.16, 1.05, 0.2], l: [0.16, 1.12, 0.26] }]] }],
      [1.1, { hz: 3, y: -0.05, lean: 0.25, r: [-0.4, 0.95, 0.25], l: [0.4, 0.95, 0.25] }],
    ],
  },
  /** Folds up, then flings everything he carries; it comes back to him. */
  boomerang: {
    lock: [[1.1, { hz: 3.4, rise: 0.25, lean: 0.35, nod: 0.35, tuck: 0.4, r: [0.16, 1.3, 0.34], l: [-0.16, 1.36, 0.34], sway: [3, 0.03] }]],
    commit: [[1.1, { hz: 9, rise: 0.32, lean: 0.45, nod: 0.5, tuck: 0.55, shake: 0.5, r: [0.2, 1.28, 0.3], l: [-0.2, 1.34, 0.3] }]],
    fire: [[1.1, { hz: 18, rise: 0.5, lean: -0.3, nod: -0.4, tuck: 0, r: [-0.72, 1.6, 0.1], l: [0.72, 1.6, 0.1] }]],
    rest: [
      [0.55, { hz: 4, rise: 0.3, lean: -0.1, nod: -0.2, r: [-0.45, 1.55, 0.45], l: [0.45, 1.55, 0.45] }],
      [1.1, { hz: 9, rise: 0.05, lean: 0.3, nod: 0.3, r: [-0.2, 1.1, 0.3], l: [0.2, 1.1, 0.3] }],
    ],
  },
  /** Down on one knee, sets a trap with the care of a watchmaker, and is off. */
  snare: {
    lock: [[1.1, { hz: 5, y: -0.5, lean: 0.85, nod: -0.1, stagger: 0.3, r: [-0.12, 0.5, 0.5], blade: [0, -0.6, 0.8], l: [0.14, 0.56, 0.46], bladeL: [0, -0.6, 0.8], loop: [[0.18, { twist: 0.14 }], [0.36, { twist: -0.14 }]] }]],
    commit: [[1.1, { hz: 9, y: -0.54, lean: 0.95, nod: -0.6, stagger: 0.3, r: [-0.1, 0.46, 0.5], l: [0.1, 0.5, 0.5] }]],
    fire: [[1.1, { hz: 14, y: -0.1, lean: -0.15, nod: -0.2, r: [-0.55, 1.5, 0.1], blade: [-0.6, 0.7, 0], l: [0.55, 1.5, 0.1], bladeL: [0.6, 0.7, 0] }]],
    rest: [[1.1, { hz: 4, y: -0.12, lean: 0.35, nod: -0.2, r: [-0.3, 1.0, 0.3], l: [0.3, 1.0, 0.3] }]],
  },
  /** Points at you, points at himself, and you have changed places. */
  trade: {
    lock: [[1.1, { hz: 5, lean: 0.12, twist: 0.4, l: [0.12, 1.46, 0.56], r: [-0.5, 1.1, -0.25], blade: [-0.3, -0.2, -0.9], breath: [0.3, 0.6] }]],
    commit: [[1.1, { hz: 9, lean: -0.12, twist: -0.1, nod: 0.3, shake: 0.3, l: [0.02, 1.34, 0.26], r: [-0.4, 1.2, -0.1], blade: [-0.2, 0.9, -0.2] }]],
    fire: [[1.1, { hz: 20, y: -0.2, lean: 0.35, twist: 1.3, l: [0.68, 1.3, 0], r: [0.05, 1.1, 0.6], blade: [0.8, 0, 0.6] }]],
    rest: [[1.1, { hz: 2.6, lean: 0.5, nod: 0.4, l: [0.02, 1.16, 0.3], r: [-0.55, 1.0, -0.2], blade: [-0.7, 0.1, -0.6] }]],
  },
  /** Swallows, holds it, and the whole haul comes out of his mouth. */
  scatter: {
    lock: [[1.1, { hz: 3.4, y: 0.02, lean: -0.4, nod: -0.4, wide: 0.12, r: [-0.34, 1.05, 0.42], l: [0.34, 1.05, 0.42], breath: [1.8, 3] }]],
    commit: [[1.1, { hz: 9, y: -0.06, lean: -0.55, nod: -0.2, wide: 0.16, shake: 0.9, r: [-0.3, 1.1, 0.4], l: [0.3, 1.1, 0.4] }]],
    fire: [[1.1, { hz: 18, y: -0.18, lean: 0.8, nod: -0.4, wide: 0.24, stagger: 0.2, shake: 1, r: [-0.7, 1.2, -0.1], l: [0.7, 1.2, -0.1] }]],
    rest: [[1.1, { hz: 2.6, y: -0.26, lean: 0.7, nod: 0.4, wide: 0.16, breath: [1.1, 2.6], r: [-0.3, 0.75, 0.36], l: [0.3, 0.75, 0.36] }]],
  },
  /** Climbs, folds, dives at your back and goes off with a chest in his arms. */
  snatch: {
    lock: [[1.1, { hz: 3.4, rise: 0.85, lean: -0.35, nod: 0.4, flare: 0.8, r: [-0.6, 1.85, 0.1], l: [0.6, 1.85, 0.1] }]],
    commit: [[1.1, { hz: 9, rise: 1.0, lean: 0.5, nod: 0, tuck: 0.6, shake: 0.4, r: [-0.4, 1.6, -0.3], l: [0.4, 1.6, -0.3] }]],
    fire: [[1.1, { hz: 14, rise: 0.12, lean: 1.2, nod: -0.7, r: [-0.24, 1.05, 0.62], l: [0.24, 1.05, 0.62] }]],
    rest: [[1.1, { hz: 5, rise: 0.3, lean: 0.4, nod: 0.3, tuck: 0.3, r: [0.08, 1.12, 0.32], l: [-0.08, 1.2, 0.32] }]],
  },
  /** Draws himself out of himself: three run, one is real. */
  copies: {
    lock: [[1.1, { hz: 5, y: -0.1, lean: 0.1, nod: 0.3, r: [0.2, 1.4, 0.3], blade: [0.7, 0.7, 0.1], l: [-0.2, 1.46, 0.3], bladeL: [-0.7, 0.7, 0.1], shake: 0.5 }]],
    commit: [[1.1, { hz: 9, y: -0.3, lean: 0.55, nod: -0.3, stagger: 0.35, r: [-0.5, 1.1, -0.3], blade: [-0.4, 0, -0.9], l: [0.5, 1.1, -0.3], bladeL: [0.4, 0, -0.9] }]],
    fire: [[1.1, { hz: 16, y: -0.3, lean: 0.85, nod: -0.5, stagger: 0.4, r: [-0.3, 1.1, 0.6], blade: [0.3, 0, 0.9], l: [0.3, 1.1, 0.6], bladeL: [-0.3, 0, 0.9] }]],
    rest: [[1.1, { hz: 3, y: -0.2, lean: 0.55, nod: 0.3, r: [-0.3, 0.8, 0.3], blade: [-0.2, -0.8, 0.4], l: [0.3, 0.8, 0.3], bladeL: [0.2, -0.8, 0.4] }]],
  },
}; // prettier-ignore

export const MOVE_IDS = Object.keys(MOVES);
const ready = Object.fromEntries(Object.entries(MOVES).map(([id, beats]) => [id, cast({ poses: {}, beats }).beats]));
/** The moments of this phase of a move, or undefined: then his job's own blow is played. */
export const momentsOf = (move, st) => ready[move]?.[st];
