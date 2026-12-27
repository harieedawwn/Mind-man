// The Lodestar, with the iron ring behind his back.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BREAK, shape } from './shape.js';
import { pose } from './motion.js';

/** whole, or with the piece missing that lies on the floor. */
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
  const whole = iron(true);
  const torn = iron(false);
  const mesh = new T.Mesh(whole, new T.MeshLambertMaterial({ color: '#8a7350', flatShading: true }));
  mesh.castShadow = true;
  mesh.position.set(0, 0.34, -0.3);
  mesh.userData = { speed: 0, wear: (broken) => (mesh.geometry = broken ? torn : whole) };
  actor.bone.spine_03.add(mesh);
  return mesh;
}
export default { id: 'lodestar', scale: 1.32, shape, pose, decor: ring };
