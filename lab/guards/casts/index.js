// The casts to look at: { id, letter, name, idea, later, guards: [{ job, name, about, def }] } in the order of the line-up.
import { ACTORS } from '../../../src/actors/index.js';
import { WORDS } from './words.js';
const JOBS = ['headsman', 'lodestar', 'ram', 'shade'];
export const CASTS = WORDS.map((c) => ({ ...c, guards: JOBS.map((job) => ({ job, ...c.guards[job], def: ACTORS[`${job}.${c.id}`] })) }));
