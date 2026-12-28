// Charm: a guard hit by a guard makes your tools ready. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'fool',
  name: "Fool's Coin",
  slot: 'charm',
  line: 'A guard hit by a guard makes your tools ready',
  sizes: [4, 9], // seconds sooner
  second: 'watch',
  icon: gearIcon('charm', 'M12 13h3v4h-3zM18 13h3v4h-3zM11 20h11l-3 4h-5z'),
};
