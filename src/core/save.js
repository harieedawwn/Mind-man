// What is kept on the device, in one versioned record. Give it localStorage or anything with getItem and setItem.
const KEY = 'mindman.save';
export const VERSION = 2;
/** What the player can set. quality: auto, low, medium or high. fps: 0 = as the quality says. Volumes, shake: 0 to 1. */
export const SETTINGS = Object.freeze({
  quality: 'auto',
  fps: 0,
  sound: 1,
  music: 0.8,
  ui: 0.8,
  vibration: true,
  size: 1,
  side: 'right',
  aimHelp: true,
  shake: 1,
  calm: false,
  contrast: false,
});
/** measured: the quality this device was found good for, null until then. */
const fresh = () => ({ v: VERSION, best: 0, mute: false, measured: null, settings: { ...SETTINGS } });
/** MIGRATE[n] turns a version n record into n + 1. Add one here and a test whenever the shape changes. */
const MIGRATE = {
  // version 0: the style test kept loose keys
  0: (old) => ({ v: 1, best: Number(old.best) || 0, mute: old.mute === '1' }),
  // version 1 knew no settings
  1: (old) => ({ ...old, v: 2, measured: null, settings: { ...SETTINGS } }),
};
/** What each setting may be: a level that no longer exists or a number from nowhere must not stop the game from starting. */
const ALLOWED = {
  quality: ['auto', 'low', 'medium', 'high'],
  side: ['left', 'right'],
  size: [0.5, 2],
  fps: [0, 240],
};
function fits(key, value) {
  if (typeof value !== typeof SETTINGS[key] || Number.isNaN(value)) return false;
  if (typeof value === 'string') return ALLOWED[key].includes(value);
  const [least, most] = ALLOWED[key] || [0, 1];
  return typeof value !== 'number' || (value >= least && value <= most);
}
const sound = (settings) => Object.fromEntries(Object.entries(SETTINGS).map(([k, v]) => [k, fits(k, settings?.[k]) ? settings[k] : v]));
const read = (storage, key) => {
  try {
    return storage.getItem(key);
  } catch {
    return null; // private mode or blocked
  }
};
function load(storage) {
  let data = null;
  try {
    data = JSON.parse(read(storage, KEY));
  } catch {
    data = null;
  }
  if (!data || typeof data.v !== 'number') data = { v: 0, best: read(storage, 'mm2.best'), mute: read(storage, 'mm2.mute') };
  if (data.v > VERSION) return fresh(); // written by a newer game
  while (data.v < VERSION) {
    if (!MIGRATE[data.v]) return fresh(); // no version that ever was
    data = MIGRATE[data.v](data);
  }
  const measured = ALLOWED.quality.slice(1).includes(data.measured) ? data.measured : null;
  return { ...fresh(), best: Number(data.best) || 0, mute: data.mute === true, measured, settings: sound(data.settings) };
}
export function openSave(storage) {
  const known = !!read(storage, KEY);
  const data = load(storage);
  return {
    data,
    /** Was there a record before this start? */
    known,
    set(changes) {
      Object.assign(data, changes);
      try {
        storage.setItem(KEY, JSON.stringify(data));
      } catch {
        // storage is full or blocked: the game goes on without saving
      }
    },
  };
}
