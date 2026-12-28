// What he brings: three tools, one change on each, one piece of gear per place of the body, two relics. Plain data (docs/spec/contracts.md).
// Knows what is allowed, not what it does: that is asked through perks.js and changed().
import { SLOTS as BODY } from '../content/gear/index.js';
import { GEAR, TOOLS } from './registry.js';
export const SLOTS = 3;
export const FIRST = ['swap', 'barrier', 'anchor'];
const GRADES = 4;

/** Any wish, also an empty or broken one, becomes a loadout that can be played. Unknown ids are dropped, one piece per place stays. */
export function makeLoadout({ tools, changes = {}, gear = [], relics = [] } = {}) {
  const wanted = [...new Set([...(tools || []), ...FIRST])].filter((id) => TOOLS[id]);
  const own = wanted.slice(0, SLOTS);
  const out = { tools: own, changes: {}, gear: [], relics: relics.slice(0, 2) };
  for (const id of own) if (changeOf(id, changes[id])) out.changes[id] = changes[id];
  for (const { id, grade } of gear) wear(out, id, grade);
  return out;
}
const changeOf = (tool, change) => TOOLS[tool]?.changes.find((c) => c.id === change);

/** Puts a piece on, in place of the one that is there. Grade 0 takes it off. */
export function wear(loadout, id, grade = 1) {
  const piece = GEAR[id];
  if (!piece || !Number.isInteger(grade)) return;
  loadout.gear = loadout.gear.filter((w) => GEAR[w.id].slot !== piece.slot);
  if (grade > 0) loadout.gear.push({ id, grade: Math.min(grade, GRADES) });
  loadout.gear.sort((a, b) => BODY.indexOf(GEAR[a.id].slot) - BODY.indexOf(GEAR[b.id].slot));
}
/** Puts a tool into a slot. One he carries already changes places with it. */
export function carry(loadout, slot, id) {
  if (!TOOLS[id] || !(slot in loadout.tools)) return;
  const at = loadout.tools.indexOf(id);
  if (at >= 0) loadout.tools[at] = loadout.tools[slot];
  else delete loadout.changes[loadout.tools[slot]];
  loadout.tools[slot] = id;
}
/** One change per tool; an unknown one takes the present one off. */
export function fit(loadout, tool, change) {
  if (!loadout.tools.includes(tool)) return;
  if (changeOf(tool, change)) loadout.changes[tool] = change;
  else delete loadout.changes[tool];
}
export const carries = (g, tool) => g.loadout.tools.includes(tool);
/** Is this change fitted to this tool? */
export const changed = (g, tool, change) => g.loadout.changes[tool] === change;
