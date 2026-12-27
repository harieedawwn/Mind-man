// Everyone on screen: makes an Actor for each body in the snapshot, poses it, lights it by the torches near it.
import { Actor } from '../actors/actor.js';
import { ACTORS, actorFor } from '../actors/index.js';
import { clip } from '../actors/rig.js';
import { clamp } from './curves.js';
import { bodyPaint } from './paint.js';

export function makePeople(scene, level, lightAt) {
  const cast = new Map();
  const L = [0, 0, 0, 0];
  let guest = null; // the dev page's character viewer
  function actor(key, id) {
    const def = actorFor(id);
    let a = cast.get(key);
    if (a && a.def !== def) {
      scene.remove(a.g);
      a = null;
    }
    if (!a) {
      a = new Actor(def, bodyPaint);
      scene.add(a.g);
      cast.set(key, a);
    }
    return a;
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
    a.g.visible = !(blinking && Math.floor(clock * 7) % 2);
    return a;
  }
  function guard(q, dt, clock, puff) {
    const a = actor(q.id, q.type);
    a.g.visible = true;
    a.def.pose(a, q, dt);
    light(a, q.x, q.y);
    a.mat.uniforms.uFlash.value = q.hurt < 0.06 ? 0.9 : 0;
    if (q.hurt < 0.12) a.g.position.x += Math.sin(clock * 90) * 0.05;
    if (dt) a.def.aura?.(q, clock, puff);
  }
  function show(p, dt, clock) {
    for (const a of cast.values()) a.g.visible = false;
    const a = actor('guest', guest.id);
    a.loop += dt;
    a.g.visible = true;
    if (guest.clip) {
      a.only(guest.clip, (clock * guest.speed) % clip(guest.clip).duration, 12);
      a.place(p.x, p.y, guest.ang, dt);
      a.end(dt);
    } else if (guest.id === 'hero') a.def.pose(a, { ...p, ang: guest.ang }, dt, 0);
    else a.def.pose(a, { ...guest.state, x: p.x, y: p.y, tx: p.x, ty: p.y, ang: guest.ang, v: 0, walk: 0 }, dt);
    light(a, p.x, p.y);
  }
  return {
    ids: () => Object.keys(ACTORS),
    /** { id, clip or null, ang, speed, state: { st, p } } or null for normal play */
    set guest(v) {
      if (!v && cast.has('guest')) cast.get('guest').g.visible = false;
      guest = v;
    },
    get guest() {
      return guest;
    },
    /** Builds everyone at once, on the loading screen. */
    warm(S) {
      hero(S.p, 0, 0, 0);
      for (const q of S.guards) guard(q, 0, 0, null);
    },
    /** near(q): worth drawing. Returns the hero's actor, so his bag can hang on it. */
    draw(S, { dt, heroDt, dead, clock, near, puff }) {
      if (guest) {
        show(S.p, heroDt, clock);
        return cast.get('hero');
      }
      const a = hero(S.p, heroDt, dead, clock);
      const seen = new Set(['hero']);
      for (const q of S.guards) {
        if (!near(q)) continue;
        seen.add(q.id);
        guard(q, dt, clock, puff);
      }
      for (const [key, o] of cast) if (!seen.has(key)) o.g.visible = false;
      return a;
    },
  };
}
