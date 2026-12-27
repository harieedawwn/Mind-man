// Poses a character from game state. Attack clips are scrubbed by hand-placed keys: slow gather, held breath, snap, heavy recovery.
import * as T from 'three';
import { CAST, SCALE } from './cast.js';
import { makeSkeleton, clip } from './rig.js';
const geos = {}, ease = (t) => 1 - (1 - t) ** 2.2, easeIn = (t) => t ** 2.4, lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), eul = new T.Euler(), X = new T.Vector3(1, 0, 0);
export class Actor {
  constructor(type, look) {
    this.type = type; this.g = new T.Group(); this.sk = makeSkeleton(); this.g.add(this.sk.bones[0]); const geo = (geos[type] ||= CAST[type]());
    this.mat = look.actorMaterial(); this.mesh = new T.SkinnedMesh(geo, this.mat); this.mesh.bind(this.sk); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.g.add(this.mesh);
    if (look.hull) { this.hull = new T.SkinnedMesh(geo, look.hull); this.hull.bind(this.sk); this.hull.frustumCulled = false; this.g.add(this.hull); }
    this.mx = new T.AnimationMixer(this.g); this.acts = {}; this.t = 0; this.a = null; this.sw = [0, 0, 0]; this.sv = [0, 0, 0]; this.bone = Object.fromEntries(this.sk.bones.map((b) => [b.name, b])); this.g.scale.setScalar(SCALE[type]); this.loop = Math.random() * 3; this.pv = 0;
  }
  want(name, time, w = 1, rate = 9) { let a = this.acts[name]; if (!a) { const c = clip(name); a = this.acts[name] = { act: this.mx.clipAction(c), d: c.duration, w: 0, t: 0, to: 0, r: 9 }; a.act.play(); } a.to = w; a.t = clamp(time, 0, a.d - 1e-3); a.r = rate; }
  loopT(name, sp = 1) { const d = clip(name).duration; return (this.loop * sp) % d; }
  begin() { for (const k in this.acts) { this.acts[k].to = 0; } }
  end(dt) {
    let sum = 0; for (const k in this.acts) { const a = this.acts[k]; a.w += (a.to - a.w) * (this.fresh ? 1 - Math.exp(-dt * Math.max(a.r, this.rate || 0)) : 1); if (a.w < 0.004 && !a.to) a.w = 0; sum += a.w; } this.fresh = true;
    for (const k in this.acts) { const a = this.acts[k]; a.act.enabled = a.w > 0; if (a.w > 0) { a.act.setEffectiveWeight(a.w / sum); a.act.time = a.t; } } this.mx.update(0);
  }
  /** Capes and hoods lag the body: a spring chain that hangs by gravity and swings with speed and turns. */
  cape(dt, speed, turn) {
    const b = [this.bone.cape0, this.bone.cape1, this.bone.cape2], n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, wind = Math.sin(this.loop * 2.1) * 0.05 + Math.sin(this.loop * 5.3) * 0.03 * speed;
    for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) { const to = (i ? this.sw[i - 1] * 0.9 : clamp(speed * 0.17, 0, 0.95)) + wind * (i + 1) * 0.5; this.sv[i] += ((to - this.sw[i]) * (70 - i * 18) - this.sv[i] * (9 - i * 1.5)) * h; this.sw[i] = clamp(this.sw[i] + this.sv[i] * h, -0.15, 1.5); }
    this.side = (this.side || 0) + (clamp(-turn * 0.12, -0.5, 0.5) - (this.side || 0)) * (1 - Math.exp(-dt * 6));
    this.g.updateMatrixWorld(true); this.bone.spine_03.getWorldQuaternion(q1); this.g.getWorldQuaternion(q2); const pitch = eul.setFromQuaternion(q3.copy(q2).invert().multiply(q1), 'YXZ').x;
    q3.copy(q2).multiply(q1.setFromEuler(eul.set(this.sw[0] + Math.max(0, pitch + 0.25) * 0.55, 0, this.side))); this.bone.spine_03.getWorldQuaternion(q1); b[0].quaternion.copy(q1.invert().multiply(q3));
    for (const i of [1, 2]) b[i].quaternion.setFromAxisAngle(X, clamp(this.sw[i] - this.sw[i - 1], -0.5, 0.7) + 0.02).multiply(q2.setFromEuler(eul.set(0, 0, this.side * 0.6)));
  }
  place(x, y, ang, dt) { const ry = Math.PI / 2 - ang; let d = this.a === null ? 0 : Math.atan2(Math.sin(ry - this.a), Math.cos(ry - this.a)); this.a = ry; this.g.position.set(x, 0, y); this.g.rotation.y = ry; this.turn = lerp(this.turn || 0, dt > 0 ? clamp(d / dt, -9, 9) : 0, dt * 10); }
}
export function poseThief(a, p, dt, dead) {
  a.loop += dt; a.begin(); a.rate = 0; const run = clamp(p.v / 3.2, 0, 1), cyc = p.walk / 3.35; a.want('idle-a', a.loopT('idle-a'), 1 - run, 10); a.want('run-anime', (cyc % 1) * 0.708, run, 12);
  if (p.act === 'hurt') a.want('hit-knockback', lerp(0, 0.2, p.actT / 0.4), 2.2, 26); if (p.act === 'cast') a.want('overhandthrow', lerp(0.36, 0.62, ease(p.actT / 0.4)), 1.6 * (1 - easeIn(p.actT / 0.5)), 20); if (p.act === 'plant') a.want('pick-up', lerp(0.55, 0.95, p.actT / 0.4), 1.6 * (1 - easeIn(p.actT / 0.5)), 16);
  if (dead) { a.begin(); a.want('death-a', 0.4 + dead * 1.5, 1, 14); }
  a.place(p.x, p.y, p.ang, dt); a.end(dt); a.bone.spine_01.rotateZ(clamp(a.turn * 0.03, -0.2, 0.2)); a.cape(dt, p.v, a.turn);
}
const STRIDE = { slicer: 1.75, charger: 1.55, stalker: 2.6 };
export function poseGuard(a, q, dt) {
  a.loop += dt; a.begin(); a.rate = 0; const { type, st, p } = q, mv = clamp(Math.abs(q.v) / 0.9, 0, 1), idle = { slicer: 'idle-sword', charger: 'idle-subtle', magnet: 'levitate-idle', stalker: 'crouch-idle' }[type]; let y = 0, x = q.x, z = q.y, lean = 0;
  if (st === 'sleep') a.want('kneel', 2.0, 1, 5); else if (st === 'broken') { const e = clamp((p - 0.82) / 0.18, 0, 1); a.want('hit-knockback', 0.17, p < 0.05 ? 1 : 0, 24); a.want('tired-kneeling', a.loopT('tired-kneeling', 0.5), p >= 0.05 ? 1 - e : 0, 7); a.want(idle, a.loopT(idle), e, 7); } else {
    a.want(idle, a.loopT(idle), 1 - mv, 6); if (type !== 'magnet') { const w = { slicer: 'walk-formal', charger: 'walk-large', stalker: 'walk-cautious' }[type]; a.want(w, (((q.walk / STRIDE[type]) % 1) + 1) % 1 * clip(w).duration, mv, 6); }
    const only = (c, t, r) => { a.begin(); a.want(c, t, 1, r); };
    if (type === 'slicer') { const c = 'two-handed-overhead-slam'; if (st === 'lock') only(c, lerp(0.02, 0.47, ease(p)), 6); if (st === 'commit') only(c, 0.47 + 0.05 * p, 12); if (st === 'fire') only(c, p < 0.24 ? lerp(0.52, 0.86, easeIn(p / 0.24)) : lerp(0.86, 1.02, ease((p - 0.24) / 0.76)), 60); if (st === 'rest' && p < 0.92) only(c, p < 0.4 ? 1.02 + p * 0.1 : lerp(1.06, 1.78, (p - 0.4) / 0.52), 20); }
    if (type === 'charger') { if (st === 'lock') { a.begin(); a.want('angry', (a.loopT('angry', 0.8)), 1 - p, 6); a.want('power-up', a.loopT('power-up', 0.4), p, 6); lean = p * 0.25; } if (st === 'commit') { only('power-up', 0.3, 10); lean = 0.25 + ease(p) * 0.25; } if (st === 'fire') { only('run-anime', ((q.walk / 3.9) % 1) * 0.708, 14); lean = 0.55; } if (st === 'crash') { if (p < 0.16) only('hit-knockback', lerp(0.02, 0.3, p / 0.16), 40); else if (p < 0.72) only('tired-kneeling', a.loopT('tired-kneeling', 0.5), 7); } }
    if (type === 'magnet') { y = 0.1 + Math.sin(a.loop * 1.7) * 0.07; if (st === 'lock') { y -= ease(p) * 0.12; lean = -0.12 * p; } if (st === 'commit' || st === 'fire') { const w = st === 'fire' ? Math.min(1, (1 - p) * 5) : p; a.want('two-hand-blast', 0.2, w * 1.6, 9); y += w * 0.28; } }
    if (type === 'stalker') { if (st === 'lock') { a.want('crouch-idle', a.loopT('crouch-idle'), 1, 8); y = -easeIn(p) * 3.4; } if (st === 'commit') y = -4; if (st === 'fire') { only('jump-attack', lerp(1.02, 1.3, ease(p)), 80); y = p < 0.35 ? lerp(-1.6, 0, ease(p / 0.35)) : 0; } if (st === 'rest' && p < 0.95) only('jump-attack', p < 0.4 ? 1.3 : lerp(1.3, 2.4, (p - 0.4) / 0.55), 20); }
  }
  a.place(x, z, q.ang, dt); a.g.position.y = y; a.lean = lerp(a.lean || 0, lean, dt * 9); a.end(dt); if (a.lean) { a.bone.spine_01.rotateX(a.lean * 0.6); a.bone.spine_02.rotateX(a.lean * 0.5); a.bone.neck_01.rotateX(-a.lean * 0.5); }
  a.g.visible = y > -3.3; if (type === 'stalker') a.cape(dt, st === 'fire' ? 5 : Math.abs(q.v), a.turn);
}
