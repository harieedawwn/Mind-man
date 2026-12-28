// Shape of the Shade: thin, torn, too long in the arm. White mask, two hooked blades.
import { Forge, J } from '../../forge.js';
import { CLOTH, LEATHER, add, SIDES, fold, grip, limbs, torso, HEAD, cape } from '../../parts.js';

export function shape() {
  const f = new Forge(),
    rag = '#2c2836',
    ragD = '#15131b',
    pz = J.pelvis.z;
  limbs(f, {
    leg: 0.058,
    arm: 0.042,
    hand: 0.95,
    trouser: ragD,
    boot: '#1c1820',
    sleeve: '#23202b',
    bracer: '#6b6356',
    bracerS: CLOTH,
    glove: '#3a3440',
  });
  torso(f, { w: 0.135, d: 0.1, c: '#23202b', belt: ragD });
  f.loft(
    [
      [[0, 1.04, pz], 0.14, 0.108, ragD],
      [[0, 0.8, pz], 0.185, 0.16, rag],
      [[0, 0.52, pz], 0.24, 0.22, ragD],
    ],
    {
      n: 18,
      up: 1,
      open: 1,
      c: rag,
      s: CLOTH,
      shape: fold(5, 0.14),
      bones: ['pelvis', 'thigh_l', 'thigh_r'],
      drop: (a, v) => (v === 1 ? -Math.abs(Math.sin(a * 5)) * 0.22 : 0),
      gap: (a, v) => v > 0.5 && Math.sin(a * 6) > 0.6,
    },
  );
  const n = J.neck_01,
    h = HEAD();
  f.loft(
    [
      [[0, n.y + 0.04, n.z], 0.085, 0.09, rag],
      [[0, n.y - 0.04, n.z], 0.175, 0.135, rag],
      [[0, n.y - 0.17, n.z], 0.235, 0.17, rag],
      [[0, n.y - 0.32, n.z], 0.245, 0.185, ragD],
    ],
    {
      n: 20,
      up: 1,
      open: 1,
      c: rag,
      s: CLOTH,
      shape: fold(5, 0.08),
      bones: ['spine_03', 'neck_01', 'upperarm_l', 'upperarm_r'],
      drop: (a, v) => (v === 1 ? -Math.abs(Math.sin(a * 6)) * 0.16 : 0),
    },
  );
  f.loft(
    [
      [add(h, 0, -0.1, -0.02), 0.09, 0.1, ragD],
      [add(h, 0, 0, -0.01), 0.112, 0.13, rag],
      [add(h, 0, 0.09, -0.02), 0.108, 0.125, rag],
      [add(h, 0, 0.16, -0.06), 0.06, 0.08, rag],
      [add(h, 0, 0.15, -0.15), 0.01, 0.02, ragD],
    ],
    { n: 12, up: 1, c: rag, s: CLOTH, bones: 'head' },
  );
  f.loft(
    [
      [add(h, 0, -0.17, 0.09), 0.008, 0.01, '#efe9dc'],
      [add(h, 0, -0.08, 0.09), 0.046, 0.045],
      [add(h, 0, 0.02, 0.085), 0.072, 0.058],
      [add(h, 0, 0.1, 0.07), 0.062, 0.052],
      [add(h, 0, 0.14, 0.05), 0.03, 0.03],
    ],
    { n: 10, up: 1, c: '#efe9dc', s: [0, 0.4, 0], bones: 'head' },
  );
  for (const k of [-1, 1]) f.box(add(h, k * 0.03, 0.02, 0.136), [0.02, 0.05, 0.012], '#08080a', CLOTH, 'head', [0, k * 0.4, k * 0.3]);
  for (const [s, k] of SIDES) {
    const G = grip(s),
      at = (d) => G.o.clone().addScaledVector(G.up, d);
    f.loft(
      [
        [at(-0.1), 0.014, 0.014, '#3a2f2a'],
        [at(0.08), 0.014, 0.014],
      ],
      { n: 6, c: '#3a2f2a', s: LEATHER, bones: 'hand' + s },
    );
    const hook = () =>
      f.plate(
        [
          [-0.02, 0],
          [0.025, 0],
          [0.05, 0.25],
          [0.13, 0.48],
          [0.27, 0.62],
          [0.08, 0.57],
          [-0.01, 0.35],
        ],
        G.out,
        G.up,
        at(0.08),
        0.02,
        '#b8bfc6',
        [0.95, 0.25, 0],
        'hand' + s,
        0.4,
      );
    if (s === '_l') f.loose(hook);
    else hook();
  }
  cape(f, { w0: 0.18, w1: 0.3, len: 1.05, c: rag, d: ragD, rag: 0.16 });
  return f.build();
}
