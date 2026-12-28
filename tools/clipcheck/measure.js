// Poses a character frame by frame without a screen and measures where the picture leaves the body. Works in plain Node.
import * as T from 'three';
import { play } from './play.js';

/** Centimetres. Only characters with `strict` fail on them. */
export const LIMITS = { outside: 12, sunk: 3, floating: 3, slide: 3, arms: 3, cloth: 3, bag: 3 };
export const NAMES = {
  outside: 'torso, head or legs outside the collision circle',
  sunk: 'feet below the floor',
  floating: 'the lower foot above the floor while standing',
  slide: 'a foot moving along the floor while it carries weight',
  arms: 'arms through the torso',
  cloth: 'legs, arms or torso through the cloth',
  bag: 'cloth inside the bag',
};
const PART = [
  [/^(cloak|cape)/, 'cloth'],
  [/^bag/, 'bag'],
  [/^(foot|ball)/, 'foot'],
  [/^(thigh|calf)/, 'leg'],
  [/^(lowerarm|hand)/, 'arm'],
  [/^(clavicle|upperarm)/, 'shoulder'],
  [/^(head|eye|lid|neck)/, 'head'],
  [/^(pelvis|spine)/, 'torso'],
];
const noPaint = { body: () => new T.MeshBasicMaterial(), line: new T.MeshBasicMaterial() };
const v = new T.Vector3();
const line = new T.Line3();
const near = new T.Vector3();

/** Which part of the body every vertex belongs to, from the bone that holds most of it. */
function sort(a) {
  const parts = {};
  const meshes = a.g.children.filter((o) => o.isSkinnedMesh && o.castShadow);
  for (const mesh of meshes) {
    const { skinIndex, skinWeight, position } = mesh.geometry.attributes;
    const seen = new Set();
    const worn = new Set(mesh.geometry.index?.array); // the rest belongs to a piece that is not on him
    for (let i = 0; i < position.count; i++) {
      if (worn.size && !worn.has(i)) continue;
      const key = [position.getX(i), position.getY(i), position.getZ(i)].map((x) => x.toFixed(4)).join() + skinIndex.getX(i);
      if (seen.has(key)) continue;
      seen.add(key);
      let best = 0;
      for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k;
      const bone = a.sk.bones[skinIndex.getComponent(i, best)].name;
      const part = PART.find(([re]) => re.test(bone))?.[1];
      if (part) (parts[part] ||= []).push({ mesh, i, bone, at: new T.Vector3() });
    }
  }
  return parts;
}
/** Thickness of a part round a bone line in the rest pose: the radius that nothing else may enter. */
function core(a, list, from, to) {
  const { J } = a.rig;
  line.set(J[from], J[to]);
  const far = list
    .map(({ mesh, i }) => {
      v.fromBufferAttribute(mesh.geometry.attributes.position, i);
      const t = line.closestPointToPointParameter(v, false);
      if (t < 0.1 || t > 0.9) return null;
      return line.at(t, near).distanceTo(v);
    })
    .filter((d) => d !== null)
    .sort((x, y) => x - y);
  return (far[Math.floor(far.length * 0.25)] || 0) * a.g.scale.x;
}
const boneAt = (a, name) => a.g.worldToLocal(a.bone[name].getWorldPosition(new T.Vector3())).multiplyScalar(a.g.scale.x);

function depthIn(list, a, from, to, r) {
  line.set(boneAt(a, from), boneAt(a, to));
  let worst = 0;
  for (const { at } of list) {
    const t = line.closestPointToPointParameter(at, false);
    if (t < 0 || t > 1) continue;
    worst = Math.max(worst, r - line.at(t, near).distanceTo(at));
  }
  return worst;
}
/** A forearm may leave the cloak only through the slit: how far from its edge it goes through the cloth instead. */
function armsThrough(a) {
  const { cloth } = a.memory;
  if (!a.layers.cloth) return 0;
  const { mesh, index } = (a.cloakFaces ||= cloakFaces(a));
  const ray = new T.Ray();
  let worst = 0;
  const [A, B, C] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (const s of ['_l', '_r']) {
    const from = boneAt(a, 'lowerarm' + s);
    const to = boneAt(a, 'hand' + s);
    ray.set(from, to.clone().sub(from).normalize());
    for (let i = 0; i < index.length; i += 3) {
      [A, B, C].forEach((p, k) =>
        mesh.applyBoneTransform(index[i + k], p.fromBufferAttribute(mesh.geometry.attributes.position, index[i + k])),
      );
      const hit = ray.intersectTriangle(A, B, C, false, near);
      if (!hit || hit.distanceTo(from) > to.distanceTo(from) + 0.08) continue;
      T.Triangle.getBarycoord(hit, A, B, C, v);
      const rest = [0, 1, 2].reduce((sum, k) => sum + v.getComponent(k) * mesh.geometry.attributes.position.getY(index[i + k]), 0);
      if (rest > a.def.mantle) continue; // out of sight: the mantle lies over this part
      const at = hit.clone().applyMatrix4(a.g.matrixWorld);
      let edge = Infinity;
      for (const chain of [0, cloth.chains - 1]) {
        for (let j = 0; j < cloth.rows - 1; j++) {
          line.set(cloth.get(chain, j).p, cloth.get(chain, j + 1).p);
          edge = Math.min(edge, line.closestPointToPoint(at, true, v).distanceTo(at));
        }
      }
      worst = Math.max(worst, edge);
    }
  }
  return worst;
}
/** The triangles of the cloak's outer face (the lining has no contour, so it is not in the contour's index). */
function cloakFaces(a) {
  const mesh = a.g.children.find((o) => o.isSkinnedMesh);
  const { skinIndex } = mesh.geometry.attributes;
  const all = Array.from(mesh.geometry.userData.contour.index.array);
  const cloak = (i) => /^cloak/.test(a.sk.bones[skinIndex.getX(i)].name) && !/spine/.test(a.sk.bones[skinIndex.getZ(i)].name);
  const index = [];
  for (let i = 0; i < all.length; i += 3) if (cloak(all[i]) && cloak(all[i + 1]) && cloak(all[i + 2])) index.push(...all.slice(i, i + 3));
  return { mesh, index };
}
/** How far a leg shows through the outside of a cloak (sheets have an outer face; the front slit does not count). */
function limbsThrough(parts, a) {
  const skins = parts.cloth.filter((c) => c.bone.startsWith('cloak'));
  if (!skins.length || !parts.leg) return [0];
  const last = 11;
  const middle = boneAt(a, 'pelvis');
  let worst = [0, ''];
  for (const leg of parts.leg) {
    let best = null;
    let bestD = 0.12;
    for (const c of skins) {
      const d = c.at.distanceTo(leg.at);
      if (d < bestD) [best, bestD] = [c, d];
    }
    if (!best) continue;
    const chain = Number(/\d+/.exec(best.bone)[0]);
    if (chain < 1 || chain > last - 1) continue;
    near.copy(best.at).sub(middle).setY(0).normalize();
    v.copy(leg.at).sub(best.at);
    if (v.y < -0.02) continue; // under the hem
    if (v.dot(near) > worst[0]) worst = [v.dot(near), `${leg.bone} at ${leg.at.toArray().map((x) => x.toFixed(2))}`];
  }
  return worst;
}

