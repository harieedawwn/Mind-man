// Feet that stand still while they carry weight: each lands at a point on the floor and stays there until it lifts.
// Works in floor coordinates (x, z). The gait runs on distance walked; standing and turning on the spot take small timed steps.
import { angleTo, clamp, lerp } from './ease.js';
const FEET = [
  { k: 1, at: 0 },
  { k: -1, at: 0.5 },
];

export class Feet {
  /** o: { side, ahead: where the ball of the foot rests, splay, contact: metres a foot can stay down, limit: furthest ball from rest } */
  constructor(o) {
    this.o = o;
    this.cycle = 0; // 0 to 1: the left foot lands at 0, the right one at 0.5
    this.list = FEET.map((f) => ({ ...f, x: 0, z: 0, yaw: 0, down: true, s: 0, fx: 0, fz: 0, fyaw: 0, up: 0, roll: 0, kick: 0, held: 0 }));
    this.ready = false;
  }
  home(f, b) {
    const { side, ahead, stagger = 0, splay } = this.o;
    const x = side * f.k;
    const z = ahead + stagger * f.k + (b.shift || 0);
    const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
    return { x: b.x + x * c + z * s, z: b.z - x * s + z * c, yaw: b.yaw + splay * f.k };
  }
  /** Stand at rest here: a new life, a jump. */
  reset(b) {
    for (const f of this.list) Object.assign(f, this.home(f, b), { down: true, s: 0, up: 0, roll: 0, kick: 0, held: 0 });
    this.ready = true;
  }
  /** From here it swings with the body, or a quick start would leave it behind. */
  lift(f, b, s = 0) {
    Object.assign(f, { down: false, s, s0: s, fx: f.x - b.x, fz: f.z - b.z, fyaw: f.yaw, held: 0, timed: s === 0 });
  }
  /** b: body { x, z, yaw, vx, vz, v, stride (two steps), beat: cycle wanted by the rules' step events or null }. */
  update(b, dt) {
    if (!this.ready) this.reset(b);
    const { contact, limit } = this.o;
    const going = b.v > 0.3;
    const duty = clamp(contact / b.stride, 0.1, 0.62);
    if (going) {
      this.cycle += (b.v * dt) / b.stride;
      if (b.beat !== null) this.cycle += (angleTo(this.cycle * 4 * Math.PI, b.beat * 4 * Math.PI) / (4 * Math.PI)) * Math.min(1, dt * 4);
      this.cycle -= Math.floor(this.cycle);
    }
    for (const f of this.list) {
      const phase = (this.cycle + f.at) % 1;
      const h = this.home(f, b);
      const other = this.list[f.k > 0 ? 1 : 0];
      const off = Math.hypot(f.x - h.x, f.z - h.z);
      if (f.down) {
        f.held += dt;
        const askew = off > 0.055 || Math.abs(angleTo(f.yaw, h.yaw)) > 0.45;
        const tooFar = off > limit;
        if (going ? phase >= duty || tooFar : askew && other.down && (other.held > 0.05 || tooFar))
          this.lift(f, b, going && phase >= duty ? Math.max(1e-3, (phase - duty) / (1 - duty)) : 0);
        f.roll = going ? clamp((phase / duty - 0.55) / 0.45, 0, 1) * 0.55 : f.roll * Math.exp(-dt * 18);
        f.kick = 0;
      }
      if (f.down) continue;
      f.s += dt * (going ? (f.timed ? 9 : 0.6) : 7.5);
      if (going) f.s = phase < duty && !f.timed ? 1 : f.timed ? f.s : Math.max(f.s, (phase - duty) / (1 - duty));
      const lead = going ? contact * (f.timed ? 0.3 : 0.46) : 0;
      const speed = b.v || 1;
      const to = { x: h.x + (b.vx / speed) * lead, z: h.z + (b.vz / speed) * lead };
      const s = clamp((f.s - f.s0) / (1 - f.s0 || 1), 0, 1);
      const e = s * s * (3 - 2 * s);
      f.x = b.x + lerp(f.fx, to.x - b.x, e);
      f.z = b.z + lerp(f.fz, to.z - b.z, e);
      f.yaw = f.fyaw + angleTo(f.fyaw, h.yaw) * e;
      const quick = clamp(b.v / 3.5, 0, 1);
      f.up = Math.sin(Math.PI * s ** 0.8) * lerp(0.045, 0.13, quick);
      f.kick = Math.sin(Math.PI * Math.min(1, s * 1.5)) * quick;
      f.roll = lerp(0.55, -0.22, s * 1.2) * Math.max(0.35, quick) * (s < 1 ? 1 : 0);
      if (f.s < 1) continue;
      Object.assign(f, { down: true, up: 0, kick: 0, roll: 0, held: 0 });
    }
  }
}
