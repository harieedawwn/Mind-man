// Shape of the thief (docs/ref/hero.jpg): faceted teal hood, two white eyes, high scarf, layered mantle, open cloak with a gold lining.
import { Forge } from '../forge.js';
import { CLOTH, GLOW } from '../parts.js';
import { CLOAK, EYE, OPENING, RIG, cloakAt, onFace } from './rig.js';
import { arms, gear, legs, torso } from './body.js';
import { C, v3 } from './colours.js';
import { bagShape } from './bag.js';
const face = (x, up, out) => v3(...onFace(x, up, out));
/** Mirrors half an outline: [top, ...one side, bottom] becomes a closed ring starting at the top. */
const ring = ([top, ...side], bottom) => [top, ...side, bottom, ...side.map((p) => v3(-p.x, p.y, p.z)).reverse()];

function hood(f) {
  const edge = (grow, out) => {
    const p = (x, up) => face(x * grow, up * grow + (grow - 1) * 0.02, out);
    return ring([p(0, 0.225), p(0.1, 0.165), p(0.17, 0.045), p(0.158, -0.085), p(0.08, -0.165)], p(0, -0.18));
  };
  const middle = ring(
    [v3(0, 1.415, 0.02), v3(0.155, 1.375, 0.015), v3(0.228, 1.21, 0.01), v3(0.226, 1.06, 0.03), v3(0.13, 0.965, 0.09)],
    v3(0, 0.95, 0.12),
  );
  const back = ring(
    [v3(0, 1.43, -0.085), v3(0.155, 1.375, -0.085), v3(0.215, 1.21, -0.09), v3(0.21, 1.06, -0.085), v3(0.12, 0.965, -0.07)],
    v3(0, 0.95, -0.06),
  );
  const end = ring(
    [v3(0, 1.385, -0.17), v3(0.105, 1.33, -0.175), v3(0.16, 1.2, -0.185), v3(0.145, 1.07, -0.175), v3(0.07, 1.0, -0.14)],
    v3(0, 0.97, -0.12),
  );
  const close = end.map(() => v3(0, 1.19, -0.235));
  f.net([edge(1, 0.035), edge(1.13, 0.03)], () => C.rim, 'head', { loop: true, flat: true, flip: true, s: CLOTH });
  f.net([edge(1.13, 0.03), middle, back, end, close], () => C.hood, 'head', { loop: true, flat: true, flip: true, s: CLOTH });
  // the tip: a small horn of its own, bent back and to one side
  const horn = [
    [0.01, 1.35, -0.1, 0.085],
    [0.045, 1.425, -0.175, 0.05],
    [0.125, 1.475, -0.27, 0],
  ].map(([x, y, z, r]) =>
    Array.from({ length: 5 }, (_, i) => {
      const t = (i / 5) * Math.PI * 2;
      return v3(x + Math.sin(t) * r, y + Math.cos(t) * r * 0.75, z + Math.cos(t) * r * 0.65);
    }),
  );
  f.net(horn, () => C.hood, 'head', { loop: true, flat: true, flip: true, s: CLOTH });
  const deep = edge(0.97, -0.05);
  const inside = [edge(1, 0.035), deep, deep.map((p) => p.clone().lerp(face(0, 0, -0.004), 0.55)), deep.map(() => face(0, 0, 0))];
  f.net(inside, () => C.black, 'head', { loop: true, bare: true, flip: true, s: GLOW });
}
function eyes(f) {
  for (const [s, k] of [
    ['_l', 1],
    ['_r', -1],
  ]) {
    const n = 12;
    const oval = (r) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return face(EYE.x * k + Math.sin(a) * EYE.wide * r, EYE.up + Math.cos(a) * EYE.tall * r, 0.004 + (1 - r) * 0.006);
      });
    f.net([oval(0), oval(1)], () => C.eye, 'eye' + s, { loop: true, bare: true, s: GLOW });
    const lid = (x, down) => face((EYE.x + x) * k, EYE.up + EYE.tall * 1.45 - down, 0.013);
    f.net(
      [
        [lid(-0.076, 0), lid(0.056, 0)],
        [lid(-0.076, 0.2), lid(0.056, 0.2)],
      ],
      () => C.black,
      'lid' + s,
      { bare: true, s: GLOW },
    );
  }
}
/** The scarf's upper edge is flat and a little higher in the middle: curved up at the ends it would read as a grin. */
function scarf(f) {
  const row = (list) => [...list.map(([x, up, out]) => face(-x, up, out)).reverse(), ...list.slice(1).map((p) => face(...p))];
  const front = [
    row([
      [0, -0.086, 0],
      [0.09, -0.094, 0],
      [0.172, -0.112, -0.045],
    ]),
    row([
      [0, -0.088, 0.046],
      [0.1, -0.097, 0.04],
      [0.198, -0.12, -0.045],
    ]),
    row([
      [0.0, -0.19, 0.058],
      [0.1, -0.185, 0.046],
      [0.208, -0.175, -0.05],
    ]),
    row([
      [0, -0.29, 0.03],
      [0.1, -0.275, 0.015],
      [0.19, -0.24, -0.08],
    ]),
  ];
  f.net(front, (j) => (j === 2 ? C.scarfLow : C.scarf), 'head', { s: CLOTH });
  const loop = (y, rx, front_, back, lift = 0) =>
    Array.from({ length: 16 }, (_, k) => {
      const a = (k / 16) * Math.PI * 2;
      const c = Math.cos(a);
      return v3(Math.sin(a) * rx, y + Math.sin(a * 2 + 0.7) * lift, 0.01 + c * (c > 0 ? front_ : back));
    });
  const rolls = [
    loop(1.0, 0.15, 0.16, 0.14),
    loop(0.975, 0.215, 0.225, 0.175, 0.008),
    loop(0.925, 0.222, 0.228, 0.18, 0.012),
    loop(0.89, 0.19, 0.2, 0.16),
  ];
  f.net(rolls, () => C.scarfLow, ['neck_01', 'spine_03'], { loop: true, s: CLOTH });
}

