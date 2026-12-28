// Cast A. What shut the treasure in has stood up and walks: a door, a padlock, a ring of keys, a key. Face: one lit keyhole.
import * as T from 'three';
import { Forge } from '../forge.js';
import {
  BROAD,
  CORE,
  FLEX,
  S,
  SIDE,
  TAU,
  arms,
  box,
  held,
  hoop,
  legs,
  mark,
  moved,
  plate,
  rod,
  solid,
  thing,
  tipped,
  tube,
  v,
} from '../kit.js';
const [X, Y] = [v(1, 0, 0), v(0, 1, 0)];
const C = { iron: '#3f4450', light: '#737b88', dark: '#23262e', oak: '#3a2c29', oak2: '#4a3833', bronze: '#8a6238', bronze2: '#5f4329' };
const iron = { s: S.iron };
/** Outline of a keyhole, r = radius of its round part. */
export const keyhole = (r) => [
  ...Array.from({ length: 9 }, (_, i) => {
    const a = -0.95 + (i / 8) * (Math.PI + 1.9);
    return [Math.cos(a) * r, Math.sin(a) * r];
  }),
  [-r * 0.95, -r * 3.1],
  [r * 0.95, -r * 3.1],
];

function door() {
  const f = new Forge();
  legs(f, [0.085, 0.07, 0.065], C.dark, { foot: 0.075, boot: C.iron });
  arms(f, [0.075, 0.055, 0.05, 0.08], C.iron, { hand: C.light, s: S.iron });
  tipped(f, 0.3, 1.1, () => {
    // one leaf of an arched pair, sawn through like a stable door: high on the hinge side, low where it met the other
    const [low, high] = ['pelvis', CORE];
    const leaf = (pts, y, bone) => plate(f, pts, X, Y, v(0, 0, -0.03), 0.17, C.oak, bone, { edge: C.light, bevel: 0.03, hub: [0, y], ...iron }); // prettier-ignore
    leaf([[-0.36, 0.3], [0.34, 0.3], [0.34, 0.98], [-0.36, 0.98]], 0.64, low); // prettier-ignore
    leaf([[-0.36, 0.94], [0.34, 0.94], [0.34, 1.62], [0.27, 1.86], [0.12, 2.08], [-0.1, 2.26], [-0.36, 2.36]], 1.4, high); // prettier-ignore
    const board = (x, from, to, slant, bone) => solid(f, [box(from, 0.09, 0.115, { x, z: -0.03, cut: 0.012 }), box(to, 0.09, 0.115, { x, z: -0.03, cut: 0.012, tilt: [0, slant] })], x ? C.oak2 : C.oak, bone); // prettier-ignore
    for (const [x, up] of [
      [-0.24, 2.24],
      [0.02, 2.08],
      [0.22, 1.84],
    ]) {
      // prettier-ignore
      board(x, 0.36, 0.93, 0, low);
      board(x, 0.99, up, -0.7, high);
    }
    const strap = (y, bone) => {
      const long = y > 1 ? 0.14 : 0.3;
      const band = { x: (long - 0.52) / 2, z: -0.03, cut: 0.02 };
      solid(f, [box(y - 0.06, (0.52 + long) / 2, 0.14, band), box(y + 0.06, (0.52 + long) / 2, 0.14, band)], C.iron, bone, iron);
      tube(f, [v(-0.52, y - 0.17, -0.03), v(-0.52, y + 0.17, -0.03)], [0.075, 0.075], C.light, bone, iron);
    };
    strap(0.62, low);
    f.loose(() => strap(1.95, high));
    // the lock case stands out like a brow and looks up at the camera
    const up = v(0, 0.86, -0.5).normalize();
    solid(f, [box(1.16, 0.21, 0.02, { x: 0.02, z: 0.08, cut: 0.01 }), box(1.3, 0.23, 0.11, { x: 0.02, z: 0.14, cut: 0.03 }), box(1.76, 0.17, 0.02, { x: 0.02, z: 0.08, cut: 0.01 })], C.dark, high, iron); // prettier-ignore
    mark(f, keyhole(0.092), X, up, v(0.02, 1.58, 0.185), high);
  });
  // his sword is the bar that held the door
  rod(f, '_r', -0.4, 0.2, 0.026, C.dark);
  held(f, '_r', [[-0.085, 0.16], [0.085, 0.16], [0.085, 1.5], [-0.085, 1.68]], 0.06, C.light, { edge: C.iron, ...iron }); // prettier-ignore
  held(
    f,
    '_r',
    [
      [-0.15, 0.1],
      [0.15, 0.1],
      [0.15, 0.22],
      [-0.15, 0.22],
    ],
    0.11,
    C.iron,
    iron,
  );
  return f.build();
}
function padlock() {
  const f = new Forge(BROAD);
  legs(f, [0.13, 0.11, 0.1], C.dark, { foot: 0.115, boot: C.iron });
  arms(f, [0.12, 0.1, 0.1, 0.16], C.dark, { hand: C.iron, s: S.iron });
  // laminated: thick plates riveted into one block
  const slab = (y, h, w, d, c, bone) => solid(f, [box(y, w - 0.02, d - 0.02, { cut: 0.13 }), box(y + 0.02, w, d, { cut: 0.13 }), box(y + h - 0.02, w, d, { cut: 0.13 }), box(y + h, w - 0.02, d - 0.02, { cut: 0.13 })], c, bone, iron); // prettier-ignore
  [[0.5, 0.42, 0.27, 'pelvis'], [0.69, 0.49, 0.32, 'spine_01'], [0.88, 0.52, 0.34, 'spine_01'], [1.07, 0.53, 0.34, CORE], [1.26, 0.52, 0.33, CORE]].forEach(([y, w, d, bone], i) => slab(y, 0.185, w, d, i % 2 ? C.bronze2 : C.bronze, bone)); // prettier-ignore
  // sloping brow with the keyhole, where the camera sees it
  solid(f, [box(1.43, 0.47, 0.29, { cut: 0.12 }), box(1.64, 0.34, 0.13, { z: -0.12, cut: 0.06 })], C.iron, 'spine_03', iron);
  // the cylinder of the lock turns with his look: bent double he still has his keyhole on you
  tube(f, [v(-0.2, 1.5, 0.0), v(-0.17, 1.5, 0.0), v(0.17, 1.5, 0.0), v(0.2, 1.5, 0.0)], [0.2, 0.24, 0.24, 0.2], C.dark, 'head', { n: 10, ref: Y, ...iron }); // prettier-ignore
  const up = v(0, 0.62, -0.5).normalize();
  mark(f, keyhole(0.085), X, up, v(0, 1.71, 0.185), 'head');
  // the shackle rises over him like hunched shoulders and comes down first when he charges. It is open: one leg is out of the block
  const at = v(0, 1.56, -0.12);
  const over = v(0, 0.86, -0.5).normalize();
  const low = (x, d) =>
    at
      .clone()
      .add(v(x, 0, 0))
      .addScaledVector(over, d);
  const arch = (from, to) => hoop(f, at, 0.4, 0.09, X, over, C.light, 'spine_03', { from, to, squash: 1.3, n: 7, m: 6, ...iron });
  arch(Math.PI * 0.42, Math.PI);
  f.loose(() => {
    arch(0, Math.PI * 0.42);
    tube(f, [low(0.4, 0.02), low(0.4, 0.0)], [0.09, 0.075], C.light, 'spine_03', iron);
  });
  tube(f, [low(-0.4, 0.02), low(-0.4, -0.25)], [0.09, 0.09], C.light, 'spine_03', iron);
  return f.build();
}
const LIES = [-1.32, 0.16, 0]; // the ring round his waist, a little askew
/** One key on the ring, hanging down and a little outward. The ring lies in x and y; down is -z. */
function keyOn(f, a, R, long, c, k, bone = 'root') {
  const side = v(-Math.sin(a), Math.cos(a), 0).multiplyScalar(k);
  const d = v(Math.cos(a) * 0.75, Math.sin(a) * 0.75, -0.66).normalize();
  const from = v(Math.cos(a) * R, Math.sin(a) * R, 0);
  const at = (r) => from.clone().addScaledVector(d, r);
  hoop(f, at(0.17), 0.15, 0.05, d, side, c, bone, { n: 9, m: 4, ...iron });
  tube(f, [at(0.3), at(long)], [0.055, 0.05], c, bone, { n: 5, ...iron });
  const bit = (r, w) => plate(f, [[0, r], [w, r], [w, r + 0.11], [0, r + 0.11]], side, d, from, 0.065, c, bone, { bevel: 0.01, ...iron }); // prettier-ignore
  bit(long - 0.13, 0.25);
  bit(long - 0.31, 0.18);
}
/** He hangs through the ring at his waist; three great keys, bunched on one side. */
function ringOfKeys(whole) {
  const f = new Forge();
  hoop(f, v(0, 0, 0), 0.66, 0.075, X, Y, C.light, 'root', { n: 22, ...iron });
  keyOn(f, -0.5, 0.66, 0.85, C.bronze, 1);
  keyOn(f, 0.1, 0.66, 0.68, C.light, -1);
  if (whole) keyOn(f, 0.75, 0.66, 0.95, C.light, 1);
  return f.build();
}
function plateBody() {
  const f = new Forge();
  arms(f, [0.055, 0.04, 0.045, 0.06], C.iron, { hand: C.light, s: S.iron });
  tipped(f, 0.3, 1.45, () => {
    // the plate round a keyhole, folded into a body that ends in a point
    const row = (y, w, d) => [[w, -d * 0.4], [w * 0.55, d], [-w * 0.55, d], [-w, -d * 0.4], [-w * 0.5, -d], [w * 0.5, -d]].map(([x, z]) => v(x, y, z - 0.02)); // prettier-ignore
    const rows = [row(-0.25, 0.012, 0.012), row(0.3, 0.11, 0.09), row(0.62, 0.21, 0.13), row(0.8, 0.15, 0.12), row(1.2, 0.2, 0.14), row(1.42, 0.3, 0.16), row(1.62, 0.22, 0.15), row(1.95, 0.14, 0.12), row(2.12, 0.02, 0.02)]; // prettier-ignore
    solid(f, rows, (j) => (j === 2 || j === 4 ? C.bronze2 : C.bronze), ['pelvis', CORE, 'spine_03'], iron);
    mark(f, keyhole(0.082), X, v(0, 0.95, -0.1).normalize(), v(0, 1.72, 0.145), 'spine_03');
  });
  const lost = () => tipped(f, LIES[0], 0, () => keyOn(f, 0.75, 0.66, 0.95, C.light, 1, 'spine_03')); // the one that is missing on the ring later
  f.loose(() => moved(f, [0, 0.86, 0.01], lost), { spare: true });
  return f.build();
}
function key() {
  const f = new Forge();
  legs(f, [0.072, 0.055, 0.05], C.iron, { foot: 0.055, boot: C.iron });
  arms(f, [0.065, 0.05, 0.046, 0.065], C.dark, { hand: C.iron, s: S.iron });
  const spine = [v(0, 0.42, -0.02), v(0, 1.0, -0.03), v(0, 1.45, -0.04), v(0, 1.62, -0.03)];
  tube(f, spine, [0.075, 0.105, 0.12, 0.08], C.iron, ['pelvis', CORE, 'spine_03'], { n: 8, ...iron });
  for (const [y, r] of [[1.5, 0.14], [1.4, 0.11], [1.0, 0.1]]) tube(f, [v(0, y - 0.03, -0.035), v(0, y + 0.03, -0.035)], [r, r], C.light, y < 1.1 ? 'spine_01' : 'spine_03', { n: 8, ...iron }); // prettier-ignore
  // the teeth of the key stand out on one side like a torn coat
  const tooth = (y, h, w) => plate(f, [[0.02, y], [w, y], [w, y + h], [0.02, y + h]], X, Y, v(0, 0, -0.02), 0.07, C.light, 'pelvis', { edge: C.iron, ...iron }); // prettier-ignore
  tooth(0.6, 0.11, 0.22);
  tooth(0.42, 0.13, 0.34);
  f.loose(() => tooth(0.76, 0.14, 0.3));
  // the bow leans back, so that from above it is an open eye
  const up = v(0, 0.72, -0.69).normalize();
  const at = v(0, 1.8, -0.12);
  hoop(f, at, 0.215, 0.055, X, up, C.light, 'head', { n: 12, m: 5, squash: 1.15, ...iron });
  mark(f, keyhole(0.085), X, up, at.clone().addScaledVector(up, 0.08), 'head');
  plate(f, Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * TAU) * 0.18, Math.sin((i / 10) * TAU) * 0.21]), X, up, at.clone().add(v(0, -0.02, -0.02)), 0.02, '#000', 'head', { bevel: 0.002, s: S.glow, bare: true }); // prettier-ignore
  for (const [q] of SIDE) {
    rod(f, q, -0.1, 0.36, 0.022, C.light, { n: 5, ...iron });
    held(f, q, [[-0.03, 0.3], [0.05, 0.3], [0.07, 0.56], [0.27, 0.66], [0.3, 0.78], [-0.01, 0.7]], 0.03, C.light, { hub: [0.05, 0.62], s: S.iron, bevel: 0.012 }); // prettier-ignore
  }
  return f.build();
}
/** The ring lies round his waist, a little askew, and turns there. A key is gone once his armour is broken. */
function girdle(actor, line) {
  const worn = [true, false].map((whole) => {
    const o = thing(actor, line, whole ? 'keys' : 'fewer keys', () => ringOfKeys(whole));
    o.visible = whole;
    return o;
  });
  const lying = new T.Object3D();
  lying.position.set(0, -0.42, 0.02);
  lying.rotation.set(...LIES);
  const spins = new T.Object3D();
  spins.userData.speed = 0;
  spins.add(...worn);
  lying.add(spins);
  lying.userData = { spins, wear: ({ wounds }) => worn.forEach((o, i) => (o.visible = wounds > 1 === !!i)) };
  actor.bone.spine_03.add(lying);
  return lying;
}
export default {
  headsman: { shape: door, hull: [0.4, 0.2, 0.3, 2.2] },
  ram: { shape: padlock, rig: BROAD, hull: [0.53, 0.34, 0.45, 1.6] },
  lodestar: { shape: plateBody, decor: girdle },
  shade: { shape: key },
};
