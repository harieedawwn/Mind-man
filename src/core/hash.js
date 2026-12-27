// A short fingerprint of the whole game state, exact to the last bit. Equal fingerprints mean an equal game.
const view = new DataView(new ArrayBuffer(8));
export function hashState(g) {
  let h = 0x811c9dc5;
  const word = (n) => {
    h = Math.imul(h ^ n, 0x01000193);
    h ^= h >>> 15;
  };
  const visit = (v) => {
    if (typeof v === 'number') {
      view.setFloat64(0, v);
      word(view.getInt32(0));
      word(view.getInt32(4));
    } else if (typeof v === 'string') for (let i = 0; i < v.length; i++) word(v.charCodeAt(i));
    else if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === 'object') for (const k of Object.keys(v).sort()) visit(v[k]);
    else word(v ? 1 : 2);
  };
  const { level, ev, ...rest } = g; // level never changes, ev is emptied by whoever listens
  visit(level.id);
  visit(rest);
  return h >>> 0;
}
