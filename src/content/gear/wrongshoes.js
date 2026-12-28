// Boots: your steps are heard where you came from. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'wrongshoes',
  name: 'Wrong Shoes',
  slot: 'boots',
  line: 'Your steps are heard where you came from',
  sizes: [4, 7], // metres behind him
  second: 'ventriloquist',
  icon: gearIcon('boots', 'M21 15h-6v-3l-6 5 6 5v-3h6z'),
};
