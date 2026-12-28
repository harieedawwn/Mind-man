// Few-words building blocks on top of the game's Forge: closed solids with flat facets, tubes, plates, hoops, simple limbs.
import * as T from 'three';
import { CLOTH, GLOW } from './parts.js';
import { makeRig } from './rig.js';
export const v = (x, y, z) => new T.Vector3(x, y, z);
export const TAU = Math.PI * 2;
/** The one light mark of a face: warm bone white, never gold (loot), cyan (tools) or red (danger). */
export const LIGHT = '#f4e8cf';
export const S = { stone: CLOTH, iron: [0.45, 0.5, 0], pale: [0.12, 0.5, 0], cloth: CLOTH, glow: GLOW };
export const CORE = 'spine_02';
/** Shoulders and hips for a body as wide as a block: arms and legs come out of its sides, not out of its middle. */
export const BROAD = makeRig({ size: { upperarm: 2.7, lowerarm: 1.15, hand: 1.15, thigh: 1.9 } });
const ALONG = [[0.7, 'pelvis'], [1.0, 'spine_01'], [1.3, CORE], [1.75, 'spine_03']]; // prettier-ignore
/** Bones for something tall in one piece: it bends along its height like a plank or a full sack instead of tipping like a board. */
export const FLEX = (_, __, p) => {
  const i = ALONG.findIndex(([y]) => p.y < y);
  if (i < 0) return [['spine_03', 1]];
  if (!i) return [['pelvis', 1]];
  const [[a, below], [b, above]] = [ALONG[i - 1], ALONG[i]];
  const k = (p.y - a) / (b - a);
  return [[below, 1 - k], [above, k]]; // prettier-ignore
};
/** The same, and what lies above `from` looks where the head looks: cloth that is pulled along by the face in it. */
export const PULLED = (from, to, most) => (j, k, p) => {
  const h = Math.min(1, Math.max(0, (p.y - from) / (to - from))) * most;
  return [...FLEX(j, k, p).map(([n, w]) => [n, w * (1 - h)]), ['head', h]];
};

