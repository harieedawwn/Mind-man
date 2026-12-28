// The short way for the newer tools to say what they do.
import { emit } from './events.js';

export const tell = (g, type, x, y, more) => emit(g, 'tool', x, y, { type, ...more });
