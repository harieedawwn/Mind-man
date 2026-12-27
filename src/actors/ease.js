// Curves for posing. Nothing here knows about characters.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
export const easeOut = (t) => 1 - (1 - t) ** 2.2;
export const easeIn = (t) => t ** 2.4;
