// Charm: empty Focus fills again, once a room. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'breath',
  name: 'Second Breath',
  slot: 'charm',
  line: 'Empty Focus fills again, once a room',
  sizes: [35, 60], // how full
  second: 'lastmoment',
  icon: gearIcon('charm', 'M11 14h10v3H11zM9 19h14v3H9z'),
};
