// Turns a short description (cross-sections along a path) into one skinned mesh with painted vertex colours.
import * as T from 'three';
import { J, ID, NAMES, restP } from './rig.js';
const V = (p) => (p.isVector3 ? p : new T.Vector3(...p)),
  CHILD = {
    pelvis: 'spine_01',
    spine_01: 'spine_02',
    spine_02: 'spine_03',
    spine_03: 'neck_01',
    neck_01: 'head',
    cape0: 'cape1',
    cape1: 'cape2',
  };
for (const s of ['_l', '_r'])
  Object.assign(CHILD, {
    ['clavicle' + s]: 'upperarm' + s,
    ['upperarm' + s]: 'lowerarm' + s,
    ['lowerarm' + s]: 'hand' + s,
    ['thigh' + s]: 'calf' + s,
    ['calf' + s]: 'foot' + s,
    ['foot' + s]: 'ball' + s,
  });
const seg = (n) => [
  restP[ID[n]],
  CHILD[n]
    ? restP[ID[CHILD[n]]]
    : n === 'head'
      ? restP[ID.head].clone().add(new T.Vector3(0, 0.2, 0))
      : n === 'cape2'
        ? restP[ID.cape2].clone().add(new T.Vector3(0, -0.4, 0))
        : restP[ID[n]].clone().add(new T.Vector3(0, -0.02, 0)),
];
const line = new T.Line3(),
  tmp = new T.Vector3();
