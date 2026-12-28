// The den itself: a cellar behind the vault wall, cut open toward the camera, and the few things that are there from the first evening.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CEL } from '../palette.js';
import { masonry } from '../masonry.js';
import { seeded } from '../curves.js';
import { stonePaint } from './paint.js';
import { ball, box, shine, tube } from './pile.js';

export const ROOM = { left: -6, right: 6, back: -3, front: 3.5, high: 3.3 };
const HOLE = { x: 4.75, w: 1.5, h: 2.15 }; // broken through the vault's wall: his way in and out
export const WOOD = { light: '#a8774a', mid: '#80552f', dark: '#5a3a20' };
export const STONE = '#8d857f';

/** Where he stands for each station, what the camera looks at, how much of the room it takes in (metres up from the middle), and how large
 *  the station is for a finger. Numbers: [x, y, z]. */
export const SPOTS = {
  room: { look: [0, 1.0, -0.4], half: 3.05, pitch: 0.55 },
  opening: { look: [0.05, 1.42, 0.2], half: 1.36, pitch: 0.36, stand: [-1.28, -0.62, 0.8] },
  bench: { look: [0, 0.9, 0.2], half: 1.5, pitch: 0.5, stand: [-1.0, -0.62, 1.1], size: [2.9, 1.5] },
  tools: { look: [-2.35, 1.35, -2.9], half: 1.55, pitch: 0.36, stand: [-2.9, -1.75, -1.2], size: [2, 2.1] },
  shelf: { look: [0.35, 1.55, -2.9], half: 1.5, pitch: 0.34, stand: [-0.3, -1.75, -1.1], size: [2.3, 1.9] },
  map: { look: [2.65, 0.95, -2.2], half: 1.55, pitch: 0.5, stand: [1.75, -1.35, -0.9], size: [1.9, 1.7] },
  wardrobe: { look: [-4.65, 1.25, -2.5], half: 1.55, pitch: 0.4, stand: [-4.0, -1.35, -2.0], size: [1.9, 2.3] },
  ledger: { look: [-2.7, 0.75, 1.5], half: 1.4, pitch: 0.55, stand: [-2.65, 0.75, 1.5], size: [1.5, 1.5] },
  merge: { look: [3.4, 0.75, 1.1], half: 1.5, pitch: 0.55, stand: [2.35, 0.55, 0.5], size: [2, 1.6] },
  door: { stand: [4.75, -2.6, 1.57] },
};
export const BENCH = { top: 0.66, x: 0, z: 0.25 };

function plane(points, uv, normal) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv.flat(), 2));
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      points.flatMap(() => normal),
      3,
    ),
  );
  g.setAttribute(
    'glow',
    new T.Float32BufferAttribute(
      points.map(() => 0),
      1,
    ),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}
const wall = (x0, x1, y0, y1) => {
  const z = ROOM.back;
  const p = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]; // prettier-ignore
  return plane(p, p.map(([x, y]) => [x / 3, y / 3]), [0, 0, 1]); // prettier-ignore
};
/** Floor and back wall with the hole in it. */
export function shell() {
  const { left, right, back, front, high } = ROOM;
  const p = [[left, 0, front], [right, 0, front], [right, 0, back], [left, 0, back]]; // prettier-ignore
  const floor = new T.Mesh(plane(p, p.map(([x, , z]) => [x / 4, -z / 4]), [0, 1, 0]), stonePaint(masonry('floor', CEL.masonry), '#8f8782')); // prettier-ignore
  const [a, b] = [HOLE.x - HOLE.w / 2, HOLE.x + HOLE.w / 2];
  const sides = mergeGeometries([wall(left, a, 0, high), wall(b, right, 0, high), wall(a, b, HOLE.h, high)]);
  const stone = new T.Mesh(sides, stonePaint(masonry('wall', CEL.masonry), '#857c7c'));
  floor.receiveShadow = stone.receiveShadow = true;
  const beyond = new T.Mesh(new T.PlaneGeometry(HOLE.w + 0.3, HOLE.h + 0.3), new T.MeshBasicMaterial({ color: '#a37c4c' }));
  beyond.position.set(HOLE.x, HOLE.h / 2, back - 0.25);
  const g = new T.Group();
  g.add(floor, stone, beyond);
  return g;
}
function brokenEdge() {
  const rnd = seeded(4);
  const out = [];
  const { back } = ROOM;
  const stone = (x, y) =>
    box(rnd() < 0.5 ? STONE : '#79716d', 0.34 + rnd() * 0.2, 0.26 + rnd() * 0.12, 0.42, x, y, back + 0.03, 0, 0, (rnd() - 0.5) * 0.35);
  for (let y = 0.14; y < HOLE.h; y += 0.31)
    for (const k of [-1, 1]) out.push(stone(HOLE.x + k * (HOLE.w / 2 + 0.05 + (rnd() - 0.5) * 0.16), y));
  for (let x = -0.6; x <= 0.61; x += 0.4) out.push(stone(HOLE.x + x, HOLE.h + 0.06 + (rnd() - 0.5) * 0.12));
  for (const [x, z, s] of [[3.75, -2.55, 0.3], [5.65, -2.3, 0.36], [5.4, -2.65, 0.22]]) out.push(box(STONE, s * 1.2, s, s, x, s / 2, z, 0, s * 9, 0.1)); // prettier-ignore
  return out;
}
export const candle = (x, y, z, tall = 0.2) => [
  tube('#efe3c4', 0.05, 0.06, tall, 7, x, y + tall / 2, z),
  { ...shine(ball('#ffcf5a', 0.055, x, y + tall + 0.09, z, 1.7)), thin: true },
];

