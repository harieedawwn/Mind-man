// Pack: a blow makes guards go for your bag, not for you. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'loose',
  name: 'Loose Strap',
  slot: 'pack',
  line: 'A blow makes guards go for your bag, not for you',
  sizes: [1.4, 2.2], // seconds they look at it
  second: 'afterimage',
  icon: gearIcon('pack', 'M20 14h3v11l-3 3z'),
};
