// Registry of places. A new place: one folder here, one line below.
import vault from './vault/index.js';
import bench from './bench/index.js';

// Until they have rooms and rules of their own these wear their dress on the rooms of the Vault: ?dev&place=office
const draft = (id, name) => ({ ...vault, id, name, dress: id, fixed: undefined, draft: true });

export const PLACES = Object.fromEntries([vault, bench, draft('office', 'The Office'), draft('forge', 'The Forge')].map((p) => [p.id, p]));
