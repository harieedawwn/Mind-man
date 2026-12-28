// Shape of the Ram: a wall of bronze and hide, horns first.
import { Forge, J } from '../../forge.js';
import { CLOTH, BRONZE, GLOW, add, SIDES, limbs, torso, HEAD } from '../../parts.js';

export function shape() {
  const f = new Forge(),
    bronze = '#9a7142',
    bronzeD = '#5d4128',
    hide = '#3b302a',
    fur = '#574536';
  limbs(f, {
    leg: 0.118,
    arm: 0.092,
    hand: 1.5,
    trouser: '#2f2824',
    boot: '#2a211c',
    sleeve: '#4a3c33',
    bracer: bronze,
    bracerS: BRONZE,
    glove: '#2a211c',
  });
  torso(f, { w: 0.275, d: 0.215, c: hide, belt: '#2a211c' });
  const pz = J.pelvis.z,
    sp = J.spine_03; // layered chest and back plates
  f.loft(
    [
      [[0, 1.1, pz], 0.24, 0.205, bronzeD],
      [[0, 1.2, pz + 0.01], 0.285, 0.24, bronze],
      [[0, 1.33, pz + 0.015], 0.325, 0.265, bronze],
      [[0, 1.45, pz + 0.005], 0.3, 0.23, bronze],
      [[0, 1.52, pz - 0.01], 0.19, 0.15, bronzeD],
    ],
    { n: 14, up: 1, open: 1, c: bronze, s: BRONZE, bones: ['spine_01', 'spine_02', 'spine_03'], power: 0.8 },
  );
  for (let i = 0; i < 3; i++)
    f.loft(
      [
        [[0, 1.06 - i * 0.12, pz], 0.232 + i * 0.022, 0.195 + i * 0.024, bronze],
        [[0, 0.93 - i * 0.12, pz], 0.262 + i * 0.024, 0.226 + i * 0.026, bronzeD],
      ],
      {
        n: 14,
        up: 1,
        open: 1,
        c: bronze,
        s: BRONZE,
        bones: ['pelvis', 'thigh_l', 'thigh_r'],
        power: 0.85,
        gap: (a) => i > 0 && Math.abs(Math.cos(a * 1)) < 0.13,
      },
    );
  const shoulder = (s, k) => {
    const u = J['upperarm' + s];
    for (let i = 0; i < 3; i++)
      f.loft(
        [
          [[u.x - k * 0.06 + k * i * 0.03, u.y + 0.19 - i * 0.075, u.z], 0.05, 0.07, bronze],
          [[u.x + k * (0.02 + i * 0.03), u.y + 0.15 - i * 0.08, u.z], 0.165, 0.19, bronze],
          [[u.x + k * (0.06 + i * 0.03), u.y + 0.045 - i * 0.085, u.z], 0.185 - i * 0.015, 0.21 - i * 0.02, bronzeD],
        ],
        { n: 12, up: 1, open: 1, c: bronze, s: BRONZE, bones: i ? 'upperarm' + s : 'clavicle' + s },
      );
  };
  shoulder('_r', -1);
  f.loose(() => shoulder('_l', 1));
  f.loft(
    [
      [[0, sp.y + 0.33, pz - 0.05], 0.13, 0.13, fur],
      [[0, sp.y + 0.27, pz - 0.06], 0.25, 0.21, fur],
      [[0, sp.y + 0.16, pz - 0.07], 0.33, 0.25, fur],
      [[0, sp.y + 0.05, pz - 0.08], 0.31, 0.25, '#33281f'],
    ],
    {
      n: 26,
      up: 1,
      open: 1,
      c: fur,
      s: CLOTH,
      bones: ['spine_03', 'clavicle_l', 'clavicle_r'],
      shape: (a, v) => 1 + (Math.sin(a * 13) * 0.05 + Math.sin(a * 7) * 0.04) * v,
      drop: (a, v) => (v === 1 ? Math.sin(a * 13) * 0.05 : 0),
    },
  );
  const h = add(HEAD(), 0, -0.03, 0.05); // wedge helm
  f.loft(
    [
      [add(h, 0, -0.12, 0.02), 0.11, 0.13, bronzeD],
      [add(h, 0, -0.03, 0.03), 0.135, 0.165, bronze],
      [add(h, 0, 0.07, 0.01), 0.135, 0.16, bronze],
      [add(h, 0, 0.155, -0.02), 0.085, 0.11, bronze],
      [add(h, 0, 0.185, -0.03), 0.02, 0.03, bronze],
    ],
    { n: 10, up: 1, c: bronze, s: BRONZE, bones: 'head', shape: (a) => 1 + Math.max(0, Math.sin(a)) ** 6 * 0.28 },
  );
  f.box(add(h, 0.065, 0.02, 0.165), [0.055, 0.016, 0.03], '#ff7a2a', GLOW, 'head', [0, 0.5, -0.25]);
  f.box(add(h, -0.065, 0.02, 0.165), [0.055, 0.016, 0.03], '#ff7a2a', GLOW, 'head', [0, -0.5, 0.25]);
  for (const [, k] of SIDES) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        a = 1.35 + t * 5.0,
        r = 0.19 - t * 0.075,
        q = 0.078 * (1 - t) ** 0.7 + 0.006;
      pts.push([add(h, k * (0.1 + t * 0.19), 0.02 + Math.sin(a) * r, -0.05 + Math.cos(a) * r), q, q, i % 2 ? '#a2937a' : '#b8a88c']);
    }
    f.loft(pts, { n: 8, c: '#b8a88c', s: [0, 0.55, 0], bones: 'head', ref: [1, 0, 0] });
  }
  return f.build();
}
