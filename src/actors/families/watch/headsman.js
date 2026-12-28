// Shape of the Headsman: tall iron hood, long black robe split by a dark red apron, a sword longer than he is.
import { Forge, J } from '../../forge.js';
import { CLOTH, LEATHER, IRON, GLOW, add, SIDES, fold, grip, limbs, torso, HEAD } from '../../parts.js';

export function shape() {
  const f = new Forge(),
    robe = '#26272d',
    robeD = '#17181c',
    red = '#6e1f1c',
    iron = '#7d838a';
  limbs(f, {
    leg: 0.085,
    arm: 0.062,
    hand: 1.1,
    trouser: '#1c1d21',
    boot: '#25211f',
    sleeve: robe,
    bracer: iron,
    bracerS: IRON,
    glove: '#201d1c',
  });
  torso(f, { w: 0.18, d: 0.135, c: robe, belt: '#2f2926' });
  const pz = J.pelvis.z;
  f.loft(
    [
      [[0, 1.06, pz], 0.175, 0.14, '#3a322d', LEATHER],
      [[0, 0.98, pz], 0.185, 0.145, robe],
      [[0, 0.7, pz], 0.255, 0.215, robe],
      [[0, 0.4, pz], 0.3, 0.27, robe],
      [[0, 0.16, pz], 0.335, 0.3, robeD],
    ],
    {
      n: 20,
      up: 1,
      open: 1,
      c: robe,
      s: CLOTH,
      shape: fold(6, 0.09),
      bones: ['pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'],
      drop: (a, v) => (v === 1 ? Math.sin(a * 11) * 0.03 : 0),
    },
  );
  f.loft(
    [
      [[0, 1.05, pz + 0.12], 0.075, 0.03, red],
      [[0, 0.75, pz + 0.225], 0.095, 0.022, red],
      [[0, 0.45, pz + 0.285], 0.115, 0.02, red],
      [[0, 0.24, pz + 0.32], 0.125, 0.018, '#451312'],
    ],
    { n: 8, up: 1, c: red, s: CLOTH, bones: ['pelvis', 'thigh_l', 'thigh_r'], shape: fold(3, 0.05) },
  );
  const shoulder = (s, k) => {
    for (let i = 0; i < 3; i++) {
      const u = J['upperarm' + s];
      f.loft(
        [
          [[u.x - k * 0.035 + k * i * 0.03, u.y + 0.1 - i * 0.055, u.z], 0.035, 0.05, iron],
          [[u.x + k * (0.02 + i * 0.028), u.y + 0.075 - i * 0.06, u.z], 0.1, 0.115, iron],
          [[u.x + k * (0.045 + i * 0.026), u.y + 0.015 - i * 0.062, u.z], 0.112 - i * 0.008, 0.128 - i * 0.01, '#565b61'],
        ],
        { n: 10, up: 1, open: 1, c: iron, s: IRON, bones: i ? 'upperarm' + s : 'clavicle' + s },
      );
    }
  };
  shoulder('_r', -1);
  f.loose(() => shoulder('_l', 1));
  const h = HEAD(),
    n = J.neck_01;
  f.loft(
    [
      [[0, n.y - 0.13, n.z + 0.01], 0.2, 0.15, robeD],
      [[0, n.y - 0.04, n.z + 0.01], 0.145, 0.125, robe],
      [add(h, 0, -0.08, 0), 0.105, 0.115, robe],
    ],
    { n: 12, up: 1, open: 1, c: robe, s: CLOTH, bones: ['spine_03', 'neck_01', 'head'] },
  );
  f.loft(
    [
      [add(h, 0, -0.15, 0.03), 0.075, 0.1, '#4d5257'],
      [add(h, 0, -0.1, 0.015), 0.112, 0.136, iron],
      [add(h, 0, 0.02, 0.008), 0.122, 0.146, iron],
      [add(h, 0, 0.13, 0.0), 0.12, 0.142, iron],
      [add(h, 0, 0.18, -0.005), 0.1, 0.118, '#8d949b'],
      [add(h, 0, 0.19, -0.005), 0.02, 0.03, '#8d949b'],
    ],
    { n: 8, up: 1, c: iron, s: IRON, bones: 'head', turn: Math.PI / 8 },
  );
  f.plate(
    [
      [0.16, -0.02],
      [0.13, 0.17],
      [0.03, 0.3],
      [-0.14, 0.34],
      [-0.25, 0.22],
      [-0.2, 0.0],
      [-0.15, -0.12],
    ],
    [0, 0, 1],
    [0, 1, 0],
    add(h, 0, 0.05, 0),
    0.03,
    '#565b61',
    IRON,
    'head',
    0.6,
  ); // crest
  f.box(add(h, 0, 0.03, 0.128), [0.135, 0.02, 0.03], '#ff5a2a', GLOW, 'head');
  f.box(add(h, 0, -0.045, 0.136), [0.018, 0.13, 0.022], '#4d5257', IRON, 'head');
  const G = grip('_r'),
    at = (d) => G.o.clone().addScaledVector(G.up, d);
  f.loft(
    [
      [at(-0.34), 0.02, 0.02, '#3a2a20'],
      [at(0.12), 0.018, 0.018],
    ],
    { n: 6, c: '#3a2a20', s: LEATHER, bones: 'hand_r' },
  );
  f.loft(
    [
      [at(-0.4), 0.02, 0.02, iron],
      [at(-0.37), 0.042, 0.042],
      [at(-0.33), 0.02, 0.02],
    ],
    { n: 6, c: iron, s: IRON, bones: 'hand_r' },
  );
  f.plate(
    [
      [-0.2, -0.02],
      [0.2, -0.02],
      [0.23, 0.03],
      [-0.23, 0.03],
    ],
    G.out,
    G.up,
    at(0.13),
    0.05,
    '#565b61',
    IRON,
    'hand_r',
    0.8,
  );
  f.plate(
    [
      [-0.058, 0],
      [0.058, 0],
      [0.068, 0.6],
      [0.075, 1.32],
      [0.0, 1.52],
      [-0.075, 1.32],
      [-0.068, 0.6],
    ],
    G.out,
    G.up,
    at(0.16),
    0.034,
    '#aeb6bd',
    [0.95, 0.28, 0],
    'hand_r',
    0.35,
  );
  return f.build();
}
