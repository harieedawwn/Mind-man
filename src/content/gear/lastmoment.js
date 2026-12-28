// Charm: with one armour left Focus never runs dry. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'lastmoment',
  name: 'Last Moment',
  slot: 'charm',
  line: 'With one armour left Focus never runs dry',
  sizes: [10, 25], // Focus that stays
  second: 'breath',
  icon: gearIcon('charm', 'M12 12h9l-3 7 3 7h-9l3-7z'),
};
