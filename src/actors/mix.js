// Blends recorded clips into a skeleton. Writes every recorded bone on every call, so layers added afterwards never pile up.
import * as T from 'three';
import pack from './anim.json' with { type: 'json' };
import marks from './clips.json' with { type: 'json' };
import { clamp } from './ease.js';
const bytes = Uint8Array.from(atob(pack.data), (c) => c.charCodeAt(0));
const raw = new Int16Array(bytes.buffer);
const BONES = pack.bones.length;
const a = new T.Quaternion();
const b = new T.Quaternion();
const v = new T.Vector3();

export const clipNames = () => Object.keys(pack.clips);
export const clipLength = (name) => pack.clips[name].d;
/** Key moments of a clip in seconds, by name (clips.json). */
export const marksOf = (name) => marks[name] || {};

/** Bends time: keys [[progress, moment or seconds, curve?]], returns the clip time for a progress of 0 to 1. */
export function retime(name, keys, p) {
  const at = (m) => (typeof m === 'string' ? marks[name][m] : m);
  if (p <= keys[0][0]) return at(keys[0][1]);
  for (let i = 1; i < keys.length; i++) {
    const [p1, m1, curve] = keys[i];
    if (p > p1) continue;
    const [p0, m0] = keys[i - 1];
    const k = (p - p0) / (p1 - p0);
    return at(m0) + (at(m1) - at(m0)) * (curve ? curve(k) : k);
  }
  return at(keys[keys.length - 1][1]);
}

function turnAt(c, f, bone, out) {
  const o = c.o / 2 + (f * BONES + bone) * 4;
  return out.set(raw[o], raw[o + 1], raw[o + 2], raw[o + 3]).normalize();
}
function hipAt(c, f, out) {
  const o = c.o / 2 + c.n * BONES * 4 + f * 3;
  return out.set(raw[o], raw[o + 1], raw[o + 2]).divideScalar(8000);
}

/** list: [{ name, t, w }], weights in any sum. */
export function blendInto(bones, list, hipScale) {
  let sum = 0;
  const hip = bones[1].position;
  for (const { name, t, w } of list) {
    if (w <= 0) continue;
    sum += w;
    const share = w / sum;
    const c = pack.clips[name];
    const at = (clamp(t, 0, c.d) / c.d) * (c.n - 1);
    const f = Math.min(c.n - 2, Math.floor(at));
    const k = at - f;
    for (let i = 1; i < BONES; i++) {
      turnAt(c, f, i, a).slerp(turnAt(c, f + 1, i, b), k);
      if (share === 1) bones[i].quaternion.copy(a);
      else bones[i].quaternion.slerp(a, share);
    }
    const p = hipAt(c, f, v);
    const [x, y, z] = [p.x, p.y, p.z];
    hipAt(c, f + 1, v);
    v.set(x + (v.x - x) * k, y + (v.y - y) * k, z + (v.z - z) * k).multiplyScalar(hipScale);
    if (share === 1) hip.copy(v);
    else hip.lerp(v, share);
  }
}
