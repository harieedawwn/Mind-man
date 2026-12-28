// Small parts of core: maths that must not depend on the browser, moving, saving, input codes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../src/core/math.js';
import { newRun, packMove, blockedBy, PLACES, GEAR, GUARDS, TOOLS } from '../../src/rules.js';
import { unpackMove } from '../../src/core/input.js';
import { moveBody, placeSafe } from '../../src/core/move.js';
import { openSave, SETTINGS, VERSION } from '../../src/core/save.js';
import { emit } from '../../src/core/events.js';
import { random } from '../../src/core/rng.js';

test('our maths agrees with the real one', () => {
  for (let i = -400; i <= 400; i++) {
    const x = i / 20;
    assert.ok(Math.abs(M.sin(x) - Math.sin(x)) < 1e-14);
    assert.ok(Math.abs(M.cos(x) - Math.cos(x)) < 1e-14);
    assert.ok(Math.abs(M.exp(x / 4) / Math.exp(x / 4) - 1) < 1e-14);
    for (const y of [-7, -0.3, 0, 0.001, 4]) assert.ok(Math.abs(M.atan2(y, x) - Math.atan2(y, x)) < 1e-14, `${y} ${x}`);
  }
});
test('a fast body never passes through a wall or a column', () => {
  const g = newRun({ place: PLACES.bench });
  for (let k = 0; k < 64; k++) {
    const o = { r: 0.4 };
    placeSafe(g, o, 37, 10);
    for (let i = 0; i < 5; i++) moveBody(g, o, M.cos(k / 10) * 9, M.sin(k / 10) * 9);
    assert.equal(blockedBy(g, o.x, o.y, o.r), null, `direction ${k}`);
    assert.ok(g.level.roomAt(o.x, o.y) >= 0 || o.x > 23, 'still inside the building');
  }
});
test('placeSafe finds a free spot from inside stone, on this side of a closed door', () => {
  const g = newRun({ place: PLACES.bench });
  for (const [x, y] of [
    [33, 10],
    [23.5, 5],
    [2, 2],
    [61, 5],
    [72.9, 10],
  ]) {
    const o = { r: 0.75 };
    placeSafe(g, o, x, y);
    assert.equal(blockedBy(g, o.x, o.y, o.r), null, `${x}, ${y}`);
    assert.ok(Math.hypot(o.x - x, o.y - y) < 3, `${x}, ${y} went to ${o.x}, ${o.y}`);
  }
});
test('move codes keep direction and strength, and ignore a trembling thumb', () => {
  const [x, y] = unpackMove(packMove(0.6, -0.8));
  assert.ok(Math.hypot(x - 0.6, y + 0.8) < 0.06);
  const code = packMove(0.6, -0.8);
  assert.equal(packMove(0.61, -0.78, code), code);
  assert.equal(packMove(0.01, 0.02), 0);
  assert.equal(unpackMove(packMove(3, 0))[2], 1);
});
test('the save migrates from the style test, survives a bad record and a blocked device', () => {
  const store = (data) => ({ getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v), data });
  const old = store({ 'mm2.best': '750', 'mm2.mute': '1' });
  const save = openSave(old);
  assert.deepEqual(save.data, { v: VERSION, best: 750, mute: true, measured: null, owned: null, settings: SETTINGS });
  save.set({ best: 900 });
  assert.equal(openSave(old).data.best, 900);
  assert.equal(openSave(store({ 'mindman.save': '{broken' })).data.best, 0);
  const first = openSave(store({ 'mindman.save': '{"v":1,"best":420,"mute":true}' }));
  assert.deepEqual(first.data, { v: VERSION, best: 420, mute: true, measured: null, owned: null, settings: SETTINGS }, 'version 1 opens');
  const some = openSave(store({ 'mindman.save': '{"v":2,"best":1,"settings":{"size":1.15}}' })).data.settings;
  assert.deepEqual(some, { ...SETTINGS, size: 1.15 }, 'a setting added later gets its default');
  const spoiled = '{"v":2,"best":"many","measured":"gone","settings":{"quality":"ultra","sound":null,"size":-5,"shake":"x","music":0.3}}';
  const mended = openSave(store({ 'mindman.save': spoiled })).data;
  assert.deepEqual(mended, { v: VERSION, best: 0, mute: false, measured: null, owned: null, settings: { ...SETTINGS, music: 0.3 } });
  for (const odd of ['{"v":-3}', '[]', 'null', '{"v":99}'])
    assert.deepEqual(openSave(store({ 'mindman.save': odd })).data.settings, SETTINGS);
  const blocked = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
  };
  assert.doesNotThrow(() => openSave(blocked).set({ best: 1 }));
});
test('events must be listed, and chance is repeatable', () => {
  assert.throws(() => emit({ ev: [] }, 'nonsense', 0, 0), /unknown event/);
  const [a, b] = [{ rng: 5 }, { rng: 5 }];
  assert.equal(random(a), random(b));
  assert.notEqual(random(a), random({ rng: 5 }));
});
test('registry entries have what others read', () => {
  for (const q of Object.values(GUARDS)) {
    assert.ok(q.name && q.r > 0 && q.keep && q.pace, q.id);
    for (const st of ['idle', 'lock', 'commit', 'fire', 'rest']) assert.ok(q.tune[st] > 0, `${q.id} ${st}`);
  }
  for (const t of Object.values(TOOLS))
    assert.ok(t.name && t.icon && t.cd > 0 && typeof t.held === 'boolean' && t.changes.length === 3, t.id);
  const words = [...Object.values(TOOLS), ...Object.values(TOOLS).flatMap((t) => t.changes), ...Object.values(GEAR)];
  for (const o of words) assert.ok(o.id && o.name.split(' ').length < 3 && o.line.length < 60, `${o.id}: ${o.line}`);
  assert.equal(Object.keys(GEAR).length, 32);
  for (const o of Object.values(GEAR)) assert.ok(GEAR[o.second] && o.second !== o.id && o.icon && o.sizes.length === 2, o.id);
});
