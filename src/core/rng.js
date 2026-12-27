// The one source of chance in the rules. Its state lives in the game state, so a replay draws the same numbers.
/** Next number in 0..1; g.rng is the state. */
export function random(g) {
  g.rng = (g.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(g.rng ^ (g.rng >>> 15), 1 | g.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
