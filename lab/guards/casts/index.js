// The casts to choose from: { id, letter, name, idea, later, guards: [{ job, name, about, def }] } in the order of the line-up.
import { dress } from '../stage.js';
import locks from './locks.js';
import plinths from './plinths.js';
import stayed from './stayed.js';
const JOBS = ['headsman', 'lodestar', 'ram', 'shade'];
export const CASTS = [locks, plinths, stayed].map((c) => ({
  ...c,
  guards: JOBS.map((job) => {
    const { shape, decor, ...words } = c.guards[job];
    return { job, ...words, def: dress(job, `${c.id} ${job}`, shape, { decor }) };
  }),
}));
