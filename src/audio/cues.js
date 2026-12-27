// Registry of sound cues: which event plays which recordings. A cue without files is silence, on purpose, until good sounds exist.
// Shape: { id, on: event or event.type, files: [takes in assets/sfx/], gain, duck }. Repeats walk through the takes; pitch is never random.
// An event looks for "strike.ram" first, then for "strike".
import { EVENTS } from '../core/events.js';
import { GUARDS } from '../core/registry.js';
const PER_GUARD = ['windup', 'commit', 'strike'];
/** What is known about a cue so far, by id: files, gain, duck (how far music steps back). */
const KNOWN = {
  seal: { duck: 0.5 },
  crash: { duck: 0.5 },
  hurt: { duck: 0.5 },
};
let table = null;

/** All cues, one per event, or one per guard for the parts of an attack. Made on first use, when the guards are registered. */
export function cues() {
  if (table) return table;
  const ids = Object.keys(EVENTS).flatMap((k) => (PER_GUARD.includes(k) ? Object.keys(GUARDS).map((id) => `${k}.${id}`) : [k]));
  table = Object.fromEntries(ids.map((id) => [id, { id, on: id, files: [], gain: 1, duck: 0, ...KNOWN[id] }]));
  return table;
}
export const cueFor = (e) => cues()[`${e.k}.${e.type}`] || cues()[e.k] || null;

/** Files per state in assets/music/. Empty: the music is not chosen yet. */
export const MUSIC = { home: null, sneak: null, hunted: null, warden: null, bigjob: null, escape: null, unbox: null };