/** What he has on the first evening: a mattress, a bench, a candle, nails in the wall, a plank, a crate to write on. */
export function firstThings() {
  const { left, right, back, front, high } = ROOM;
  const { top, z } = BENCH;
  const W = WOOD;
  return [
    // the cut edges of the walls: as dark as what lies behind them
    box('#0c0f13', 0.4, high, front - back, left - 0.2, high / 2, (front + back) / 2),
    box('#0c0f13', 0.4, high, front - back, right + 0.2, high / 2, (front + back) / 2),
    box('#0c0f13', right - left + 0.8, 0.3, 0.5, 0, high + 0.1, back - 0.2),
    ...brokenEdge(),
    // mattress
    box('#6d6a73', 1.5, 0.2, 2.1, -5.0, 0.1, 0.95),
    box('#5b8f86', 1.54, 0.1, 1.25, -5.0, 0.23, 1.35, 0.02, 0, 0.02),
    box('#c9bfa9', 0.9, 0.16, 0.42, -5.0, 0.27, 0.2, -0.1, 0.08, 0),
    // bench
    box(W.light, 3.0, 0.12, 1.05, 0, top - 0.06, z),
    box(W.mid, 2.7, 0.14, 0.1, 0, top - 0.2, z + 0.4),
    ...[-1.3, 1.3].flatMap((x) => [-0.38, 0.38].map((d) => box(W.dark, 0.16, top - 0.1, 0.16, x, (top - 0.1) / 2, z + d))),
    box(W.dark, 2.6, 0.08, 0.7, 0, 0.16, z),
    ...candle(-1.32, top, z + 0.3),
    tube('#4c4f57', 0.11, 0.13, 0.04, 9, -1.32, top + 0.02, z + 0.3),
    // tool wall: a board and nails
    box(W.mid, 2.0, 0.95, 0.07, -2.35, 1.62, back + 0.06),
    box(W.dark, 2.12, 0.09, 0.12, -2.35, 2.12, back + 0.08),
    box(W.dark, 2.12, 0.09, 0.12, -2.35, 1.12, back + 0.08),
    // shelf: one plank
    box(W.light, 2.2, 0.08, 0.42, 0.35, 1.2, back + 0.22),
    ...[-0.6, 1.3].map((x) => box(W.dark, 0.08, 0.3, 0.3, x, 1.03, back + 0.16)),
    // map table: a door on two barrels
    box(W.mid, 1.75, 0.09, 0.95, 2.65, 0.74, -2.2),
    ...[2.05, 3.25].map((x) => tube(W.dark, 0.27, 0.24, 0.7, 9, x, 0.35, -2.2)),
    box('#d9c79c', 0.95, 0.012, 0.62, 2.6, 0.795, -2.18, 0, 0.12, 0),
    { ...box('#7d5b34', 0.5, 0.012, 0.035, 2.55, 0.806, -2.2, 0, 0.5, 0), thin: true },
    { ...box('#7d5b34', 0.32, 0.012, 0.035, 2.75, 0.806, -2.05, 0, -0.7, 0), thin: true },
    { ...box('#a8321f', 0.1, 0.014, 0.1, 2.88, 0.807, -2.3, 0, 0.8, 0), thin: true },
    // wardrobe: a rail, his other cloak
    box(W.dark, 0.1, 2.0, 0.1, -5.45, 1.0, -2.6),
    box(W.dark, 0.1, 2.0, 0.1, -3.85, 1.0, -2.6),
    tube(W.light, 0.045, 0.045, 1.75, 7, -4.65, 1.95, -2.6, 0, 0, Math.PI / 2),
    // ledger: a crate, a book
    box(W.mid, 0.8, 0.56, 0.6, -2.7, 0.28, 1.5),
    box(W.dark, 0.84, 0.07, 0.64, -2.7, 0.42, 1.5),
    box('#7a2f2a', 0.5, 0.07, 0.36, -2.72, 0.6, 1.5, 0, 0.15, 0),
    box('#e8dcc0', 0.45, 0.05, 0.32, -2.72, 0.64, 1.5, 0, 0.15, 0),
  ];
}
