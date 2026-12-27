// The input of one tick: { move, focus, acts }. move is a whole number, so what is played is exactly what is recorded.
import { TAU, atan2, cos, sin } from './math.js';
const DIRS = 64;
const LEVELS = 8; // stick strength
export const IDLE = Object.freeze({ move: 0, focus: false, acts: Object.freeze([]) });

/** Stick or keys to a move code. `was` is the last code: small trembles of a thumb keep it, which keeps recordings short. */
export function packMove(x, y, was = 0) {
  const l = Math.min(1, Math.sqrt(x * x + y * y));
  const strength = l * LEVELS;
  const level = was && Math.abs(strength - (((was - 1) % LEVELS) + 1)) < 0.7 ? ((was - 1) % LEVELS) + 1 : Math.round(strength);
  if (l < 0.06 || !level) return 0;
  const dir = ((atan2(y, x) / TAU) * DIRS + DIRS) % DIRS;
  const old = Math.floor((was - 1) / LEVELS);
  const off = was ? Math.abs(((dir - old + DIRS * 1.5) % DIRS) - DIRS / 2) : 9;
  return (off < 0.7 ? old : Math.round(dir) % DIRS) * LEVELS + level;
}
const table = [];
/** Move code to [x, y, length]. */
export function unpackMove(code) {
  if (table[code]) return table[code];
  if (!code) return (table[0] = [0, 0, 0]);
  const l = (((code - 1) % LEVELS) + 1) / LEVELS;
  const a = (Math.floor((code - 1) / LEVELS) / DIRS) * TAU;
  return (table[code] = [cos(a) * l, sin(a) * l, l]);
}
