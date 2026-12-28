// Armour, Focus, bag, goal and the tool buttons, in pictures only. Reads the state, writes the page when something changed.
import { TOOLS } from '../core/registry.js';
import { $, element } from './dom.js';
import { ICONS, STICK, svg } from './icons.js';
const ARMOUR = 3;
const HINT = 9; // seconds
/** One key per slot, whatever tool is in it. */
export const SLOT_KEYS = ['KeyQ', 'KeyE', 'KeyR'];
const keyName = (code) => code.replace(/^Key/, '');
const said = {}; // what the page shows now

/** Writes only what is new: touching the page is slow even when nothing changes. */
function tell(key, value, write) {
  if (said[key] === value) return;
  said[key] = value;
  write(value);
}
const slots = [];
/** One button per slot, before the Focus button. Call before makeInput. drawHud puts the tools in. */
export function buildTools(tools) {
  SLOT_KEYS.forEach((_, slot) => {
    slots[slot] = element('button', { className: 'disc' });
    $('tools').insertBefore(slots[slot], $('focus'));
  });
  fillSlots(tools);
  $('focus').innerHTML = `${svg(ICONS.focus)}<kbd>Space</kbd>`;
  $('armor').innerHTML = svg(ICONS.heart).repeat(ARMOUR);
  $('bag').innerHTML = `<span>${svg(ICONS.bag)}</span><span>${svg(ICONS.bag)}</span>`;
}
function fillSlots(tools) {
  tools.forEach((id, slot) => {
    const b = slots[slot];
    b.innerHTML = svg(TOOLS[id].icon);
    b.dataset.tool = id;
    b.setAttribute('aria-label', TOOLS[id].name);
    b.append(element('kbd', { textContent: keyName(SLOT_KEYS[slot]) }));
  });
}
/** What to do now, as pictures: the stones that still stand, the great chest, the way out. */
function goal(g) {
  if (g.state !== 'play') return '';
  const here = g.seals.filter((s) => s.room === g.room);
  if (g.strong[g.room] === 'shut') return here.map((s) => (s.hp <= 0 ? 'broken' : s.hp < s.full ? 'cracked' : 'seal')).join();
  if (g.loot.some((c) => c.prize && g.level.roomAt(c.x, c.y) === g.room)) return 'chest';
  return g.value > 0 && g.room === 0 ? 'gate' : '';
}
const NAME = {
  seal: 'a stone to break',
  cracked: 'a cracked stone',
  broken: 'a broken stone',
  chest: 'the great chest',
  gate: 'the way out',
};
function showGoal(list) {
  const all = list ? list.split(',') : [];
  $('goal').innerHTML = all.map((k) => `<b class="${k}">${svg(ICONS[k])}</b>`).join('');
  $('goal').setAttribute('aria-label', all.map((k) => NAME[k]).join(', '));
}
/** All a building holds, for how full the bag looks. */
const whole = new WeakMap();
function worth(g) {
  if (!whole.has(g.level)) whole.set(g.level, g.bag + g.loot.reduce((n, c) => n + c.v, 0));
  return whole.get(g.level) || 1;
}
const KEYS = '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>';

/** The button says no: it shakes and goes red for a moment. */
export function refuse(tool) {
  const b = slots.find((o) => o.dataset.tool === tool);
  b?.animate?.(
    [0, -6, 6, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)`, borderColor: x ? '#ff5a3c' : '' })),
    260,
  );
}

export function drawHud(g, aimTool, touch) {
  tell('armour', Math.max(0, g.armor), (n) => ($('armor').dataset.n = n));
  tell('full', Math.round(Math.min(1, g.bag / worth(g)) * 50) / 50, (k) => $('bag').style.setProperty('--full', k && 0.12 + k * 0.88));
  tell('bag', g.bag, (n) => {
    $('bag').setAttribute('aria-label', `Bag: ${n}`);
    if (n) $('bag').animate?.([{ transform: 'scale(1.35)' }, { transform: 'none' }], 260);
  });
  tell('focus', Math.round(g.focus) / 100, (k) => $('focus').style.setProperty('--fill', k));
  tell('slow', g.focusOn, (on) => {
    $('focus').classList.toggle('on', on);
    document.body.classList.toggle('slow', on);
  });
  tell('tools', g.loadout.tools.join(), () => fillSlots(g.loadout.tools));
  g.loadout.tools.forEach((id, slot) => {
    const b = slots[slot];
    const t = TOOLS[id];
    const left = Math.ceil((g.cd[t.id] / t.cd) * 60) / 60;
    tell(`${slot} cools`, left, (k) => {
      b.style.setProperty('--cd', k);
      if (!k && b.classList.contains('cool'))
        b.animate?.([{ transform: 'scale(1.18)', borderColor: '#eaf6f8' }, { transform: 'none' }], 260);
      b.classList.toggle('cool', k > 0);
    });
    tell(`${slot} on`, aimTool === t.id || !!t.active?.(g), (on) => b.classList.toggle('on', on));
  });
  tell('goal', goal(g), showGoal);
  const starting = g.room === 0 && !g.value && g.t < HINT && g.state === 'play';
  tell('hint', starting && (touch ? 'touch' : 'keys'), (kind) => {
    $('hint').hidden = !kind;
    $('hint').dataset.kind = kind || '';
    if (kind) $('hint').innerHTML = kind === 'touch' ? svg(STICK) : KEYS;
  });
}
