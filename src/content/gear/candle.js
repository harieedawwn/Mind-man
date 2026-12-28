// Charm: what you leave behind lasts longer. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'candle',
  name: 'Long Candle',
  slot: 'charm',
  line: 'What you leave behind lasts longer',
  sizes: [1.4, 1.8], // times as long
  second: 'drape',
  icon: gearIcon('charm', 'M14 17h5v9h-5zM16 11l2 3-2 2-2-2z'),
};
