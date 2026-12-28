// Registry of characters: the look and the motion of everyone. A guard is a job (motion, one folder each) in the clothes of a family (families/).
// Shape: { id, scale, shape() geometry, pose(actor, snapshot part, dt, dead), decor?(actor, line) extra parts, aura?(q, clock, puff), job?, family? }
import hero from './hero/index.js';
import headsman from './headsman/index.js';
import ram from './ram/index.js';
import lodestar from './lodestar/index.js';
import shade from './shade/index.js';
import warden from './warden/index.js';
import locks from './families/locks.js';
import plinths from './families/plinths.js';
import stayed from './families/stayed.js';
import watch from './families/watch/index.js';

const FAMILIES = { watch, plinths, locks, stayed };
const dressed = Object.entries(FAMILIES).flatMap(([family, looks]) =>
  [headsman, ram, lodestar, shade].map((job) => ({ ...job, ...looks[job.id], id: `${job.id}.${family}`, job: job.id, family })),
);
export const ACTORS = Object.fromEntries([hero, ...dressed, { ...warden, job: 'warden', family: 'stayed' }].map((a) => [a.id, a]));
/** Who is drawn for a guard of the rules. A job without a look of its own yet wears the Headsman's. */
export const actorFor = (type, family) => ACTORS[type] || ACTORS[`${type}.${family}`] || ACTORS['headsman.plinths'];
