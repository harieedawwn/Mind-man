// Shape of the thief: ash-white cloak over dark leather, the one pale figure in the room.
import { Forge, J } from '../forge.js';
import { CLOTH, LEATHER, SKINNY, add, fold, limbs, torso, HEAD, cape } from '../parts.js';

export function shape() {
  const f = new Forge(),
    cloak = '#cfd0c6',
    cloakD = '#8d918b',
    dark = '#2a2c31';
  limbs(f, {
    leg: 0.078,
    arm: 0.052,
    hand: 0.95,
    trouser: '#33353b',
    boot: '#3a2d26',
    sleeve: '#2d3036',
    bracer: '#5a4435',
    glove: '#2b2522',
  });
  torso(f, { w: 0.155, d: 0.115, c: '#30333a', belt: '#4b382c' });
  f.loft(
    [
      [[0, 1.02, J.pelvis.z], 0.158, 0.122, '#6b5140'],
      [[0, 0.965, J.pelvis.z], 0.162, 0.126, '#5a4334'],
    ],
    { n: 12, up: 1, open: 1, c: '#5a4334', s: LEATHER, bones: ['pelvis', 'spine_01'] },
  );
  f.loft(
    [
      [[0, 0.98, J.pelvis.z], 0.16, 0.125, dark],
      [[0, 0.8, J.pelvis.z], 0.2, 0.16, dark],
      [[0, 0.62, J.pelvis.z], 0.235, 0.19, '#1f2125'],
    ],
    {
      n: 14,
      up: 1,
      open: 1,
      c: dark,
      s: CLOTH,
      shape: fold(5, 0.1),
      bones: ['pelvis', 'thigh_l', 'thigh_r'],
      gap: (a, v) => Math.abs(Math.sin(a)) > 0.93 && v > 0.3,
    },
  );
  f.box(add(J.pelvis, -0.17, 0.0, 0.03), [0.07, 0.13, 0.11], '#5a4334', LEATHER, 'pelvis', [0, 0, 0.15]);
  // mantle, then hood with a deep opening
  const n = J.neck_01;
  f.loft(
    [
      [[0, n.y + 0.05, n.z + 0.01], 0.075, 0.085, cloak],
      [[0, n.y - 0.02, n.z], 0.15, 0.125, cloak],
      [[0, n.y - 0.075, n.z - 0.005], 0.235, 0.15, cloak],
      [[0, n.y - 0.15, n.z - 0.005], 0.285, 0.175, cloak],
      [[0, n.y - 0.25, n.z - 0.005], 0.29, 0.19, cloakD],
    ],
    {
      n: 20,
      up: 1,
      open: 1,
      c: cloak,
      s: CLOTH,
      shape: fold(5, 0.07),
      bones: ['spine_03', 'neck_01', 'clavicle_l', 'clavicle_r'],
      drop: (a, v) => (v === 1 ? Math.abs(Math.cos(a)) * 0.1 - Math.abs(Math.sin(a * 6)) * 0.03 : 0),
    },
  );
  const h = HEAD();
  f.loft(
    [
      [add(h, 0, -0.09, -0.02), 0.085, 0.1, cloakD],
      [add(h, 0, -0.02, 0.0), 0.118, 0.135, cloak],
      [add(h, 0, 0.06, -0.005), 0.122, 0.14, cloak],
      [add(h, 0, 0.13, -0.03), 0.095, 0.115, cloak],
      [add(h, 0, 0.17, -0.075), 0.045, 0.06, cloak],
      [add(h, 0, 0.165, -0.13), 0.012, 0.016, cloakD],
    ],
    { n: 12, up: 1, c: cloak, s: CLOTH, bones: 'head', gap: (a, v) => Math.sin(a) > 0.62 && v > 0.12 && v < 0.62 },
  );
  f.loft(
    [
      [add(h, 0, -0.08, 0.0), 0.07, 0.08, '#17181b'],
      [add(h, 0, 0.0, 0.012), 0.092, 0.1],
      [add(h, 0, 0.09, 0), 0.085, 0.1],
    ],
    { n: 10, up: 1, c: '#101114', s: SKINNY, bones: 'head' },
  );
  f.box(add(h, 0, 0.022, 0.108), [0.1, 0.014, 0.014], '#e8f4ff', [0, 1, 0.75], 'head');
  cape(f, { w0: 0.2, w1: 0.34, len: 1.02, c: cloak, d: cloakD, rag: 0.05 });
  return f.build();
}
