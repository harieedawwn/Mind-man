// Registry of tools, in button order. A new tool: one file here, one line below.
// Shape: { id, name, key, icon (svg inside), cd, held, use(g, ang) false = did nothing, aim?(g, ang), ready?(g), tick?, reset? }
import { TOOLS, register } from '../core/registry.js';
import swap from './swap.js';
import barrier from './barrier.js';
import anchor from './anchor.js';

register(TOOLS, [swap, barrier, anchor]);
