// Where guards and tools announce themselves, so core can use them without importing them. See guards/index.js, tools/index.js.
export const GUARDS = {};
/** What the rules know of this guard: his own entry `<job>.<family>` if there is one, else the entry of his job. */
export const guardOf = (q) => GUARDS[`${q.type}.${q.family}`] || GUARDS[q.type];
export const TOOLS = {};
/** Pieces of gear, { id, name, line, icon, slot: 'cloak' | 'pack' | 'boots' | 'charm' }: chests hold what is registered here. */
export const GEAR = {};

export function register(into, list) {
  for (const item of list) {
    if (!item.id) throw new Error('a registry entry needs an id');
    into[item.id] = item;
  }
}
