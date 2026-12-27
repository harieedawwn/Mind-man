// Shapes of the things that move or change: seals, doors, chests, barriers, the anchor. setpieces.js places them.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CEL } from './palette.js';
import { scatter } from './curves.js';
const flat = (color, more) => new T.MeshLambertMaterial({ color, flatShading: true, ...more });
const box = (a, b, c) => new T.BoxGeometry(a, b, c);
const stone = flat(CEL.stoneLight);
const stoneDark = flat(CEL.stoneDark);
const iron = flat(CEL.iron);
const gold = flat(CEL.gold, { emissive: new T.Color(CEL.loot), emissiveIntensity: 0.28 });
const pale = flat(CEL.toolStone, { emissive: new T.Color(CEL.tool), emissiveIntensity: 0.12 });
const line = new T.MeshBasicMaterial({ color: CEL.line, side: T.BackSide });

/** parts: [geometry, material, x, y, z, rotation?]. Merged to one mesh per material. */
function group(parts) {
  const byMat = new Map();
  for (const [geo, mat, x, y, z, turn] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (turn) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn)));
    byMat.set(mat, [...(byMat.get(mat) || []), g.translate(x, y, z)]);
  }
  const out = new T.Group();
  for (const [mat, list] of byMat) {
    const o = new T.Mesh(mergeGeometries(list), mat);
    o.castShadow = true;
    out.add(o);
  }
  return out;
}
/** A dark box a little larger, seen from inside: the contour. */
function contour(g, a, b, c, y) {
  const o = new T.Mesh(box(a + 0.1, b + 0.1, c + 0.1), line);
  o.position.y = y;
  g.add(o);
  return o;
}
const glyph = mergeGeometries(
  [new T.TorusGeometry(0.2, 0.034, 4, 18), new T.TorusGeometry(0.09, 0.05, 4, 10), box(0.05, 0.3, 0.03).translate(0, -0.36, 0)].map((g) =>
    g.toNonIndexed(),
  ),
);

export function seal() {
  const g = group([
    [new T.CylinderGeometry(0.42, 0.62, 1.55, 4).rotateY(Math.PI / 4), stone, 0, 0.95, 0],
    [new T.ConeGeometry(0.42, 0.36, 4).rotateY(Math.PI / 4), stone, 0, 1.9, 0],
    [box(1.2, 0.2, 1.2), stoneDark, 0, 0.1, 0],
  ]);
  const mark = new T.Mesh(glyph, new T.MeshBasicMaterial({ color: CEL.danger }));
  mark.position.set(0, 1.12, 0.415);
  mark.rotation.x = -0.09;
  g.add(mark);
  g.userData = { mark: mark.material, standing: [g.children[0], mark, contour(g, 0.98, 1.5, 0.98, 0.95)] };
  return g;
}
export function door(axis) {
  const parts = [0.45, 1.2, 1.95].map((y) => [box(0.16, 0.14, 4), iron, 0, y, 0]);
  for (let i = 0; i < 9; i++) {
    parts.push([box(0.12, 2.3, 0.12), iron, 0, 1.15, -1.9 + i * 0.475]);
    parts.push([new T.ConeGeometry(0.1, 0.28, 4), iron, 0, 2.4, -1.9 + i * 0.475]);
  }
  const g = group(parts);
  if (axis === 'y') g.rotation.y = Math.PI / 2;
  return g;
}
export function chest(big) {
  const k = big ? 1.5 : 0.85;
  const lid = new T.CylinderGeometry(0.21 * k, 0.21 * k, 0.62 * k, 6, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  const strap = (side) => [box(0.06 * k, 0.4 * k, 0.46 * k), iron, side * 0.2 * k, 0.2 * k, 0];
  const g = group([[box(0.62 * k, 0.34 * k, 0.42 * k), gold, 0, 0.17 * k, 0], [lid, gold, 0, 0.34 * k, 0], strap(-1), strap(1)]);
  contour(g, 0.62 * k, 0.5 * k, 0.42 * k, 0.24 * k);
  return g;
}
export function barrier() {
  const slab = (_, i) => [
    box(0.56, 1.5 + scatter(i) * 0.5, 0.3),
    pale,
    -1.2 + i * 0.6,
    0.6 + scatter(i + 9) * 0.1,
    0,
    [0, (scatter(i + 3) - 0.5) * 0.25, 0],
  ];
  const g = group(Array.from({ length: 5 }, slab));
  contour(g, 3, 1.7, 0.34, 0.65);
  return g;
}
export const spike = () =>
  group([
    [new T.ConeGeometry(0.1, 0.9, 5).rotateX(Math.PI), pale, 0, 0.45, 0],
    [box(0.4, 0.07, 0.09), pale, 0, 0.72, 0],
  ]);
