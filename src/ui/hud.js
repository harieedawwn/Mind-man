// Armour, Focus, bag, goal and the tool buttons. Reads the state, writes the page, decides nothing.
import { TOOLS } from '../core/registry.js';
import { $, element } from './dom.js';
const keyName = (code) => code.replace(/^Key/, '');

/** One button per tool in the registry, before the Focus button. Call before makeInput. */
export function buildTools() {
  for (const t of Object.values(TOOLS)) {
    const b = element('button');
    b.dataset.tool = t.id;
    b.innerHTML = `<svg viewBox="0 0 24 24">${t.icon}</svg>`;
    b.append(element('span', { textContent: t.name }), element('kbd', { textContent: keyName(t.key) }));
    $('tools').insertBefore(b, $('focus'));
  }
}
function goalText(g) {
  const room = g.level.rooms[g.room];
  const left = g.seals.filter((s) => s.room === g.room && s.hp > 0).length;
  if (g.state !== 'play') return '';
  if (room?.prize && !g.prize) return 'Take the reliquary';
  if (left) return `${left} seal${left > 1 ? 's' : ''} left`;
  return g.prize && g.room === 0 ? 'Leave by the gate' : '';
}
const HINT = {
  touch: 'Left thumb moves. Hold a tool and drag to aim. Focus slows time.',
  keys: 'WASD to move. Hold Q or E and aim with the mouse. Space slows time.',
};
export function drawHud(g, aimTool, touch) {
  $('armor').dataset.n = Math.max(0, g.armor);
  $('bag').textContent = g.bag;
  $('bar').style.transform = `scaleX(${g.focus / 100})`;
  $('focus').style.setProperty('--fill', g.focus / 100);
  $('focus').classList.toggle('on', g.focusOn);
  document.body.classList.toggle('slow', g.focusOn);
  for (const b of document.querySelectorAll('[data-tool]')) {
    const t = TOOLS[b.dataset.tool];
    b.style.setProperty('--cd', g.cd[t.id] / t.cd);
    b.classList.toggle('cool', g.cd[t.id] > 0);
    b.classList.toggle('on', aimTool === t.id || !!t.active?.(g));
  }
  $('goal').textContent = goalText(g);
  const starting = g.room === 0 && !g.prize && g.t < 14 && g.state === 'play';
  $('hint').hidden = !starting;
  if (starting) $('hint').textContent = touch ? HINT.touch : HINT.keys;
}
