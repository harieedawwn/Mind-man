// Cloak: a blow that just misses hides you for a moment. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'moth',
  name: 'Moth Cloak',
  slot: 'cloak',
  line: 'A blow that just misses hides you for a moment',
  sizes: [0.6, 1], // seconds nobody sees him
  second: 'dancer',
  icon: gearIcon('cloak', 'M16 17l5-4 1 7-6 3-6-3 1-7z'),
};
