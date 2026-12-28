// Builds the things of the den from simple shapes: one mesh for all that stands still, one for its contour. Shapes are given as rows of
// numbers, so a piece of furniture is a short table (furniture.js, steps.js).
import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { bodyPaint } from '../paint.js';
import { denPaint } from './paint.js';

const place = (geo, x, y, z, rx = 0, ry = 0, rz = 0) =>
  geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))).translate(x, y, z);
/** The four shapes. Every part: { geo, c: colour, glow: 0 to 1 }. x z on the floor, y up; rx ry rz turn it about its own middle. */
export const box = (c, w, h, d, x, y, z, rx, ry, rz) => ({ geo: place(new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), c });
export const tube = (c, top, foot, h, n, x, y, z, rx, ry, rz) => ({
  geo: place(new T.CylinderGeometry(top, foot, h, n), x, y, z, rx, ry, rz),
  c,
});
export const ball = (c, r, x, y, z, sy = 1) => ({ geo: place(new T.IcosahedronGeometry(r, 1).scale(1, sy, 1), x, y, z), c });
export const ring = (c, r, thick, x, y, z, rx, ry, rz) => ({ geo: place(new T.TorusGeometry(r, thick, 5, 12), x, y, z, rx, ry, rz), c });
export const shine = (part, glow = 1) => ({ ...part, glow });
/** The same parts somewhere else, turned and sized. */
export function moved(parts, x, y, z, ry = 0, s = 1) {
  const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s));
  return parts.map((p) => ({ ...p, geo: p.geo.clone().applyMatrix4(m) }));
}

const colour = new T.Color();
function painted({ geo, c, glow = 0 }) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.computeVertexNormals();
  const n = g.attributes.position.count;
  colour.set(c);
  const tint = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) tint.set([colour.r, colour.g, colour.b], i * 3);
  g.setAttribute('color', new T.BufferAttribute(tint, 3));
  g.setAttribute('glow', new T.BufferAttribute(new Float32Array(n).fill(glow), 1));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'glow'].includes(k)) g.deleteAttribute(k);
  return g;
}
/** Corners are welded, so the contour stays closed round a box. */
function outline({ geo }) {
  const g = geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const whole = mergeVertices(g, 1e-3);
  whole.computeVertexNormals();
  return whole;
}
/** A group of two meshes. bare: no contour. */
export function build(parts, { bare = false } = {}) {
  const g = new T.Group();
  if (!parts.length) return g;
  const solid = new T.Mesh(mergeGeometries(parts.map(painted)), denPaint());
  solid.castShadow = solid.receiveShadow = true;
  g.add(solid);
  if (!bare) g.add(new T.Mesh(mergeGeometries(parts.filter((p) => !p.thin).map(outline)), bodyPaint.line));
  return g;
}
/** The same picture in two meshes, for something made of many parts that does not move now. */
export function frozen(group) {
  group.updateMatrixWorld(true);
  const back = group.matrixWorld.clone().invert();
  const kinds = new Map();
  group.traverse((o) => {
    if (o.isMesh)
      kinds.set(o.material, [...(kinds.get(o.material) || []), o.geometry.clone().applyMatrix4(back.clone().multiply(o.matrixWorld))]);
  });
  const g = new T.Group();
  for (const [material, list] of kinds) {
    const o = new T.Mesh(mergeGeometries(list), material);
    o.castShadow = o.receiveShadow = material !== bodyPaint.line;
    g.add(o);
  }
  return g;
}
/** Chalk lines where something could stand. */
export function chalk(parts, material) {
  const lines = parts.map((p) => {
    const e = new T.EdgesGeometry(p.geo, 28);
    return e;
  });
  return new T.LineSegments(mergeGeometries(lines), material);
}
export function clear(group) {
  group?.traverse((o) => o.geometry?.dispose());
  group?.removeFromParent();
}
