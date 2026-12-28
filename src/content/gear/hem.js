// Cloak: your steps are hardly heard. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'hem',
  name: 'Quiet Hem',
  slot: 'cloak',
  line: 'Your steps are hardly heard',
  sizes: [0.35, 0], // loudness of a step that is left
  second: 'padded',
  icon: gearIcon('cloak', 'M11 24h10v3H11z'),
};
