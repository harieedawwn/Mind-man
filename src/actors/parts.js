// Body parts shared by the characters: limbs, torso, cape, grips, and surfaces [metal, roughness, glow].
import * as T from 'three';
import { J, V } from './forge.js';
import { restQ, restP, ID } from './rig.js';
export const CLOTH = [0, 0.95, 0],
  LEATHER = [0.05, 0.6, 0],
  IRON = [0.85, 0.42, 0],
  BRONZE = [0.8, 0.38, 0],
  SKINNY = [0, 0.7, 0],
  GLOW = [0, 1, 1];
export const mix = (a, b, t) => V(a).clone().lerp(V(b), t),
  add = (a, x, y, z) =>
    V(a)
      .clone()
      .add(new T.Vector3(x, y, z)),
  TORSO = ['pelvis', 'spine_01', 'spine_02', 'spine_03'],
  SIDES = [
    ['_l', 1],
    ['_r', -1],
  ];
export const fold = (n, amt) => (a, v) => 1 + Math.sin(a * n + v * 1.3) * amt * v + Math.sin(a * (n * 2 + 1) + 1) * amt * 0.4 * v; // cloth folds deepen toward the hem
export const grip = (s) => {
  const q = restQ[ID['hand' + s]],
    p = restP[ID['hand' + s]];
  const ax = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(q);
  return {
    o: p
      .clone()
      .add(ax(0, 0.085, 0))
      .add(ax(s === '_l' ? -0.02 : 0.02, 0, 0)),
    up: ax(0, 0, 1),
    out: ax(0, 1, 0),
    side: ax(1, 0, 0),
  };
};
export function limbs(f, o) {
  for (const [s] of SIDES) {
    const th = J['thigh' + s],
      ca = J['calf' + s],
      fo = J['foot' + s],
      ba = J['ball' + s],
      ua = J['upperarm' + s],
      la = J['lowerarm' + s],
      ha = J['hand' + s],
      L = o.leg,
      A = o.arm;
    f.loft(
      [
        [add(th, 0, 0.06, 0), L * 1.18, L * 1.2, o.trouser],
        [mix(th, ca, 0.35), L * 1.12, L * 1.18],
        [mix(th, ca, 0.85), L * 0.82, L * 0.84],
        [mix(ca, fo, 0.05), L * 0.8, L * 0.82],
        [mix(ca, fo, 0.3), L * 0.86, L * 0.98],
        [mix(ca, fo, 0.75), L * 0.6, L * 0.64],
        [fo, L * 0.55, L * 0.6],
      ],
      { n: 8, c: o.trouser, s: CLOTH, bones: ['pelvis', 'thigh' + s, 'calf' + s, 'foot' + s] },
    );
    f.loft(
      [
        [mix(ca, fo, 0.22), L * 1.02, L * 1.14, o.boot],
        [mix(ca, fo, 0.3), L * 0.96, L * 1.06],
        [mix(ca, fo, 0.8), L * 0.74, L * 0.8],
        [add(fo, 0, -0.03, 0), L * 0.74, L * 0.82],
      ],
      { n: 8, c: o.boot, s: LEATHER, bones: ['calf' + s, 'foot' + s] },
    );
    const d = ba.clone().sub(fo);
    d.y = 0;
    d.normalize();
    const h = (t, y) => new T.Vector3(fo.x + d.x * t, y, fo.z + d.z * t);
    f.loft(
      [
        [h(-0.09, 0.05), L * 0.5, 0.045, o.boot],
        [h(0.0, 0.065), L * 0.66, 0.065],
        [h(0.1, 0.05), L * 0.68, 0.05],
        [h(0.2, 0.035), L * 0.6, 0.034],
        [h(0.26, 0.028), L * 0.3, 0.022],
      ],
      { n: 8, c: o.boot, s: LEATHER, bones: ['foot' + s, 'ball' + s], ref: [0, 1, 0] },
    );
    f.loft(
      [
        [add(ua, 0, 0.02, 0), A * 1.3, A * 1.3, o.sleeve],
        [mix(ua, la, 0.4), A * 1.1, A * 1.15],
        [mix(ua, la, 0.9), A * 0.86, A * 0.9],
        [mix(la, ha, 0.25), A * 0.92, A * 0.95],
        [mix(la, ha, 0.85), A * 0.62, A * 0.68],
      ],
      { n: 8, c: o.sleeve, s: CLOTH, bones: ['clavicle' + s, 'upperarm' + s, 'lowerarm' + s, 'hand' + s] },
    );
    f.loft(
      [
        [mix(J['clavicle' + s], ua, 0.35), A * 1.1, A * 1.5, o.sleeve],
        [mix(J['clavicle' + s], ua, 0.75), A * 1.45, A * 1.65],
        [mix(ua, la, 0.06), A * 1.5, A * 1.55],
        [mix(ua, la, 0.28), A * 1.16, A * 1.2],
      ],
      { n: 9, c: o.sleeve, s: CLOTH, bones: ['clavicle' + s, 'upperarm' + s] },
    );
    f.loft(
      [
        [mix(la, ha, 0.3), A * 1.12, A * 1.14, o.bracer],
        [mix(la, ha, 0.38), A * 1.06, A * 1.08],
        [mix(la, ha, 0.9), A * 0.8, A * 0.84],
      ],
      { n: 8, c: o.bracer, s: o.bracerS || LEATHER, bones: ['lowerarm' + s, 'hand' + s] },
    );
    const G = grip(s),
      hq = (y, x, z) => ha.clone().addScaledVector(G.out, y).addScaledVector(G.side, x).addScaledVector(G.up, z);
    f.loft(
      [
        [hq(-0.01, 0, 0), 0.036 * o.hand, 0.042 * o.hand, o.glove],
        [hq(0.05, 0, 0.004), 0.04 * o.hand, 0.056 * o.hand],
        [hq(0.11, s === '_l' ? -0.02 : 0.02, 0.004), 0.05 * o.hand, 0.055 * o.hand],
        [hq(0.135, s === '_l' ? -0.03 : 0.03, 0), 0.03 * o.hand, 0.042 * o.hand],
      ],
      { n: 7, c: o.glove, s: LEATHER, bones: 'hand' + s },
    );
  }
}
export function torso(f, o) {
  const p = J.pelvis,
    n = J.neck_01,
    W = o.w,
    D = o.d,
    y = (t) => p.y - 0.06 + (n.y - p.y + 0.02) * t,
    z = (t) => p.z + (n.z - p.z) * t;
  f.loft(
    [
      [[0, y(-0.06), z(0)], W * 0.8, D * 0.86, o.belt || o.c],
      [[0, y(0.08), z(0.08)], W * 0.92, D * 0.96, o.belt || o.c],
      [[0, y(0.28), z(0.28)], W * 0.86, D * 0.9],
      [[0, y(0.55), z(0.55) + 0.015], W * 1.08, D * 1.1],
      [[0, y(0.78), z(0.78) + 0.01], W * 1.2, D * 1.08],
      [[0, y(0.92), z(0.92)], W * 1.02, D * 0.86],
      [[0, y(1.0), z(1)], W * 0.5, D * 0.58],
      [[0, y(1.17), z(1) + 0.02], 0.062, 0.068],
    ],
    { n: 12, up: 1, c: o.c, s: o.s || CLOTH, bones: [...TORSO, 'neck_01'], power: 0.85 },
  );
}
export const HEAD = () => add(J.head, 0, 0.075, 0.015);
export function cape(f, o) {
  const N = 9,
    M = 8,
    top = J.neck_01,
    ids = [];
  for (const side of [1, -1]) {
    const g = [];
    for (let j = 0; j <= M; j++) {
      const v = j / M,
        row = [];
      for (let k = 0; k <= N; k++) {
        const u = (k / N) * 2 - 1,
          w = o.w0 + (o.w1 - o.w0) * v ** 0.8,
          x = u * w,
          bow = (1 - u * u) * 0.05,
          y = top.y - 0.03 - v * o.len - (j === M ? (k % 2) * (o.rag || 0) : 0),
          z =
            top.z -
            0.13 -
            bow +
            Math.sin(u * 9 + v) * 0.018 * v -
            v * 0.05 +
            (Math.abs(u) > 0.8 ? 0.05 : 0) * (1 - v) -
            (side > 0 ? 0 : -0.012);
        const t = (v * o.len) / 0.36,
          a = Math.min(2, Math.floor(t)),
          b = Math.min(2, a + 1),
          m = Math.min(1, t - a);
        const c = new T.Color(o.c).lerp(new T.Color(o.d), v * 0.7 + (side < 0 ? 0.3 : 0));
        row.push(
          push(
            f,
            [x, y, z],
            c,
            [
              [a, 1 - m],
              [b, m],
            ],
            v,
            o,
          ),
        );
      }
      g.push(row);
    }
    ids.push(g);
  }
  ids.forEach((g, s) => {
    for (let j = 0; j < M; j++)
      for (let k = 0; k < N; k++) {
        const a = g[j][k],
          b = g[j][k + 1],
          c = g[j + 1][k],
          d = g[j + 1][k + 1];
        s === 0 ? f.i.push(a, c, b, b, c, d) : f.i.push(a, b, c, b, d, c);
      }
  });
}
function push(f, p, col, w, v, o) {
  f.p.push(...p);
  f.c.push(col.r, col.g, col.b);
  f.s.push(...(o.s || CLOTH));
  const spine = v < 0.12 ? 0.8 : 0;
  f.si.push(ID['cape' + w[0][0]], ID['cape' + w[1][0]], ID.spine_03, 0);
  f.sw.push(w[0][1] * (1 - spine), w[1][1] * (1 - spine), spine, 0);
  return f.p.length / 3 - 1;
}
