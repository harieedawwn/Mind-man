// Where guards and tools announce themselves, so core can use them without importing them. See guards/index.js, tools/index.js.
export const GUARDS = {};
export const TOOLS = {};
/** Pieces of gear, { id, name, line, icon, slot: 'cloak' | 'pack' | 'boots' | 'charm' }: chests hold what is registered here. */
export const GEAR = {};

export function register(into, list) {
  for (const item of list) {
    if (!item.id) throw new Error('a registry entry needs an id');
    into[item.id] = item;
  }
}
