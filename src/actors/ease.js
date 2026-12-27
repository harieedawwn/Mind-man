// Curves for posing. Nothing here knows about characters.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
export const easeOut = (t) => 1 - (1 - t) ** 2.2;
export const easeIn = (t) => t ** 2.4;
/** 0 below a, 1 above b, smooth between. */
export const ramp = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Up from 0 to 1 at `top` and back to 0 at 1. */
export const bell = (t, top = 0.5) => (t <= 0 || t >= 1 ? 0 : t < top ? ramp(0, top, t) : 1 - ramp(top, 1, t));
/** The short way round from one angle to another. */
export const angleTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
