// Which frames are drawn and when sharpness gives way, without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeScreen } from '../../src/ui/screen.js';
import { LEVELS } from '../../src/view/quality.js';

function screenAt(rate, level, limit = 0) {
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: true }),
    document: { documentElement: { dataset: {} } },
    innerWidth: 800,
    innerHeight: 360,
    devicePixelRatio: 3,
    addEventListener() {},
  });
  const s = makeScreen(() => {});
  s.setLevel(LEVELS[level], limit);
  const second = () => Array.from({ length: rate }, () => s.due(1000 / rate)).filter(Boolean).length;
  second();
  second();
  return { s, second };
}
const run = (s, ms, n) => {
  for (let i = 0; i < n; i++) s.measure(ms);
};
test('every n-th frame of the screen is drawn, so the gaps are even', () => {
  assert.equal(screenAt(60, 'medium').second(), 60);
  assert.equal(screenAt(120, 'medium').second(), 60);
  assert.equal(screenAt(120, 'high').second(), 120);
  assert.equal(screenAt(120, 'high', 30).second(), 30);
  assert.equal(screenAt(90, 'medium').second(), 90, '45 would be worse than a little more work');
  assert.equal(screenAt(90, 'medium', 60).second(), 45, "the player's limit is a limit");
});
test('a slow device loses sharpness in small steps, then goes to an even 30', () => {
  const { s, second } = screenAt(60, 'low');
  const before = s.sharp;
  run(s, 25, 40);
  assert.ok(s.sharp < before && s.sharp > before * 0.9);
  for (let i = 0; i < 30 && s.every === 1; i++) run(s, 25, 40);
  assert.equal(s.sharp, LEVELS.low.sharp[0]);
  assert.equal(second(), 30);
});
test('nothing changes in the first second of a fight', () => {
  const { s } = screenAt(60, 'medium');
  const before = s.sharp;
  s.feel([{ k: 'windup' }], 1 / 60);
  run(s, 25, 45);
  assert.equal(s.sharp, before);
  s.feel([], 1.1);
  run(s, 25, 1);
  assert.ok(s.sharp < before);
});
