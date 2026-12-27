// Things that stand in the building and never move: columns, braziers, banners, the dais, the gate. One merged mesh.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CEL } from './palette.js';

/** Collects shapes; each is painted, and lit by the torch light at its foot. */
function collector(lightAt) {
  const parts = [];
  const L = [0, 0, 0, 0];
  const add = (shape, x, y, z, paint, { turn = null, light = null } = {}) => {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (turn) geo.applyMatrix4(turn);
    geo.translate(x, y, z);
    geo.computeVertexNormals();
    lightAt(x, z, L);
    const n = geo.attributes.normal;
    const c = new T.Color(paint);
    const color = new Float32Array(n.count * 3);
    const bake = new Float32Array(n.count);
    for (let i = 0; i < n.count; i++) {
      const f = 0.75 + 0.25 * n.getY(i);
      color.set([c.r * f, c.g * f, c.b * f], i * 3);
      bake[i] = light ?? Math.max(0.1 * L[0], n.getX(i) * L[1] + n.getZ(i) * L[2] + L[0] * 0.35);
    }
    geo.setAttribute('color', new T.BufferAttribute(color, 3));
    geo.setAttribute('bake', new T.BufferAttribute(bake, 1));
    geo.deleteAttribute('uv');
    parts.push(geo);
  };
  return { parts, add };
}
const box = (a, b, c) => new T.BoxGeometry(a, b, c);
const tube = (top, bottom, h, n) => new T.CylinderGeometry(top, bottom, h, n);

function column(add, p, rnd) {
  const h = 1.2 + rnd() * 1.5;
  const turn = new T.Matrix4().makeRotationY(rnd());
  add(box(1.25, 0.28, 1.25), p.x, 0.14, p.y, CEL.stoneDark);
  add(tube(0.52, 0.6, 0.2, 10), p.x, 0.38, p.y, CEL.stone);
  add(tube(0.44, 0.48, h, 10), p.x, 0.48 + h / 2, p.y, CEL.stone, { turn });
  if (h > 1.9) {
    add(tube(0.62, 0.46, 0.26, 10), p.x, 0.6 + h, p.y, CEL.stone);
    add(box(1.2, 0.16, 1.2), p.x, 0.8 + h, p.y, CEL.stoneLight);
  } else add(new T.ConeGeometry(0.44, 0.34, 6), p.x + 0.05, 0.56 + h, p.y, CEL.stoneLight, { turn: new T.Matrix4().makeRotationZ(0.35) }); // broken off
}
function brazier(add, p) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    const turn = new T.Matrix4().makeRotationFromEuler(new T.Euler(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28));
    add(tube(0.03, 0.045, 1.05, 5), p.x + Math.cos(a) * 0.14, 0.5, p.y + Math.sin(a) * 0.14, CEL.iron, { turn, light: 0.25 });
  }
  add(tube(0.34, 0.18, 0.24, 9), p.x, 1.05, p.y, CEL.iron, { light: 0.5 });
  add(new T.TorusGeometry(0.34, 0.035, 5, 12).rotateX(Math.PI / 2), p.x, 1.17, p.y, CEL.iron, { light: 1.6 });
}
function banner(add, x, y, paint) {
  const cloth = new T.PlaneGeometry(1.25, 1.9, 6, 4);
  const q = cloth.attributes.position;
  for (let v = 0; v < q.count; v++) {
    const u = q.getX(v);
    q.setZ(v, Math.sin(u * 7) * 0.05);
    if (q.getY(v) < -0.9) q.setY(v, -0.95 + Math.abs(u) * 0.55);
  }
  add(cloth, x, CEL.wallHigh - 1.15, y + 0.09, paint);
  add(box(1.45, 0.07, 0.07), x, CEL.wallHigh - 0.18, y + 0.1, CEL.iron);
  add(new T.CircleGeometry(0.24, 6), x, CEL.wallHigh - 1.05, y + 0.17, CEL.sigil);
}
function banners(add, { isFloor, lamps }, room, k) {
  const n = Math.floor(room.w / 5);
  for (let i = 0; i < n; i++) {
    const x = room.x + ((i + 0.5) * room.w) / n;
    const taken = lamps.some((l) => Math.abs(l.x - x) < 0.9 && Math.abs(l.y - room.y) < 1.5);
    const opening = [x - 1, x, x + 1].some((at) => isFloor(at, room.y - 1));
    if (!taken && !opening && isFloor(x - 1, room.y)) banner(add, x, room.y, CEL.banners[k % CEL.banners.length]);
  }
}
/** Returns one geometry, or null for a level with nothing in it. */
export function buildProps(level, lightAt, rnd) {
  const { parts, add } = collector(lightAt);
  for (const p of level.posts) column(add, p, rnd);
  for (const p of level.lamps) brazier(add, p);
  level.rooms.forEach((room, k) => {
    banners(add, level, room, k);
    if (room.prize) add(tube(1.5, 1.6, 0.12, 8), room.prize[0], 0.06, room.prize[1], CEL.stoneDark);
  });
  const e = level.exit;
  if (e.h) for (const k of [0, 1]) add(box(0.7, 2.2, 0.5), e.x + 0.1, 1.1, e.y + k * e.h, CEL.stoneLight);
  return parts.length ? mergeGeometries(parts) : null;
}
