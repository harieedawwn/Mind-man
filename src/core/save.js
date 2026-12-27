// What is kept on the device, in one versioned record. Give it localStorage or anything with getItem and setItem.
const KEY = 'mindman.save';
export const VERSION = 1;
const FRESH = { v: VERSION, best: 0, mute: false };
/** MIGRATE[n] turns a version n record into n + 1. Add one here and a test whenever the shape changes. */
const MIGRATE = {
  // version 0: the style test kept loose keys
  0: (old) => ({ v: 1, best: Number(old.best) || 0, mute: old.mute === '1' }),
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
  if (data.v > VERSION) return { ...FRESH }; // written by a newer game
  while (data.v < VERSION) data = MIGRATE[data.v](data);
  return { ...FRESH, ...data };
}
export function openSave(storage) {
  const data = load(storage);
  return {
    data,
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
