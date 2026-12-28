// Charm: an opened strongroom mends your armour. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'heart',
  name: 'Stone Heart',
  slot: 'charm',
  line: 'An opened strongroom mends your armour',
  sizes: [1, 2], // armour
  second: 'lasthood',
  icon: gearIcon('charm', 'M16 25l-6-7 2-4 4 2 4-2 2 4z'),
};
