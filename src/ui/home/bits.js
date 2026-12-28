// The few controls the hideout is made of: a round picture that can be pressed, a price, a line of what a thing does.
import { HIDEOUT } from '../../content/hideout/index.js';
import { TOOLS } from '../../core/registry.js';
import { entry, pictureOf } from '../../growth/index.js';
import { element } from '../dom.js';
import { svg } from '../icons.js';
import coin from '../art/coin.js';
import crate from '../art/crate.js';
import den from '../art/den.js';
import job from '../art/job.js';
import vault from '../art/vault.js';
import office from '../art/office.js';
import forge from '../art/forge.js';
import bigjob from '../art/bigjob.js';
import reliquary from '../art/reliquary.js';
import strongbox from '../art/strongbox.js';
import { emblem } from './emblem.js';

export const PICTURES = { coin, crate, strongbox, reliquary, den, job, vault, office, forge, bigjob };
export const CHEST = { crate: 'Crate', strongbox: 'Strongbox', reliquary: 'Reliquary' };

/** The entry behind an item, and the picture of it. */
export const thing = ({ type, id }) => entry(type, id);
export const face = (item) => emblem(item.type, pictureOf(item.type, item.id));
/** Which tool a change belongs to: { id: 'swap.twice' } gives Swap. */
export const toolOf = (id) => TOOLS[id.split('.')[0]];

/** A round picture. on: chosen. pips: grade. count: how many, shown from two on. dim: not there yet. */
export function disc(html, label, act, { on, pips, count, dim, kind, extra = {} } = {}) {
  const b = element('button', { className: `disc${dim ? ' dim' : ''}${kind ? ` ${kind}` : ''}`, innerHTML: html });
  b.setAttribute('aria-label', label);
  if (on !== undefined) b.setAttribute('aria-pressed', !!on);
  if (pips) b.append(element('i', { className: 'pips', innerHTML: '<u></u>'.repeat(pips) }));
  if (count > 1) b.append(element('em', { textContent: count }));
  Object.assign(b.dataset, extra);
  b.onclick = act;
  return b;
}
export const row = (...children) => element('div', { className: 'line' }, ...children.flat().filter(Boolean));
export const picture = (name) => svg(PICTURES[name]);

export const STEP = Object.fromEntries(HIDEOUT.map((s) => [s.id, s]));
export const stepFace = (id) => emblem('step', STEP[id].icon);
export const has = (owned, id) => owned.home.includes(id);

/** A picture that says what it is when it is chosen. */
export const item = (app, what, more, act) => {
  const e = thing(what);
  return disc(face(what), e.name, () => (app.tell(e), act?.()), more);
};

/** What something costs, as the button that pays it. short: he cannot. */
export function price(n, coin_, label, act) {
  const b = element('button', { className: `price${n > coin_ ? ' short' : ''}`, innerHTML: `${picture('coin')}<span>${n}</span>` });
  b.setAttribute('aria-label', `${label}: ${n} coin`);
  b.style.setProperty('--has', Math.min(1, coin_ / n));
  b.onclick = act;
  return b;
}
/** A thing with its name and its one line. */
export const told = (html, { name, line }, ...more) =>
  element(
    'div',
    { className: 'told' },
    element('span', { className: 'disc', innerHTML: html }),
    element('p', {}, element('b', { textContent: name }), line),
    ...more,
  );

/** Numbers that count up or down while he listens: every step is a coin that lands. */
export function makePurse(el, say) {
  let shown = null;
  let to = 0;
  let wait = 0;
  let step = 1;
  let n = 0;
  const write = () => {
    el.lastChild.textContent = shown;
    el.setAttribute('aria-label', `Coin: ${to}`);
  };
  el.innerHTML = `${picture('coin')}<span></span>`;
  return {
    get busy() {
      return shown !== to;
    },
    set(value, at_once) {
      if (value === to && shown !== null) return;
      to = value;
      if (at_once || shown === null) shown = to;
      step = Math.max(1, Math.ceil(Math.abs(to - shown) / 9));
      n = wait = 0;
      write();
    },
    frame(dt) {
      if (shown === to || (wait -= dt) > 0) return;
      wait = 0.085;
      const up = to > shown;
      shown = up ? Math.min(to, shown + step) : Math.max(to, shown - step * 3);
      write();
      if (up) say(`home.coin.${Math.min(8, n++)}`);
      el.firstChild.animate?.([{ transform: 'scale(1.25)' }, { transform: 'none' }], 90);
    },
  };
}
