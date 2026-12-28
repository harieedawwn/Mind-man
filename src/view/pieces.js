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
export function group(parts) {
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
  const standing = [g.children[0], mark, contour(g, 0.98, 1.5, 0.98, 0.95)];
  const split = new T.Mesh(SPLIT, line.clone());
  split.material.side = T.FrontSide;
  g.add(split);
  g.userData = { mark: mark.material, standing, split };
  return g;
}
/** After the first blow: one jagged split round the shaft, wide enough to be read from the camera. */
const SPLIT = mergeGeometries(
  [0, 1, 2, 3].flatMap((side) =>
    [
      [-0.3, 1.5, 0.7],
      [-0.08, 1.3, -0.75],
      [0.12, 1.12, 0.7],
      [0.32, 0.9, -0.6],
    ].map(([x, y, turn]) =>
      box(0.4, 0.13, 0.1)
        .rotateZ(-turn)
        .translate(x, y, 0.4 - (y - 0.95) * 0.09)
        .rotateY((side * Math.PI) / 2),
    ),
  ),
);
/** A gate of bars that sinks into the floor. strong: heavy plates, and a sign with a chest on it that can be read from the camera. */
export function door({ axis, wide = 4, strong = false }) {
  if (strong) return vaultDoor(axis, wide);
  const half = wide / 2 - 0.1;
  const parts = [0.45, 1.2, 1.95].map((y) => [box(0.16, 0.14, wide), iron, 0, y, 0]);
  const n = Math.round(wide * 2.25);
  for (let i = 0; i < n; i++) {
    const at = -half + (i * 2 * half) / (n - 1);
    parts.push([box(0.12, 2.3, 0.12), iron, 0, 1.15, at]);
    parts.push([new T.ConeGeometry(0.1, 0.28, 4), iron, 0, 2.4, at]);
  }
  const bars = group(parts);
  if (axis === 'y') bars.rotation.y = Math.PI / 2;
  return bars;
}
function vaultDoor(axis, wide) {
  const slab = group([
    [box(0.5, 2.3, wide), iron, 0, 1.15, 0],
    [box(0.6, 0.12, wide), gold, 0, 2.3, 0],
  ]);
  if (axis === 'y') slab.rotation.y = Math.PI / 2;
  const g = new T.Group();
  g.add(slab, sign());
  return g;
}
/** A plate that leans back toward the camera: a gold chest on iron. */
function sign() {
  const g = group([
    [box(1.5, 1.16, 0.12), gold, 0, 0, 0],
    [box(1.32, 0.98, 0.14), iron, 0, 0, 0.02],
    [box(0.86, 0.34, 0.12), gold, 0, -0.17, 0.08],
    [
      new T.CylinderGeometry(0.43, 0.43, 0.12, 12, 1, false, 0, Math.PI)
        .rotateX(Math.PI / 2)
        .rotateZ(Math.PI / 2)
        .scale(1, 0.62, 1),
      gold,
      0,
      0.05,
      0.08,
    ],
    [box(0.16, 0.2, 0.14), iron, 0, 0, 0.1],
  ]);
  g.position.y = 2.75;
  g.rotation.x = -0.75;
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
/** Many of one piece in as few draws as one of it: put(x, y, z, turn) each frame between begin() and end(). */
export function flock(scene, piece, most) {
  const own = new T.Matrix4();
  const spin = new T.Quaternion();
  const one = new T.Vector3(1, 1, 1);
  const up = new T.Vector3(0, 1, 0);
  piece.updateMatrixWorld(true);
  const meshes = [];
  piece.traverse((o) => {
    if (!o.isMesh) return;
    const mesh = new T.InstancedMesh(o.geometry, o.material, most);
    mesh.castShadow = o.castShadow;
    mesh.frustumCulled = false; // its members are chosen by who is near
    meshes.push([mesh, o.matrixWorld.clone()]);
    scene.add(mesh);
  });
  let n = 0;
  return {
    begin: () => (n = 0),
    put(x, y, z, turn) {
      if (n === most) return;
      own.compose(new T.Vector3(x, y, z), spin.setFromAxisAngle(up, turn), one);
      for (const [mesh, inPiece] of meshes) mesh.setMatrixAt(n, new T.Matrix4().multiplyMatrices(own, inPiece));
      n++;
    },
    end() {
      for (const [mesh] of meshes) {
        mesh.count = n;
        mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
/** What shines through the way out. */
export const daylight = () => new T.Mesh(new T.PlaneGeometry(2.8, 2.8).translate(0, 1.4, 0), new T.MeshBasicMaterial({ color: '#ffe3a3' }));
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
/** One turn of the rope: thick enough to be seen from the camera. */
export const twist = () => group([[box(0.3, 0.13, 0.13), pale, 0, 0, 0, [0.6, 0, 0.25]]]);
/** The bell Ping leaves on the floor. */
export const bell = () =>
  group([
    [new T.CylinderGeometry(0.1, 0.24, 0.34, 7), pale, 0, 0.32, 0],
    [new T.CylinderGeometry(0.29, 0.29, 0.07, 7), pale, 0, 0.14, 0],
    [new T.IcosahedronGeometry(0.09, 0), iron, 0, 0.08, 0],
  ]);
export const spike = () =>
  group([
    [new T.ConeGeometry(0.1, 0.9, 5).rotateX(Math.PI), pale, 0, 0.45, 0],
    [box(0.4, 0.07, 0.09), pale, 0, 0.72, 0],
  ]);
