// Boots: in a new room nobody sees you at first. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'doorstep',
  name: 'Doorstep',
  slot: 'boots',
  line: 'In a new room nobody sees you at first',
  sizes: [1.4, 2.4], // seconds
  second: 'dusk',
  icon: gearIcon('boots', 'M11 26V14h9v12h-3v-8h-3v8z'),
};
