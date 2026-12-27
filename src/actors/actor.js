// One character on screen: skeleton, mesh, contour, and a mixer whose clips are scrubbed by hand (see each motion.js).
import * as T from 'three';
import { clamp, lerp } from './ease.js';
import { makeSkeleton, clip } from './rig.js';
const geometries = {};
const q1 = new T.Quaternion();
const q2 = new T.Quaternion();
const q3 = new T.Quaternion();
const euler = new T.Euler();
const X = new T.Vector3(1, 0, 0);

export class Actor {
  /** def: entry of the actors registry. paint: { body() material, line material } from the view. */
  constructor(def, paint) {
    this.def = def;
    this.g = new T.Group();
    this.sk = makeSkeleton();
    this.g.add(this.sk.bones[0]);
    const geo = (geometries[def.id] ||= def.shape());
    this.mat = paint.body();
    this.mesh = this.skin(geo, this.mat);
    this.mesh.castShadow = true;
    this.skin(geo, paint.line);
    this.bone = Object.fromEntries(this.sk.bones.map((b) => [b.name, b]));
    this.g.scale.setScalar(def.scale);
    this.mixer = new T.AnimationMixer(this.g);
    this.acts = {};
    this.facing = null;
    this.turn = 0;
    this.lean = 0;
    this.sway = [0, 0, 0]; // cape angles and their speeds
    this.swayV = [0, 0, 0];
    this.side = 0;
    this.loop = Math.random() * 3; // two of a kind never breathe together
    this.decor = def.decor?.(this);
  }
  skin(geo, mat) {
    const mesh = new T.SkinnedMesh(geo, mat);
    mesh.bind(this.sk);
    mesh.frustumCulled = false;
    this.g.add(mesh);
    return mesh;
  }

  /** Ask for a clip at a time with a weight; call between begin and end. rate: how fast the weight arrives. */
  want(name, time, weight = 1, rate = 9) {
    let a = this.acts[name];
    if (!a) {
      const c = clip(name);
      a = this.acts[name] = { act: this.mixer.clipAction(c), d: c.duration, w: 0, t: 0, to: 0, r: 9 };
      a.act.play();
    }
    a.to = weight;
    a.t = clamp(time, 0, a.d - 1e-3);
    a.r = rate;
  }
  /** Only this clip: everything else fades out. */
  only(name, time, rate) {
    this.begin();
    this.want(name, time, 1, rate);
  }
  loopT(name, speed = 1) {
    return (this.loop * speed) % clip(name).duration;
  }
  /** Position in a walking clip for a distance walked, so feet do not slide. */
  strideT(name, walked, stride) {
    return ((((walked / stride) % 1) + 1) % 1) * clip(name).duration;
  }
  begin() {
    for (const k in this.acts) this.acts[k].to = 0;
  }
  end(dt) {
    let sum = 0;
    for (const k in this.acts) {
      const a = this.acts[k];
      a.w += (a.to - a.w) * (this.posed ? 1 - Math.exp(-dt * a.r) : 1);
      if (a.w < 0.004 && !a.to) a.w = 0;
      sum += a.w;
    }
    this.posed = true;
    for (const k in this.acts) {
      const a = this.acts[k];
      a.act.enabled = a.w > 0;
      if (a.w <= 0) continue;
      a.act.setEffectiveWeight(a.w / sum);
      a.act.time = a.t;
    }
    this.mixer.update(0);
  }
  place(x, y, ang, dt) {
    const ry = Math.PI / 2 - ang;
    const d = this.facing === null ? 0 : Math.atan2(Math.sin(ry - this.facing), Math.cos(ry - this.facing));
    this.facing = ry;
    this.g.position.set(x, 0, y);
    this.g.rotation.y = ry;
    this.turn = lerp(this.turn, dt > 0 ? clamp(d / dt, -9, 9) : 0, dt * 10);
  }

  /** Capes lag the body: a spring chain that hangs by gravity and swings with speed and turns. */
  cape(dt, speed) {
    const b = [this.bone.cape0, this.bone.cape1, this.bone.cape2];
    const n = Math.max(1, Math.ceil(dt * 120));
    const h = dt / n;
    const s = this.sway;
    const v = this.swayV;
    const wind = Math.sin(this.loop * 2.1) * 0.05 + Math.sin(this.loop * 5.3) * 0.03 * speed;
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < 3; i++) {
        const to = (i ? s[i - 1] * 0.9 : clamp(speed * 0.17, 0, 0.95)) + wind * (i + 1) * 0.5;
        v[i] += ((to - s[i]) * (70 - i * 18) - v[i] * (9 - i * 1.5)) * h;
        s[i] = clamp(s[i] + v[i] * h, -0.15, 1.5);
      }
    }
    this.side += (clamp(-this.turn * 0.12, -0.5, 0.5) - this.side) * (1 - Math.exp(-dt * 6));
    this.g.updateMatrixWorld(true);
    this.bone.spine_03.getWorldQuaternion(q1);
    this.g.getWorldQuaternion(q2);
    const pitch = euler.setFromQuaternion(q3.copy(q2).invert().multiply(q1), 'YXZ').x;
    q3.copy(q2).multiply(q1.setFromEuler(euler.set(s[0] + Math.max(0, pitch + 0.25) * 0.55, 0, this.side)));
    this.bone.spine_03.getWorldQuaternion(q1);
    b[0].quaternion.copy(q1.invert().multiply(q3));
    for (const i of [1, 2]) {
      b[i].quaternion.setFromAxisAngle(X, clamp(s[i] - s[i - 1], -0.5, 0.7) + 0.02);
      b[i].quaternion.multiply(q2.setFromEuler(euler.set(0, 0, this.side * 0.6)));
    }
  }
}
