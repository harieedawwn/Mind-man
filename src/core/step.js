// One tick of the game. Same state and same inputs give the same result, bit for bit.
import { TUNE } from '../content/tuning.js';
import { GUARDS, TOOLS } from './registry.js';
import { angDiff, approach, atan2, dist } from './math.js';
import { emit } from './events.js';
import { command, runBuffer } from './commands.js';
import { unpackMove } from './input.js';
import { moveBody, settle } from './move.js';
import { addFocus, checkDoor, isAwake } from './combat.js';
export const TICK = 1 / 60;
const SUB = 1 / 90; // longest slice of game time computed at once

/** Advances by 1/60 s of real time. Returns the game seconds that passed: less in Focus, none in a hit stop. */
export function step(g, input) {
  for (const act of input.acts) command(g, act);
  if (g.state !== 'play') return 0;
  runBuffer(g, TICK);
  if (g.stop > 0) {
    g.stop -= TICK;
    return 0;
  }
  const total = TICK * slowTime(g, input.focus, TICK);
  const n = Math.max(1, Math.ceil(total / SUB));
  const [mx, my, ml] = unpackMove(input.move);
  let done = 0;
  while (done < n && g.state === 'play' && g.stop <= 0) {
    advance(g, mx, my, ml, total / n);
    done++;
  }
  return (total * done) / n;
}

function slowTime(g, held, dt) {
  const danger = g.guards.some((q) => q.room === g.room && isAwake(q));
  const want = held && danger;
  const was = g.focusOn;
  if (g.cheat.focus) g.focus = 100;
  if (want && !was && g.focus > TUNE.focusCost) {
    g.focusOn = true;
    g.focus -= TUNE.focusCost;
    emit(g, 'focus', g.p.x, g.p.y);
  }
  if (!want) g.focusOn = false;
  if (g.focusOn) {
    g.focus -= TUNE.focusDrain * dt;
    if (g.focus <= 0) {
      g.focus = 0;
      g.focusOn = false;
    }
  }
  if (was && !g.focusOn) emit(g, 'unfocus', g.p.x, g.p.y);
  g.slow += ((g.focusOn ? TUNE.slow : 1) - g.slow) * Math.min(1, dt * (g.focusOn ? 14 : 7));
  return g.slow;
}

function advance(g, mx, my, ml, dt) {
  g.t += dt;
  tickThings(g, dt);
  walk(g, mx, my, ml, dt);
  followRoom(g);
  for (const id in GUARDS) GUARDS[id].watch?.(g, dt);
  for (const q of g.guards) tickGuard(g, q, dt);
  settle(g, g.p);
  pickUp(g);
  const { exit } = g.level;
  const p = g.p;
  if (g.prize && p.x > exit.x && p.x < exit.x + exit.w && p.y > exit.y && p.y < exit.y + exit.h) {
    g.state = 'out';
    emit(g, 'out', p.x, p.y);
  }
}

function tickThings(g, dt) {
  for (const id in g.cd) g.cd[id] = g.cheat.cooldown ? 0 : Math.max(0, g.cd[id] - dt);
  for (const b of g.bars) b.life -= dt;
  g.bars = g.bars.filter((b) => b.life > 0);
  for (const d of g.doors) if (d.open && d.lift < 1) d.lift = Math.min(1, d.lift + dt * 0.62);
  for (const s of g.seals) if (s.hp <= 0) s.age += dt;
  for (const id in TOOLS) TOOLS[id].tick?.(g, dt);
  const p = g.p;
  p.inv = Math.max(0, p.inv - dt);
  p.actT += dt;
  if (p.act === 'hurt' && p.actT > 0.45) p.act = null;
  if ((p.act === 'cast' || p.act === 'plant') && p.actT > 0.5) p.act = null;
}

/** The body has weight: speed builds, the turn follows, stopping takes a step. */
function walk(g, mx, my, ml, dt) {
  const p = g.p;
  const k = approach(ml > 0.1 ? TUNE.accel : TUNE.accel * 0.8, dt);
  p.vx += (mx * TUNE.speed - p.vx) * k;
  p.vy += (my * TUNE.speed - p.vy) * k;
  if (ml > 0.15) p.ang += angDiff(atan2(my, mx), p.ang) * approach(TUNE.turn, dt);
  moveBody(g, p, p.vx * dt, p.vy * dt);
  const before = p.walk;
  p.walk += dist(p.vx, p.vy) * dt;
  if (Math.floor(before / TUNE.stepLength) !== Math.floor(p.walk / TUNE.stepLength)) emit(g, 'step', p.x, p.y, { a: 0.5 });
}

function followRoom(g) {
  const p = g.p;
  const room = g.level.roomAt(p.x, p.y, 1.2);
  if (room >= 0 && room !== g.room) {
    g.room = room;
    g.checkpoint = room;
  }
  if (room < 0 && g.room >= 0 && g.level.roomAt(p.x, p.y) < 0) g.room = -1;
}

function tickGuard(g, q, dt) {
  if (q.room === g.room) {
    if (!isAwake(q) && (!g.level.rooms[g.room].prize || g.prize)) {
      q.st = 'idle';
      q.time = 1.3 + (q.id % 3) * 0.8;
      emit(g, 'wake', q.x, q.y, { type: q.type, id: q.id });
    }
    if (isAwake(q)) GUARDS[q.type].think(g, q, dt);
  } else if (isAwake(q)) {
    if (q.st !== 'idle') {
      q.st = 'idle';
      q.crash = 0;
    }
    q.time = 1.6;
    q.v = 0;
  }
}

function pickUp(g) {
  const p = g.p;
  const got = g.loot.filter((c) => dist(c.x - p.x, c.y - p.y) < TUNE.pickUp);
  if (!got.length) return;
  g.loot = g.loot.filter((c) => !got.includes(c));
  for (const c of got) {
    g.bag += c.v;
    addFocus(g, TUNE.chest);
    emit(g, c.prize ? 'prize' : 'loot', c.x, c.y, { v: c.v });
    if (!c.prize) continue;
    g.prize = true;
    checkDoor(g, g.level.prizeRoom);
  }
}
