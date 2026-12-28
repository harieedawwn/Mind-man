// Everyone on screen: makes an Actor for each body in the snapshot, poses it, lights it by the torches near it.
import * as T from 'three';
import { Actor } from '../actors/actor.js';
import { ACTORS, actorFor } from '../actors/index.js';
import { clipLength } from '../actors/mix.js';
import { Player } from '../actors/player.js';
import { CEL } from './palette.js';
import { clamp } from './curves.js';
import { bodyPaint } from './paint.js';
const ATTACKS = ['lock', 'commit', 'fire'];
const MOST_SHAPES = 2; // running shapes drawn at once: they are built while loading
const STARE = 0.9; // seconds his eyes stay wide after someone goes for him

const FACE = { calm: 0.42, curious: 0.75, hunting: 1, furious: 1, shaken: 0.55 };
/** The light in a guard's face says his mood: low while he is calm, full when he hunts, beating when he rages, out when he is down. */
export function faceOf({ stance, mood, st }, clock) {
  if (stance === 'felled') return 0.06;
  if (st === 'broken' || st === 'crash') return 0.35;
  if (mood === 'furious') return (clock * 2.6) % 1 < 0.6 ? 1.15 : 0.3;
  return FACE[mood] ?? 1;
}

/** The job is done: he stands in the way out with the great chest. */
const atExit = ({ exit }, { p, exit: open }) =>
  !!(open && exit?.w) && p.x > exit.x && p.x < exit.x + exit.w && p.y > exit.y && p.y < exit.y + exit.h;

/** What the hero's body should know and the rules do not say: what he just took, who is after him, the way out. */
function makeNotice(level) {
  let left = null; // value of the chests still standing
  let busy = false;
  let since = 9;
  let exit = null;
  return (S, dt) => {
    const now = S.loot.reduce((sum, c) => sum + (c.v || 0), 0);
    if (exit !== level.exit) [exit, left] = [level.exit, null]; // another building, other chests
    const took = left !== null && now < left;
    left = now;
    const attacked = S.guards.some((q) => q.room === S.room && ATTACKS.includes(q.st));
    since = attacked && !busy ? 0 : since + dt;
    busy = attacked;
    const { p } = S;
    const alarm = S.aim?.length ? 'aim' : since < STARE ? 'seen' : attacked ? 'busy' : null;
    return { ...p, took, alarm, relief: atExit(level, S) };
  };
}

/** setpieces.js hangs the great chest on `bone.spine_03`: for the thief that is the top of his bag. */
const carrier = (a) => ({ bone: { spine_03: a.decor } });

