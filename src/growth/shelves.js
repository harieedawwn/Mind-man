// Everything that can turn up in a chest or be bought: the registries as growth sees them, and what a thing is worth in coin.
import { changeArt } from '../content/change-art.js';
import { GOODS } from '../content/goods/index.js';
import { HIDEOUT } from '../content/hideout/index.js';
import { RELICS } from '../content/relics/index.js';
import { GEAR, TOOLS } from '../core/registry.js';
import { random } from '../core/rng.js';

export const SLOTS = ['cloak', 'boots', 'pack', 'charm'];
export const TOP = 4; // the last grade
const FIRST = ['swap', 'barrier', 'anchor'];
/** In this order tools turn up, as far as they exist. */
const LATER = ['decoy', 'tether', 'push', 'ping', 'stasis', 'fade', 'breach'];
const byId = (list) => Object.fromEntries(list.map((e) => [e.id, e]));
export const STEPS = byId(HIDEOUT);
const SHELVES = { goods: byId(GOODS), relic: byId(RELICS), gear: GEAR, tool: TOOLS };

export const firstTools = () => FIRST.filter((id) => TOOLS[id]);
export const laterTools = () => [
  ...LATER.filter((id) => TOOLS[id]),
  ...Object.keys(TOOLS).filter((id) => ![...FIRST, ...LATER].includes(id)),
];
/** A change is known everywhere as 'tool.change'. */
export const changesOf = (tool) => Object.values(TOOLS[tool]?.changes || {}).map((c) => `${tool}.${c.id}`);
/** The entry (name, line, icon) behind an item, or null when this game does not have it. */
export function entry(type, id) {
  if (type !== 'change') return Object.hasOwn(SHELVES[type] || {}, id) ? SHELVES[type][id] : null;
  const [tool, change] = String(id).split('.');
  return Object.values((Object.hasOwn(TOOLS, tool) && TOOLS[tool].changes) || {}).find((c) => c.id === change) || null;
}
/** The picture of an item. A change shows its tool, set in a ring. */
export function pictureOf(type, id) {
  if (type !== 'change') return entry(type, id).icon;
  const [tool, change] = id.split('.');
  return changeArt(TOOLS[tool].icon, TOOLS[tool].changes.findIndex((c) => c.id === change) + 1);
}
export const ofSet = (set) => GOODS.filter((e) => e.set === set).map((e) => e.id);

const GEAR_PRICE = [0, 12, 36, 108, 324]; // three of a grade cost what one of the next does
const PRICE = { change: 32, relic: 48, tool: 90 };
export const item = (type, id, grade = 1) => ({
  type,
  id,
  grade,
  price: type === 'gear' ? GEAR_PRICE[grade] : type === 'goods' ? entry(type, id).price : PRICE[type],
});

/** A source of chance made of numbers and words: the same ones, the same chance. */
export function dice(...parts) {
  let h = 0x811c9dc5;
  for (const c of parts.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  const state = { rng: h | 0 };
  const next = () => random(state);
  return { next, pick: (list) => list[Math.floor(next() * list.length)], seed: () => Math.floor(next() * 0x7fffffff) };
}
