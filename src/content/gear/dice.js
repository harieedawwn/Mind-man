// Charm: now and then a tool costs nothing. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'dice',
  name: 'Loaded Dice',
  slot: 'charm',
  line: 'Now and then a tool costs nothing',
  sizes: [0.2, 0.3], // chance
  second: 'belt',
  icon: gearIcon('charm', 'M11 13h4v4h-4zM17 18h4v4h-4zM11 22h4v3h-4z'),
};
