// Pack: a blow from behind hits the bag, once a room. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'buckler',
  name: 'Buckler Pack',
  slot: 'pack',
  line: 'A blow from behind hits the bag, once a room',
  sizes: [0.9, 1.5], // half angle of the back, radians
  second: 'burr',
  icon: gearIcon('pack', 'M16 13l6 3v5l-6 6-6-6v-5z'),
};
