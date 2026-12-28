// Local stand-in until core/events.js takes it (docs/REQUESTS.md, P14): one event for everything the five new tools do.
import { EVENTS, emit } from './events.js';
EVENTS.tool = 'a tool does something; type = decoy, pop, tie, snap, push, thud, ping, still or thaw, ang, x2, y2 where it has them';

export const tell = (g, type, x, y, more) => emit(g, 'tool', x, y, { type, ...more });
