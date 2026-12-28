// Cloak: beside your Barrier nobody sees you from afar. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'drape',
  name: 'Drape',
  slot: 'cloak',
  line: 'Beside your Barrier nobody sees you from afar',
  sizes: [1.9, 2.8], // metres from the Barrier
  second: 'candle',
  icon: gearIcon('cloak', 'M10 13h12v3H10zM10 18h3v8h-3zM15 18h3v8h-3zM20 18h2v8h-2z'),
};
