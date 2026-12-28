// One character on screen: skeleton, meshes, contours, and recorded clips scrubbed by hand (see each motion.js).
import * as T from 'three';
import { clamp, lerp } from './ease.js';
import { Piece } from './piece.js';
import { HUMAN } from './rig.js';
import { blendInto, clipLength } from './mix.js';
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
    this.rig = def.rig || HUMAN;
    this.sk = this.rig.skeleton();
    for (const b of this.sk.bones) if (!b.parent) this.g.add(b);
    this.mat = paint.body();
    for (const geo of [(geometries[def.id] ||= def.shape())].flat()) {
      const { armour } = geo.userData;
      const skin = this.skin(armour?.whole.skin || geo, this.mat);
      const line = this.skin(armour?.whole.line || geo.userData.contour || geo, paint.line);
      skin.castShadow = true;
      if (armour) this.armour = { ...armour, skin, line, broken: false, piece: new Piece(this, armour.piece, paint) };
    }
    this.bone = Object.fromEntries(this.sk.bones.map((b) => [b.name, b]));
    this.g.scale.setScalar(def.scale);
    this.layers = { pose: true, springs: true, feet: true, look: true, cloth: true }; // the motion bench switches them off
    this.acts = {};
    this.list = []; // the same, in the order they were first asked for
    this.facing = null;
    this.turn = 0;
    this.lean = 0;
    this.sway = [0, 0, 0]; // cape angles and their speeds
    this.swayV = [0, 0, 0];
    this.side = 0;
    this.loop = Math.random() * 3; // two of a kind never breathe together
    this.decor = def.decor?.(this, paint.line);
  }
  skin(geo, mat) {
    const mesh = new T.SkinnedMesh(geo, mat);
    mesh.bind(this.sk);
    mesh.frustumCulled = false;
    this.g.add(mesh);
    return mesh;
  }

  /** Is his armour broken? seen: he was on screen before, so the piece is seen to fall. */
  wear(broken, seen, dt) {
    const o = this.armour;
    if (!o) return;
    o.piece.step(dt);
    if (o.broken === broken) return;
    o.broken = broken;
    const now = broken ? o.torn : o.whole;
    o.skin.geometry = now.skin;
    o.line.geometry = now.line;
    if (broken && seen) o.piece.start();
    else o.piece.off = o.piece.g.visible = false;
  }
  /** Ask for a clip at a time with a weight; call between begin and end. rate: how fast the weight arrives. */
  want(name, time, weight = 1, rate = 9) {
    let a = this.acts[name];
    if (!a) this.list.push((a = this.acts[name] = { name, w: 0, t: 0, to: 0, r: 9 }));
    a.to = weight;
    a.t = time;
    a.r = rate;
  }
  /** Only this clip: everything else fades out. */
  only(name, time, rate) {
    this.begin();
    this.want(name, time, 1, rate);
  }
  lengthOf(name) {
    return clipLength(name);
  }
  loopT(name, speed = 1) {
    return (this.loop * speed) % clipLength(name);
  }
  /** Position in a walking clip for a distance walked, so feet do not slide. */
  strideT(name, walked, stride) {
    return ((((walked / stride) % 1) + 1) % 1) * clipLength(name);
  }
  begin() {
    for (const a of this.list) a.to = 0;
  }
  /** Weights move toward what was asked for. */
  weigh(dt) {
    for (const a of this.list) {
      a.w += (a.to - a.w) * (this.posed ? 1 - Math.exp(-dt * a.r) : 1);
      if (a.w < 0.004 && !a.to) a.w = 0;
    }
    this.posed = true;
  }
  end(dt) {
    this.weigh(dt);
    blendInto(this.sk.bones, this.list, this.rig.hipScale);
  }
  place(x, y, ang, dt) {
    const ry = Math.PI / 2 - ang;
    const d = this.facing === null ? 0 : Math.atan2(Math.sin(ry - this.facing), Math.cos(ry - this.facing));
    this.facing = ry;
    this.g.position.set(x, 0, y);
    this.g.rotation.y = ry;
    this.turn = lerp(this.turn, dt > 0 ? clamp(d / dt, -9, 9) : 0, dt * 10);
  }

  /** Capes lag the body: a spring chain that hangs by gravity and swings with speed and turns. chest: its turn in the space of the body. */
  cape(dt, speed, chest) {
    if (!this.layers.cloth) return;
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
    const pitch = Math.asin(clamp(2 * (chest.w * chest.x - chest.y * chest.z), -1, 1));
    q1.setFromEuler(euler.set(s[0] + Math.max(0, pitch + 0.25) * 0.55, 0, this.side));
    b[0].quaternion.copy(q3.copy(chest).invert().multiply(q1));
    for (const i of [1, 2]) {
      b[i].quaternion.setFromAxisAngle(X, clamp(s[i] - s[i - 1], -0.5, 0.7) + 0.02);
      b[i].quaternion.multiply(q2.setFromEuler(euler.set(0, 0, this.side * 0.6)));
    }
  }
}
