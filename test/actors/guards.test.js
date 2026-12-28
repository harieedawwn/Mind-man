// The guards' acting: moods differ, armour comes off once, the fallen lie still, and nothing is ever not a number.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import { Actor } from '../../src/actors/actor.js';
import { ACTORS } from '../../src/actors/index.js';
import { GUARDS } from '../../src/rules.js';
const paint = { body: () => new T.MeshBasicMaterial(), line: new T.MeshBasicMaterial() };
const calm = {
  st: 'idle',
  p: 0,
  hurt: 9,
  id: 1,
  x: 0,
  y: 0,
  tx: 0,
  ty: 0,
  ang: 1,
  look: 1,
  v: 0,
  walk: 0,
  mood: 'calm',
  stance: 'stand',
  wounds: 0,
};
const play = (a, state, seconds) => {
  for (let i = 0; i < seconds * 60; i++) a.def.pose(a, { ...calm, ...state }, 1 / 60, 0);
  return a;
};
const turns = (a) => a.sk.bones.flatMap((b) => [...b.quaternion.toArray(), ...b.position.toArray()]);

for (const def of Object.values(ACTORS).filter((d) => !d.takes)) {
  test(`${def.id}: every mood he can be in is another posture, wherever his breath is`, () => {
    const { tricked, friend, hurt } = GUARDS[def.job].temper;
    const moods = [...new Set(['calm', 'curious', 'hunting', tricked, friend, hurt].filter(Boolean))];
    for (const loop of [0, 0.6, 1.2, 1.8, 2.4]) {
      const seen = moods.map((mood) => turns(play(Object.assign(new Actor(def, paint), { loop }), { mood }, 1)));
      for (const list of seen) assert.ok(list.every(Number.isFinite));
      for (let i = 0; i < seen.length; i++)
        for (let j = 0; j < i; j++)
          assert.ok(Math.max(...seen[i].map((v, k) => Math.abs(v - seen[j][k]))) > 0.2, `${moods[i]} and ${moods[j]}`);
    }
  });
  test(`${def.id}: the head turns before the chest`, () => {
    const a = play(new Actor(def, paint), {}, 1);
    play(a, { look: 2 }, 0.1);
    assert.ok(Math.abs(a.acting.head) > Math.abs(a.acting.chest) * 2);
  });
  test(`${def.id}: broken armour falls to the floor and stays there, a new life is whole`, () => {
    const a = play(new Actor(def, paint), {}, 0.5);
    const { piece } = a.armour;
    assert.ok(!piece.g.visible);
    play(a, { wounds: 2, st: 'broken', stance: 'dazed', p: 0.3 }, 3);
    const at = piece.at.clone();
    assert.ok(piece.g.visible && at.y < 0.8 && Number.isFinite(at.x));
    play(a, { wounds: 2, x: 3 }, 1);
    assert.deepEqual(piece.at.toArray(), at.toArray());
    assert.ok(!play(a, {}, 0.1).armour.piece.g.visible);
  });
  test(`${def.id}: down for good he lies low and does not move`, () => {
    const a = play(new Actor(def, paint), { mood: 'hunting' }, 0.5);
    const down = { st: 'sleep', stance: 'felled', wounds: 2 };
    play(a, down, 4);
    a.g.updateMatrixWorld(true);
    const head = () => a.bone.head.getWorldPosition(new T.Vector3());
    const was = head();
    assert.ok(was.y < 0.9, `head at ${was.y.toFixed(2)} m`);
    play(a, down, 1);
    a.g.updateMatrixWorld(true);
    assert.ok(head().distanceTo(was) < 0.05);
  });
}
