// Cloak: the first fatal blow of a job only grazes you. The rule is in core/worn.js.
import { gearIcon } from './icon.js';

export default {
  id: 'lasthood',
  name: 'Last Hood',
  slot: 'cloak',
  line: 'The first fatal blow of a job only grazes you',
  sizes: [1, 2], // times in a job
  second: 'breath',
  icon: gearIcon('cloak', 'M11 15h10l-2 9-3 3-3-3z'),
};
