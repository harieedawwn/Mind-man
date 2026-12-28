// The camera: high three-quarter view, leads the run a little, leans toward whatever hunts the hero, never snaps in play.
import * as T from 'three';
import { CEL } from './palette.js';
import { clamp } from './curves.js';
/** How hard an event shakes the picture. Keys: event, or event.type for one guard only. */
const KICK = {
  hurt: 0.75,
  seal: 0.7,
  chip: 0.35,
  break: 0.55,
  crash: 0.55,
  column: 0.25,
  felled: 0.4,
  'strike.headsman': 0.32,
  'strike.shade': 0.5,
  door: 0.12,
  shut: 0.45,
  warden: 0.3,
  spill: 0.2,
  return: 0.4,
  barred: 0.3,
  'strike.warden': 0.35,
  prize: 0.3,
};
const FAR = 20; // a jump longer than this is cut, not followed

export function makeCamera() {
  const cam = new T.PerspectiveCamera(CEL.fov, 1, 1, 200);
  const target = new T.Vector3();
  const vel = new T.Vector3();
  const back = new T.Vector3(0, Math.cos(CEL.tilt), Math.sin(CEL.tilt));
  let half = 7; // metres from the middle to the top of the picture
  let zoom = 1;
  let shake = 0;
  let w = 1;
  let h = 1;

  /** Where to look: ahead of the run, and toward the middle of the danger. */
  function aim(S) {
    const { p, scene, duel } = S;
    if (scene) return [(scene.x + p.x) / 2, (scene.y + p.y) / 2];
    const lead = Math.min(1, p.v / 4) * 1.3;
    let x = p.x + Math.cos(p.ang) * lead;
    let y = p.y + Math.sin(p.ang) * lead;
    if (duel) return [x + clamp((duel.x - p.x) * 0.34, -3.4, 3.4), y + clamp((duel.y - p.y) * 0.34, -2.6, 2.6)]; // the others only watch
    const near = S.guards.filter((q) => q.room === S.room && q.st !== 'sleep' && Math.hypot(q.x - p.x, q.y - p.y) < 15);
    if (near.length) {
      const mean = (k) => near.reduce((a, q) => a + q[k] - p[k], 0) / near.length;
      x += clamp(mean('x') * 0.24, -2.6, 2.6);
      y += clamp(mean('y') * 0.24, -2, 2);
    }
    return [x, y];
  }
  /** Just wide enough for the two of them, and never as wide as play when they stand close: his moment comes nearer. */
  function both({ scene, p }) {
    const wide = Math.abs(scene.x - p.x) / 2 / cam.aspect + 3 / cam.aspect + 1;
    const high = Math.abs(scene.y - p.y) / 2 + 2.4;
    return clamp(Math.max(wide, high) / half, 0.85, 1.15);
  }
  return {
    cam,
    target,
    get half() {
      return half;
    },
    resize(width, height) {
      w = width;
      h = height;
      cam.aspect = w / h;
      half = Math.max(5.9, 4.7 / cam.aspect);
    },
    /** share: how much of it he wants to see, 0 to 1. */
    kick(e, share = 1) {
      const a = KICK[`${e.k}.${e.type}`] || KICK[e.k];
      if (a) shake = Math.min(1, shake + a * share);
    },
    /** cut: jump there. close: zoom for the end of a life or for looking at one character. */
    update(S, dt, clock, { cut, dead, close }) {
      const [x, y] = close ? [S.p.x, S.p.y] : aim(S);
      if (cut || Math.hypot(x - target.x, y - target.z) > FAR) {
        target.set(x, 0, y);
        vel.set(0, 0, 0);
      } else {
        vel.x += ((x - target.x) * 11 - vel.x * 6.6) * dt;
        vel.z += ((y - target.z) * 11 - vel.z * 6.6) * dt;
        target.x += vel.x * dt;
        target.z += vel.z * dt;
      }
      const want = close || (S.scene && both(S)) || (S.focusOn ? 0.93 : 1) * (dead ? 0.8 : 1);
      zoom += (want - zoom) * (1 - Math.exp(-dt * (dead ? 2 : 5)));
      shake = Math.max(0, shake - dt * 1.7);
      const s = shake * shake * 0.45;
      const D = (half * zoom) / Math.tan((CEL.fov * Math.PI) / 360);
      const lift = close ? 0.9 : 0; // look at the chest, not the feet
      cam.position.set(target.x + Math.sin(clock * 47 + dt) * s, lift + back.y * D, target.z + Math.cos(clock * 53) * s + back.z * D);
      cam.near = D * 0.6;
      cam.far = D * 1.7;
      cam.lookAt(cam.position.x, lift, cam.position.z - back.z * D);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    },
    /** Screen point to floor point. */
    toWorld(sx, sy) {
      const ray = new T.Raycaster();
      const v = new T.Vector3();
      ray.setFromCamera({ x: (sx / w) * 2 - 1, y: 1 - (sy / h) * 2 }, cam);
      ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), v);
      return { x: v.x, y: v.z };
    },
    /** Floor point (and height) to screen point. */
    project(x, y, up = 0) {
      const v = new T.Vector3(x, up, y).project(cam);
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
    },
  };
}
