// The thief's body: size budget, a sound contour, feet that stand still, and a pose that does not drift. node --test test/actors/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import { Actor } from '../../src/actors/actor.js';
import { ACTORS } from '../../src/actors/index.js';
import { Player } from '../../src/actors/player.js';
import { LIMITS, measure } from '../../tools/clipcheck/measure.js';
const { hero } = ACTORS;
const paint = { body: () => new T.MeshBasicMaterial(), line: new T.MeshBasicMaterial() };

test('two meshes, under 6,000 triangles', () => {
  const shapes = hero.shape();
  assert.equal(shapes.length, 2);
  const triangles = shapes.reduce((n, g) => n + g.index.count / 3, 0);
  assert.ok(triangles < 6000, `${triangles} triangles`);
});
test('the hood faces outward, or its contour is drawn over it', () => {
  const mesh = new T.Mesh(hero.shape()[0].userData.contour, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const [hit] = new T.Raycaster(new T.Vector3(3, 1.15, -0.005), new T.Vector3(-1, 0, 0)).intersectObject(mesh);
  assert.ok(hit.face.normal.x > 0.5);
});
test('standing time does not move him', () => {
  const player = new Player(new Actor(hero, paint), { take: 'run', ang: 0.5 });
  const a = player.seek(1);
  const place = () => a.sk.bones.flatMap((b) => [...b.quaternion.toArray(), ...b.position.toArray()]);
  const before = place();
  for (let i = 0; i < 20; i++) hero.pose(a, { ...player.p }, 0, 0);
  const moved = Math.max(...place().map((v, i) => Math.abs(v - before[i])));
  assert.ok(moved < 0.02, `a bone moved by ${moved}`);
});
for (const take of ['run', 'turn', 'hurt', 'swap']) {
  test(`${take}: inside the body, feet still`, () => {
    const worst = measure(hero, { take, bag: 300, r: 0.4 });
    for (const k in LIMITS) assert.ok(worst[k].cm <= LIMITS[k] + 0.05, `${k} ${worst[k].cm.toFixed(1)} cm at ${worst[k].t.toFixed(2)} s`);
  });
}