export class Forge {
  constructor() {
    this.p = [];
    this.c = [];
    this.s = [];
    this.i = [];
    this.si = [];
    this.sw = [];
  }
  weight(p, bones) {
    if (typeof bones === 'string') return [[ID[bones], 1]];
    const w = bones
      .map((n) => {
        const [a, b] = seg(n);
        line.set(a, b);
        line.closestPointToPoint(p, true, tmp);
        return [ID[n], 1 / (tmp.distanceToSquared(p) + 0.0004) ** 2];
      })
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const t = w.reduce((a, b) => a + b[1], 0);
    return w.map(([i, x]) => [i, x / t]);
  }
  vert(p, col, surf, bones) {
    const w = this.weight(p, bones);
    this.p.push(p.x, p.y, p.z);
    this.c.push(col.r, col.g, col.b);
    this.s.push(...surf);
    for (let k = 0; k < 4; k++) {
      this.si.push(w[k] ? w[k][0] : 0);
      this.sw.push(w[k] ? w[k][1] : 0);
    }
    return this.p.length / 3 - 1;
  }
  /** rings: [point, rx, rz, colour?, surf?]. o: {n sides, up: ring plane is horizontal, bones, shape(angle, ring) radius factor, open, power} */
  loft(rings, o = {}) {
    const n = o.n || 10,
      P = rings.map((r) => V(r[0])),
      ids = [];
    let x = new T.Vector3(),
      z = new T.Vector3();
    rings.forEach((r, j) => {
      if (o.up) {
        x.set(1, 0, 0);
        z.set(0, 0, 1);
      } else {
        const d = P[Math.min(j + 1, P.length - 1)]
            .clone()
            .sub(P[Math.max(j - 1, 0)])
            .normalize(),
          ref = o.ref ? V(o.ref) : Math.abs(d.z) > 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1);
        x = ref.clone().cross(d).normalize();
        z = d.clone().cross(x).normalize();
      }
      const col = new T.Color(r[3] || o.c),
        surf = r[4] || o.s || [0, 0.85, 0],
        row = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + (o.turn || 0),
          pw = o.power || 1,
          ca = Math.cos(a),
          sa = Math.sin(a),
          f = o.shape ? o.shape(a, j / (rings.length - 1)) : 1;
        const q = P[j]
          .clone()
          .addScaledVector(x, Math.sign(ca) * Math.abs(ca) ** pw * r[1] * f)
          .addScaledVector(z, Math.sign(sa) * Math.abs(sa) ** pw * r[2] * f);
        if (o.drop) q.y += o.drop(a, j / (rings.length - 1));
        row.push(this.vert(q, col, surf, o.bones));
      }
      ids.push(row);
    });
    for (let j = 0; j < ids.length - 1; j++)
      for (let k = 0; k < n; k++) {
        if (o.gap && o.gap(((k + 0.5) / n) * Math.PI * 2 + (o.turn || 0), (j + 0.5) / (ids.length - 1))) continue;
        const a = ids[j][k],
          b = ids[j][(k + 1) % n],
          c = ids[j + 1][k],
          d = ids[j + 1][(k + 1) % n];
        o.flip ? this.i.push(a, b, c, b, d, c) : this.i.push(a, c, b, b, c, d);
      }
    if (!o.open)
      for (const [row, j, f] of [
        [ids[0], 0, 0],
        [ids[ids.length - 1], rings.length - 1, 1],
      ]) {
        const m = this.vert(P[j].clone(), new T.Color(rings[j][3] || o.c), rings[j][4] || o.s || [0, 0.85, 0], o.bones);
        for (let k = 0; k < n; k++) {
          const a = row[k],
            b = row[(k + 1) % n];
          (f ? !o.flip : o.flip) ? this.i.push(m, b, a) : this.i.push(m, a, b);
        }
      }
    return this;
  }
  /** Flat plates and blades: outline points in a plane, given thickness. */
  plate(pts, axisU, axisV, origin, thick, c, s, bones, bevel = 0.6) {
    const u = V(axisU).clone().normalize(),
      v = V(axisV).clone().normalize(),
      w = u.clone().cross(v).normalize(),
      O = V(origin),
      col = new T.Color(c),
      hi = col.clone().lerp(new T.Color('#fff'), 0.16),
      cx = pts.reduce((a, p) => a + p[0], 0) / pts.length,
      cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    for (const sgn of [1, -1]) {
      const rim = pts.map((p) => this.vert(O.clone().addScaledVector(u, p[0]).addScaledVector(v, p[1]), hi, s, bones)),
        inn = pts.map((p) =>
          this.vert(
            O.clone()
              .addScaledVector(u, cx + (p[0] - cx) * bevel)
              .addScaledVector(v, cy + (p[1] - cy) * bevel)
              .addScaledVector(w, (thick / 2) * sgn),
            col,
            s,
            bones,
          ),
        ),
        m = this.vert(
          O.clone()
            .addScaledVector(u, cx)
            .addScaledVector(v, cy)
            .addScaledVector(w, (thick / 2) * sgn),
          col,
          s,
          bones,
        );
      for (let k = 0; k < pts.length; k++) {
        const b = (k + 1) % pts.length;
        const t = [
          [rim[k], rim[b], inn[k]],
          [rim[b], inn[b], inn[k]],
          [inn[k], inn[b], m],
        ];
        for (const [A, B, C] of t) sgn > 0 ? this.i.push(A, B, C) : this.i.push(A, C, B);
      }
    }
    return this;
  }
  box(p, size, c, s, bones, rot) {
    const [a, b, d] = size.map((v) => v / 2),
      e = rot ? new T.Euler(...rot) : null,
      O = V(p);
    const f = (pts) => {
      const ids = pts.map((q) => {
        const v = new T.Vector3(...q);
        if (e) v.applyEuler(e);
        return this.vert(v.add(O), new T.Color(c), s, bones);
      });
      this.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
    };
    f([
      [-a, -b, d],
      [a, -b, d],
      [a, b, d],
      [-a, b, d],
    ]);
    f([
      [a, -b, -d],
      [-a, -b, -d],
      [-a, b, -d],
      [a, b, -d],
    ]);
    f([
      [-a, b, d],
      [a, b, d],
      [a, b, -d],
      [-a, b, -d],
    ]);
    f([
      [-a, -b, -d],
      [a, -b, -d],
      [a, -b, d],
      [-a, -b, d],
    ]);
    f([
      [a, -b, d],
      [a, -b, -d],
      [a, b, -d],
      [a, b, d],
    ]);
    f([
      [-a, -b, -d],
      [-a, -b, d],
      [-a, b, d],
      [-a, b, -d],
    ]);
    return this;
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setIndex(this.i);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let k = 0; k < n.count; k++) {
      const f = 0.62 + 0.38 * Math.min(1, n.getY(k) * 0.5 + 0.75);
      for (let j = 0; j < 3; j++) this.c[k * 3 + j] *= f;
    } // sky occlusion, painted in
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('surf', new T.Float32BufferAttribute(this.s, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4));
    return g;
  }
}
export { J, V };
