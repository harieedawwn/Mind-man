// When a guard thinks at all: asleep, awake, or out of the hero's reach. How he thinks is in guards/.
import { emit } from './events.js';
import { isAwake } from './combat.js';
import { GUARDS } from './registry.js';

export function tickGuard(g, q, dt) {
  if (q.room === g.room) {
    if (!isAwake(q) && (!g.level.rooms[g.room].prize || g.prize)) {
      q.st = 'idle';
      q.time = 1.3 + (q.id % 3) * 0.8;
      emit(g, 'wake', q.x, q.y, { type: q.type, id: q.id });
    }
    if (isAwake(q)) GUARDS[q.type].think(g, q, dt);
  } else if (isAwake(q)) {
    if (q.st !== 'idle') {
      q.st = 'idle';
      q.crash = 0;
    }
    q.time = 1.6;
    q.v = 0;
  }
}
