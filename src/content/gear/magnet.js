// Pack: chests come to you. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'magnet',
  name: 'Greedy Pack',
  slot: 'pack',
  line: 'Chests come to you',
  sizes: [2.6, 4], // metres
  second: 'spring',
  icon: gearIcon('pack', 'M10 14h4v6h4v-6h4v11H10z'),
};
