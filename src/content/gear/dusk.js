// Cloak: stand still and calm guards do not see you. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'dusk',
  name: 'Dusk Cloak',
  slot: 'cloak',
  line: 'Stand still and calm guards do not see you',
  sizes: [1.2, 0.6], // seconds of standing until he is gone
  second: 'hem',
  icon: gearIcon('cloak', 'M19 13a5 5 0 1 0 1 8 6 6 0 0 1-1-8z'),
};
