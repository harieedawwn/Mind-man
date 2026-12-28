// Cloak: when you are hurt, your shape runs on. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'afterimage',
  name: 'Afterimage',
  slot: 'cloak',
  line: 'When you are hurt, your shape runs on',
  sizes: [1.6, 2.6], // seconds it runs
  second: 'doorstep',
  icon: gearIcon('cloak', 'M10 13h4v12h-4zM18 13h4v12h-4z'),
};
