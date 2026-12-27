// Turns single cells of the map into quads: floor, wall with its top and contour, hole. world.js decides which mesh they go to.
import * as T from 'three';
import { CEL } from './palette.js';
const N = 2; // floor quads per metre
const DEEP = 3.2; // metres down into a hole
const RIM = 0.09; // width of the contour
const AROUND = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];
const NONE = [0, 0, 0, 0];
/** Instead of light: this quad keeps its own colour, whatever shines on it. Wall tops and lines are in the wall's mesh, to draw less often. */
const PLAIN = [-1, -1, -1, -1];
const BLACK = [0, 0, 0];
const LINE = new T.Color(CEL.line).toArray();
const UNKNOWN = new T.Color(CEL.bg).toArray(); // wall tops are as dark as what he has not seen, so the edge of the known never shows

export class Quads {
  constructor() {
    this.data = { position: [], normal: [], color: [], uv: [], bake: [] };
    this.index = [];
  }
  /** points, normal, uv and light per corner; shade: one number or one per corner; tint: a colour instead */
  add(points, normal, uv, shade, light, tint = null) {
    const o = this.data.bake.length;
    points.forEach((p, k) => {
      const c = Array.isArray(shade) ? shade[k] : shade;
      this.data.position.push(...p);
      this.data.normal.push(...normal);
      this.data.uv.push(...uv[k]);
      this.data.color.push(...(tint || [c, c, c]));
      this.data.bake.push(light[k]);
    });
    this.index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  geometry() {
    const g = new T.BufferGeometry();
    const sizes = { position: 3, normal: 3, color: 3, uv: 2, bake: 1 };
    for (const k in sizes) g.setAttribute(k, new T.Float32BufferAttribute(this.data[k], sizes[k]));
    g.setIndex(this.index);
    return g;
  }
}

const isOpen = (level, x, y) => level.isFloor(x, y) || level.isHole(x, y);
/** Walls stand tall only where they cannot hide the floor behind them. */
function wallHeight(level, x, y) {
  for (let k = 1; k < 4; k++) if (isOpen(level, x, y - k)) return CEL.wallLow;
  for (let k = 1; k < 5; k++) if (isOpen(level, x, y + k)) return CEL.wallHigh;
  return CEL.wallLow;
}
/** Average of a value over the floor cells that meet at a corner. */
function atCorner({ isFloor }, value, x, y) {
  let sum = 0;
  let n = 0;
  for (const [a, b] of [
    [-0.2, -0.2],
    [0.2, -0.2],
    [-0.2, 0.2],
    [0.2, 0.2],
  ]) {
    if (!isFloor(x + a, y + b)) continue;
    sum += value(x + a, y + b);
    n++;
  }
  return n ? sum / n : 0;
}
/** The two ends of the side of a cell that faces (dx, dy), in the order that makes the face look outward. */
function sideOf(x, y, dx, dy) {
  const a = dx ? [x + (dx > 0 ? 1 : 0), dx > 0 ? y + 1 : y] : [dy > 0 ? x : x + 1, y + (dy > 0 ? 1 : 0)];
  const b = dx ? [a[0], dx > 0 ? y : y + 1] : [dy > 0 ? x + 1 : x, a[1]];
  return [a, b];
}
const upright = ([a, b], lo, hi) => [
  [a[0], lo, a[1]],
  [b[0], lo, b[1]],
  [b[0], hi, b[1]],
  [a[0], hi, a[1]],
];
const flat = (x, y, size, up) => [
  [x, up, y + size],
  [x + size, up, y + size],
  [x + size, up, y],
  [x, up, y],
];
/** The dark line along a side, `up` metres high, lying inside the cell. */
function rim(wall, [a, b], dx, dy, up) {
  const line = [
    [a[0], up, a[1]],
    [b[0], up, b[1]],
    [b[0] - dx * RIM, up, b[1] - dy * RIM],
    [a[0] - dx * RIM, up, a[1] - dy * RIM],
  ];
  wall.add(
    line,
    [0, 1, 0],
    line.map(() => [0, 0]),
    1,
    PLAIN,
    LINE,
  );
}

export function floorCell(level, { floor, wall }, light, x, y) {
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const P = flat(x + i / N, y + j / N, 1 / N, 0);
      floor.add(
        P,
        [0, 1, 0],
        P.map((p) => [p[0] / 4, -p[2] / 4]),
        P.map((p) => atCorner(level, light.open, p[0], p[2])),
        P.map((p) => atCorner(level, light.lit, p[0], p[2])),
      );
    }
  }
  for (const [dx, dy] of AROUND) if (level.isHole(x + dx, y + dy)) rim(wall, sideOf(x, y, dx, dy), dx, dy, 0.012);
}
/** Stone sides that go down into the dark. */
export function holeCell(level, { wall }, x, y) {
  for (const [dx, dy] of AROUND) {
    if (level.isHole(x + dx, y + dy)) continue;
    const side = sideOf(x + dx, y + dy, -dx, -dy);
    for (const [lo, hi, dim, bright] of [
      [-0.9, 0, 0.2, 0.62],
      [-DEEP, -0.9, 0, 0.2],
    ]) {
      const P = upright(side, lo, hi);
      wall.add(
        P,
        [-dx, 0, -dy],
        P.map((p) => [(dx ? p[2] : p[0]) / 3, p[1] / 3]),
        [dim, dim, bright, bright],
        NONE,
      );
    }
  }
  const P = flat(x, y, 1, -DEEP);
  wall.add(
    P,
    [0, 1, 0],
    P.map(() => [0, 0]),
    1,
    PLAIN,
    BLACK,
  );
}
function wallSide(level, { wall }, light, rnd, x, y, h, dx, dy) {
  const faces = isOpen(level, x + dx, y + dy);
  const h0 = faces ? 0 : wallHeight(level, x + dx, y + dy);
  if (!faces && h0 >= h) return;
  const side = sideOf(x, y, dx, dy);
  const levels = faces ? [h0, Math.min(1.1, h), h] : [h0, h];
  const lit = (p) => (faces ? light.lit(p[0] + dx * 0.4, p[2] + dy * 0.4) * (1.25 - p[1] * 0.3) : 0);
  const shade = (p) => (faces ? 0.55 + 0.45 * Math.min(1, p[1] / 0.7) : 0.8) * (0.96 + rnd() * 0.06);
  for (let k = 0; k < levels.length - 1; k++) {
    const [lo, hi] = [levels[k], levels[k + 1]];
    if (hi <= lo) continue;
    const P = upright(side, lo, hi);
    wall.add(
      P,
      [dx, 0, dy],
      P.map((p) => [(dx ? -p[2] * dx : p[0] * dy) / 3, p[1] / 3]),
      P.map(shade),
      P.map(lit),
    );
  }
  if (faces) rim(wall, side, dx, dy, h + 0.012);
}
export function wallCell(level, quads, light, rnd, x, y) {
  const h = wallHeight(level, x, y);
  for (const [dx, dy] of AROUND) wallSide(level, quads, light, rnd, x, y, h, dx, dy);
  const P = flat(x, y, 1, h);
  quads.wall.add(
    P,
    [0, 1, 0],
    P.map(() => [0, 0]),
    1,
    PLAIN,
    UNKNOWN,
  );
}