/** o: what play() takes, and r: collision radius, feet: false for someone who flies. Returns { measure: { cm, t } }. */
export function measure(def, o) {
  const worst = Object.fromEntries(Object.keys(LIMITS).map((k) => [k, { cm: 0, t: 0 }]));
  const note = (k, metres, t, bone = '') => {
    if (metres * 100 > worst[k].cm) worst[k] = { cm: metres * 100, t, bone };
  };
  let parts = null;
  let sizes = null;
  const steps = {};
  play(def, noPaint, o, (a, t) => {
    parts ||= sort(a);
    a.g.updateMatrixWorld(true);
    for (const s of a.sk.bones) s.updateMatrixWorld(true);
    a.sk.update();
    for (const list of Object.values(parts)) {
      for (const p of list) {
        p.at.fromBufferAttribute(p.mesh.geometry.attributes.position, p.i);
        p.mesh.applyBoneTransform(p.i, p.at);
        p.at.multiplyScalar(a.g.scale.x);
      }
    }
    sizes ||= def.core || {
      torso: core(a, parts.torso, 'pelvis', 'neck_01'),
      leg: parts.leg ? core(a, parts.leg, 'thigh_l', 'calf_l') : 0,
    };
    for (const p of [...parts.torso, ...(parts.head || []), ...(parts.leg || []), ...(parts.foot || [])])
      note('outside', Math.hypot(p.at.x, p.at.z) - o.r, t, p.bone);
    if (parts.foot && o.feet !== false) feet(a, parts, steps, note, t);
    note('arms', depthIn(parts.arm || [], a, 'pelvis', 'neck_01', sizes.torso), t);
    if (parts.cloth) {
      note('cloth', depthIn(parts.cloth, a, 'pelvis', 'neck_01', sizes.torso), t);
      for (const s of ['_l', '_r']) {
        note('cloth', depthIn(parts.cloth, a, 'thigh' + s, 'calf' + s, sizes.leg), t);
        note('cloth', depthIn(parts.cloth, a, 'calf' + s, 'foot' + s, sizes.leg * 0.8), t);
      }
      if (def.bag) {
        const [depth, bone] = limbsThrough(parts, a);
        note('cloth', depth, t, bone);
        note('cloth', armsThrough(a), t, 'arm');
        note('bag', inBag(a, def.bag, parts.cloth), t);
      }
    }
  });
  return worst;
}
function feet(a, parts, steps, note, t) {
  const lowest = {};
  for (const s of ['_l', '_r']) {
    const own = parts.foot.filter((p) => p.bone.endsWith(s));
    const low = own.reduce((b, p) => (p.at.y < b.at.y ? p : b));
    lowest[s] = low.at.y;
    note('sunk', -(low.at.y + a.g.position.y), t);
    // carried weight: for the thief his own feet know; for the others a foot near the floor counts
    const side = s === '_l' ? 0 : 1;
    const known = a.memory?.feet.list[side] || (a.acting?.own > 0.99 && a.acting.feet.list[side]);
    const sits = a.memory && Math.abs(a.memory.springs.sit.x) >= 0.03;
    const down = known ? known.down && !sits : low.at.y < 0.02;
    const ball = a.bone['ball' + s].getWorldPosition(new T.Vector3());
    const step = (steps[s] ||= {});
    if (!down) step.from = null;
    else if (!step.from) step.from = ball;
    else note('slide', Math.hypot(ball.x - step.from.x, ball.z - step.from.z), t);
    if (a.memory && down) note('floating', low.at.y, t);
  }
  if (!a.memory) note('floating', Math.min(lowest._l, lowest._r) + a.g.position.y, t);
}
function inBag(a, { at, min, max }, cloth) {
  const back = a.bone.bag.matrixWorld.clone().invert();
  let worst = 0;
  for (const p of cloth) {
    v.copy(p.at)
      .applyMatrix4(a.g.matrixWorld)
      .applyMatrix4(back)
      .add(near.set(...at));
    const deep = Math.min(max[2] - v.z, v.y - min[1], v.x - min[0], max[0] - v.x, v.z - min[2], max[1] - v.y);
    worst = Math.max(worst, deep);
  }
  return worst;
}
