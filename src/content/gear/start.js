// Boots: you run and stop at once. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'start',
  name: 'Quick Start',
  slot: 'boots',
  line: 'You run and stop at once',
  sizes: [34, 60], // how fast speed builds up
  second: 'coldsole',
  icon: gearIcon('boots', 'M12 14l9 6-9 6z'),
};
