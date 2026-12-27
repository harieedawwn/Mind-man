// Shared human skeleton and clips. Every character is our own mesh skinned to this one rig.
import * as T from 'three';
import pack from './anim.json';
const bytes = Uint8Array.from(atob(pack.data), (c) => c.charCodeAt(0)),
  i16 = new Int16Array(bytes.buffer),
  NB = pack.bones.length;
export const NAMES = pack.bones.map((b) => b.n),
  ID = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const CAPE = 3; // three extra bones hang from the chest for capes: they lag behind the body
export const restP = [],
  restQ = [];
pack.bones.forEach((b, i) => {
  const q = new T.Quaternion(...b.q),
    p = new T.Vector3(...b.t);
  if (b.p < 0) {
    restQ[i] = q;
    restP[i] = p;
  } else {
    restQ[i] = restQ[b.p].clone().multiply(q);
    restP[i] = p.applyQuaternion(restQ[b.p]).add(restP[b.p]);
  }
});
export const J = Object.fromEntries(NAMES.map((n, i) => [n, restP[i]]));
const capeRest = [0, 1, 2].map((i) => new T.Vector3(0, J.neck_01.y - 0.05 - i * 0.36, J.spine_03.z - 0.13));
capeRest.forEach((p, i) => {
  NAMES.push('cape' + i);
  ID['cape' + i] = NB + i;
  restP.push(p);
  restQ.push(new T.Quaternion());
});
export function makeSkeleton() {
  const bones = NAMES.map((n) => {
    const b = new T.Bone();
    b.name = n;
    return b;
  });
  pack.bones.forEach((b, i) => {
    bones[i].position.set(...b.t);
    bones[i].quaternion.set(...b.q);
    if (b.p >= 0) bones[b.p].add(bones[i]);
  });
  for (let i = 0; i < CAPE; i++) {
    const par = i ? NB + i - 1 : ID.spine_03,
      iq = restQ[par].clone().invert();
    bones[NB + i].position
      .copy(restP[NB + i])
      .sub(restP[par])
      .applyQuaternion(iq);
    bones[NB + i].quaternion.copy(iq);
    bones[NB + i].userData.rest = iq;
    bones[par].add(bones[NB + i]);
  }
  bones[0].updateMatrixWorld(true);
  return new T.Skeleton(bones);
}
const clips = {};
export function clip(name) {
  if (clips[name]) return clips[name];
  const c = pack.clips[name],
    o = c.o / 2,
    times = Float32Array.from({ length: c.n }, (_, i) => (i / (c.n - 1)) * c.d),
    tracks = [];
  for (let b = 1; b < NB; b++) {
    const v = new Float32Array(c.n * 4);
    for (let f = 0; f < c.n; f++) for (let k = 0; k < 4; k++) v[f * 4 + k] = i16[o + (f * NB + b) * 4 + k] / 32767;
    tracks.push(new T.QuaternionKeyframeTrack(`${NAMES[b]}.quaternion`, times, v));
  }
  const p = new Float32Array(c.n * 3),
    po = o + c.n * NB * 4;
  for (let i = 0; i < p.length; i++) p[i] = i16[po + i] / 8000;
  tracks.push(new T.VectorKeyframeTrack('pelvis.position', times, p));
  return (clips[name] = new T.AnimationClip(name, c.d, tracks));
}
export const clipNames = () => Object.keys(pack.clips);
