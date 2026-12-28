// Registry of characters: the look and the motion of everyone. A new one: one folder here, one line below.
// Shape: { id, scale, shape() geometry, pose(actor, snapshot part, dt, dead), decor?() extra parts, aura?(q, clock, puff) }
import hero from './hero/index.js';
import headsman from './headsman/index.js';
import ram from './ram/index.js';
import lodestar from './lodestar/index.js';
import shade from './shade/index.js';
import warden from './warden/index.js';

export const ACTORS = Object.fromEntries([hero, headsman, ram, lodestar, shade, warden].map((a) => [a.id, a]));
/** A guard without a look of its own yet wears the Headsman's. */
export const actorFor = (id) => ACTORS[id] || headsman;
