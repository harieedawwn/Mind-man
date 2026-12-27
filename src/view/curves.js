// Small curves and repeatable scatter for drawing. Not for rules: those use core/math.js.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
/** Goes a little past 1 and comes back. */
export const overshoot = (t) => {
  const u = clamp(t, 0, 1) - 1;
  return 1 + 2.4 * u ** 3 + 1.4 * u * u;
};
/** The same number always gives the same scatter, 0 to 1. */
export const scatter = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5;
  return x - Math.floor(x);
};
export const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
