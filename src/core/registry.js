// Where guards and tools announce themselves, so core can use them without importing them. See guards/index.js, tools/index.js.
export const GUARDS = {};
export const TOOLS = {};

export function register(into, list) {
  for (const item of list) {
    if (!item.id) throw new Error('a registry entry needs an id');
    into[item.id] = item;
  }
}
