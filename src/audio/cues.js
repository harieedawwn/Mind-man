// The cue table: what every event of the rules sounds like, or why it is silent on purpose. Data only; mixer.js decides, graph.js plays.
// An event looks for the narrowest name first: "mood.furious.ram", "mood.furious", "strike.ram", then "strike". A second wound is "break.2".
// sound: name in sounds.json (built by lab/sound/make.py). Repeats walk through its takes; pitch is never random.
// rate: only where a row climbs on purpose.
// gap: seconds before the same cue may sound again.
// rank: who wins when too much is loud. duck: how far everything that is not danger steps back, for how long.
import { GUARDS } from '../core/registry.js';

/** Danger to the hero starts here: these cues are never ducked. */
export const DANGER = 7;
/** Steps of a climb, in semitones above the first. One key for the whole game. */
export const CLIMB = [0, 2, 5, 7, 9, 12];

const EVENT_CUES = {
  step: { sound: 'step', rank: 0 },
  hurt: { sound: 'hurt', rank: 9, near: true, duck: [0.4, 0.45], resets: true },
  dead: { sound: 'dead', rank: 10, near: true, duck: [0.12, 1.8], hushes: true, resets: true },
  graze: { sound: 'graze', rank: 3, near: true },
  focus: { sound: 'slowin', rank: 3, near: true, free: true, stops: ['unfocus'] },
  unfocus: { sound: 'slowout', rank: 3, near: true, free: true, stops: ['focus'] },
  swap: { sound: 'swap', rank: 4 },
  barrier: { sound: 'barrier', rank: 4 },
  plant: { sound: 'plant', rank: 3 },
  recall: { sound: 'recall', rank: 4 },
  wake: { sound: 'wake', rank: 1 },
  'wake.stir': { sound: 'wake', rank: 6, rate: 1.15 }, // stone grinds: something here is no furniture
  hoof: { sound: 'hoof', rank: 7, moves: 'strike' },
  land: { sound: 'crash', rank: 7, rate: 0.8, duck: [0.6, 0.3] },
  wave: { sound: 'chip', rank: 6, rate: 0.55 },
  crash: { sound: 'crash', rank: 7, ends: 'strike', duck: [0.6, 0.3] },
  break: { sound: 'break', rank: 5, stops: ['windup', 'commit', 'strike'], climb: 'trick' },
  chip: { sound: 'chip', rank: 5 },
  seal: { sound: 'seal', rank: 5, climb: 'trick' },
  'break.2': { sound: 'break2', rank: 6, stops: ['windup', 'commit', 'strike'], climb: 'trick' }, // his armour gives way
  column: { sound: 'column', rank: 6 },
  door: { sound: 'door', rank: 2, delay: 0.25 },
  loot: { rank: 3, climb: 'chest' },
  prize: { sound: 'prize', rank: 6 },
  shut: { sound: 'shut', rank: 6, gap: 4 },
  signal: { sound: 'signal', rank: 2, delay: 0.45 },
  felled: { sound: 'felled', rank: 6 },
  // the tools of P14 borrow sounds until they get their own (docs/REQUESTS.md)
  tool: { why: 'every kind of it has a cue of its own below' },
  'tool.decoy': { sound: 'swap', rank: 4 },
  'tool.pop': { sound: 'recall', rank: 4 },
  'tool.tie': { sound: 'plant', rank: 4 },
  'tool.snap': { sound: 'chip', rank: 5 },
  'tool.push': { sound: 'barrier', rank: 4 },
  'tool.thud': { sound: 'break', rank: 5 },
  'tool.ping': { sound: 'chest1', rank: 5 },
  'tool.still': { sound: 'slowin', rank: 4 },
  'tool.thaw': { sound: 'slowout', rank: 3 },
  out: { sound: 'out', rank: 6, near: true, resets: true },
  threat: { sound: 'threat', rank: 4, near: true, delay: 0.5, gap: 2 },
  'threat.3': { why: 'the Warden follows a second later, and before him it must be quiet' },
  warden: { sound: 'warden', rank: 8, near: true, duck: [0.15, 2.2], hushes: true, resets: true },
  'copy.swap': { sound: 'swap', rank: 7 }, // his answers sound like the hero's own tools: he took them from him
  'copy.anchor': { sound: 'recall', rank: 7 },
  copy: { sound: 'barrier', rank: 7 },
  return: { sound: 'return', rank: 6, climb: 'trick' },
  spill: { sound: 'spill', rank: 6, duck: [0.6, 0.3] },
  claim: { sound: 'claim', rank: 5 },
  lift: { sound: 'lift', rank: 2, near: true },
  barred: { sound: 'shut', rank: 5, gap: 4 },
  refuse: { why: 'the button answers with a dull press of its own (ui)' },
  room: { why: 'a new room is told by its guards and by the wall that shuts; a sound at every doorway would mean nothing after a minute' },
  'mood.calm': { why: 'nothing is about to happen, and the quiet says so' },
  'mood.curious': { why: 'notice and lose already said it in the same moment' },
  'mood.hunting': { why: 'spot already said it; cooling down from anger is no news' },
};
/** One of these per guard: stone slab (Headsman), hooves on gravel (Ram), sand (Shade), pebbles (Lodestar), low slabs and loot (Warden). */
const GUARD_CUES = {
  notice: { sound: 'notice', rank: 2, material: true },
  spot: { sound: 'spot', rank: 6, material: true },
  lose: { sound: 'lose', rank: 1 },
  'mood.furious': { sound: 'temper', rank: 6, delay: 0.3, material: true },
  'mood.shaken': { sound: 'temper', rank: 4, delay: 0.3 },
  windup: { sound: 'windup', rank: 7, duck: [0.75, 0.8] },
  commit: { sound: 'commit', rank: 8, stops: ['windup'], duck: [0.5, 0.5] },
  strike: { sound: 'strike', rank: 8, stops: ['windup', 'commit'], duck: [0.6, 0.35] },
};
/** At home (view/home, ui/home), all close by. Kinds of chest: crate, strongbox, reliquary. tell and lid: the better the thing, the longer. */
const near = (sound, rank, more) => ({ sound, rank, near: true, ...more });
const byChest = (k, sound, rank, more) =>
  Object.fromEntries(['crate', 'strongbox', 'reliquary'].map((kind, i) => [`home.${k}.${kind}`, near(`${sound}${i + 1}`, rank, more)]));
