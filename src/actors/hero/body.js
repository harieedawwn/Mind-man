// Under and over the cloak: wrapped legs, arms, tunic, straps, the sun clasp and its chain.
import { CLOTH, LEATHER, add, mix } from '../parts.js';
import { C, v3 } from './colours.js';
import { RIG } from './rig.js';
const { J } = RIG;

export function legs(f) {
  for (const s of ['_l', '_r']) {
    const [hip, knee, ankle] = ['thigh', 'calf', 'foot'].map((n) => J[n + s]);
    const bones = ['pelvis', 'thigh' + s, 'calf' + s, 'foot' + s];
    f.loft(
      [
        [add(hip, 0, 0.04, 0), 0.075, 0.08],
        [mix(hip, knee, 0.6), 0.068, 0.07],
        [mix(knee, ankle, 0.25), 0.056, 0.058],
      ],
      { n: 8, flip: true, c: C.trouser, s: CLOTH, bones },
    );
    const wraps = [0.2, 0.42, 0.62, 0.82, 1.02].map((t, i) => [
      mix(knee, ankle, t),
      0.06 - i * 0.004,
      0.062 - i * 0.004,
      i % 2 ? C.wrap : C.boot,
    ]);
    f.loft(wraps, { n: 8, flip: true, c: C.boot, s: CLOTH, bones: ['calf' + s, 'foot' + s] });
    const h = (z, y) => v3(ankle.x, y, ankle.z + z);
    const shoe = [
      [h(-0.065, 0.035), 0.03, 0.032],
      [h(-0.02, 0.046), 0.05, 0.046],
      [h(0.05, 0.036), 0.055, 0.036],
      [h(0.11, 0.026), 0.046, 0.026],
      [h(0.165, 0.022), 0.012, 0.012],
    ];
    f.loft(shoe, { n: 8, flip: true, c: C.boot, s: LEATHER, bones: ['foot' + s, 'ball' + s], ref: [0, 1, 0] });
  }
}
export function arms(f) {
  for (const s of ['_l', '_r']) {
    const [shoulder, elbow, wrist] = ['upperarm', 'lowerarm', 'hand'].map((n) => J[n + s]);
    const out = s === '_l' ? 1 : -1;
    const bones = ['upperarm' + s, 'lowerarm' + s];
    f.loft(
      [
        [shoulder, 0.055, 0.055],
        [mix(shoulder, elbow, 0.6), 0.05, 0.05],
        [mix(elbow, wrist, 0.3), 0.046, 0.046],
      ],
      { n: 7, flip: true, c: C.mantle, s: CLOTH, bones },
    );
    f.loft(
      [
        [mix(elbow, wrist, 0.25), 0.05, 0.05],
        [mix(elbow, wrist, 0.95), 0.038, 0.038],
      ],
      { n: 7, flip: true, c: C.leather, s: LEATHER, bones: 'lowerarm' + s },
    );
    const hand = [
      [add(wrist, -0.01 * out, 0, 0), 0.034, 0.038],
      [add(wrist, 0.035 * out, 0, 0), 0.055, 0.062],
      [add(wrist, 0.08 * out, 0, 0), 0.046, 0.056],
      [add(wrist, 0.1 * out, 0, 0), 0.014, 0.02],
    ];
    f.box([wrist.x + 0.05 * out, wrist.y + 0.02, wrist.z + 0.062], [0.05, 0.036, 0.05], C.glove, LEATHER, 'hand' + s, [0, 0.5 * out, 0]); // thumb
    f.loft(hand, { n: 7, flip: true, c: C.glove, s: LEATHER, bones: 'hand' + s });
  }
}
export function torso(f) {
  const bones = ['pelvis', 'spine_01', 'spine_02', 'spine_03'];
  const rings = [
    [[0, 0.38, -0.02], 0.15, 0.12],
    [[0, 0.5, -0.015], 0.15, 0.12],
    [[0, 0.7, 0], 0.155, 0.12],
    [[0, 0.86, -0.01], 0.13, 0.11],
    [[0, 0.93, -0.02], 0.08, 0.08],
  ];
  f.loft(rings, { n: 12, up: 1, c: C.tunic, s: CLOTH, bones });
  f.loft(
    [
      [[0, 0.545, -0.012], 0.158, 0.128],
      [[0, 0.5, -0.015], 0.16, 0.13],
    ],
    { n: 12, up: 1, open: 1, flip: true, c: C.leatherDark, s: LEATHER, bones },
  );
}
/** Straps over the mantle, their buckles, the sun clasp and one thick chain: few shapes, so nothing shimmers. */
export function gear(f) {
  const chest = 'spine_03';
  const path = (x, z) => [
    [x * 0.8, 0.95, -0.17],
    [x * 0.9, 0.965, -0.06],
    [x, 0.945, 0.07],
    [x * 1.08, 0.88, 0.19 + z],
    [x * 1.12, 0.79, 0.25 + z],
    [x * 1.12, 0.71, 0.27 + z],
  ];
  for (const k of [1, -1]) {
    const strip = path(0.2, 0.012);
    const side = (w, up) => strip.map(([x, y, z], i) => v3((x + w) * k, y + (i < 4 ? up : up * 0.3), z + (i > 2 ? up : 0)));
    f.net([side(-0.032, 0), side(-0.03, 0.016), side(0.03, 0.016), side(0.032, 0)], () => C.leather, chest, {
      flat: true,
      flip: k > 0,
      s: LEATHER,
    });
    f.box([0.222 * k, 0.8, 0.277], [0.086, 0.07, 0.022], C.gold, LEATHER, chest, [-0.55, 0, 0]);
    f.box([0.222 * k, 0.802, 0.286], [0.046, 0.034, 0.02], C.leatherDark, LEATHER, chest, [-0.55, 0, 0]);
  }
  const sun = (r, z) =>
    Array.from({ length: 10 }, (_, i) =>
      v3(0.1 + Math.sin(i * 0.628) * r, 0.855 + Math.cos(i * 0.628) * r * 0.9, 0.245 + z - Math.cos(i * 0.628) * r * 0.45),
    );
  f.net(
    [sun(0.054, -0.02), sun(0.054, 0.012), sun(0.036, 0.02), sun(0.034, 0.012), sun(0, 0.018)],
    (j) => (j === 2 ? C.goldDark : C.gold),
    chest,
    { loop: true, flat: true, s: LEATHER },
  );
  const chain = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    return [[0.11 + t * 0.1, 0.815 - Math.sin(t * Math.PI) * 0.075 - t * 0.03, 0.29 + Math.sin(t * Math.PI) * 0.015], 0.011, 0.011];
  });
  f.loft(chain, { n: 5, flip: true, c: C.gold, s: LEATHER, bones: chest });
}
