// Registry of tools, in button order. A new tool: one file here, one line below.
// Shape: { id, name, line, icon (svg inside), changes: [{ id, name, line } x 3], cd, held, use(g, ang) false = did nothing, aim?(g, ang),
//   ready?(g): works although it cools, active?(g): something of it is out there, tick?, reset? }. ang null: it chooses well by itself.
// Whom a tool means is decided in targets.js; what throwing, freezing and fooling do is core/forces.js and core/lures.js.
import { PIECES } from '../content/gear/index.js';
import { GEAR, TOOLS, register } from '../core/registry.js';
import '../core/tool-events.js';
import swap from './swap.js';
import barrier from './barrier.js';
import anchor from './anchor.js';
import decoy from './decoy.js';
import tether from './tether.js';
import push from './push.js';
import ping from './ping.js';
import stasis from './stasis.js';

register(TOOLS, [swap, barrier, anchor, decoy, tether, push, ping, stasis]);
register(GEAR, PIECES);
// a change is shown with the picture of its tool
for (const tool of Object.values(TOOLS)) for (const change of tool.changes) change.icon ||= tool.icon;
