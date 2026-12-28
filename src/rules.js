// The rules, complete: core with every guard and tool registered. Import the game from here (tests, bots, main, dev).
import './guards/index.js';
import './tools/index.js';
export { newRun } from './core/state.js';
export { step, TICK } from './core/step.js';
export { snapshot, blend } from './core/snapshot.js';
export { packAim } from './core/commands.js';
export { packMove, IDLE } from './core/input.js';
export { Recorder, playback, decode, encode } from './core/replay.js';
export { hashState } from './core/hash.js';
export { blockedBy } from './core/move.js';
export { GEAR, GUARDS, guardOf, TOOLS } from './core/registry.js';
export { makeLoadout } from './core/loadout.js';
export { PLACES } from './content/rooms/index.js';
