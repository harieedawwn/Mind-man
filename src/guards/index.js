// Registry of guards. A new guard: one file here, one line below. Look: actors/<id>/ (without one it wears a stand-in).
import { GUARDS, register } from '../core/registry.js';
import headsman from './headsman.js';
import ram from './ram.js';
import lodestar from './lodestar.js';
import shade from './shade.js';
import warden from './warden.js';

register(GUARDS, [headsman, ram, lodestar, shade, warden]);