export function makePeople(scene, level, lightAt) {
  const cast = new Map();
  const L = [0, 0, 0, 0];
  const notice = makeNotice(level);
  let guest = null; // the dev page's character viewer
  let player = null;
  let bones = null; // drawn skeleton and collision circle, dev page only
  let circle = null;
  function actor(key, id, family) {
    const def = actorFor(id, family);
    let a = cast.get(key);
    if (a && a.def !== def) {
      scene.remove(a.g);
      if (a.armour) scene.remove(a.armour.piece.g);
      a = null;
    }
    if (!a) {
      a = new Actor(def, bodyPaint);
      scene.add(a.g);
      if (a.armour) scene.add(a.armour.piece.g);
      cast.set(key, a);
    }
    return a;
  }
  /** Who is not drawn leaves the scene: three.js would still work out all his bones. */
  function show(a, on) {
    a.g.visible = on;
    if (on !== !!a.g.parent) on ? scene.add(a.g) : scene.remove(a.g);
  }
  function light(a, x, y) {
    lightAt(clamp(x, 0, level.w - 0.1), clamp(y, 0, level.h - 0.1), L);
    a.mat.uniforms.uProbe.value.set(Math.min(1.5, L[0]), L[1] * 1.4, L[2] * 1.4, L[3]);
  }
  function hero(p, dt, dead, clock) {
    const a = actor('hero', 'hero');
    a.def.pose(a, p, dt, dead);
    light(a, p.x, p.y);
    a.mat.uniforms.uFlash.value = p.act === 'hurt' && p.actT < 0.07 ? 0.85 : 0;
    const blinking = p.inv > 0.25 && p.inv < 1.2 && p.act !== 'hurt' && !dead;
    show(a, api.calm || !(blinking && Math.floor(clock * 7) % 2));
    return a;
  }
  /** His running shape: himself, paler. */
  function decoy(d, i, dt) {
    const a = actor(`decoy${i}`, 'hero');
    show(a, true);
    a.def.pose(a, { ...d, inv: 0, act: null, actT: 9, alarm: null }, d.still ? 0 : dt, 0);
    light(a, d.x, d.y);
    a.mat.uniforms.uFlash.value = 0.42;
  }
  function guard(q, dt, clock, puff) {
    if (q.still) dt = 0;
    const a = actor(q.id, q.type, q.family);
    show(a, true);
    a.def.pose(a, q, dt);
    light(a, q.x, q.y);
    if (a.armour?.piece.g.visible) light(a.armour.piece, a.armour.piece.at.x, a.armour.piece.at.z);
    a.mat.uniforms.uFace.value = faceOf(q, clock + q.id * 0.13);
    a.mat.uniforms.uFlash.value = q.hurt < 0.06 ? 0.9 : q.still ? 0.45 : 0;
    if (q.hurt < 0.12) a.g.position.x += Math.sin(clock * 90) * 0.05;
    if (dt) a.def.aura?.(q, clock, puff);
  }
  /** The motion bench. guest: { id, take or clip or state, ang, speed, at: seconds or null to run, layers, skeleton, radius } */
  function bench(p, dt, clock) {
    for (const a of cast.values()) show(a, false);
    const a = actor('guest', guest.id);
    show(a, true);
    Object.assign(a.layers, guest.layers);
    const played = a.def.takes && (guest.take || guest.clip);
    if (played) {
      const what = { take: guest.clip ? null : guest.take, clip: guest.clip, ang: guest.ang, bag: guest.bag, eyes: guest.eyes };
      const key = JSON.stringify([guest.id, what]);
      if (player?.key !== key || player.a !== a) player = Object.assign(new Player(a, what), { key, t: 0 });
      player.t = guest.at === null ? (player.t + dt * guest.speed) % player.length : guest.at * player.length;
      player.seek(player.t);
      a.g.position.set(p.x, 0, p.y); // he runs on the spot, his feet slide back under him
    } else if (guest.clip) {
      const long = clipLength(guest.clip);
      a.only(guest.clip, guest.at === null ? (clock * guest.speed) % long : guest.at * long, 12);
      a.place(p.x, p.y, guest.ang, dt);
      a.end(dt);
    } else a.def.pose(a, { ...guest.state, x: p.x, y: p.y, tx: p.x, ty: p.y, ang: guest.ang, v: 0, walk: 0 }, dt);
    light(a, p.x, p.y);
    inside(a, guest);
  }
  /** Skeleton and collision circle of the character on the bench. */
  function inside(a, { skeleton, radius }) {
    if (bones?.root !== a.g) {
      if (bones) scene.remove(bones);
      scene.add((bones = new T.SkeletonHelper(a.g)));
      bones.material.depthTest = false;
    }
    if (!circle) {
      const ring = new T.EllipseCurve(0, 0, 1, 1).getPoints(40).map((q) => new T.Vector3(q.x, 0, q.y));
      circle = new T.LineLoop(new T.BufferGeometry().setFromPoints(ring), new T.LineBasicMaterial({ color: CEL.loot, depthTest: false }));
      scene.add(circle);
    }
    bones.visible = !!skeleton;
    circle.visible = !!radius;
    circle.scale.setScalar(radius || 1);
    circle.position.set(a.g.position.x, 0.03, a.g.position.z);
  }
  const api = {
    /** No blinking while he cannot be hurt. */
    calm: false,
    ids: () => Object.keys(ACTORS),
    out: (S) => atExit(level, S),
    /** What bench() takes, or null for normal play. */
    set guest(v) {
      if (!v) for (const o of [cast.get('guest')?.g, bones, circle]) if (o) o.visible = false;
      guest = v;
    },
    get guest() {
      return guest;
    },
    /** Builds everyone at once, on the loading screen. */
    warm(S) {
      hero(S.p, 0, 0, 0);
      for (const q of [...S.guards, ...S.waiting]) guard(q, 0, 0, null);
      // one who wears loose things: their shader must exist even if nobody in this building has any
      const like = S.waiting[0] || S.guards[0];
      if (like) guard({ ...like, x: S.p.x, y: S.p.y, id: 'loose', type: 'lodestar', family: 'locks', st: 'idle' }, 0, 0, null);
      for (const i of [0, 1]) decoy(S.p, i, 0);
    },
    /** near(q): worth drawing. Returns what the great chest hangs on. */
    draw(S, { dt, heroDt, dead, clock, near, puff }) {
      if (guest) {
        bench(S.p, heroDt, clock);
        return carrier(cast.get('hero'));
      }
      const a = hero(notice(S, dt), heroDt, dead, clock);
      const seen = new Set(['hero']);
      for (const q of S.guards) {
        if (!near(q)) continue;
        seen.add(q.id);
        guard(q, dt, clock, puff);
      }
      S.kit.decoys.slice(0, MOST_SHAPES).forEach((d, i) => {
        seen.add(`decoy${i}`);
        decoy(d, i, dt);
      });
      for (const [key, o] of cast) {
        if (!seen.has(key)) {
          show(o, false);
          o.met = false; // what happens to him meanwhile is not played later
        }
        const piece = o.armour?.piece;
        if (piece?.off) piece.g.visible = near({ x: piece.at.x, y: piece.at.z });
      }
      return carrier(a);
    },
  };
  return api;
}
