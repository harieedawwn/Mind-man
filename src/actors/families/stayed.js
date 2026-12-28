// Cast C. Thieves who came before him and stayed: each has crawled head first into what he would not put down. Face: one eye like the hero's.
import { Forge } from '../forge.js';
import {
  BROAD,
  CORE,
  FLEX,
  PULLED,
  S,
  SIDE,
  TAU,
  arms,
  box,
  held,
  hoop,
  legs,
  mark,
  plate,
  ring,
  rod,
  solid,
  thing,
  tipped,
  tube,
  v,
} from '../kit.js';
const [X, Y] = [v(1, 0, 0), v(0, 1, 0)];
const C = { cloth: '#40354a', cloth2: '#2c2534', sack: '#59483f', sack2: '#41342f', patch: '#75614f', linen: '#a3957f', linen2: '#7d705f', gold: '#c79a4a', rope: '#b7a582', wood: '#3c2d28', wood2: '#513c33', iron: '#565c68', iron2: '#868d99', wrap: '#7c7163' }; // prettier-ignore
const iron = { s: S.iron };
const HIPS = ['pelvis', 'thigh_l', 'thigh_r'];
/** Tall like the hero's, but the lid has come down over it at a slant. */
const lidded = (a, b, n = 12) =>
  Array.from({ length: n }, (_, i) => {
    const x = Math.cos((i / n) * TAU) * a;
    return [x, Math.min(Math.sin((i / n) * TAU) * b, b * 0.3 - x * 0.7)];
  });
/** A dark opening with one tall white eye in it. */
function eye(f, at, up, bone, { w = 0.17, h = 0.16, x = 0.03, size = 1 } = {}) {
  const out = X.clone().cross(up).normalize();
  plate(f, [[-w, -h * 0.5], [-w * 0.5, -h], [w * 0.6, -h], [w, -h * 0.4], [w * 0.8, h * 0.8], [-w * 0.7, h]], X, up, at, 0.02, '#000', bone, { bevel: 0.002, s: S.glow, bare: true }); // prettier-ignore
  mark(f, lidded(0.052 * size, 0.1 * size), X, up, at.clone().addScaledVector(out, 0.018).addScaledVector(X, x), bone, { c: '#ffffff' });
}

