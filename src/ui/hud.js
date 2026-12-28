// Armour, Focus, bag, goal and the tool buttons, in pictures only. Reads the state, writes the page when something changed.
import { TOOLS } from '../core/registry.js';
import { $, element } from './dom.js';
import { ICONS, STICK, svg } from './icons.js';
const ARMOUR = 3;
const HINT = 9; // seconds
const keyName = (code) => code.replace(/^Key/, '');
const said = {}; // what the page shows now

/** Writes only what is new: touching the page is slow even when nothing changes. */
function tell(key, value, write) {
  if (said[key] === value) return;
  said[key] = value;
  write(value);
}
/** One button per tool in the registry, before the Focus button. Call before makeInput. */
export function buildTools() {
  for (const t of Object.values(TOOLS)) {
    const b = element('button', { className: 'disc', innerHTML: svg(t.icon) });
    b.dataset.tool = t.id;
    b.setAttribute('aria-label', t.name);
    b.append(element('kbd', { textContent: keyName(t.key) }));
    $('tools').insertBefore(b, $('focus'));
  }
  $('focus').innerHTML = `${svg(ICONS.focus)}<kbd>Space</kbd>`;
  $('armor').innerHTML = svg(ICONS.armour).repeat(ARMOUR);
  $('bag').innerHTML = `<span>${svg(ICONS.bag)}</span><span>${svg(ICONS.bag)}</span>`;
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
const buttons = {};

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
  for (const t of Object.values(TOOLS)) {
    const b = (buttons[t.id] ||= document.querySelector(`[data-tool=${t.id}]`));
    const left = Math.ceil((g.cd[t.id] / t.cd) * 60) / 60;
    tell(`${t.id} cools`, left, (k) => {
      b.style.setProperty('--cd', k);
      b.classList.toggle('cool', k > 0);
    });
    tell(`${t.id} on`, aimTool === t.id || !!t.active?.(g), (on) => b.classList.toggle('on', on));
  }
  tell('goal', goal(g), showGoal);
  const starting = g.room === 0 && !g.value && g.t < HINT && g.state === 'play';
  tell('hint', starting && (touch ? 'touch' : 'keys'), (kind) => {
    $('hint').hidden = !kind;
    $('hint').dataset.kind = kind || '';
    if (kind) $('hint').innerHTML = kind === 'touch' ? svg(STICK) : KEYS;
  });
}
