// The bag: a tall leather box with a lid, two buckled straps, side pockets, and the loot that lifts the lid when it is full.
import * as T from 'three';
import { Forge } from '../forge.js';
import { LEATHER } from '../parts.js';
import { BAG, RIG } from './rig.js';
const v3 = (x, y, z) => new T.Vector3(x, y, z);

/** A rounded rectangle seen from above. */
function slab(y, half, front, back, round, n = 20) {
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + Math.PI / n;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const soft = (x) => Math.sign(x) * Math.abs(x) ** round;
    return v3(soft(s) * half, y, (front + back) / 2 + (soft(c) * (front - back)) / 2);
  });
}
export function bagShape(C) {
  const f = new Forge(RIG);
  const { top, bottom, front, back, half } = BAG;
  const at = (k) => bottom + (top - bottom) * k;
  const body = [
    slab(at(0.02), half * 0.7, front - 0.04, back + 0.05, 0.6),
    slab(at(0.0) + 0.03, half * 0.94, front - 0.005, back + 0.008, 0.4),
    slab(at(0.14), half * 1.02, front, back - 0.012, 0.36),
    slab(at(0.5), half, front, back - 0.006, 0.36),
    slab(at(0.93), half * 0.95, front, back + 0.012, 0.36),
  ];
  const shut = (row, y) => row.map(() => v3(0, y, (front + back) / 2));
  f.net([shut(body[0], at(0.02)), ...body], (j) => (j < 2 ? C.leatherDark : C.leather), 'bag', { loop: true, flip: true, s: LEATHER });
  f.net([body[4], shut(body[4], at(0.9))], () => '#1a100b', 'bag', { loop: true, flip: true, bare: true, s: LEATHER });

  // the lid: over the top and down the far side, hinged where it meets his back
  const w = half * 1.05;
  const over = [
    [front + 0.004, at(0.9)],
    [front - 0.01, at(0.99)],
    [front - 0.07, at(1.06)],
    [back + 0.07, at(1.05)],
    [back - 0.01, at(0.97)],
    [back - 0.032, at(0.8)],
    [back - 0.034, at(0.56)],
  ];
  const across = [-1, -0.93, 0.93, 1];
  const outer = over.map(([z, y], j) => across.map((x) => v3(x * w * (j === 6 ? 0.96 : 1), y - (Math.abs(x) === 1 ? 0.022 : 0), z)));
  f.net(outer, (j) => (j === 5 ? C.leatherDark : C.leather), 'bag_lid', { flat: true, flip: true, s: LEATHER });
  for (const k of [1, -1]) {
    const cheek = over.slice(0, 6).map(([z, y]) => [v3(w * k, y - 0.022, z), v3(w * k, Math.min(y - 0.022, at(0.86)), z)]);
    f.net(cheek, () => C.leatherDark, 'bag_lid', { flat: true, flip: k < 0, s: LEATHER });
  }
  // straps over the lid and down the box, with one buckle each
  for (const k of [1, -1]) {
    const x = half * 0.5 * k;
    const lidStrap = over
      .slice(1)
      .map(([z, y], j) => [-0.03, 0.03].map((d) => v3(x + d, y + (j < 3 ? 0.014 : 0), z - (j > 1 ? 0.014 : 0))));
    f.net(lidStrap, () => C.leatherDark, 'bag_lid', { flat: true, flip: true, s: LEATHER });
    f.box([x, at(0.3), back - 0.012], [0.06, at(0.6) - at(0), 0.02], C.leatherDark, LEATHER, 'bag');
    f.box([x, at(0.5), back - 0.045], [0.09, 0.08, 0.02], C.gold, LEATHER, 'bag');
    f.box([x, at(0.5), back - 0.053], [0.046, 0.038, 0.018], C.leatherDark, LEATHER, 'bag');
    // side pocket
    const p = (y, out) =>
      slab(y, 0.04 + out, (front + back) / 2 + 0.085, (front + back) / 2 - 0.085, 0.45, 10).map((q) => q.add(v3(half * 1.02 * k, 0, 0)));
    const pocket = [p(at(0.1), -0.02), p(at(0.16), 0.004), p(at(0.52), 0.004), p(at(0.58), 0.012), p(at(0.66), 0.004), p(at(0.68), -0.035)];
    f.net(pocket, (j) => (j > 1 ? C.leatherDark : C.leather), 'bag', { loop: true, flip: true, s: LEATHER });
  }
  loot(f, C, at);
  return f.build();
}
/** Gold that shows between box and lid. Its bone scales it from nothing. */
function loot(f, C, at) {
  const { front, back, half } = BAG;
  const mid = (front + back) / 2;
  // a chest too big for the bag: its corner stands out on one side, with a gold band and a lock
  const turn = [0.34, 0.12, 0.2];
  f.box([half * 0.66, at(0.87), mid - 0.03], [0.27, 0.17, 0.19], C.leatherDark, LEATHER, 'bag_load', turn);
  f.box([half * 0.99, at(0.87) + 0.018, mid - 0.034], [0.05, 0.182, 0.202], C.gold, LEATHER, 'bag_load', turn);
  f.box([half * 0.66, at(0.87) + 0.066, mid - 0.03], [0.278, 0.036, 0.2], C.gold, LEATHER, 'bag_load', turn);
  f.box([-half * 0.84, at(0.86), mid - 0.05], [0.12, 0.09, 0.14], C.lining, LEATHER, 'bag_load', [0.4, -0.4, -0.5]);
}