function trunk() {
  const f = new Forge();
  legs(f, [0.08, 0.065, 0.06], C.cloth2, { foot: 0.07, boot: C.wrap });
  arms(f, [0.085, 0.06, 0.05, 0.075], C.cloth, { hand: C.wrap });
  solid(f, [ring(0.28, 0.34, 0.29, { n: 12, shape: (a, k) => 1 + (k % 2) * 0.12 }), ring(0.95, 0.23, 0.19, { n: 12 }), ring(1.38, 0.25, 0.19, { n: 12 })], (j) => (j === 0 ? C.cloth2 : C.cloth), [...HIPS, CORE]); // prettier-ignore
  // the great travelling trunk he took: carried so long that it has come down over his head
  tipped(f, 0.3, 1.45, () => {
    const o = { x: 0.02, z: -0.06, cut: 0.03 };
    solid(f, [box(1.3, 0.27, 0.23, o), box(1.86, 0.31, 0.26, { ...o, tilt: [0, 0.08] })], C.wood2, 'head');
    solid(f, [box(1.84, 0.25, 0.21, o), box(2.06, 0.25, 0.19, o)], '#000', 'head', { s: S.glow });
    // the lid stands open a hand's breadth at the front, and he looks out
    const lid = { ...o, x: 0.05, tilt: [0.22, 0.1] };
    f.loose(() => solid(f, [box(2.06, 0.33, 0.28, lid), box(2.2, 0.33, 0.27, lid), box(2.36, 0.31, 0.17, { ...lid, z: -0.1 }), box(2.4, 0.3, 0.06, { ...lid, z: -0.12 })], C.wood, 'head')); // prettier-ignore
    solid(f, [box(1.29, 0.05, 0.25, { ...o, x: -0.15 }), box(1.87, 0.05, 0.28, { ...o, x: -0.17 })], C.rope, 'head');
    mark(f, lidded(0.085, 0.125), X, v(0, 0.95, -0.3).normalize(), v(0.07, 1.95, 0.215), 'head', { c: '#ffffff' });
  });
  // a sword too good to sell, wrapped to the tip
  rod(f, '_r', -0.36, 0.2, 0.024, C.wood);
  held(f, '_r', [[-0.065, 0.16], [0.065, 0.16], [0.08, 1.3], [0.0, 1.68], [-0.08, 1.3]], 0.05, C.iron2, { edge: C.iron, hub: [0, 0.8], ...iron }); // prettier-ignore
  for (const d of [0.3, 0.42, 0.54, 0.95, 1.05]) held(f, '_r', [[-0.09, d], [0.09, d + 0.04], [0.09, d + 0.12], [-0.09, d + 0.08]], 0.085, C.wrap, { bevel: 0.01 }); // prettier-ignore
  return f.build();
}
const BAG = PULLED(0.8, 1.2, 1);
function hoard() {
  const f = new Forge(BROAD);
  legs(f, [0.12, 0.1, 0.09], C.cloth2, { foot: 0.1, boot: C.wrap });
  arms(f, [0.11, 0.1, 0.09, 0.14], C.cloth, { hand: C.wrap });
  // the bag has come down over his head and shoulders. What is in it pushes corners out and drags it forward
  const lumps = (a, k) => 1 + [0.1, -0.09, 0.05, -0.05, 0.08, -0.08, 0.09, -0.06, 0.04, 0.11, -0.09, 0.02][k % 12];
  const o = { n: 12, shape: lumps };
  solid(f, [ring(0.6, 0.38, 0.32, { ...o, z: 0.06 }), ring(0.76, 0.54, 0.46, { ...o, z: 0.08, tilt: [-0.1, 0.1] }), ring(1.05, 0.57, 0.49, { ...o, z: 0.02, tilt: [-0.15, -0.1] }), ring(1.42, 0.49, 0.41, { ...o, z: -0.1, tilt: [-0.25, 0.12] }), ring(1.68, 0.3, 0.24, { ...o, z: -0.2, tilt: [-0.2, 0.1] }), ring(1.76, 0.13, 0.12, { n: 12, z: -0.24, x: -0.06 })], (j) => (j === 0 ? C.sack2 : C.sack), BAG); // prettier-ignore
  // the empty neck lies over one shoulder
  f.loose(() => tube(f, [v(-0.06, 1.7, -0.24), v(-0.16, 1.85, -0.2), v(-0.34, 1.78, -0.06), v(-0.52, 1.5, 0.08), v(-0.6, 1.24, 0.14)], [0.12, 0.11, [0.15, 0.1], [0.19, 0.07], [0.24, 0.04]], C.sack2, FLEX, { n: 6 })); // prettier-ignore
  tube(f, [v(-0.1, 1.76, -0.24), v(-0.15, 1.82, -0.21)], [0.16, 0.16], C.rope, FLEX, { n: 7 });
  // torn open just enough to see
  const up = v(0, 0.8, -0.6).normalize();
  plate(f, [[-0.34, 0.03], [-0.16, -0.1], [0.02, -0.07], [0.16, -0.13], [0.33, -0.02], [0.2, 0.1], [0.04, 0.08], [-0.14, 0.13]], X, up, v(0.05, 1.33, 0.36), 0.02, '#000', BAG, { bevel: 0.002, s: S.glow, bare: true }); // prettier-ignore
  mark(f, lidded(0.06, 0.095), X, up, v(0.11, 1.34, 0.378), BAG, { c: '#ffffff' });
  return f.build();
}
function lifted() {
  const f = new Forge();
  arms(f, [0.06, 0.045, 0.04, 0.06], C.cloth, { hand: C.wrap });
  // the coat hangs from him in one long piece, wound shut at the end: nothing in it stands on the floor any more
  const torn = (a, k) => 1 + (k % 2) * 0.3;
  solid(f, [ring(0.02, 0.05, 0.04, { n: 10, z: -0.2, shape: torn }), ring(0.3, 0.15, 0.12, { n: 10, z: -0.13, shape: torn }), ring(0.68, 0.24, 0.2, { n: 10, z: -0.05 }), ring(1.02, 0.17, 0.14, { n: 10 }), ring(1.4, 0.19, 0.15, { n: 10 }), ring(1.52, 0.12, 0.12, { n: 10 })], (j) => (j < 2 ? C.cloth2 : C.cloth), [...HIPS, 'calf_l', 'calf_r', CORE]); // prettier-ignore
  // the lodestone has taken his head in and pulls at everything else, first of all at the sky
  const o = { n: 8, z: -0.12 };
  solid(f, [ring(1.42, 0.16, 0.15, { ...o, z: -0.04 }), ring(1.58, 0.42, 0.33, { ...o, tilt: [0, 0.2] }), ring(1.9, 0.52, 0.42, { ...o, turn: 0.3 }), ring(2.2, 0.36, 0.3, { ...o, z: -0.18, tilt: [0.1, -0.25] })], (j) => (j === 3 ? '#7a7482' : j === 0 ? '#38343f' : '#57515f'), 'head'); // prettier-ignore
  const up = v(0, 0.8, -0.6).normalize();
  plate(f, [[-0.3, 0.09], [-0.12, -0.04], [-0.02, -0.12], [0.12, -0.1], [0.22, -0.02], [0.12, 0.1], [-0.08, 0.09]], X, up, v(0, 2.02, 0.23), 0.03, '#000', 'head', { bevel: 0.002, s: S.glow, bare: true }); // prettier-ignore
  mark(f, lidded(0.055, 0.09), X, up, v(0.06, 2.02, 0.25), 'head', { c: '#ffffff' });
  // three great blades it tore from their owners, all from the same side
  const c = v(0, 1.86, -0.14);
  [
    [-0.25, 0.34, 1.0, 0.1],
    [0.35, 0.3, 1.34, 0.12],
    [1.0, 0.26, 0.92, 0.09],
  ].forEach(([a, from, to, w], i) => {
    // prettier-ignore
    const d = v(Math.cos(a), Math.sin(a), -0.12).normalize();
    const side = d
      .clone()
      .cross(v(0, 0, 1))
      .normalize();
    const l = to - from;
    const blade = () => plate(f, [[-w, 0], [w, 0], [w * 0.95, l * 0.75], [0, l], [-w * 0.95, l * 0.75]], side, d, c.clone().addScaledVector(d, from), 0.06, C.iron2, 'head', { edge: C.iron, ...iron }); // prettier-ignore
    if (i === 1) f.loose(blade);
    else blade();
  });
  return f.build();
}
/** What is left of a sack that has nothing in it: pulled over his head, the long limp end hangs down his back. */
function emptied() {
  const f = new Forge();
  legs(f, [0.07, 0.055, 0.05], C.cloth2, { foot: 0.055, boot: C.wrap });
  arms(f, [0.065, 0.05, 0.045, 0.065], C.cloth, { hand: C.wrap });
  solid(f, [ring(0.5, 0.17, 0.14, { n: 10, shape: (a, k) => 1 + (k % 2) * 0.25 }), ring(0.98, 0.1, 0.085, { n: 10 }), ring(1.4, 0.13, 0.1, { n: 10 }), ring(1.5, 0.08, 0.08, { n: 10 })], (j) => (j === 0 ? C.cloth2 : C.cloth), ['pelvis', 'spine_01', CORE, 'spine_03']); // prettier-ignore
  const o = { n: 8, z: 0.0 };
  solid(f, [ring(1.38, 0.13, 0.12, { ...o, shape: (a, k) => 1 + (k % 2) * 0.2 }), ring(1.46, 0.1, 0.1, o), ring(1.62, 0.17, 0.16, o), ring(1.82, 0.16, 0.15, { ...o, z: -0.03 }), ring(1.93, 0.1, 0.09, { ...o, z: -0.1 })], (j) => (j === 0 ? C.linen2 : C.linen), 'head'); // prettier-ignore
  tube(f, [v(0, 1.45, 0), v(0, 1.49, 0)], [0.115, 0.115], C.rope, 'head', { n: 7 });
  const tail = [
    v(0.02, 1.86, -0.08),
    v(0.08, 1.98, -0.2),
    v(0.14, 1.8, -0.36),
    v(0.13, 1.4, -0.4),
    v(0.1, 0.95, -0.4),
    v(0.08, 0.42, -0.4),
  ];
  const hangs = (j) => [[['head', 1]], [['head', 1]], [['head', 0.4], ['cape0', 0.6]], [['cape0', 0.4], ['cape1', 0.6]], [['cape1', 0.4], ['cape2', 0.6]], [['cape2', 1]]][Math.max(0, Math.min(5, j - 1))]; // prettier-ignore
  tube(f, tail, [[0.13, 0.11], [0.13, 0.09], [0.13, 0.05], [0.14, 0.035], [0.17, 0.03], [0.21, 0.02]], (j) => (j > 3 ? C.linen2 : C.linen), hangs, { n: 6, ref: X }); // prettier-ignore
  tipped(f, 0.3, 1.6, () => {
    eye(f, v(0, 1.66, 0.165), v(0, 1, 0), 'head', { w: 0.13, h: 0.11, x: 0.0, size: 1.15 });
    f.loose(() => plate(f, [[-0.02, 0], [0.02, -0.14], [0.2, -0.1], [0.22, 0.06], [0.06, 0.1]], v(0.3, 0, -0.95).normalize(), Y, v(0.15, 1.72, 0.1), 0.03, C.patch, 'head')); // prettier-ignore
  });
  for (const [q] of SIDE) {
    rod(f, q, -0.12, 0.1, 0.02, C.wood, { n: 5 });
    held(f, q, [[-0.05, 0.08], [0.05, 0.08], [0.05, 0.6], [-0.05, 0.74]], 0.035, C.iron2, { edge: C.iron, bevel: 0.014, ...iron }); // prettier-ignore
  }
  return f.build();
}
/** The chest he could not put down. It is gone when he has fallen: it lies on the floor then. */
function small() {
  const f = new Forge();
  const o = { cut: 0.01, z: 0 };
  solid(f, [box(-0.12, 0.17, 0.12, o), box(0.03, 0.18, 0.13, o)], C.wood2, 'root');
  solid(f, [box(0.03, 0.19, 0.14, o), box(0.1, 0.18, 0.12, o), box(0.15, 0.17, 0.05, o)], C.wood, 'root');
  for (const x of [-0.11, 0.11]) solid(f, [box(-0.13, 0.022, 0.135, { ...o, x }), box(0.05, 0.022, 0.15, { ...o, x }), box(0.165, 0.022, 0.06, { ...o, x })], C.gold, 'root'); // prettier-ignore
  solid(f, [box(-0.03, 0.035, 0.012, { z: 0.14, cut: 0.004 }), box(0.06, 0.035, 0.012, { z: 0.15, cut: 0.004 })], C.gold, 'root');
  return f.build();
}
const carries = (bone, at, turn) => (actor, line) => {
  const o = thing(actor, line, 'small chest', small);
  o.position.set(...at).sub(actor.rig.J[bone]);
  o.rotation.set(...turn);
  o.userData.wear = (q) => (o.visible = q.carries !== false);
  actor.bone[bone].add(o);
  return o;
};
export default {
  headsman: { shape: trunk, hull: [0.2, 0.17, 0.5, 1.4], decor: carries('spine_03', [0.06, 1.12, -0.3], [0.1, 0.2, 0.12]) },
  ram: { shape: hoard, rig: BROAD, hull: [0.52, 0.42, 0.6, 1.5], decor: carries('spine_03', [0.26, 1.66, -0.12], [0.15, 0.5, -0.5]) },
  lodestar: { shape: lifted, decor: carries('head', [-0.42, 2.12, -0.06], [0.3, 0.6, 0.9]) },
  shade: { shape: emptied, decor: carries('spine_01', [-0.2, 1.0, -0.12], [0.1, 1.3, 0.15]) },
};
