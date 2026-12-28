// Charm: a blow that just misses brings tools back sooner. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'watch',
  name: 'Cracked Watch',
  slot: 'charm',
  line: 'A blow that just misses brings tools back sooner',
  sizes: [1.5, 2.5], // seconds sooner
  second: 'fool',
  icon: gearIcon('charm', 'M14 11h4v6l3 2-2 3-5-3z'),
};
