// The Warden, the first thief: the bag he would not put down has closed over him like a wave, and what is left of the thief carries it round.
// Under it the hero's things, worn out: teal cloak with yellow lining, wrapped legs, sun clasp, the bent tip of the hood, one tall white eye.
import { Forge } from '../forge.js';
import { BROAD, PULLED, S, TAU, arms, box, held, legs, mark, plate, ring, rod, solid, tipped, tube, v } from '../kit.js';
const [X, Y] = [v(1, 0, 0), v(0, 1, 0)];
const C = { bag: '#5f4230', bag2: '#46301f', strap: '#2b2019', buckle: '#b88a3e', teal: '#1f5a5a', teal2: '#143c40', lining: '#a8843a', wrap: '#8b7f6c', wood: '#4b3222', wood2: '#6a482c', iron: '#4a505b', iron2: '#7d8591' }; // prettier-ignore
const iron = { s: S.iron };
export const rig = BROAD;
/** Half width, front, from, to: his hands stay outside of this. */
export const hull = [0.46, 0.36, 0.7, 1.6];
const FACE = PULLED(1.2, 1.7, 0.6);

/** A chest that pushes its corner out of the bag. */
function chest(f, x, y, z, [w, h, d], twist, lean) {
  const o = { x, z, cut: 0.012, twist, tilt: lean };
  solid(f, [box(y - h, w, d, o), box(y + h * 0.4, w, d, o)], C.wood2, 'spine_03');
  solid(f, [box(y + h * 0.4, w * 1.05, d * 1.08, o), box(y + h, w, d * 0.7, o)], C.wood, 'spine_03');
  for (const k of [-0.55, 0.55]) {
    const at = { ...o, x: x + Math.cos(twist) * w * k, z: z + Math.sin(twist) * w * k };
    solid(f, [box(y - h * 1.03, 0.03, d * 1.06, at), box(y + h * 0.5, 0.03, d * 1.16, at), box(y + h * 1.06, 0.03, d * 0.72, at)], C.buckle, 'spine_03'); // prettier-ignore
  }
}
const lidded = (a, b, n = 14) =>
  Array.from({ length: n }, (_, i) => {
    const x = Math.cos((i / n) * TAU) * a;
    return [x, Math.min(Math.sin((i / n) * TAU) * b, b * 0.55 - x * 0.5)];
  });