const middle = (row) => row.reduce((a, p) => a.add(p), v(0, 0, 0)).divideScalar(row.length);
/** Rows of points, one closed ring each, become a closed solid that always faces outward. c: colour or (row, column) => colour. */
export function solid(f, rows, c, bones, o = {}) {
  const at = o.open ? rows : [rows[0].map(() => middle(rows[0])), ...rows, rows.at(-1).map(() => middle(rows.at(-1)))];
  let sum = 0;
  const n = at[0].length;
  for (let j = 0; j < at.length - 1; j++)
    for (let k = 0; k < n; k++) {
      const [a, b, d, e] = [at[j][k], at[j][(k + 1) % n], at[j + 1][k], at[j + 1][(k + 1) % n]];
      sum += a.dot(d.clone().cross(b)) + b.dot(d.clone().cross(e));
    }
  const shift = o.open ? 0 : 1;
  const colour = typeof c === 'function' ? (j, k) => c(j - shift, k) : () => c;
  f.net(at, colour, bones, { loop: true, flat: o.flat !== false, flip: sum < 0, s: o.s || S.stone, bare: o.bare });
}
/** A level ring. power < 1 squares it, turn rotates it, tilt = [forward, sideways] slope. */
export function ring(y, rx, rz, { n = 8, x = 0, z = -0.02, power = 1, turn = 0, tilt = [0, 0], shape } = {}) {
  return Array.from({ length: n }, (_, k) => {
    const a = ((k + 0.5) / n) * TAU + turn;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const m = shape ? shape(a, k) : 1;
    const px = Math.sign(c) * Math.abs(c) ** power * rx * m;
    const pz = Math.sign(s) * Math.abs(s) ** power * rz * m;
    return v(x + px, y + pz * tilt[0] + px * tilt[1], z + pz);
  });
}
/** A four-sided ring with cut corners: sawn stone, doors, boxes. */
export function box(y, rx, rz, { x = 0, z = -0.02, cut = 0.04, tilt = [0, 0], twist = 0 } = {}) {
  const flat = [
    [rx, -rz + cut], [rx, rz - cut], [rx - cut, rz], [-rx + cut, rz],
    [-rx, rz - cut], [-rx, -rz + cut], [-rx + cut, -rz], [rx - cut, -rz],
  ]; // prettier-ignore
  const [c, s] = [Math.cos(twist), Math.sin(twist)];
  return flat.map(([a, b]) => v(x + a * c - b * s, y + b * tilt[0] + a * tilt[1], z + a * s + b * c));
}
/** A bent rod: points, one radius each (or [across, deep]). */
export function tube(f, pts, r, c, bones, { n = 6, ref = v(0, 0, 1), ...o } = {}) {
  const rows = pts.map((p, i) => {
    const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(); // prettier-ignore
    const x = (Math.abs(d.dot(ref)) > 0.95 ? v(0, 1, 0) : ref).clone().cross(d).normalize();
    const z = d.clone().cross(x);
    const [rx, rz] = Array.isArray(r[i]) ? r[i] : [r[i], r[i]];
    return Array.from({ length: n }, (_, k) => {
      const a = ((k + 0.5) / n) * TAU;
      return p.clone().addScaledVector(x, Math.cos(a) * rx).addScaledVector(z, Math.sin(a) * rz); // prettier-ignore
    });
  });
  solid(f, rows, c, bones, o);
}
/** A flat thing cut from sheet: outline in (u, w), star-shaped seen from `hub`. */
export function plate(f, pts, u, w, at, thick, c, bones, { bevel = 0.02, hub, edge, ...o } = {}) {
  const out = u.clone().cross(w).normalize();
  const mid = hub || pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
  const row = (inset, h) =>
    pts.map(([a, b]) => {
      const l = Math.hypot(a - mid[0], b - mid[1]) || 1;
      const k = Math.max(0.05, 1 - inset / l);
      return at.clone().addScaledVector(u, mid[0] + (a - mid[0]) * k).addScaledVector(w, mid[1] + (b - mid[1]) * k).addScaledVector(out, h); // prettier-ignore
    });
  const cap = (h) => pts.map(() => at.clone().addScaledVector(u, mid[0]).addScaledVector(w, mid[1]).addScaledVector(out, h));
  const t = thick / 2;
  const rows = [cap(-t), row(bevel, -t), row(0, -t + Math.min(bevel, t)), row(0, t - Math.min(bevel, t)), row(bevel, t), cap(t)];
  solid(f, rows, edge ? (j) => (j === 0 || j === 4 ? c : edge) : c, bones, { ...o, open: true });
}
/** A ring of iron. from, to: part of a circle. */
export function hoop(f, at, R, r, u, w, c, bones, { n = 20, m = 5, from = 0, to = TAU, squash = 1, ...o } = {}) {
  const whole = to - from > TAU - 0.01;
  const out = u.clone().cross(w).normalize();
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    const d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a) * squash); // prettier-ignore
    return Array.from({ length: m }, (_, k) => {
      const b = (k / m) * TAU;
      return at.clone().addScaledVector(d, R + Math.cos(b) * r).addScaledVector(out, Math.sin(b) * r); // prettier-ignore
    });
  });
  solid(f, rows, c, bones, { ...o, open: whole });
}
export const SIDE = [
  ['_l', 1],
  ['_r', -1],
];
const between = (f) => (a, b, t) => f.rig.J[a].clone().lerp(f.rig.J[b], t);
/** Where a hand holds: o the place, up along the thing, out across it. */
function grip(f, s) {
  const i = f.rig.id['hand' + s];
  const ax = (x, y, z) => v(x, y, z).applyQuaternion(f.rig.restQ[i]);
  return { o: f.rig.restP[i].clone().add(ax(s === '_l' ? -0.02 : 0.02, 0.085, 0)), up: ax(0, 0, 1), out: ax(0, 1, 0) };
}
/** r: [shoulder, elbow, wrist, fist]. */
export function arms(f, r, c, { hand = c, n = 6, sides = SIDE, s, long = 1 } = {}) {
  const lerp = between(f);
  const { J } = f.rig;
  for (const [q] of sides) {
    const [u, l, h] = ['upperarm' + q, 'lowerarm' + q, 'hand' + q];
    tube(
      f,
      [lerp('clavicle' + q, u, 0.7), lerp(u, l, 0.35), lerp(u, l, 0.95), lerp(l, h, 0.3), lerp(l, h, 0.95)],
      [r[0], r[0] * 0.95, r[1], r[1] * 1.05, r[2]],
      c,
      ['clavicle' + q, u, l],
      { n, s },
    );
    if (!r[3]) continue;
    const G = grip(f, q);
    const at = (d) => J[h].clone().addScaledVector(G.out, d);
    tube(f, [at(-0.03), at(0.03), at(0.1 * long), at(0.16 * long)], [r[2], r[3], r[3] * 0.95, r[3] * 0.55], hand, h, { n, s });
  }
}
/** r: [hip, knee, ankle], foot: half its width. */
export function legs(f, r, c, { foot = 0.06, boot = c, n = 6 } = {}) {
  const lerp = between(f);
  const { J } = f.rig;
  for (const [q] of SIDE) {
    const [t, k, a] = ['thigh' + q, 'calf' + q, 'foot' + q];
    tube(f, [lerp(t, k, -0.05), lerp(t, k, 0.5), lerp(t, k, 1), lerp(k, a, 0.95)], [r[0], r[0], r[1], r[2]], c, ['pelvis', t, k, a], { n });
    const x = J[a].x;
    const h = foot * 1.1;
    const rows = [[-0.11, h], [0.06, h * 1.35], [0.18, h * 0.8]].map(([z, tall]) => [v(x - foot, 0, z), v(x + foot, 0, z), v(x + foot * 0.8, tall, z), v(x - foot * 0.8, tall, z)]); // prettier-ignore
    solid(f, rows, boot, [a, 'ball' + q]);
  }
}
/** A long thing in the right (or left) hand, along the hand's own forward. pts: [across, along]. */
export function held(f, q, pts, thick, c, o = {}) {
  const G = grip(f, q);
  plate(f, pts, G.out, G.up, G.o, thick, c, 'hand' + q, { bevel: 0.03, ...o });
}
export function rod(f, q, from, to, r, c, o = {}) {
  const G = grip(f, q);
  tube(f, [from, to].map((d) => G.o.clone().addScaledVector(G.up, d)), [r, r], c, 'hand' + q, o); // prettier-ignore
}
/** A flat glowing shape a little in front of a surface. */
export function mark(f, pts, u, w, at, bones, { hub, c = LIGHT } = {}) {
  plate(f, pts, u, w, at, 0.012, c, bones, { bevel: 0.001, hub, s: S.glow, bare: true });
}
/** Everything make() adds is tipped backward by `angle` round the height y. Big bodies lean back at rest, so the face still shows when he bends. */
export function tipped(f, angle, y, make) {
  const from = f.p.length;
  make();
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (let i = from; i < f.p.length; i += 3) {
    const [h, z] = [f.p[i + 1] - y, f.p[i + 2]];
    f.p[i + 1] = y + h * c + z * s;
    f.p[i + 2] = z * c - h * s;
  }
}
/** Everything make() adds stands somewhere else. */
export function moved(f, by, make) {
  const from = f.p.length;
  make();
  for (let i = from; i < f.p.length; i++) f.p[i] += by[i % 3];
}
const things = {};
/** A loose thing with the paint and contour of its wearer: { skin, line } in a group. Its shape is made once. */
export function thing(actor, line, name, make) {
  const geo = (things[name] ||= make());
  const o = new T.Group();
  const skin = new T.Mesh(geo, actor.mat);
  skin.castShadow = true;
  const edge = new T.Mesh(geo.userData.contour || geo, line);
  edge.userData.line = true;
  o.add(skin, edge);
  return o;
}
