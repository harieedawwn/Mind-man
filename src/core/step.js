// One tick of the game. Same state and same inputs give the same result, bit for bit.
import { followRoom, moveDoors, patrol, watchStrongrooms } from './rooms.js';
import { tickGuard } from './attention.js';
import { TUNE } from '../content/tuning.js';
import { GUARDS, TOOLS } from './registry.js';
import { angDiff, approach, atan2, dist } from './math.js';
import { emit } from './events.js';
import { command, runBuffer } from './commands.js';
import { unpackMove } from './input.js';
import { moveBody, settle } from './move.js';
import { isAwake } from './combat.js';
import { meets } from './senses.js';
import { pickUp } from './chests.js';
import { playScene } from './entrance.js';
import { tickForces } from './forces.js';
import { load, tickThreat } from './threat.js';
import { stepThings } from './things.js';
import { gait, tickWorn } from './worn.js';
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
  const total = TICK * slowTime(g, input.focus && !g.scene, TICK);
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
  const danger = g.guards.some((q) => meets(g, q) && isAwake(q));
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
  if (g.scene) return entrance(g, dt);
  g.t += dt;
  tickThings(g, dt);
  walk(g, mx, my, ml, dt);
  followRoom(g);
  watchStrongrooms(g);
  patrol(g);
  for (const id in GUARDS) GUARDS[id].watch?.(g, dt);
  for (const q of g.guards) tickGuard(g, q, dt);
  settle(g, g.p);
  pickUp(g, dt);
  tickThreat(g, dt);
  const { exit } = g.level;
  const p = g.p;
  if (g.value > 0 && p.x > exit.x && p.x < exit.x + exit.w && p.y > exit.y && p.y < exit.y + exit.h) {
    g.state = 'out';
    emit(g, 'out', p.x, p.y);
  }
}

/** His moment: doors move, the others step back. Nothing of the hero's runs out meanwhile. */
function entrance(g, dt) {
  moveDoors(g, dt);
  playScene(g, dt);
  for (const q of g.guards) if (q !== g.hunt.warden) tickGuard(g, q, dt);
}

function tickThings(g, dt) {
  for (const id in g.cd) g.cd[id] = g.cheat.cooldown ? 0 : Math.max(0, g.cd[id] - dt);
  for (const b of g.bars) b.life -= dt;
  g.bars = g.bars.filter((b) => b.life > 0);
  stepThings(g, dt);
  moveDoors(g, dt);
  for (const s of g.seals) if (s.hp <= 0) s.age += dt;
  for (const c of g.columns) if (c.hp <= 0) c.age += dt;
  for (const id in TOOLS) TOOLS[id].tick?.(g, dt);
  tickForces(g, dt);
  tickWorn(g, dt);
  const p = g.p;
  p.inv = Math.max(0, p.inv - dt);
  p.actT += dt;
  if (p.act === 'hurt' && p.actT > 0.45) p.act = null;
  if ((p.act === 'cast' || p.act === 'plant') && p.actT > 0.5) p.act = null;
}

/** The body has weight: speed builds, the turn follows, stopping takes a step. */
function walk(g, mx, my, ml, dt) {
  const p = g.p;
  const weight = load(g);
  const own = gait(g); // what he wears and does
  const speed = own.speed * (1 - TUNE.slowed * weight);
  const k = approach(ml > 0.1 ? own.accel : own.accel * (0.8 - 0.3 * weight), dt); // a full bag pushes on
  p.vx += (mx * speed - p.vx) * k;
  p.vy += (my * speed - p.vy) * k;
  if (ml > 0.15) p.ang += angDiff(atan2(my, mx), p.ang) * approach(TUNE.turn, dt);
  moveBody(g, p, p.vx * dt, p.vy * dt);
  const before = p.walk;
  p.walk += dist(p.vx, p.vy) * dt;
  if (Math.floor(before / TUNE.stepLength) !== Math.floor(p.walk / TUNE.stepLength)) emit(g, 'step', p.x, p.y, { a: 0.5 });
}