export function shape() {
  const f = new Forge(rig);
  legs(f, [0.1, 0.075, 0.07], C.wrap, { foot: 0.085, boot: C.bag2 });
  arms(f, [0.085, 0.065, 0.06, 0.09], C.teal, { hand: C.wrap });
  // the cloak: torn, short in front, the lining still shows
  const torn = (deep) => (a, k) => 1 + (k % 2) * deep;
  const hips = ['pelvis', 'thigh_l', 'thigh_r', 'spine_01'];
  solid(f, [ring(0.3, 0.42, 0.36, { n: 14, z: -0.06, shape: torn(0.14) }), ring(0.36, 0.41, 0.35, { n: 14, z: -0.06, shape: torn(0.12) }), ring(0.66, 0.36, 0.31, { n: 14, z: -0.05 }), ring(0.95, 0.3, 0.26, { n: 14, z: -0.04 })], (j) => (j === 0 ? C.lining : j === 1 ? C.teal2 : C.teal), hips); // prettier-ignore
  tipped(f, 0.2, 1.2, () => {
    // the bag: the hero's tall box, swollen until it stands over its owner and leans out above his head
    const o = { n: 12, power: 0.75 };
    const lump = (list) => (a, k) => 1 + list[k % list.length];
    const bag = [
      ring(0.62, 0.3, 0.26, { ...o, z: -0.06 }),
      ring(0.74, 0.44, 0.38, { ...o, z: -0.06, tilt: [-0.08, 0.05], shape: lump([0.05, -0.04, 0.03]) }),
      ring(1.12, 0.5, 0.43, { ...o, z: -0.06, shape: lump([0.04, -0.06, 0.05, -0.02]) }),
      ring(1.5, 0.49, 0.42, { ...o, z: -0.08, tilt: [0, -0.06], shape: lump([-0.03, 0.04, 0.02]) }),
      ring(2.05, 0.46, 0.33, { ...o, z: -0.24, tilt: [-0.12, 0.05], shape: lump([0.06, -0.05]) }),
      ring(2.42, 0.36, 0.26, { ...o, z: -0.34, tilt: [-0.2, 0.1] }),
      ring(2.6, 0.15, 0.12, { ...o, z: -0.38, tilt: [-0.2, 0.1] }),
    ];
    solid(f, bag, (j) => (j < 1 || j === 5 ? C.bag2 : C.bag), FACE);
    // one belt with the old buckle still tries to hold it shut
    const run = [v(-0.27, 0.74, 0.31), v(-0.27, 1.12, 0.36), v(-0.27, 1.5, 0.33), v(-0.26, 2.05, 0.08), v(-0.22, 2.42, -0.08)];
    tube(f, run, run.map(() => [0.06, 0.04]), C.strap, FACE, { n: 4, ref: v(0, 0, 1) }); // prettier-ignore
    plate(f, [[-0.09, -0.07], [0.09, -0.07], [0.09, 0.07], [-0.09, 0.07]], X, Y, v(-0.27, 1.0, 0.38), 0.05, C.buckle, FACE, iron); // prettier-ignore
    // his own hood is still round his face, with the bent tip; the bag has grown up to its rim and over it. The scarf hangs straight below
    const up = v(0, 0.87, -0.5).normalize();
    plate(f, [[-0.27, -0.2], [0.27, -0.2], [0.3, 0.05], [0.22, 0.3], [0.05, 0.5], [-0.19, 0.31], [-0.3, 0.06]], X, up, v(0, 1.71, 0.25), 0.07, C.teal, FACE, { hub: [0, 0.05], bevel: 0.03, edge: C.teal2 }); // prettier-ignore
    plate(f, [[-0.2, -0.13], [-0.09, -0.17], [0.13, -0.16], [0.2, -0.08], [0.17, 0.17], [0.04, 0.27], [-0.13, 0.19]], X, up, v(0, 1.72, 0.29), 0.03, '#000', FACE, { bevel: 0.003, s: S.glow, bare: true }); // prettier-ignore
    mark(f, lidded(0.085, 0.17), X, up, v(0.02, 1.75, 0.31), FACE, { c: '#ffffff' });
    solid(f, [box(1.42, 0.25, 0.07, { z: 0.33, cut: 0.03 }), box(1.52, 0.23, 0.06, { z: 0.31, cut: 0.03 })], C.teal, FACE);
    // the sun he fastened his cloak with
    plate(f, Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * TAU) * (i % 2 ? 0.055 : 0.1), Math.sin((i / 16) * TAU) * (i % 2 ? 0.055 : 0.1)]), X, Y, v(0.01, 1.32, 0.39), 0.04, C.buckle, FACE, { hub: [0, 0], bevel: 0.012, ...iron }); // prettier-ignore
    const tip = [v(0.03, 2.0, 0.08), v(0.05, 2.18, 0.07), v(0.12, 2.32, 0.08), v(0.27, 2.36, 0.12)];
    tube(f, tip, [0.15, 0.1, 0.06, 0.012], C.teal, FACE, { n: 6 });
    f.loose(() => chest(f, -0.32, 2.2, -0.28, [0.22, 0.14, 0.15], 0.4, [0, 0.35]));
  });
  // the crowbar he came in with, as long as he is
  rod(f, '_r', -0.45, 0.3, 0.032, C.iron);
  held(f, '_r', [[-0.05, 0.2], [0.05, 0.2], [0.06, 1.3], [0.2, 1.52], [0.36, 1.5], [0.32, 1.62], [0.14, 1.68], [-0.05, 1.4]], 0.075, C.iron2, { edge: C.iron, hub: [0.02, 1.2], ...iron }); // prettier-ignore
  return f.build();
}
