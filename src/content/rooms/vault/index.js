// The Vault: which rooms it is built from, who may stand in them, how big a job is. core/level.js builds the job from a seed.
// Shape of a room file: { id, name, family, tags (start, common, strong), pressure [least, most], grid }. In the drawing one sign is one metre:
//   # wall   + door that may be used (always three)   = way out   . floor   ~ hole   o column   * torch
//   G place for a guard   S seal   $ chest   B big chest
import gate from './gate.js';
import fourColumns from './four-columns.js';
import cloister from './cloister.js';
import grove from './grove.js';
import longBridge from './long-bridge.js';
import crossing from './crossing.js';
import pier from './pier.js';
import cellBlock from './cell-block.js';
import well from './well.js';
import halfWall from './half-wall.js';
import twoHalls from './two-halls.js';
import zigzag from './zigzag.js';
import hall from './hall.js';
import notch from './notch.js';
import strongColumns from './strong-columns.js';
import strongWell from './strong-well.js';
import strongWall from './strong-wall.js';
import strongHall from './strong-hall.js';
import first from './first/index.js';

export default {
  id: 'vault',
  name: 'The Vault',
  size: [7, 11],
  map: [4, 3], // the rooms stand on a grid of this many columns and rows
  templates: [
    gate,
    fourColumns,
    cloister,
    grove,
    longBridge,
    crossing,
    pier,
    cellBlock,
    well,
    halfWall,
    twoHalls,
    zigzag,
    hall,
    notch,
    strongColumns,
    strongWell,
    strongWall,
    strongHall,
  ],
  // Who stands together, by the pressure he puts on you. Pairs that multiply each other cost more than their sum.
  crews: [
    { cost: 1, who: ['headsman'] },
    { cost: 1, who: ['ram'] },
    { cost: 1, who: ['shade'] },
    { cost: 2, who: ['ram', 'lodestar'] },
    { cost: 2, who: ['headsman', 'lodestar'] },
    { cost: 2, who: ['shade', 'lodestar'] },
    { cost: 3, who: ['headsman', 'ram'] },
    { cost: 3, who: ['shade', 'ram'] },
    { cost: 4, who: ['headsman', 'shade'] },
    { cost: 4, who: ['headsman', 'ram'] },
    { cost: 4, who: ['shade', 'ram'] },
    { cost: 5, who: ['headsman', 'ram', 'lodestar'] },
    { cost: 5, who: ['headsman', 'shade', 'lodestar'] },
    { cost: 6, who: ['headsman', 'ram', 'shade'] },
  ],
  value: { chest: 50, deeper: 25, big: 250, strongChest: 100 },
  // Jobs made by hand, by seed. The first building stays as seed 0: tests stand on its exact metres.
  fixed: { 0: first },
};
