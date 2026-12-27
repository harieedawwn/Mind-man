// Cast B. The statues were stolen long ago; the empty plinths have got up to find them. Face: the blank name plate, lit.
import { Forge } from '../../../src/actors/forge.js';
import { CORE, S, SIDE, arms, box, held, legs, mark, plate, rod, solid, tipped, v } from '../kit.js';
const X = v(1, 0, 0);
const C = { stone: '#4b465a', trim: '#6a647b', dark: '#33303f', left: '#81796c', left2: '#5f594f' };
/** A plinth turned on its mouldings. rows: [height, half width, half depth, part of the trim?]. */
const plinth = (f, rows, bone, o = {}) =>
  solid(f, rows.map(([y, w, d]) => box(y, w, d, { cut: 0.035, z: o.z || 0 })), (j) => (rows[Math.max(0, Math.min(j, rows.length - 1))][3] ? C.trim : C.stone), bone); // prettier-ignore
/** The plate in its frame. up: how its surface runs. */
function name(f, w, h, at, up, bone) {
  const out = X.clone().cross(up).normalize();
  const rect = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]]; // prettier-ignore
  plate(f, rect(w + 0.045, h + 0.045), X, up, at, 0.05, C.dark, bone, { bevel: 0.01 });
  mark(f, rect(w, h), X, up, at.clone().addScaledVector(out, 0.032), bone);
}
const slope = (back) => v(0, Math.cos(back), -Math.sin(back));
/** A foot broken off above the ankle. */
function foot(f, x, y, z, turn, size, bone) {
  const p = (a, h, w) => [[-w, -a], [w, -a], [w, a], [-w, a]].map(([i, k]) => v(x + (i * Math.cos(turn) + (k + 0.02) * Math.sin(turn)) * size, y + h * size, z + (k * Math.cos(turn) - i * Math.sin(turn)) * size)); // prettier-ignore
  solid(f, [p(0.17, 0, 0.075), p(0.16, 0.06, 0.07)], C.left, bone);
  const leg = (h, r, tilt) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([i, k]) => v(x + (i - 0.02) * size, y + (h + i * tilt) * size, z + (k - 0.07) * size)); // prettier-ignore
  solid(f, [leg(0.04, 0.075, 0), leg(0.2, 0.06, 0), leg(0.32, 0.075, 1.3)], (j) => (j === 2 ? C.trim : C.left), bone);
}

