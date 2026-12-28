// The three chests as they stand on the bench, close enough to see how they are made: body, lock and lid are moving parts.
// lock(k), crack(k) and lid(k) take 0 to 1; opening.js decides when.
import * as T from 'three';
import { ball, box, build, frozen, ring, tube } from './pile.js';
import { clamp, ease } from '../curves.js';
const q = Math.PI / 2;
const WOOD = '#96612f';
const PALE = '#bd8443';
const ROPE = '#e0c48a';
const IRON = '#59616e';
const COLD = '#3b414c';
const BRASS = '#d0a04c';
const GILT = '#e3b04a';
const DEEP = '#a9741f';
const BLACK = '#120d0b';

/** A part that turns about a point of its own. */
function hinged(parts, x, y, z) {
  const g = build(parts);
  g.position.set(x, y, z);
  return g;
}
const well = (w, d, y) => ({ ...box(BLACK, w, 0.02, d, 0, y, 0), thin: true });

/** Planks and rope. He pulls the knot, the rope drops off both sides, the lid is lifted off and slides behind. */
function crate() {
  const planks = [0.09, 0.225, 0.36].flatMap((y, i) => [
    box(i % 2 ? WOOD : PALE, 0.8, 0.125, 0.05, 0, y, 0.27),
    box(i % 2 ? PALE : WOOD, 0.8, 0.125, 0.05, 0, y, -0.27),
    box(i % 2 ? WOOD : '#86552a', 0.05, 0.125, 0.52, 0.39, y, 0),
    box(i % 2 ? WOOD : '#86552a', 0.05, 0.125, 0.52, -0.39, y, 0),
  ]);
  const posts = [-1, 1].flatMap((x) => [-1, 1].map((z) => box('#6e4321', 0.09, 0.44, 0.09, x * 0.38, 0.22, z * 0.26)));
  const g = build([...planks, ...posts, well(0.74, 0.5, 0.3)]);
  const lid = hinged([...[-0.2, 0, 0.2].map((z, i) => box(i % 2 ? WOOD : PALE, 0.86, 0.06, 0.185, 0, 0.03, z)), box('#6e4321', 0.09, 0.04, 0.58, -0.28, 0.08, 0), box('#6e4321', 0.09, 0.04, 0.58, 0.28, 0.08, 0)], 0, 0.435, 0); // prettier-ignore
  const band = (k) => hinged([box(ROPE, 0.075, 0.5, 0.05, 0, -0.25, 0.32), box(ROPE, 0.075, 0.5, 0.05, 0, -0.25, -0.32), box(ROPE, 0.075, 0.05, 0.66, 0, 0.02, 0)], k * 0.13, 0.52, 0); // prettier-ignore
  const ropes = [band(-1), band(1)];
  const knot = hinged(
    [
      ball(ROPE, 0.12, 0, 0, 0, 0.8),
      box(ROPE, 0.06, 0.22, 0.05, -0.07, -0.15, 0.03, 0, 0, -0.4),
      box(ROPE, 0.06, 0.2, 0.05, 0.08, -0.14, 0.03, 0, 0, 0.5),
    ],
    0,
    0.33,
    0.36,
  );
  g.add(lid, ...ropes, knot);
  return {
    g,
    high: 0.47,
    slit: [0.8, 0.54, 0.44],
    lock(k) {
      const pull = ease(clamp(k / 0.5, 0, 1)); // two tugs, then it gives
      const gone = ease(clamp((k - 0.55) / 0.45, 0, 1));
      knot.position.set(Math.sin(k * 26) * 0.02 * (1 - gone), 0.33 - gone * 0.45, 0.36 + pull * 0.05 + gone * 0.3);
      knot.rotation.set(0, 0, pull * 0.6 + gone * 2);
      knot.visible = gone < 1;
      ropes.forEach((r, i) => {
        const s = i ? 1 : -1;
        r.position.set(s * (0.13 + gone * 0.62), 0.52 - gone * gone * 0.5, 0);
        r.rotation.z = -s * gone * 1.35;
        r.scale.setScalar(1 - 0.5 * gone);
        r.visible = gone < 1;
      });
    },
    crack(k, shake) {
      lid.position.set(shake * 0.012, 0.435 + k * 0.045, 0);
      lid.rotation.set(-k * 0.05, 0, shake * 0.03);
    },
    lid(k) {
      const up = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.34;
      lid.position.set(k * 0.1, 0.48 + up - k * k * 0.3, -k * 0.5);
      lid.rotation.set(-0.05 - k * 1.25, 0, k * 0.12);
    },
  };
}

