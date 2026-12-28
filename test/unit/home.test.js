// The den: everything that can be bought is seen in the room, and every station can be walked to.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HIDEOUT } from '../../src/content/hideout/index.js';
import { cues } from '../../src/audio/cues.js';
import '../../src/rules.js';
import { ROOM, SPOTS } from '../../src/view/home/room.js';
import { LIGHTS, STEPS } from '../../src/view/home/steps.js';

test('every step of the hideout has its place in the room, and no two are the same', () => {
  assert.deepEqual(Object.keys(STEPS).sort(), HIDEOUT.map((s) => s.id).sort());
  const looks = HIDEOUT.map((s) => JSON.stringify(STEPS[s.id].map((p) => [p.c, [...p.geo.attributes.position.array.slice(0, 9)]])));
  assert.equal(new Set(looks).size, looks.length);
  for (const { id } of HIDEOUT)
    for (const { geo } of STEPS[id]) {
      geo.computeBoundingBox();
      const { min, max } = geo.boundingBox;
      assert.ok(
        min.x > ROOM.left && max.x < ROOM.right && min.y > -0.05 && max.y < ROOM.high && max.z < ROOM.front,
        `${id} leaves the room`,
      );
    }
});
test('every station has a spot, a place to stand and, but for the bench, a light', () => {
  for (const station of new Set(HIDEOUT.map((s) => s.station))) {
    assert.ok(SPOTS[station]?.size && SPOTS[station].stand, station);
    assert.ok(station === 'bench' || LIGHTS[station], station);
  }
});
test('the better the thing in the chest, the longer the light grows', () => {
  const long = [0, 1, 2, 3].map((n) => cues()[`home.tell.${n}`].sound);
  assert.deepEqual(long, ['tell0', 'tell1', 'tell2', 'tell3']);
});