/** Cloth follows the four nearest cloak bones; hold: how much of it stays with the chest instead. */
function clothWeights(u, v, hold = 0) {
  const c = Math.min(CLOAK.chains - 1.001, Math.max(0, u * (CLOAK.chains - 1)));
  const r = Math.min(CLOAK.joints - 1, Math.max(0, v * CLOAK.joints - 0.5));
  const [i, j] = [Math.floor(c), Math.min(CLOAK.joints - 2, Math.floor(r))];
  const [a, b] = [c - i, r - j];
  if (hold)
    return [
      [`cloak${i}_0`, (1 - a) * (1 - hold)],
      [`cloak${i + 1}_0`, a * (1 - hold)],
      ['spine_03', hold],
    ];
  return [
    [`cloak${i}_${j}`, (1 - a) * (1 - b)],
    [`cloak${i + 1}_${j}`, a * (1 - b)],
    [`cloak${i}_${j + 1}`, (1 - a) * b],
    [`cloak${i + 1}_${j + 1}`, a * b],
  ];
}
const US = [0, 0.024, 0.05, ...Array.from({ length: 27 }, (_, i) => 0.05 + ((i + 1) / 28) * 0.92), 0.97, 0.988, 1];
const VS = [0, 0.17, 0.34, 0.5, 0.66, 0.8, 0.865, 0.92, 1];
function cloak(f) {
  const net = (shift) =>
    VS.map((v) =>
      US.map((u) => {
        const p = v3(...cloakAt(u, v));
        const c = v3(0, p.y, 0);
        return p.add(c.sub(p).setLength(shift));
      }),
    );
  const weights = (j, k) => clothWeights(US[k], VS[j]);
  const outer = net(0);
  const inner = net(0.012);
  const last = US.length - 2;
  const colour = (j, k) => {
    if (k < 2) return C.lining; // his left edge folds open
    if (j === 6 || k === last) return C.gold;
    return j > 6 ? C.hem : C.cloak;
  };
  f.net(outer, colour, weights, { s: CLOTH });
  f.net(inner, () => C.lining, weights, { s: CLOTH, flip: true, bare: true });
}
function mantle(f) {
  const N = 28;
  const gapless = (a) => ((((a - OPENING) / (Math.PI * 2)) % 1) + 1) % 1;
  const bump = (a, at, w) => Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at))) / w);
  const rows = [
    [0.95, 0.13, 0.15, 0.13],
    [0.915, 0.215, 0.2, 0.165],
    [0.86, 0.29, 0.235, 0.185],
    [0.785, 0.335, 0.27, 0.195],
    [0.725, 0.36, 0.295, 0.2],
    [0.7, 0.366, 0.302, 0.202],
  ];
  const at = rows.map(([y, rx, front, back], j) =>
    Array.from({ length: N }, (_, k) => {
      const a = (k / N) * Math.PI * 2;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const drop =
        j > 2
          ? ((j - 2) / 3) * (0.13 * bump(a, -0.22, 0.42) + 0.09 * bump(a, -0.9, 0.3) + 0.07 * (bump(a, 1.8, 0.5) + bump(a, -1.8, 0.5)))
          : 0;
      const corner = j > 2 ? 1 + 0.05 * (bump(a, 1.8, 0.5) + bump(a, -1.8, 0.5)) : 1;
      return v3(s * rx * corner, y - drop, c * (c > 0 ? front : back) - 0.005);
    }),
  );
  const weights = (j, k) => clothWeights(gapless((k / N) * Math.PI * 2), 0, 1 - 0.75 * (j / 5) ** 2);
  f.net(at, (j) => (j === 4 ? C.rim : C.mantle), weights, { loop: true, flat: true, s: CLOTH });
  // a square flap of its own under the clasp
  const flap = [0.84, 0.72, 0.645, 0.625].map((y, j) => {
    const out = [0.262, 0.312, 0.335, 0.338][j];
    return [0.36, 0.62, 0.9].map((a, k) => v3(Math.sin(a) * out * 1.16, y - (k === 0 ? j * 0.012 : 0), Math.cos(a) * out));
  });
  f.net(
    flap,
    (j) => (j === 2 ? C.rim : C.scarf),
    (j, k) => clothWeights(gapless([0.36, 0.62, 0.9][k]), 0, 0.45),
    { flat: true, s: CLOTH },
  );
}

/** [body with cloak, bag]: two meshes on one skeleton. */
export function shape() {
  const f = new Forge(RIG);
  hood(f);
  eyes(f);
  scarf(f);
  mantle(f);
  cloak(f);
  gear(f);
  torso(f);
  legs(f);
  arms(f);
  return [f.build(), bagShape(C)];
}
