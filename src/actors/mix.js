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

const plain = new Map(); // clip -> its turns as plain numbers, each frame on the near side of the one before
function numbers(name) {
  let list = plain.get(name);
  if (list) return list;
  const c = pack.clips[name];
  list = new Float32Array(c.n * BONES * 4);
  for (let i = 0; i < BONES; i++) {
    for (let f = 0; f < c.n; f++) {
      const o = (f * BONES + i) * 4;
      turnAt(c, f, i, a).toArray(list, o);
      if (!f) continue;
      const w = o - BONES * 4;
      if (list[o] * list[w] + list[o + 1] * list[w + 1] + list[o + 2] * list[w + 2] + list[o + 3] * list[w + 3] < 0)
        for (let k = 0; k < 4; k++) list[o + k] *= -1;
    }
  }
  plain.set(name, list);
  return list;
}
/** Reads the clips of a character once, on the loading screen. */
export const warmClips = (names) => names.forEach(numbers);

/** The same blend into plain arrays (figure.js): out = 4 numbers per bone, hip = 3. Straight lines between turns, which are close together. */
export function mixInto(out, hip, list, hipScale) {
  out.fill(0);
  hip.fill(0);
  let sum = 0;
  for (const { name, t, w } of list) {
    if (w <= 0) continue;
    const c = pack.clips[name];
    const q = numbers(name);
    const at = (clamp(t, 0, c.d) / c.d) * (c.n - 1);
    const f = Math.min(c.n - 2, Math.floor(at));
    const k2 = (at - f) * w;
    const k1 = w - k2;
    for (let i = 0; i < BONES; i++) {
      const o = i * 4;
      const p = (f * BONES + i) * 4;
      const n = p + BONES * 4;
      const x = q[p] * k1 + q[n] * k2;
      const y = q[p + 1] * k1 + q[n + 1] * k2;
      const z = q[p + 2] * k1 + q[n + 2] * k2;
      const r = q[p + 3] * k1 + q[n + 3] * k2;
      const s = sum && out[o] * x + out[o + 1] * y + out[o + 2] * z + out[o + 3] * r < 0 ? -1 : 1;
      out[o] += x * s;
      out[o + 1] += y * s;
      out[o + 2] += z * s;
      out[o + 3] += r * s;
    }
    const h = c.o / 2 + c.n * BONES * 4 + f * 3;
    for (let k = 0; k < 3; k++) hip[k] += ((raw[h + k] * k1 + raw[h + 3 + k] * k2) / 8000) * hipScale;
    sum += w;
  }
  for (let i = 0; i < BONES * 4; i += 4) {
    const l = 1 / (Math.sqrt(out[i] ** 2 + out[i + 1] ** 2 + out[i + 2] ** 2 + out[i + 3] ** 2) || 1);
    for (let k = 0; k < 4; k++) out[i + k] *= l;
  }
  for (let k = 0; k < 3; k++) hip[k] /= sum || 1;
}
