// The building: one merged mesh for floors, one for walls, wall tops, contour edges and props. Built once per level.
import * as T from 'three';
import { CEL } from './palette.js';
import { seeded } from './curves.js';
import { building } from './paint.js';
import { buildProps } from './props.js';
const N = 2; // floor quads per metre

class Quads {
  constructor() {
    this.data = { position: [], normal: [], color: [], uv: [], bake: [] };
    this.index = [];
  }
  /** points, normal, uv and light per corner; shade: one number or one per corner */
  add(points, normal, uv, shade, light) {
    const o = this.data.bake.length;
    points.forEach((p, k) => {
      const c = Array.isArray(shade) ? shade[k] : shade;
      this.data.position.push(...p);
      this.data.normal.push(...normal);
      this.data.uv.push(...uv[k]);
      this.data.color.push(c, c, c);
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
const NONE = [0, 0, 0, 0];

/** Walls stand tall only where they cannot hide the floor behind them. */
function wallHeight({ isFloor }, x, y) {
  for (let k = 1; k < 4; k++) if (isFloor(x, y - k)) return CEL.wallLow;
  for (let k = 1; k < 5; k++) if (isFloor(x, y + k)) return CEL.wallHigh;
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
function floorCell(level, quads, lit, open, x, y) {
  const s = 1 / N;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const X = x + i * s;
      const Y = y + j * s;
      const P = [
        [X, 0, Y + s],
        [X + s, 0, Y + s],
        [X + s, 0, Y],
        [X, 0, Y],
      ];
      const uv = P.map((p) => [p[0] / 4, -p[2] / 4]);
      quads.add(
        P,
        [0, 1, 0],
        uv,
        P.map((p) => atCorner(level, open, p[0], p[2])),
        P.map((p) => atCorner(level, lit, p[0], p[2])),
      );
    }
  }
}
function wallSide(level, walls, edges, lit, rnd, x, y, h, dx, dy) {
  const faces = level.isFloor(x + dx, y + dy);
  const h0 = faces ? 0 : wallHeight(level, x + dx, y + dy);
  if (!faces && h0 >= h) return;
  const a = dx ? [x + (dx > 0 ? 1 : 0), dx > 0 ? y + 1 : y] : [dy > 0 ? x : x + 1, y + (dy > 0 ? 1 : 0)];
  const b = dx ? [a[0], dx > 0 ? y : y + 1] : [dy > 0 ? x + 1 : x, a[1]];
  const levels = faces ? [h0, Math.min(1.1, h), h] : [h0, h];
  const light = (p) => (faces ? lit(p[0] + dx * 0.4, p[2] + dy * 0.4) * (1.25 - p[1] * 0.3) : 0);
  const shade = (p) => (faces ? 0.55 + 0.45 * Math.min(1, p[1] / 0.7) : 0.8) * (0.96 + rnd() * 0.06);
  for (let k = 0; k < levels.length - 1; k++) {
    const [lo, hi] = [levels[k], levels[k + 1]];
    if (hi <= lo) continue;
    const P = [
      [a[0], lo, a[1]],
      [b[0], lo, b[1]],
      [b[0], hi, b[1]],
      [a[0], hi, a[1]],
    ];
    walls.add(
      P,
      [dx, 0, dy],
      P.map((p) => [(dx ? -p[2] * dx : p[0] * dy) / 3, p[1] / 3]),
      P.map(shade),
      P.map(light),
    );
  }
  const e = 0.09;
  const t = h + 0.012;
  const rim = [
    [a[0], t, a[1]],
    [b[0], t, b[1]],
    [b[0] - dx * e, t, b[1] - dy * e],
    [a[0] - dx * e, t, a[1] - dy * e],
  ];
  edges.add(
    rim,
    [0, 1, 0],
    rim.map(() => [0, 0]),
    1,
    NONE,
  );
}

export function buildWorld(level, lightAt) {
  const group = new T.Group();
  const [floors, walls, tops, edges] = [new Quads(), new Quads(), new Quads(), new Quads()];
  const rnd = seeded(9);
  const L = [0, 0, 0, 0];
  const lit = (x, y) => lightAt(x, y, L)[0];
  const open = (x, y) => lightAt(x, y, L)[3];
  for (let y = 0; y < level.h; y++) {
    for (let x = 0; x < level.w; x++) {
      if (level.isFloor(x, y)) {
        floorCell(level, floors, lit, open, x, y);
        continue;
      }
      const h = wallHeight(level, x, y);
      for (const [dx, dy] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ])
        wallSide(level, walls, edges, lit, rnd, x, y, h, dx, dy);
      const P = [
        [x, h, y + 1],
        [x + 1, h, y + 1],
        [x + 1, h, y],
        [x, h, y],
      ];
      tops.add(
        P,
        [0, 1, 0],
        P.map((p) => [p[0] / 3, -p[2] / 3]),
        1,
        NONE,
      );
    }
  }
  const add = (geo, mat, cast, receive) => {
    const o = new T.Mesh(geo, mat);
    o.castShadow = cast;
    o.receiveShadow = receive;
    o.matrixAutoUpdate = false;
    group.add(o);
  };
  add(floors.geometry(), building('floor'), false, true);
  add(walls.geometry(), building('wall'), true, true);
  add(tops.geometry(), building('top'), true, false);
  add(edges.geometry(), new T.MeshBasicMaterial({ color: CEL.line }), false, false);
  const props = buildProps(level, lightAt, rnd);
  if (props) add(props, building('prop'), true, true);
  return group;
}
