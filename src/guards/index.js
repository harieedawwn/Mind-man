// Registry of guards. `<job>` is the rule for every family, `<job>.<family>` (moves/) for one look only.
// A new guard: one file here, one line below. Look: actors/<id>/ (without one it wears a stand-in).
import { GUARDS, register } from '../core/registry.js';
import headsman from './headsman.js';
import ram from './ram.js';
import lodestar from './lodestar.js';
import shade from './shade.js';
import warden from './warden.js';
import quake from './moves/quake.js';
import topple from './moves/topple.js';
import hurl from './moves/hurl.js';
import creep from './moves/creep.js';

register(GUARDS, [headsman, ram, lodestar, shade, warden, quake, topple, hurl, creep]);
