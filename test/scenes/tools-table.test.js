// Every tool against every other tool and every guard: a scene, or nothing on purpose with the reason (tools-table.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS } from '../../src/rules.js';
import { scene } from './scene.js';
import { GUARDS_TABLE, GUARD_ORDER, PAIRS, TOOL_ORDER, cell } from './tools-table.js';

test('no cell of the table is empty, and every tool touches at least two tools and two guards', () => {
  assert.deepEqual([...TOOL_ORDER].sort(), Object.keys(TOOLS).sort());
  for (const a of TOOL_ORDER) {
    const tools = TOOL_ORDER.filter((b) => b !== a).map((b) => cell(PAIRS, a, b));
    const guards = GUARD_ORDER.map((q) => cell(GUARDS_TABLE, a, q));
    for (const c of [...tools, ...guards]) assert.ok(c, `${a} has an empty cell`);
    for (const list of [tools, guards]) assert.ok(list.filter(Array.isArray).length >= 2, `${a} does too little`);
  }
});
for (const [name, c] of [...Object.entries(PAIRS), ...Object.entries(GUARDS_TABLE)])
  if (Array.isArray(c)) scene(`${name.replace(' ', ' and ')}: ${c[0]}`, c[1]);
