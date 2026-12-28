// The Watch: living men hired to guard the place. The first four guards of the game; the user asked for them back, 28 Dec 2026.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shape as headsman } from './headsman.js';
import { BREAK, shape as lodestar } from './lodestar.js';
import { shape as ram } from './ram.js';
import { shape as shade } from './shade.js';

/** The iron ring behind his back: whole, or with the piece missing that lies on the floor. */
function iron(whole) {
  const gone = whole ? 0 : BREAK[1] - BREAK[0];
  const parts = [new T.TorusGeometry(0.98, 0.055, 6, 28, Math.PI * 2 - gone).rotateZ(BREAK[1]).toNonIndexed()];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (!whole && a > BREAK[0] && a < BREAK[1]) continue;
    const spike = new T.ConeGeometry(0.07, i % 2 ? 0.34 : 0.55, 4).toNonIndexed();
    parts.push(spike.rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0));
  }
  return mergeGeometries(parts);
}
function ring(actor) {
  const [whole, torn] = [iron(true), iron(false)];
  const spins = new T.Mesh(whole, new T.MeshLambertMaterial({ color: '#8a7350', flatShading: true }));
  spins.castShadow = true;
  spins.position.set(0, 0.34, -0.3);
  spins.userData = { speed: 0, spins, wear: ({ wounds }) => (spins.geometry = wounds > 1 ? torn : whole) };
  actor.bone.spine_03.add(spins);
  return spins;
}
export default { headsman: { shape: headsman }, ram: { shape: ram }, lodestar: { shape: lodestar, decor: ring }, shade: { shape: shade } };