/** Iron. The dial goes round in three steps, the bolts draw back, a heavy lid falls open on its hinge. */
function strongbox() {
  const g = build([
    box(IRON, 0.98, 0.44, 0.66, 0, 0.24, 0),
    box(COLD, 1.04, 0.07, 0.72, 0, 0.035, 0),
    ...[-1, 1].flatMap((x) => [box(BRASS, 0.12, 0.4, 0.05, x * 0.44, 0.24, 0.335), box(COLD, 0.05, 0.2, 0.3, x * 0.5, 0.26, 0)]),
    well(0.86, 0.54, 0.455),
  ]);
  const lid = hinged([box(COLD, 1.04, 0.13, 0.72, 0, 0.065, 0.36), box(IRON, 0.8, 0.06, 0.5, 0, 0.15, 0.36), box(BRASS, 0.1, 0.05, 0.74, -0.44, 0.13, 0.36), box(BRASS, 0.1, 0.05, 0.74, 0.44, 0.13, 0.36)], 0, 0.46, -0.36); // prettier-ignore
  const dial = hinged([tube(BRASS, 0.19, 0.19, 0.08, 14, 0, 0, 0, q), tube(COLD, 0.13, 0.13, 0.1, 12, 0, 0, 0, q), box('#ffd98a', 0.05, 0.2, 0.05, 0, 0.02, 0.05), box('#ffd98a', 0.3, 0.05, 0.05, 0, 0, 0.05)], 0, 0.27, 0.37); // prettier-ignore
  const bolts = [-1, 1].map((k) => hinged([box('#aeb7c4', 0.2, 0.09, 0.07, 0, 0, 0)], k * 0.3, 0.42, 0.37));
  g.add(lid, dial, ...bolts);
  const TURNS = [0, 2.1, -1.3, 3.4];
  return {
    g,
    high: 0.62,
    slit: [0.96, 0.64, 0.47],
    lock(k) {
      const at = Math.min(2.999, (k / 0.78) * 3);
      const i = Math.floor(at);
      dial.rotation.z = TURNS[i] + (TURNS[i + 1] - TURNS[i]) * ease(clamp((at - i) * 1.5, 0, 1));
      const drawn = ease(clamp((k - 0.8) / 0.12, 0, 1));
      bolts.forEach((b, n) => (b.position.x = (n ? 1 : -1) * (0.3 + drawn * 0.13)));
      dial.position.z = 0.37 + drawn * 0.02;
    },
    crack(k, shake) {
      lid.rotation.x = -k * 0.09 - Math.abs(shake) * 0.015;
    },
    lid(k) {
      const fall = k < 0.72 ? ease(k / 0.72) ** 1.6 : 1 - Math.sin(((k - 0.72) / 0.28) * Math.PI) * 0.07;
      lid.rotation.x = -0.09 - fall * 1.75;
    },
  };
}

/** A gilded house that never sits still. Three pins spring out, then its roof unfolds to both sides. */
function reliquary() {
  const g = build([
    box(DEEP, 1.0, 0.09, 0.66, 0, 0.045, 0),
    box(GILT, 0.86, 0.46, 0.52, 0, 0.32, 0),
    ...[-0.26, 0, 0.26].map((x) => box('#3a2410', 0.13, 0.28, 0.04, x, 0.3, 0.255)),
    ...[-0.26, 0, 0.26].map((x) => tube('#3a2410', 0.065, 0.065, 0.04, 10, x, 0.44, 0.255, q)),
    ...[-0.4, -0.13, 0.13, 0.4].map((x) => tube('#ffd98a', 0.035, 0.045, 0.46, 7, x, 0.32, 0.28)),
    well(0.74, 0.42, 0.56),
  ]);
  const half = (k) =>
    hinged(
      [
        box(GILT, 0.6, 0.07, 0.66, -k * 0.27, 0.19, 0, 0, 0, -k * 0.62),
        box('#ffd98a', 0.6, 0.04, 0.09, -k * 0.27, 0.235, 0.29, 0, 0, -k * 0.62),
        box('#ffd98a', 0.6, 0.04, 0.09, -k * 0.27, 0.235, -0.29, 0, 0, -k * 0.62),
      ],
      k * 0.48,
      0.55,
      0,
    );
  const roofs = [half(-1), half(1)];
  const ridge = hinged(
    [box('#ffd98a', 0.09, 0.09, 0.72, 0, 0, 0), ball('#ffe9ae', 0.09, 0, 0.1, 0.3), ball('#ffe9ae', 0.09, 0, 0.1, -0.3)],
    0,
    0.95,
    0,
  );
  const pins = [-0.3, 0, 0.3].map((x) =>
    hinged([tube('#fff0c0', 0.03, 0.045, 0.16, 6, 0, 0, 0), ring('#fff0c0', 0.05, 0.018, 0, 0.11, 0)], x, 0.6, 0.34),
  );
  g.add(...roofs, ridge, ...pins);
  return {
    g,
    high: 1.05,
    slit: [0.86, 0.52, 0.56],
    restless: true,
    lock(k) {
      pins.forEach((p, i) => {
        const t = clamp((k - 0.12 - i * 0.27) / 0.2, 0, 1);
        p.position.y = 0.6 + Math.sin(Math.min(1, t * 1.2) * Math.PI) * 0.5 - t * t * 0.5;
        p.position.z = 0.34 + t * 0.35;
        p.rotation.x = t * 5;
        p.visible = t < 1;
      });
    },
    crack(k, shake) {
      ridge.position.y = 0.95 + k * 0.1;
      ridge.rotation.y = shake * 0.1;
      roofs.forEach((r, i) => (r.rotation.z = (i ? -1 : 1) * (k * 0.1 + shake * 0.015)));
    },
    lid(k) {
      ridge.position.y = 1.05 + ease(k) * 0.6;
      ridge.scale.setScalar(1 - ease(clamp((k - 0.3) / 0.7, 0, 1)));
      ridge.visible = k < 1;
      roofs.forEach((r, i) => (r.rotation.z = (i ? -1 : 1) * (0.1 + ease(k) * 2.0 + Math.sin(k * Math.PI) * 0.15)));
    },
  };
}
export const CHESTS = { crate, strongbox, reliquary };
/** One chest, shut. */
export function makeChest(kind) {
  const c = (CHESTS[kind] || crate)();
  c.kind = kind;
  c.lock(0);
  c.crack(0, 0);
  // while it waits it is one piece: six of them on the bench would cost more than the room
  const moving = c.g;
  const still = frozen(moving);
  c.g = new T.Group().add(moving, still);
  c.wake = (on) => {
    moving.visible = on;
    still.visible = !on;
  };
  c.wake(false);
  return c;
}
/** All of them at rest, for the loading screen. */
export const oneOfEach = () => new T.Group().add(...Object.keys(CHESTS).map((k) => makeChest(k).g));
