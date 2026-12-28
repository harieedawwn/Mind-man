// Things that stand in the building: columns (those can fall, see spans), braziers, banners, the dais, the gate. One merged mesh per part of the building.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CEL } from './palette.js';

/** Collects shapes; each is painted, and lit by the torch light at its foot. */
function collector(lightAt) {
  const parts = new Map(); // part of the building -> shapes
  let part = 0;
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
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(n.count * 2), 2)); // no stones on it
    geo.setIndex([...Array(n.count).keys()]); // like the walls it is merged with
    parts.set(part, [...(parts.get(part) || []), geo]);
  };
  /** What follows stands in this part. */
  const at = (zone) => (part = Math.max(0, zone));
  /** Where the next vertex will be: its part, and its number in that part. */
  const mark = () => [part, (parts.get(part) || []).reduce((n, geo) => n + geo.attributes.position.count, 0)];
  return { parts, add, at, mark };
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
/** An empty plinth that has not got up. Its name plate is dark: a lit one is a guard at rest (actors/families/plinths.js). */
function plinth(add, p, rnd) {
  const [stone, trim, dark] = ['#625c74', '#837c97', '#24222d'];
  const h = 1.75 + rnd() * 0.3;
  add(box(1.16, 0.26, 1.0), p.x, 0.13, p.y, trim);
  add(box(0.82, h, 0.66), p.x, 0.26 + h / 2, p.y, stone);
  add(box(1.06, 0.2, 0.86), p.x, 0.34 + h, p.y, trim);
  add(box(0.44, 0.56, 0.06), p.x, 0.26 + h * 0.62, p.y + 0.34, dark);
  add(new T.ConeGeometry(0.12, 0.3, 4), p.x - 0.2, 0.58 + h, p.y + 0.05, CEL.stoneLight); // an ankle is all that is left on it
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
function banners(own, { isFloor, lamps, cold, exit }, room, k, dress) {
  const n = Math.floor(room.w / 5);
  for (let i = 0; i < n; i++) {
    const x = room.x + ((i + 0.5) * room.w) / n;
    const taken = [...lamps, ...cold, { x: exit.x + exit.w / 2, y: exit.y }].some(
      (l) => Math.abs(l.x - x) < 0.9 && Math.abs(l.y - room.y) < 1.5,
    );
    const opening = [x - 1, x, x + 1].some((at) => isFloor(at, room.y - 1));
    if (!taken && !opening && isFloor(x - 1, room.y)) {
      if (dress.hanging) dress.hanging(own, x, room.y, k + i);
      else banner(own.add, x, room.y, CEL.banners[k % CEL.banners.length]);
    }
  }
}
/** The way out: a lit doorway in the north wall, or two pillars beside an opening in the west one. */
function gate(own, e, dress) {
  const { add } = own;
  if (e.h > e.w) {
    for (const k of [0, 1]) add(box(0.7, 2.2, 0.5), e.x + 0.1, 1.1, e.y + k * e.h, CEL.stoneLight);
    return;
  }
  const mid = e.x + e.w / 2;
  if (dress.gate) return dress.gate(own, mid, e.y, e.w);
  for (const k of [-1, 1]) {
    add(box(0.5, 2.9, 0.6), mid + k * (e.w / 2 + 0.1), 1.45, e.y + 0.1, CEL.stoneLight);
    add(box(0.66, 0.24, 0.76), mid + k * (e.w / 2 + 0.1), 0.12, e.y + 0.1, CEL.stone);
  }
  add(box(e.w + 1, 0.5, 0.7), mid, 3.05, e.y + 0.1, CEL.stoneLight);
  add(box(0.5, 0.62, 0.8), mid, 3.1, e.y + 0.12, CEL.gold, { light: 0.6 });
}
/** Returns props: part of the building -> geometry, and spans: the vertices [part, from, to] of every column, in the order of level.posts. */
export function buildProps(level, lightAt, rnd, dress) {
  const { parts, add, at, mark } = collector(lightAt);
  const own = { add, box, tube, T, rnd };
  const spans = level.posts.map((p, i) => {
    at(level.zoneAt(p.x, p.y));
    const from = mark();
    if (p.kind === 'plinth') plinth(add, p, rnd);
    else if (dress.column) dress.column(own, p, i);
    else column(add, p, rnd);
    return [...from, mark()[1]];
  });
  for (const p of [...level.lamps, ...level.cold]) {
    at(level.zoneAt(p.x, p.y));
    if (dress.stand) dress.stand(own, p);
    else brazier(add, p);
  }
  level.rooms.forEach((room, k) => {
    at(level.roomZone[k]);
    banners(own, level, room, k, dress);
    for (const [x, y] of [...(room.big || []), ...(room.prize ? [room.prize] : [])])
      add(tube(1.5, 1.6, 0.12, 8), x, 0.06, y, dress.dais || CEL.stoneDark);
  });
  at(level.roomZone[0]);
  if (level.exit.h) gate(own, level.exit, dress);
  return { props: new Map([...parts].map(([zone, list]) => [zone, mergeGeometries(list)])), spans };
}
