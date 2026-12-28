// Pack: taking a chest freezes whoever sees you. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'clockwork',
  name: 'Clockwork Pack',
  slot: 'pack',
  line: 'Taking a chest freezes whoever sees you',
  sizes: [0.8, 1.3], // seconds
  second: 'watch',
  icon: gearIcon('pack', 'M14 13h4v6l4 3-2 3-6-4z'),
};
