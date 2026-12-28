// Boots: nothing can hurt you right after a jump. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'landing',
  name: 'Soft Landing',
  slot: 'boots',
  line: 'Nothing can hurt you right after a jump',
  sizes: [0.7, 1.1], // seconds
  second: 'smoke',
  icon: gearIcon('boots', 'M12 17l5 5 5-5v5l-5 5-5-5z'),
};
