// Cast C. Thieves who came before him and stayed: each has crawled head first into what he would not put down. Face: one eye like the hero's.
import { Forge } from '../../../src/actors/forge.js';
import { CORE, S, SIDE, TAU, arms, box, held, hoop, legs, mark, plate, ring, rod, solid, tipped, tube, v } from '../kit.js';
const [X, Y] = [v(1, 0, 0), v(0, 1, 0)];
const C = { cloth: '#40354a', cloth2: '#2c2534', sack: '#59483f', sack2: '#41342f', patch: '#75614f', rope: '#b7a582', wood: '#3c2d28', wood2: '#513c33', iron: '#565c68', iron2: '#868d99', wrap: '#7c7163' }; // prettier-ignore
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
    solid(f, [box(1.3, 0.27, 0.23, o), box(1.86, 0.31, 0.26, { ...o, tilt: [0, 0.08] })], C.wood2, CORE);
    solid(f, [box(1.84, 0.25, 0.21, o), box(2.06, 0.25, 0.19, o)], '#000', CORE, { s: S.glow });
    // the lid stands open a hand's breadth at the front, and he looks out
    const lid = { ...o, x: 0.05, tilt: [0.22, 0.1] };
    solid(f, [box(2.06, 0.33, 0.28, lid), box(2.2, 0.33, 0.27, lid), box(2.36, 0.31, 0.17, { ...lid, z: -0.1 }), box(2.4, 0.3, 0.06, { ...lid, z: -0.12 })], C.wood, CORE); // prettier-ignore
    solid(f, [box(1.29, 0.05, 0.25, { ...o, x: -0.15 }), box(1.87, 0.05, 0.28, { ...o, x: -0.17 })], C.rope, CORE);
    mark(f, lidded(0.085, 0.125), X, v(0, 0.95, -0.3).normalize(), v(0.07, 1.95, 0.215), CORE, { c: '#ffffff' });
  });
  // a sword too good to sell, wrapped to the tip
  rod(f, '_r', -0.36, 0.2, 0.024, C.wood);
  held(f, '_r', [[-0.065, 0.16], [0.065, 0.16], [0.08, 1.3], [0.0, 1.68], [-0.08, 1.3]], 0.05, C.iron2, { edge: C.iron, hub: [0, 0.8], ...iron }); // prettier-ignore
  for (const d of [0.3, 0.42, 0.54, 0.95, 1.05]) held(f, '_r', [[-0.09, d], [0.09, d + 0.04], [0.09, d + 0.12], [-0.09, d + 0.08]], 0.085, C.wrap, { bevel: 0.01 }); // prettier-ignore
  return f.build();
}
function hoard() {
  const f = new Forge();
  legs(f, [0.12, 0.1, 0.09], C.cloth2, { foot: 0.1, boot: C.wrap });
  arms(f, [0.11, 0.1, 0.09, 0.14], C.cloth, { hand: C.wrap });
  // the bag has come down over his head and shoulders. What is in it pushes corners out and drags it forward
  const lumps = (a, k) => 1 + [0.1, -0.09, 0.05, -0.05, 0.08, -0.08, 0.09, -0.06, 0.04, 0.11, -0.09, 0.02][k % 12];
  const o = { n: 12, shape: lumps };
  solid(f, [ring(0.6, 0.38, 0.32, { ...o, z: 0.06 }), ring(0.76, 0.6, 0.5, { ...o, z: 0.08, tilt: [-0.1, 0.1] }), ring(1.05, 0.64, 0.54, { ...o, z: 0.02, tilt: [-0.15, -0.1] }), ring(1.42, 0.52, 0.42, { ...o, z: -0.1, tilt: [-0.25, 0.12] }), ring(1.68, 0.3, 0.24, { ...o, z: -0.2, tilt: [-0.2, 0.1] }), ring(1.76, 0.13, 0.12, { n: 12, z: -0.24, x: -0.06 })], (j) => (j === 0 ? C.sack2 : C.sack), CORE); // prettier-ignore
  // the empty neck lies over one shoulder
  tube(f, [v(-0.06, 1.7, -0.24), v(-0.16, 1.85, -0.2), v(-0.34, 1.78, -0.06), v(-0.52, 1.5, 0.08), v(-0.6, 1.24, 0.14)], [0.12, 0.11, [0.15, 0.1], [0.19, 0.07], [0.24, 0.04]], C.sack2, CORE, { n: 6 }); // prettier-ignore
  tube(f, [v(-0.1, 1.76, -0.24), v(-0.15, 1.82, -0.21)], [0.16, 0.16], C.rope, CORE, { n: 7 });
  // torn open just enough to see
  const up = v(0, 0.8, -0.6).normalize();
  plate(f, [[-0.34, 0.03], [-0.16, -0.1], [0.02, -0.07], [0.16, -0.13], [0.33, -0.02], [0.2, 0.1], [0.04, 0.08], [-0.14, 0.13]], X, up, v(0.05, 1.33, 0.36), 0.02, '#000', CORE, { bevel: 0.002, s: S.glow, bare: true }); // prettier-ignore
  mark(f, lidded(0.06, 0.095), X, up, v(0.11, 1.34, 0.378), CORE, { c: '#ffffff' });
  return f.build();
}
function lifted() {
  const f = new Forge();
  legs(f, [0.06, 0.05, 0.045], C.cloth2, { foot: 0.055, boot: C.wrap });
  arms(f, [0.06, 0.045, 0.04, 0.06], C.cloth, { hand: C.wrap });
  solid(f, [ring(0.6, 0.24, 0.2, { n: 10, shape: (a, k) => 1 + (k % 2) * 0.15 }), ring(1.0, 0.16, 0.13, { n: 10 }), ring(1.4, 0.18, 0.14, { n: 10 }), ring(1.52, 0.12, 0.12, { n: 10 })], (j) => (j === 0 ? C.cloth2 : C.cloth), [...HIPS, CORE]); // prettier-ignore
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
  ].forEach(([a, from, to, w]) => {
    // prettier-ignore
    const d = v(Math.cos(a), Math.sin(a), -0.12).normalize();
    const side = d
      .clone()
      .cross(v(0, 0, 1))
      .normalize();
    const l = to - from;
    plate(f, [[-w, 0], [w, 0], [w * 0.95, l * 0.75], [0, l], [-w * 0.95, l * 0.75]], side, d, c.clone().addScaledVector(d, from), 0.06, C.iron2, 'head', { edge: C.iron, ...iron }); // prettier-ignore
  });
  return f.build();
}
function emptied() {
  const f = new Forge();
  legs(f, [0.05, 0.038, 0.034], C.cloth2, { foot: 0.045, boot: C.wrap });
  arms(f, [0.045, 0.034, 0.03, 0.05], C.cloth2, { hand: C.wrap });
  solid(f, [ring(0.5, 0.17, 0.14, { n: 10, shape: (a, k) => 1 + (k % 2) * 0.25 }), ring(0.98, 0.1, 0.085, { n: 10 }), ring(1.4, 0.13, 0.1, { n: 10 }), ring(1.5, 0.08, 0.08, { n: 10 })], (j) => (j === 0 ? C.cloth2 : C.cloth), ['pelvis', 'spine_01', CORE, 'spine_03']); // prettier-ignore
  // his own satchel, empty, pulled over the head: flat, square, hanging to one side, the flap up behind and the strap trailing
  tipped(f, 0.3, 1.55, () => {
    const o = { x: 0.03, z: 0.02, cut: 0.02, tilt: [0, -0.22] };
    solid(f, [box(1.4, 0.21, 0.13, o), box(1.88, 0.24, 0.12, o), box(1.95, 0.23, 0.05, o)], (j) => (j === 0 ? C.sack2 : C.sack), 'head');
    solid(f, [box(1.9, 0.24, 0.03, { ...o, z: -0.1, tilt: [0, -0.22] }), box(2.22, 0.22, 0.02, { ...o, x: 0.09, z: -0.2, tilt: [0, -0.22] })], C.patch, 'head'); // prettier-ignore
    eye(f, v(0.03, 1.68, 0.165), v(0, 1, 0), 'head', { w: 0.14, h: 0.12, x: 0.0, size: 1.15 });
  });
  const strap = (k, end) => tube(f, [v(k * 0.17, 1.62, -0.2), v(k * 0.17, 1.3, -0.25), v(k * 0.16, 0.95, -0.26), v(k * 0.15, end, -0.27)], [0.045, 0.045, 0.045, 0.05].map((r) => [r, 0.02]), C.rope, ['cape0', 'cape1', 'cape2'], { n: 4, ref: X }); // prettier-ignore
  strap(1, 0.4);
  strap(-1, 0.62);
  for (const [q] of SIDE) {
    rod(f, q, -0.12, 0.1, 0.02, C.wood, { n: 5 });
    held(f, q, [[-0.05, 0.08], [0.05, 0.08], [0.05, 0.6], [-0.05, 0.74]], 0.035, C.iron2, { edge: C.iron, bevel: 0.014, ...iron }); // prettier-ignore
  }
  return f.build();
}
export default {
  id: 'stayed',
  letter: 'C',
  name: 'Kẻ trộm ở lại',
  idea: 'Những tên trộm đến trước mình và không chịu về: mỗi tên đã chui đầu vào thứ hắn không nỡ buông. Mặt là một con mắt trắng, giống mắt nhân vật chính nhưng đã sụp mí.',
  later: 'Văn phòng: người ôm hồ sơ, máy tính, ghế. Lò rèn: người ôm than, đe.',
  guards: {
    headsman: { name: 'Kẻ trong rương', about: 'Cái rương đi đường đã sụp xuống trùm mất đầu, hắn nhìn ra qua khe nắp.', shape: trunk },
    ram: { name: 'Kẻ trong bao', about: 'Cái bao đã trùm mất đầu và vai, chỉ còn chân, tay và một mắt.', shape: hoard },
    lodestar: { name: 'Kẻ bị nhấc', about: 'Cục nam châm nuốt mất đầu, nhấc bổng cả người, hút theo gươm của người khác.', shape: lifted },
    shade: { name: 'Kẻ trắng tay', about: 'Cái túi vuông đã rỗng trùm lên đầu, quai túi lết sau lưng.', shape: emptied },
  },
};
