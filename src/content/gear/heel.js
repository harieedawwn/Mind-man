// Boots: rings and ropes hardly drag you. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'heel',
  name: 'Iron Heels',
  slot: 'boots',
  line: 'Rings and ropes hardly drag you',
  sizes: [0.35, 0], // share of the pull that is left
  second: 'stride',
  icon: gearIcon('boots', 'M10 21h13v5H10z'),
};
