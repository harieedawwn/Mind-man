// Pack: taking a chest makes no sound. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'padded',
  name: 'Padded Pack',
  slot: 'pack',
  line: 'Taking a chest makes no sound',
  sizes: [0.3, 0], // loudness that is left
  second: 'hem',
  icon: gearIcon('pack', 'M10 17h12v3H10zM10 22h12v3H10z'),
};
