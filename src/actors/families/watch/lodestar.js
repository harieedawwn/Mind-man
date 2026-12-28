// Shape of the Lodestar: a floating priest in a closed robe with a blank mask.
import { Forge, J } from '../../forge.js';
import { CLOTH, BRONZE, mix, add, SIDES, fold, limbs, torso, HEAD } from '../../parts.js';

const SPIKE = Math.PI / 4; // between two thorns of the ring
/** Which part of the ring breaks off, from and to, and where its middle is in the resting body. */
export const BREAK = [-0.2, 1.5];
const RING = [0, J.spine_03.y + 0.34, J.spine_03.z - 0.3];

export function shape() {
  const f = new Forge(),
    robe = '#22344a',
    robeD = '#121c2a',
    gold = '#b9935a',
    pz = J.pelvis.z;
  limbs(f, {
    leg: 0.06,
    arm: 0.05,
    hand: 1.05,
    trouser: robeD,
    boot: robeD,
    sleeve: robe,
    bracer: gold,
    bracerS: BRONZE,
    glove: '#c9c2b4',
  });
  torso(f, { w: 0.155, d: 0.12, c: robe, belt: gold });
  f.loft(
    [
      [[0, 1.08, pz], 0.15, 0.118, gold, BRONZE],
      [[0, 1.0, pz], 0.158, 0.125, robe],
      [[0, 0.7, pz], 0.2, 0.17, robe],
      [[0, 0.35, pz], 0.25, 0.225, robe],
      [[0, 0.02, pz - 0.02], 0.3, 0.28, robeD],
      [[0, -0.18, pz - 0.08], 0.24, 0.24, robeD],
    ],
    {
      n: 22,
      up: 1,
      open: 1,
      c: robe,
      s: CLOTH,
      shape: fold(7, 0.1),
      bones: ['pelvis', 'thigh_l', 'thigh_r'],
      drop: (a, v) => (v === 1 ? Math.sin(a * 9) * 0.09 : 0),
    },
  );
  for (const [s] of SIDES) {
    const la = J['lowerarm' + s],
      ha = J['hand' + s];
    f.loft(
      [
        [mix(la, ha, -0.1), 0.066, 0.07, robe],
        [mix(la, ha, 0.5), 0.1, 0.12, robe],
        [mix(la, ha, 0.95), 0.13, 0.18, robeD],
      ],
      { n: 12, open: 1, c: robe, s: CLOTH, bones: ['upperarm' + s, 'lowerarm' + s], shape: fold(4, 0.06) },
    );
  }
  const n = J.neck_01,
    h = HEAD();
  f.loft(
    [
      [[0, n.y + 0.03, n.z], 0.09, 0.095, gold],
      [[0, n.y - 0.05, n.z], 0.2, 0.15, gold],
      [[0, n.y - 0.14, n.z + 0.01], 0.215, 0.165, '#7a5e38'],
    ],
    { n: 14, up: 1, open: 1, c: gold, s: BRONZE, bones: ['spine_03', 'neck_01'] },
  );
  f.loft(
    [
      [add(h, 0, -0.1, -0.01), 0.09, 0.105, robeD],
      [add(h, 0, 0.0, -0.01), 0.12, 0.135, robe],
      [add(h, 0, 0.1, -0.02), 0.115, 0.13, robe],
      [add(h, 0, 0.165, -0.035), 0.075, 0.09, robe],
      [add(h, 0, 0.19, -0.06), 0.015, 0.02, robe],
    ],
    { n: 12, up: 1, c: robe, s: CLOTH, bones: 'head' },
  );
  f.loft(
    [
      [add(h, 0, -0.13, 0.085), 0.02, 0.02, '#e4dcc8'],
      [add(h, 0, -0.07, 0.085), 0.064, 0.05],
      [add(h, 0, 0.02, 0.085), 0.084, 0.06],
      [add(h, 0, 0.1, 0.075), 0.07, 0.055],
      [add(h, 0, 0.15, 0.06), 0.03, 0.03],
    ],
    { n: 12, up: 1, c: '#e4dcc8', s: [0.1, 0.35, 0], bones: 'head' },
  );
  for (const k of [-1, 1]) f.box(add(h, k * 0.034, 0.02, 0.14), [0.034, 0.01, 0.012], '#10141a', CLOTH, 'head', [0, k * 0.35, 0]);
  // a quarter of the ring he wears (index.js), for the moment it breaks off
  const at = (a, r = 0.98) => [RING[0] + Math.cos(a) * r, RING[1] + Math.sin(a) * r, RING[2]];
  const arc = Array.from({ length: 10 }, (_, i) => [at(BREAK[0] + ((BREAK[1] - BREAK[0]) * i) / 9), 0.055, 0.055]);
  const thorn = (a, long) => [[at(a, 1), 0.06, 0.06], [at(a, 1 + long), 0.008, 0.008]]; // prettier-ignore
  f.loose(
    () => {
      f.loft(arc, { n: 6, c: '#8a7350', s: BRONZE, bones: 'spine_03' });
      for (let a = Math.ceil(BREAK[0] / SPIKE) * SPIKE; a < BREAK[1]; a += SPIKE)
        f.loft(thorn(a, 0.45), { n: 5, c: '#8a7350', s: BRONZE, bones: 'spine_03' });
    },
    { spare: true },
  );
  return f.build();
}
