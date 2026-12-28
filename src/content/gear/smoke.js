// Cloak: every jump leaves the guards without sight of you. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'smoke',
  name: 'Smoke Lining',
  slot: 'cloak',
  line: 'Every jump leaves the guards without sight of you',
  sizes: [0.6, 1], // seconds nobody sees him
  second: 'landing',
  icon: gearIcon('cloak', 'M10 21h12v4H10zM13 15h8v4h-8z'),
};
