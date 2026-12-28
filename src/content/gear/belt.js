// Pack: the first tool in a new room is free. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'belt',
  name: 'Tool Belt',
  slot: 'pack',
  line: 'The first tool in a new room is free',
  sizes: [1, 2], // tools
  second: 'dice',
  icon: gearIcon('pack', 'M9 18h14v5H9z'),
};
