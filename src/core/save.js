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
  while (data.v < VERSION) data = MIGRATE[data.v](data);
  return { ...fresh(), ...data, settings: { ...SETTINGS, ...data.settings } };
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
