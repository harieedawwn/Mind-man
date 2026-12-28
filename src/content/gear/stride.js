// Boots: run on without a stop and you run faster. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'stride',
  name: 'Long Stride',
  slot: 'boots',
  line: 'Run on without a stop and you run faster',
  sizes: [1.18, 1.28], // times as fast, after two seconds
  second: 'start',
  icon: gearIcon('boots', 'M10 18h12v3H10zM14 23h10v3H14z'),
};
