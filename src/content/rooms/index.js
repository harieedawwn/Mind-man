// Registry of places. A new place: one folder here, one line below.
import vault from './vault/index.js';
import bench from './bench/index.js';

export const PLACES = Object.fromEntries([vault, bench].map((p) => [p.id, p]));