function column() {
  const f = new Forge();
  legs(f, [0.1, 0.085, 0.08], C.dark, { foot: 0.085, n: 4 });
  arms(f, [0.085, 0.065, 0.055, 0.085], C.stone, { n: 4 });
  tipped(f, 0.26, 1.1, () => {
    plinth(f, [[0.3, 0.36, 0.29, 1], [0.44, 0.36, 0.29, 1], [0.5, 0.27, 0.21], [1.86, 0.23, 0.18], [1.9, 0.31, 0.25, 1], [2.02, 0.33, 0.27, 1]], CORE); // prettier-ignore
    name(f, 0.12, 0.23, v(0, 1.55, 0.215), slope(0.12), CORE);
    foot(f, -0.12, 2.02, 0.04, -0.3, 1.05, CORE);
    foot(f, 0.14, 2.02, -0.04, 0.5, 0.8, CORE);
  });
  // the only other thing the thieves left: the statue's sword
  rod(f, '_r', -0.36, 0.2, 0.026, C.left2, { n: 4 });
  held(f, '_r', [[-0.17, 0.13], [0.17, 0.13], [0.17, 0.2], [-0.17, 0.2]], 0.07, C.left2); // prettier-ignore
  held(f, '_r', [[-0.085, 0.2], [0.085, 0.2], [0.1, 1.3], [0, 1.68], [-0.1, 1.3]], 0.055, C.left, { edge: C.trim, hub: [0, 0.8] }); // prettier-ignore
  return f.build();
}
function altar() {
  const f = new Forge();
  legs(f, [0.13, 0.115, 0.11], C.dark, { foot: 0.12, n: 4 });
  arms(f, [0.09, 0.115, 0.11, 0.17], C.stone, { n: 4, hand: C.trim });
  tipped(f, 0.3, 1.0, () => {
    plinth(f, [[0.5, 0.58, 0.36, 1], [0.64, 0.58, 0.36, 1], [0.71, 0.47, 0.28], [1.42, 0.47, 0.28], [1.48, 0.6, 0.38, 1], [1.62, 0.64, 0.42, 1]], CORE); // prettier-ignore
    name(f, 0.19, 0.15, v(0, 1.11, 0.295), slope(0), CORE);
    // four hooves of a bronze bull; one leg came off higher than the rest
    for (const [x, z, h] of [[-0.44, 0.2, 0.2], [0.4, 0.22, 0.44], [-0.38, -0.24, 0.32], [0.44, -0.22, 0.16]]) // prettier-ignore
      solid(f, [box(1.62, 0.11, 0.12, { x, z, cut: 0.03 }), box(1.72, 0.085, 0.09, { x, z, cut: 0.03 }), box(1.62 + h, 0.075, 0.08, { x, z: z - 0.02, cut: 0.02, tilt: [0, 0.8] })], (j) => (j === 2 ? C.trim : C.left), CORE); // prettier-ignore
  });
  return f.build();
}
function bracket() {
  const f = new Forge();
  arms(f, [0.06, 0.05, 0.05, 0.075], C.stone, { n: 4, hand: C.trim });
  // a corbel: steps that grow out of a wall and carry a small shelf
  plinth(f, [[-0.12, 0.03, 0.03, 1], [0.05, 0.1, 0.09, 1], [0.12, 0.07, 0.07], [0.62, 0.15, 0.13], [0.66, 0.21, 0.18, 1], [0.78, 0.21, 0.18, 1], [0.84, 0.15, 0.13], [1.42, 0.25, 0.2], [1.48, 0.38, 0.3, 1], [1.62, 0.4, 0.32, 1]], CORE); // prettier-ignore
  tipped(f, 0.6, 1.2, () => name(f, 0.12, 0.14, v(0, 1.2, 0.27), slope(0), CORE));
  // of the angel only the wings are left, one whole and one snapped short
  const wing = (k, cutAt) => {
    const feathers = [[0.0, 1.62], [0.1, 2.0], [0.42, 2.34], [0.86, 2.46], [1.16, 2.3], [1.02, 2.12], [0.98, 1.9], [0.74, 1.86], [0.66, 1.64], [0.4, 1.62]]; // prettier-ignore
    const pts = feathers.map(([x, y]) => (x > cutAt ? [cutAt + (y - 2) * 0.25, 2 + (y - 2) * 0.8] : [x, y]));
    const across = v(k * 0.92, 0, -0.38).normalize();
    plate(f, pts, across, v(0, 0.85, -0.52).normalize(), v(k * 0.1, 0.24, 0.72), 0.09, C.left, CORE, { hub: [cutAt > 1 ? 0.55 : 0.3, 1.95], edge: C.left2, bevel: 0.05 }); // prettier-ignore
  };
  wing(1, 2);
  wing(-1, 0.5);
  return f.build();
}
function herm() {
  const f = new Forge();
  legs(f, [0.055, 0.04, 0.036], C.dark, { foot: 0.045, n: 4 });
  arms(f, [0.05, 0.036, 0.032, 0.05], C.stone, { n: 4 });
  // the thin post under a bust: narrow at the foot, wider toward the top
  solid(f, [box(0.55, 0.07, 0.06), box(1.4, 0.12, 0.09)], C.stone, ['pelvis', 'spine_01', CORE, 'spine_03']);
  tipped(f, 0.34, 1.5, () => {
    plinth(
      f,
      [
        [1.36, 0.12, 0.1],
        [1.72, 0.145, 0.12],
        [1.76, 0.21, 0.18, 1],
        [1.86, 0.22, 0.19, 1],
      ],
      'head',
    );
    name(f, 0.075, 0.13, v(0, 1.58, 0.125), slope(-0.05), 'head');
    // a neck and one shoulder, broken off slantwise
    const o = { cut: 0.03 };
    solid(f, [box(1.86, 0.17, 0.11, o), box(1.95, 0.15, 0.1, { ...o, tilt: [0, 0.3] }), box(2.0, 0.075, 0.075, { ...o, x: 0.02 }), box(2.2, 0.07, 0.07, { ...o, x: 0.03, tilt: [0, 1.4] })], (j) => (j === 3 ? C.trim : C.left), 'head'); // prettier-ignore
  });
  // the two halves of its bronze laurel wreath
  for (const [q] of SIDE) {
    rod(f, q, -0.12, 0.1, 0.02, C.left2, { n: 4 });
    held(f, q, [[-0.03, 0.05], [0.04, 0.05], [0.12, 0.28], [0.13, 0.5], [0.03, 0.76], [-0.02, 0.5]], 0.035, C.left, { hub: [0.05, 0.4], edge: C.trim, bevel: 0.015 }); // prettier-ignore
  }
  return f.build();
}
export default {
  id: 'plinths',
  letter: 'B',
  name: 'Bệ mất tượng',
  idea: 'Tượng trong hầm bị trộm sạch từ lâu, những cái bệ trống tự đứng dậy đi tìm. Mặt là tấm biển tên để trắng, sáng đèn.',
  later: 'Văn phòng: tủ kính trống, chân màn hình. Lò rèn: đế đe, khuôn rỗng.',
  guards: {
    headsman: { name: 'Bệ cao', about: 'Trên đỉnh còn hai bàn chân gãy, tay cầm thanh kiếm của pho tượng.', shape: column },
    ram: { name: 'Bệ bò tót', about: 'Bệ thờ rộng, còn trơ bốn cái móng của con bò đồng.', shape: altar },
    lodestar: { name: 'Bệ treo tường', about: 'Bệ đỡ lơ lửng, còn đôi cánh của thiên thần, một bên gãy cụt.', shape: bracket },
    shade: { name: 'Bệ tượng bán thân', about: 'Trụ mảnh còn mẩu cổ gãy, hai lưỡi liềm là vòng nguyệt quế bẻ đôi.', shape: herm },
  },
};
