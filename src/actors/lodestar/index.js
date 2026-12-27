// The Lodestar, with the iron ring behind his back.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shape } from './shape.js';
import { pose } from './motion.js';

function ring(actor) {
  const parts = [new T.TorusGeometry(0.98, 0.055, 6, 28).toNonIndexed()];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spike = new T.ConeGeometry(0.07, i % 2 ? 0.34 : 0.55, 4).toNonIndexed();
    parts.push(spike.rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0));
  }
  const mesh = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ color: '#8a7350', flatShading: true }));
  mesh.castShadow = true;
  mesh.position.set(0, 0.34, -0.3);
  mesh.userData.speed = 0;
  actor.bone.spine_03.add(mesh);
  return mesh;
}
export default { id: 'lodestar', scale: 1.32, shape, pose, decor: ring };
