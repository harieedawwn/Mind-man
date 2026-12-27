// Maths that gives the same bits in every browser. Math.sin and friends differ between engines, which would break replays.
// Rules (core, guards, tools) use only this file; a check forbids Math.sin, Math.hypot, ** and the like there.
export const PI = Math.PI;
export const TAU = PI * 2;
const HALF_PI = PI / 2;
const HALF_PI_LOW = 6.123233995736766e-17;
const LN2 = 0.6931471805599453;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const dist = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

const sinCore = (x) => {
  const z = x * x;
  return (
    x +
    x *
      z *
      (-0.16666666666666632 +
        z *
          (0.00833333333332249 +
            z * (-0.0001984126982985795 + z * (2.7557313707070068e-6 + z * (-2.5050760253406863e-8 + z * 1.58969099521155e-10)))))
  );
};
const cosCore = (x) => {
  const z = x * x;
  return (
    1 -
    z * 0.5 +
    z *
      z *
      (0.0416666666666666 +
        z *
          (-0.001388888888887411 +
            z * (2.480158728947673e-5 + z * (-2.7557314351390663e-7 + z * (2.087572321298175e-9 + z * -1.1359647557788195e-11)))))
  );
};
function turned(x, shift) {
  const n = Math.round(x / HALF_PI);
  const r = x - n * HALF_PI - n * HALF_PI_LOW;
  const k = (((n + shift) % 4) + 4) % 4;
  if (k === 0) return sinCore(r);
  if (k === 1) return cosCore(r);
  return k === 2 ? -sinCore(r) : -cosCore(r);
}
export const sin = (x) => turned(x, 0);
export const cos = (x) => turned(x, 1);

/** Taylor series after two half-angle steps, which leave |x| below 0.2. */
function atan(x) {
  if (x < 0) return -atan(-x);
  if (x > 1) return HALF_PI - atan(1 / x);
  let y = x / (1 + Math.sqrt(1 + x * x));
  y = y / (1 + Math.sqrt(1 + y * y));
  const z = y * y;
  let sum = 0;
  for (let k = 23; k > 0; k -= 2) sum = 1 / k - z * sum;
  return 4 * y * sum;
}
export function atan2(y, x) {
  if (x === 0) return y > 0 ? HALF_PI : y < 0 ? -HALF_PI : 0;
  const a = atan(y / x);
  if (x > 0) return a;
  return y >= 0 ? a + PI : a - PI;
}

export function exp(x) {
  const n = Math.round(x / LN2);
  const r = x - n * LN2;
  let sum = 1;
  for (let k = 13; k > 0; k--) sum = 1 + (r / k) * sum;
  const step = n < 0 ? 0.5 : 2;
  for (let k = Math.abs(n); k > 0; k--) sum *= step;
  return sum;
}
/** How much of the gap to a target closes in dt at this rate. */
export const approach = (rate, dt) => 1 - exp(-dt * rate);

/** t to the power 1.6 (1.594 in fact), from square roots only. */
export function pow16(t) {
  const half = Math.sqrt(t);
  const sixteenth = Math.sqrt(Math.sqrt(Math.sqrt(half)));
  return t * half * sixteenth * Math.sqrt(sixteenth);
}

/** Signed difference between two angles, -PI to PI. */
export function angDiff(a, b) {
  const d = a - b;
  return d - TAU * Math.round(d / TAU);
}

export function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return dist(px - x1 - dx * t, py - y1 - dy * t);
}
