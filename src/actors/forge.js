// Turns a short description (cross-sections along a path) into one skinned mesh with painted vertex colours.
import * as T from 'three';
import { split } from './piece.js';
import { CHILD, HUMAN, J } from './rig.js';
const V = (p) => (p.isVector3 ? p : new T.Vector3(...p));
const END = { head: 0.2, cape2: -0.4 }; // bones without a joint after them: how far they reach
/** The two ends of a bone in the rest pose. */
const seg = ({ J: at }, n) => [at[n], at[CHILD[n]] || at[n].clone().add(new T.Vector3(0, END[n] || -0.02, 0))];
const line = new T.Line3(),
  tmp = new T.Vector3();
export class Forge {
  constructor(rig = HUMAN) {
    this.rig = rig;
    this.p = [];
    this.c = [];
    this.s = [];
    this.i = [];
    this.si = [];
    this.sw = [];
    this.group = []; // per vertex: normals are shared between vertices of one group at one place (undefined: only its own)
    this.bare = []; // triangles without a contour: [from, to) in the index
  }
  /** bones: a name, a list of names (nearest wins), or [[name, weight], ...] */
  weight(p, bones) {
    if (typeof bones === 'string') return [[this.rig.id[bones], 1]];
    if (Array.isArray(bones[0])) return bones.map(([n, w]) => [this.rig.id[n], w]);
    const w = bones
      .map((n) => {
        const [a, b] = seg(this.rig, n);
        line.set(a, b);
        line.closestPointToPoint(p, true, tmp);
        return [this.rig.id[n], 1 / (tmp.distanceToSquared(p) + 0.0004) ** 2];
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
  /**
   * A net of points, one colour per cell. at[j][k]: Vector3. c(j, k): colour. bones: as in weight(), or a function of (j, k, point).
   * o: { loop: last column joins the first, flip, flat: every facet its own tone, bare: no contour, s: surface }
   */
  net(at, c, bones, o = {}) {
    const start = this.i.length;
    const first = this.p.length / 3;
    const cols = at[0].length;
    const tag = o.flat ? null : o.group || {};
    for (let j = 0; j < at.length - 1; j++) {
      for (let k = 0; k < (o.loop ? cols : cols - 1); k++) {
        const col = new T.Color(c(j, k));
        const corner = (J1, K1) => {
          const p = at[J1][K1 % cols];
          return this.vert(p, col, o.s || [0, 0.95, 0], typeof bones === 'function' ? bones(J1, K1 % cols, p) : bones);
        };
        const [a, b, d, e] = [corner(j, k), corner(j, k + 1), corner(j + 1, k), corner(j + 1, k + 1)];
        if (o.flip) this.i.push(a, b, d, b, e, d);
        else this.i.push(a, d, b, b, d, e);
      }
    }
    for (let v = first; v < this.p.length / 3; v++) this.group[v] = tag || { cell: v >> 2 };
    if (o.flat) for (let v = first; v < this.p.length / 3; v++) this.group[v] = this.group[v - ((v - first) % 4)];
    if (o.bare) this.bare.push([start, this.i.length]);
    return this;
  }
  /** Runs make(), whose shapes get no contour. */
  uncontoured(make) {
    const start = this.i.length;
    make();
    this.bare.push([start, this.i.length]);
  }
  /** The shapes of make() come off when his armour breaks; spare: they are not on him before that. */
  loose(make, { spare = false } = {}) {
    const start = this.i.length;
    make();
    (this.off ||= []).push([start, this.i.length, spare]);
  }
  /** Area-weighted normals, joined over vertices for which key(v) is equal. */
  normals(index, key) {
    const sums = new Map();
    const at = (v) => new T.Vector3().fromArray(this.p, v * 3);
    const keys = [];
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
      const n = at(b)
        .sub(at(a))
        .cross(at(c).sub(at(a)));
      for (const v of [a, b, c]) {
        keys[v] ??= key(v);
        if (!sums.has(keys[v])) sums.set(keys[v], new T.Vector3());
        sums.get(keys[v]).add(n);
      }
    }
    const out = new Float32Array(this.p.length);
    const none = new T.Vector3(0, 1, 0);
    for (let v = 0; v < out.length / 3; v++)
      (sums.get(keys[v]) || none)
        .clone()
        .normalize()
        .toArray(out, v * 3);
    return out;
  }
  build() {
    const g = new T.BufferGeometry();
    const groups = new Map();
    const spot = (v) => [0, 1, 2].map((k) => Math.round(this.p[v * 3 + k] * 1e4)).join();
    const numberOf = (tag) => groups.get(tag) ?? groups.set(tag, groups.size).get(tag);
    const own = (v) => (this.group[v] ? `${numberOf(this.group[v])}:${spot(v)}` : v);
    const normal = this.normals(this.i, own);
    for (let k = 0; k < normal.length / 3; k++) {
      const f = 0.62 + 0.38 * Math.min(1, normal[k * 3 + 1] * 0.5 + 0.75);
      for (let j = 0; j < 3; j++) this.c[k * 3 + j] *= f;
    } // sky occlusion, painted in
    const put = (to, name, list, n, Kind = T.Float32BufferAttribute) => to.setAttribute(name, new Kind(list, n));
    put(g, 'position', this.p, 3);
    put(g, 'normal', normal, 3);
    put(g, 'color', this.c, 3);
    put(g, 'surf', this.s, 3);
    put(g, 'skinIndex', this.si, 4, T.Uint16BufferAttribute);
    put(g, 'skinWeight', this.sw, 4);
    g.setIndex(this.i);
    if (this.group.length) g.userData.contour = this.contour(g, spot);
    return this.off ? Object.assign(g, { userData: { ...g.userData, armour: split(g, this.i, this.off) } }) : g;
  }
  /** The same vertices for the contour pass: normals joined everywhere, so the dark line has no cracks at hard edges. */
  contour(g, spot) {
    const index = this.i.filter((_, i) => !this.bare.some(([from, to]) => i >= from && i < to));
    const line = new T.BufferGeometry();
    for (const name of ['position', 'color', 'surf', 'skinIndex', 'skinWeight']) line.setAttribute(name, g.attributes[name]);
    line.setAttribute('normal', new T.Float32BufferAttribute(this.normals(index, spot), 3));
    line.setIndex(index);
    return line;
  }
}
export { J, V };
