// Boots: a blow that just misses makes you quick. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'dancer',
  name: 'Dancer',
  slot: 'boots',
  line: 'A blow that just misses makes you quick',
  sizes: [1, 1.8], // seconds
  second: 'moth',
  icon: gearIcon('boots', 'M12 24l4-8 3 3 4-3-3 9z'),
};
