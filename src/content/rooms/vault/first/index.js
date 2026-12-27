// The first building of the Vault, laid by hand: one long loop, every door opens when the seals behind it break.
// Shape of a place: { id, name, w, h, start [x, y, angle], exit rect, rooms (in order), ways (corridors), doors }
// Shape of a room: { id, name, x, y, w, h, entry [x, y], door (index of the one it opens), guards [type, x, y], seals, posts, lamps, loot?, prize? }
import start from './start.js';
import first from './first.js';
import ram from './ram.js';
import pull from './pull.js';
import vault from './vault.js';
import escape from './escape.js';
import last from './last.js';

export default {
  id: 'vault-first',
  name: 'The Vault',
  w: 86,
  h: 46,
  start: [8.5, 36, -Math.PI / 2],
  exit: { x: 3, y: 33.5, w: 1.6, h: 4 },
  rooms: [start, first, ram, pull, vault, escape, last],
  ways: [
    { x: 6, y: 19, w: 4, h: 10, lamp: [6.6, 24] },
    { x: 22, y: 10, w: 5, h: 4, lamp: [24.5, 10.6] },
    { x: 49, y: 9, w: 5, h: 4, lamp: [51.5, 9.6] },
    { x: 68, y: 19, w: 4, h: 8, lamp: [68.6, 23] },
    { x: 53, y: 33, w: 5, h: 4, lamp: [55.5, 33.6] },
    { x: 32, y: 33, w: 4, h: 4, lamp: [34, 33.6] },
    { x: 14, y: 33, w: 4, h: 4, lamp: [16, 33.6] },
  ],
  // axis 'x': the door blocks movement along x
  doors: [
    { x: 23.5, y: 12, axis: 'x' },
    { x: 50.5, y: 11, axis: 'x' },
    { x: 70, y: 21.5, axis: 'y' },
    { x: 55.5, y: 35, axis: 'x' },
    { x: 34.5, y: 35, axis: 'x' },
    { x: 16.5, y: 35, axis: 'x' },
  ],
};
