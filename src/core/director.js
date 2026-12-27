// Keeps attacks apart in time, whoever makes them.
import { TUNE } from '../content/tuning.js';

/** May a blow land `after` seconds from now? If so the slot is taken. */
export function takeSlot(g, after) {
  const land = g.t + after;
  if (land - g.lastHit < TUNE.gap) return false;
  g.lastHit = land;
  return true;
}
