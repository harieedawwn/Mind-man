// Short scripted scenes of every motion, played without the game: for the motion bench, the film sheets and the clip check.
// Each: { time: seconds, at(t, dt, p) } where at() changes the snapshot part p as the rules would.
const SPEED = 4.5;
const go = (p, dt, speed, ang = p.ang) => {
  const k = 1 - Math.exp(-dt * (speed ? 13 : 10.4));
  p.vx += (Math.cos(ang) * speed - p.vx) * k;
  p.vy += (Math.sin(ang) * speed - p.vy) * k;
  if (speed) p.ang += Math.atan2(Math.sin(ang - p.ang), Math.cos(ang - p.ang)) * (1 - Math.exp(-dt * 11));
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.v = Math.hypot(p.vx, p.vy);
  p.walk += p.v * dt;
};
/** An act of the rules between two times. */
const act = (p, t, name, from, long) => {
  const on = t >= from && t < from + long;
  p.act = on ? name : null;
  p.actT = on ? t - from : 9;
};
const still = (name, long, more) => ({
  time: long + 0.5,
  at(t, dt, p) {
    go(p, dt, 0);
    act(p, t, name, 0.1, long);
    more?.(t, p);
  },
});
export const TAKES = {
  idle: { time: 6, at: (t, dt, p) => go(p, dt, 0) },
  sneak: { time: 2.4, at: (t, dt, p) => go(p, dt, 1.3) },
  run: { time: 1.7, at: (t, dt, p) => go(p, dt, SPEED) },
  stop: { time: 1.6, at: (t, dt, p) => go(p, dt, t < 0.8 ? SPEED : 0) },
  turn: { time: 1.5, start: 0, at: (t, dt, p) => go(p, dt, SPEED, p.from + (t < 0.7 ? 0 : Math.PI * 0.9)) },
  circle: { time: 2.8, at: (t, dt, p) => go(p, dt, SPEED, p.from + t * 2.4) },
  cast: still('cast', 0.5),
  castRun: {
    time: 1.2,
    at(t, dt, p) {
      go(p, dt, SPEED);
      act(p, t, 'cast', 0.5, 0.5);
    },
  },
  plant: still('plant', 0.5),
  swap: {
    time: 1.1,
    at(t, dt, p) {
      const before = p.act;
      go(p, dt, t < 0.3 ? SPEED : 0);
      act(p, t, 'cast', 0.3, 0.5);
      if (p.act && !before) p.x += 3;
      if (p.act && !before) p.vx = p.vy = 0;
    },
  },
  take: {
    time: 1.1,
    at(t, dt, p) {
      go(p, dt, 0);
      p.took = t >= 0.1 && t < 0.1 + dt;
      p.bag = t >= 0.35 ? 400 : 100;
    },
  },
  hurt: still('hurt', 0.45),
  dead: {
    time: 1.8,
    at(t, dt, p) {
      go(p, dt, 0);
      p.dead = Math.min(1, t / 1.4);
    },
  },
  lean: { time: 11, at: (t, dt, p) => go(p, dt, 0) },
  relief: {
    time: 3.4,
    at(t, dt, p) {
      go(p, dt, 0);
      p.relief = true;
    },
  },
};
/** A fresh snapshot part to give to at(). */
export const startOf = (ang = Math.PI / 2) => ({
  x: 0,
  y: 0,
  ang,
  from: ang,
  v: 0,
  vx: 0,
  vy: 0,
  walk: 0,
  inv: 0,
  act: null,
  actT: 9,
  bag: 150,
  dead: 0,
});
