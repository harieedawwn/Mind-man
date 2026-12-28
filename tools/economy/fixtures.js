// Stand-ins for gear, tools and changes that do not exist yet (P14), so that growth can be played and tested whole.
// Real entries always win: each stand-in fills only a gap.
import { GEAR, TOOLS, register } from '../../src/core/registry.js';

const stand = (id) => ({ id, name: id, line: 'Stand-in.', icon: '' });
export function fillGaps() {
  if (!Object.keys(GEAR).length)
    register(
      GEAR,
      ['cloak', 'boots', 'pack', 'charm'].flatMap((slot) => Array.from({ length: 8 }, (_, i) => ({ ...stand(`${slot}-${i + 1}`), slot }))),
    );
  for (const id of ['decoy', 'tether', 'push', 'ping', 'stasis']) TOOLS[id] ||= stand(id);
  for (const [id, tool] of Object.entries(TOOLS)) if (!tool.changes) TOOLS[id] = { ...tool, changes: ['a', 'b', 'c'].map(stand) };
}