const steps = (k, sound, rank, count) =>
  Object.fromEntries(Array.from({ length: count }, (_, i) => [`home.${k}.${i}`, near(sound, rank, { rate: 2 ** (COUNT[i] / 12) })]));
const COUNT = [0, 2, 5, 7, 9, 12, 14, 17, 19]; // the same key as CLIMB: coin counted by ear, three things that rise
const HOME_CUES = {
  ...byChest('set', 'set', 5),
  ...byChest('lock', 'lock', 5),
  ...byChest('lid', 'lid', 6),
  ...Object.fromEntries([0, 1, 2, 3].map((n) => [`home.tell.${n}`, near(`tell${n}`, 5)])),
  ...steps('rise', 'rise', 3, 4),
  ...steps('coin', 'coin', 3, 9),
  'home.keep': near('keep', 5),
  'home.buy': near('buy', 5),
  'home.wear': near('wear', 4),
  'home.merge': near('merge', 6),
  'home.no': near('press', 3, { rate: 0.6 }),
};
/** The Shade strikes where the hero is, not where it sank: its crack is heard under his feet. */
const OWN = { 'commit.shade': { near: true } };
export const UI_CUES = {
  press: { id: 'press', sound: 'press' },
  confirm: { id: 'confirm', sound: 'confirm' },
  refuse: { id: 'refuse', sound: 'press', rate: 0.6 }, // lower and duller than a press
};
/** What his family is made of, heard under what his job says when he minds you. Never under a blow: those are learned by ear. */
export const MATERIAL = {
  plinths: { sound: 'chip', rate: 0.7, share: 0.3 }, // stone on stone
  locks: { sound: 'confirm', rate: 0.75, share: 1 }, // a bolt goes home
  stayed: { sound: 'lift', rate: 1.25, share: 1 }, // boards and what is in them
};
let table = null;

/** All cues by id. Made on first use, when the guards are registered. */
export function cues() {
  if (table) return table;
  table = {};
  for (const [id, c] of Object.entries({ ...EVENT_CUES, ...HOME_CUES })) table[id] = { id, ...c };
  for (const [k, c] of Object.entries(GUARD_CUES))
    for (const type of Object.keys(GUARDS).filter((id) => !id.includes('.')))
      table[`${k}.${type}`] = { id: `${k}.${type}`, ...c, sound: `${c.sound}.${type}`, ...OWN[`${k}.${type}`] };
  return table;
}
export function cueFor(e) {
  const all = cues();
  if (e.k === 'wake' && e.stir) return all['wake.stir'];
  if (e.k === 'break' && e.wounds === 2) return all['break.2'];
  if (e.k === 'threat' && all[`threat.${e.level}`]) return all[`threat.${e.level}`];
  if (e.k === 'copy' && all[`copy.${e.tool}`]) return all[`copy.${e.tool}`];
  return all[`${e.k}.${e.mood}.${e.type}`] || all[`${e.k}.${e.mood}`] || all[`${e.k}.${e.type}`] || all[e.k] || null;
}
