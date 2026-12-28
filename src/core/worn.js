// What gear does. Each hook is called at one moment of the rules (a blow, a graze, a jump, a chest, a step) and asks perk() what is worn.
// g.worn keeps what the pieces remember. The pieces and their numbers: content/gear/.
import { TUNE } from '../content/tuning.js';
import { cos, dist, angDiff, atan2, sin, segDist } from './math.js';
import { burst, freeze } from './forces.js';
import { addDecoy } from './lures.js';
import { moveBody } from './move.js';
import { perk, reachOf, shareOf } from './perks.js';
import { random } from './rng.js';
const FROM_AFAR = 3; // metres: closer than this no cloth hides him
const WARM_UP = 2; // seconds of running
const RUNNING = 3.2; // m/s
const HASTE = 1.4;

export const freshWorn = (g) => ({
  veil: 0, // seconds nobody sees him
  stood: 0,
  ran: 0,
  quick: 0,
  held: 0, // he froze himself (Stasis)
  saved: 0, // fatal blows that were none
  chests: 0,
  value: g.value,
  breaks: g.stats.breaks,
  room: g.room,
  back: false, // the bag took a blow in this room
  breath: false,
  belt: 0, // free tools left in this room
  clear: 0, // strongrooms opened so far
  trail: [], // where he was, a point per metre
});
const veil = (g, seconds) => {
  g.worn.veil = Math.max(g.worn.veil, seconds);
};
const sooner = (g, seconds) => {
  for (const id in g.cd) g.cd[id] = Math.max(0, g.cd[id] - seconds);
};
const mend = (g, n) => {
  g.armor = Math.max(g.armor, Math.min(TUNE.armor, g.armor + n));
};

/** Is he hidden from this guard by what he wears or did? */
export function isUnseen(g, q) {
  const w = g.worn;
  if (w.veil > 0) return true;
  if (perk(g, 'dusk') && w.stood > reachOf(g, 'dusk') && ['calm', 'curious'].includes(q.mind.mood)) return true;
  if (!perk(g, 'drape') || dist(q.x - g.p.x, q.y - g.p.y) < FROM_AFAR) return false;
  return g.bars.some((b) => segDist(g.p.x, g.p.y, b.x1, b.y1, b.x2, b.y2) < reachOf(g, 'drape'));
}
/** Where a noise of his is heard, and how loud: [x, y, share]. kind: step, tool or chest. */
export function heardAt(g, kind) {
  const { p } = g;
  if (kind === 'chest') return [p.x, p.y, shareOf(g, 'padded')];
  if (kind === 'step') {
    const at = perk(g, 'wrongshoes') && g.worn.trail[0];
    return at ? [at.x, at.y, shareOf(g, 'hem')] : [p.x, p.y, shareOf(g, 'hem')];
  }
  if (!perk(g, 'ventriloquist')) return [p.x, p.y, 1];
  const far = reachOf(g, 'ventriloquist');
  return [p.x - cos(p.ang) * far, p.y - sin(p.ang) * far, 1];
}
/** How he runs now: speed and how fast it builds up. */
export function gait(g) {
  const w = g.worn;
  if (w.held > 0) return { speed: 0, accel: TUNE.accel * 4 };
  let { speed } = TUNE;
  if (perk(g, 'stride') && w.ran > WARM_UP) speed *= reachOf(g, 'stride');
  if (w.quick > 0) speed *= HASTE;
  if (g.focusOn && perk(g, 'coldsole')) speed *= reachOf(g, 'coldsole');
  return { speed, accel: perk(g, 'start') ? reachOf(g, 'start') : TUNE.accel };
}

