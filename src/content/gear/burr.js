// Cloak: a blow that hurts you throws everyone back. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'burr',
  name: 'Burr Cloak',
  slot: 'cloak',
  line: 'A blow that hurts you throws everyone back',
  sizes: [2.4, 3.6], // metres they are thrown
  second: 'heel',
  icon: gearIcon('cloak', 'M16 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2z'),
};
