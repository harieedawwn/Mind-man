// The one question the rules may ask about gear: perk(g, id), 0 to 4. A piece of grade 3 lends its second rule at grade 1.
import { GEAR } from './registry.js';

export function perk(g, id) {
  let top = 0;
  for (const w of g.loadout.gear) {
    if (w.id === id) top = Math.max(top, w.grade);
    else if (w.grade >= 3 && GEAR[w.id].second === id) top = Math.max(top, 1);
  }
  return top;
}
/** How far a rule reaches: its number for grade 1, or the one for grade 2 and up. 0 when he does not wear it. */
export function reachOf(g, id) {
  const grade = perk(g, id);
  return grade && GEAR[id].sizes[Math.min(grade, 2) - 1];
}
/** The same for pieces that leave only a share of something: 1 = all of it, without the piece. */
export const shareOf = (g, id) => (perk(g, id) ? reachOf(g, id) : 1);
