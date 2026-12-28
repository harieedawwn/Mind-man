// Pack: every fifth chest mends your armour. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'stitched',
  name: 'Stitched Pack',
  slot: 'pack',
  line: 'Every fifth chest mends your armour',
  sizes: [5, 4], // chests
  second: 'heart',
  icon: gearIcon('pack', 'M14 13h4v4h4v4h-4v4h-4v-4h-4v-4h4z'),
};
