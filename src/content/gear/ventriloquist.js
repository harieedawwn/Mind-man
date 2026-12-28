// Charm: your tools are heard from across the room. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'ventriloquist',
  name: 'Far Voice',
  slot: 'charm',
  line: 'Your tools are heard from across the room',
  sizes: [7, 10], // metres away
  second: 'wrongshoes',
  icon: gearIcon('charm', 'M10 16h4l5-4v13l-5-4h-4z'),
};
