// Pack: taking a chest makes every tool ready sooner. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'spring',
  name: 'Spring Pack',
  slot: 'pack',
  line: 'Taking a chest makes every tool ready sooner',
  sizes: [3, 9], // seconds sooner
  second: 'magnet',
  icon: gearIcon('pack', 'M10 14h12v3H10zM13 19h9v3h-9zM10 24h12v3H10z'),
};
