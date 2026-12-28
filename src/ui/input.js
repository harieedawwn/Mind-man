// Fingers, keys and mouse become the input of one tick: { move, focus, acts }. It knows no rules, only what is pressed.
import { TOOLS } from '../core/registry.js';
import { isReady, packAim } from '../core/commands.js';
import { packMove } from '../core/input.js';
import { $ } from './dom.js';
import { SLOT_KEYS } from './hud.js';
const STICK = 50; // px from the middle to full speed
const PAD = 40; // px of drag on a tool button for a full aim
const PAD_DEAD = 0.35;
const HOLD = 180; // ms: a shorter press is a tap, the tool then chooses by itself and time does not slow

/** toWorld(x, y) and job(), the running game, turn the mouse into an aim. playing(): are tools allowed now. help(tool, dx, dy): a kinder direction. refuse(tool): it is not ready. */
export function makeInput({ toWorld, job, playing, help, refuse, onTouch, onKey, onGesture }) {
  const keys = new Set();
  const stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
  const mouse = { x: 0, y: 0 };
  let aim = null; // { tool, by: 'key' or 'pad', id, dx, dy, sx, sy, t }
  let focusHeld = null; // pointer id
  let acts = [];
  let move = 0;
  const down = (...codes) => codes.some((c) => keys.has(c));

  function press(tool, by, e) {
    if (!playing()) return;
    if (!isReady(job(), tool)) return refuse(tool); // no slow time and no picture of something that will not happen
    if (!TOOLS[tool].held) acts.push(['cast', tool, -1]);
    else aim = { tool, by, id: e.pointerId, dx: 0, dy: 0, sx: e.clientX, sy: e.clientY, t: performance.now() };
  }
  const isHeld = () => performance.now() - aim.t > HOLD || (aim.by === 'pad' && !!(aim.dx || aim.dy));
  /** Where he points, or [0, 0]: a tap, the tool finds its own way. */
  function pointing() {
    if (!isHeld()) return [0, 0];
    return aim.by === 'pad' ? help(aim.tool, aim.dx, aim.dy) : [aim.dx, aim.dy];
  }
  function release() {
    acts.push(['cast', aim.tool, packAim(...pointing())]);
    aim = null;
  }
  function clear() {
    keys.clear();
    aim = null;
    acts = []; // a tool pressed just before a break does not go off after it
    focusHeld = null;
    Object.assign(stick, { id: null, dx: 0, dy: 0 });
    $('stick').hidden = true;
  }

  addEventListener('keydown', (e) => {
    if (e.repeat || e.target.closest?.('input, select, textarea')) return;
    if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
    keys.add(e.code);
    onGesture();
    const tool = job().loadout.tools[SLOT_KEYS.indexOf(e.code)];
    if (tool && playing()) press(tool, 'key', e);
    else onKey(e.code);
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (aim?.by === 'key' && job().loadout.tools[SLOT_KEYS.indexOf(e.code)] === aim.tool) release();
  });
  addEventListener('mousemove', (e) => Object.assign(mouse, { x: e.clientX, y: e.clientY }));
  addEventListener('blur', clear);
  addEventListener('contextmenu', (e) => e.preventDefault());

  // the buttons stay, the tools in them change
  for (const b of document.querySelectorAll('[data-tool]')) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      press(b.dataset.tool, 'pad', e);
    });
  }
  $('focus').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    $('focus').setPointerCapture(e.pointerId);
    focusHeld = e.pointerId;
  });
  $('stage').addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      if (e.button === 2) focusHeld = e.pointerId;
      return;
    }
    onTouch();
    if (stick.id !== null) return;
    Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
    $('stick').style.left = `${e.clientX}px`;
    $('stick').style.top = `${e.clientY}px`;
    $('knob').style.transform = '';
    $('stick').hidden = false;
  });
  for (const k of ['pointerdown', 'pointerup', 'click']) addEventListener(k, onGesture);
  addEventListener('pointermove', (e) => {
    if (e.pointerId === stick.id) dragStick(e);
    if (aim?.by === 'pad' && e.pointerId === aim.id) {
      const x = (e.clientX - aim.sx) / PAD;
      const y = (e.clientY - aim.sy) / PAD;
      [aim.dx, aim.dy] = Math.hypot(x, y) > PAD_DEAD ? [x, y] : [0, 0];
    }
  });
  function dragStick(e) {
    let x = (e.clientX - stick.x) / STICK;
    let y = (e.clientY - stick.y) / STICK;
    const l = Math.hypot(x, y);
    if (l > 1) {
      stick.x += (x - x / l) * 30; // the base follows a thumb that wanders off
      stick.y += (y - y / l) * 30;
      x /= l;
      y /= l;
    }
    stick.dx = x;
    stick.dy = y;
    $('knob').style.transform = `translate(${x * 32}px,${y * 32}px)`;
  }
  function lift(e) {
    if (e.pointerId === stick.id) {
      Object.assign(stick, { id: null, dx: 0, dy: 0 });
      $('stick').hidden = true;
    }
    if (e.pointerId === focusHeld) focusHeld = null;
    if (aim?.by !== 'pad' || e.pointerId !== aim.id) return;
    if (e.type === 'pointercancel') aim = null;
    else release();
  }
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);

  function followMouse() {
    if (aim?.by !== 'key') return;
    const at = toWorld(mouse.x, mouse.y);
    aim.dx = at.x - job().p.x;
    aim.dy = at.y - job().p.y;
  }
  return {
    clear,
    cancelAim: () => (aim = null),
    /** Queue something for the next tick: retry, or a dev command. */
    act: (...a) => acts.push(a),
    get waiting() {
      return acts.length > 0;
    },
    /** What a tool points at, for the picture: { tool, ang } or null. */
    aiming() {
      if (!aim) return null;
      followMouse();
      const [x, y] = pointing();
      return { tool: aim.tool, ang: Math.hypot(x, y) > 0.2 ? Math.atan2(y, x) : null };
    },
    get aimTool() {
      return aim?.tool;
    },
    /** The input of the next tick. Empties the queue. */
    read() {
      followMouse();
      const x = stick.dx + (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
      const y = stick.dy + (down('KeyS', 'ArrowDown') ? 1 : 0) - (down('KeyW', 'ArrowUp') ? 1 : 0);
      move = packMove(x, y, move);
      const now = { move, focus: (!!aim && isHeld()) || focusHeld !== null || down('Space', 'ShiftLeft'), acts };
      acts = [];
      return now;
    },
  };
}
