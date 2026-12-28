// Boots: in slow time you are slowed less. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'coldsole',
  name: 'Cold Soles',
  slot: 'boots',
  line: 'In slow time you are slowed less',
  sizes: [1.5, 2], // times as fast in Focus
  second: 'lastmoment',
  icon: gearIcon('boots', 'M15 15h3v11h-3zM11 19h11v3H11z'),
};
