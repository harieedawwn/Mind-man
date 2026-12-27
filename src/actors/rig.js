// The shared human skeleton: rest positions, and rigs with other proportions on the same bone names (turns are copied, lengths are not).
import * as T from 'three';
import pack from './anim.json' with { type: 'json' };

/** Lengths of the hanging cape of the guards; the hero brings his own cloth. */
const CAPE = [0, 1, 2].map((i) => ({
  name: 'cape' + i,
  parent: i ? 'cape' + (i - 1) : 'spine_03',
  at: (J) => [0, J.neck_01.y - 0.05 - i * 0.36, J.spine_03.z - 0.13],
}));

/** Which joint a bone points at. */
export const CHILD = {
  pelvis: 'spine_01',
  spine_01: 'spine_02',
  spine_02: 'spine_03',
  spine_03: 'neck_01',
  neck_01: 'head',
  cape0: 'cape1',
  cape1: 'cape2',
};
for (const s of ['_l', '_r']) {
  Object.assign(CHILD, {
    ['clavicle' + s]: 'upperarm' + s,
    ['upperarm' + s]: 'lowerarm' + s,
    ['lowerarm' + s]: 'hand' + s,
    ['thigh' + s]: 'calf' + s,
    ['calf' + s]: 'foot' + s,
    ['foot' + s]: 'ball' + s,
  });
}

/**
 * hip: height of the pelvis in metres (else as recorded). size: { bone: factor on its distance from its parent }.
 * extra: [{ name, parent or null, at(J): place in the rest pose, tilt: turn about x }], bones that no clip moves.
 */
export function makeRig({ hip = null, size = {}, extra = CAPE } = {}) {
  const names = pack.bones.map((b) => b.n);
  const id = Object.fromEntries(names.map((n, i) => [n, i]));
  const restP = [];
  const restQ = [];
  const local = pack.bones.map((b) => {
    const k = b.n === 'pelvis' && hip ? hip / b.t[2] : (size[b.n.replace(/_[lr]$/, '')] ?? 1);
    return { q: new T.Quaternion(...b.q), p: new T.Vector3(...b.t).multiplyScalar(k) };
  });
  pack.bones.forEach((b, i) => {
    const { q, p } = local[i];
    restQ[i] = b.p < 0 ? q.clone() : restQ[b.p].clone().multiply(q);
    restP[i] = b.p < 0 ? p.clone() : p.clone().applyQuaternion(restQ[b.p]).add(restP[b.p]);
  });
  const J = Object.fromEntries(names.map((n, i) => [n, restP[i]]));
  for (const e of extra) {
    id[e.name] = names.length;
    names.push(e.name);
    restP.push(new T.Vector3(...e.at(J)));
    restQ.push(new T.Quaternion().setFromEuler(new T.Euler(e.tilt || 0, 0, 0)));
    J[e.name] = restP[id[e.name]];
  }
  function skeleton() {
    const bones = names.map((n) => Object.assign(new T.Bone(), { name: n }));
    pack.bones.forEach((b, i) => {
      bones[i].position.copy(local[i].p);
      bones[i].quaternion.copy(local[i].q);
      if (b.p >= 0) bones[b.p].add(bones[i]);
    });
    extra.forEach((e, k) => {
      const i = pack.bones.length + k;
      bones[i].position.copy(restP[i]);
      bones[i].quaternion.copy(restQ[i]);
      if (!e.parent) return;
      const par = id[e.parent];
      const back = restQ[par].clone().invert();
      bones[i].position.sub(restP[par]).applyQuaternion(back);
      bones[i].quaternion.premultiply(back);
      bones[par].add(bones[i]);
    });
    for (const b of bones) if (!b.parent) b.updateMatrixWorld(true);
    return new T.Skeleton(bones);
  }
  return { names, id, J, restP, restQ, local, hipScale: hip ? hip / pack.bones[1].t[2] : 1, skeleton };
}

/** The rig every guard wears. */
export const HUMAN = makeRig();
export const { id: ID, J, restP, restQ } = HUMAN;