/** A blow is about to hurt him. True: it does not. ang = the way the blow goes. */
export function isSpared(g, ang) {
  const w = g.worn;
  const { p } = g;
  if (perk(g, 'buckler') && !w.back && Math.abs(angDiff(ang, p.ang)) < reachOf(g, 'buckler')) {
    w.back = true;
    p.inv = Math.max(p.inv, TUNE.safeAfterHit / 2);
    return true;
  }
  if (g.armor > 1 || w.saved >= reachOf(g, 'lasthood')) return false;
  w.saved++;
  p.inv = Math.max(p.inv, TUNE.safeAfterHit);
  return true;
}
/** It did hurt. */
export function wounded(g) {
  const { p } = g;
  if (perk(g, 'afterimage')) addDecoy(g, p.x, p.y, p.ang, reachOf(g, 'afterimage'));
  if (perk(g, 'burr')) burst(g, p.x, p.y, 3, reachOf(g, 'burr'));
  if (perk(g, 'loose')) {
    g.fallen = { x: p.x, y: p.y, r: 0.3, t: reachOf(g, 'loose') };
    veil(g, 0.4);
  }
}
export function grazed(g) {
  if (perk(g, 'moth')) veil(g, reachOf(g, 'moth'));
  if (perk(g, 'dancer')) g.worn.quick = reachOf(g, 'dancer');
  if (perk(g, 'watch')) sooner(g, reachOf(g, 'watch'));
}
/** After Swap and Anchor. */
export function jumped(g) {
  const { p } = g;
  p.inv = Math.max(p.inv, TUNE.safeAfterJump, reachOf(g, 'landing'));
  if (perk(g, 'smoke')) veil(g, reachOf(g, 'smoke'));
}
/** A tool was used: does it cost anything? */
export function spent(g, id) {
  if (!(g.cd[id] > 0)) return;
  if (g.worn.belt > 0) g.worn.belt--;
  else if (!perk(g, 'dice') || random(g) >= reachOf(g, 'dice')) return;
  g.cd[id] = 0;
}
/** How long barriers, shapes, ropes and spikes last. */
export const lasting = (g) => reachOf(g, 'candle') || 1;

function tookChest(g) {
  g.worn.chests++;
  if (perk(g, 'spring')) sooner(g, reachOf(g, 'spring'));
  if (perk(g, 'clockwork')) for (const q of g.guards) if (q.mind?.sees && !q.felled) freeze(g, q, reachOf(g, 'clockwork'));
  if (perk(g, 'stitched') && g.worn.chests % reachOf(g, 'stitched') === 0) mend(g, 1);
}
function newRoom(g) {
  Object.assign(g.worn, { room: g.room, back: false, breath: false, belt: reachOf(g, 'belt') });
  if (perk(g, 'doorstep')) veil(g, reachOf(g, 'doorstep'));
}
/** What is noticed by looking: chests taken, stones opened, friends struck, a new room. */
function notice(g) {
  const w = g.worn;
  if (g.room >= 0 && g.room !== w.room) newRoom(g);
  if (g.value > w.value) tookChest(g);
  w.value = g.value;
  if (g.stats.breaks > w.breaks && perk(g, 'fool')) sooner(g, reachOf(g, 'fool'));
  w.breaks = g.stats.breaks;
  const clear = g.strong.filter((s) => s === 'clear').length;
  if (clear > w.clear && perk(g, 'heart')) mend(g, reachOf(g, 'heart'));
  w.clear = clear;
}
function remember(g) {
  const { trail } = g.worn;
  const last = trail.at(-1);
  if (!last || dist(last.x - g.p.x, last.y - g.p.y) > 1) trail.push({ x: g.p.x, y: g.p.y });
  while (trail.length > Math.max(1, reachOf(g, 'wrongshoes'))) trail.shift();
}
export function tickWorn(g, dt) {
  const w = g.worn;
  const { p } = g;
  notice(g);
  remember(g);
  const v = dist(p.vx, p.vy);
  w.stood = v < 0.4 ? w.stood + dt : 0;
  w.ran = v > RUNNING ? w.ran + dt : 0;
  w.quick = Math.max(0, w.quick - dt);
  w.veil = Math.max(0, w.veil - dt);
  w.held = Math.max(0, w.held - dt);
  if (g.fallen && (g.fallen.t -= dt) <= 0) g.fallen = null;
  if (g.focus < 1 && !w.breath && perk(g, 'breath')) {
    w.breath = true;
    g.focus = reachOf(g, 'breath');
  }
  if (g.armor === 1) g.focus = Math.max(g.focus, reachOf(g, 'lastmoment'));
  if (perk(g, 'magnet')) draw(g, dt);
}
function draw(g, dt) {
  const { p } = g;
  for (const c of g.loot) {
    const d = dist(p.x - c.x, p.y - c.y);
    if (d > reachOf(g, 'magnet') || d < TUNE.pickUp) continue;
    const a = atan2(p.y - c.y, p.x - c.x);
    moveBody(g, c, cos(a) * TUNE.speed * dt, sin(a) * TUNE.speed * dt);
  }
}
