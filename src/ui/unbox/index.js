// Opening chests: he works the lock, light tells what is coming, three things rise, one is kept. The picture is the den's (view/home);
// this file is the order of things: which chest, tap to hurry, hold to go through many, the choice.
import * as growth from '../../growth/index.js';
import { element } from '../dom.js';
import { CHEST, disc, picture, stepFace, thing, toolOf } from '../home/bits.js';
const HURRY = 5; // times faster while he holds, or after a tap
const HOLD = 0.3; // seconds until a finger that stays is a hold

/** How good a thing is, 0 to 3: the light and the length of the opening say it before it is seen. */
export const rankOf = ({ type, grade }) => ({ goods: 0, gear: grade - 1, change: 1, relic: 2, tool: 3 })[type];
const best = (items) => Math.max(...items.map(rankOf));

/** el: where the choice is shown. table: the bench of the den. paid(): his coin has changed. done(): nothing is left to open. */
export function makeUnbox({ store, table, say, el, paid, done }) {
  let mode = null; // 'wait': a shut chest. 'open': it is being opened. 'choose'. 'give': what was chosen goes its way.
  let held = 0; // seconds his finger has been down
  let down = false;
  let hurried = false;
  let two = false; // he keeps two of this one
  let picks = [];

  function next() {
    const { bench, chests } = store.owned;
    el.replaceChildren();
    picks = [];
    two = hurried = false;
    if (bench) {
      table.lay([bench.chest, ...chests]);
      return begin(true);
    }
    if (!chests.length) {
      mode = null;
      return done();
    }
    table.lay(chests);
    mode = 'wait';
    const { x, y } = table.middle();
    el.append(element('i', { className: 'tap', style: `left:${x}px;top:${y}px` }));
  }
  function begin(again) {
    if (!again) store.do(growth.open, store.owned.chests[0]);
    const { items } = store.owned.bench;
    el.replaceChildren();
    mode = 'open';
    table.open(items, best(items), again);
  }
  function keep(i) {
    if (mode !== 'choose') return;
    if (two && picks.length === 0) {
      picks = [i];
      return choice();
    }
    const all = [...new Set([...picks, i])];
    if (two && all.length < 2) {
      picks = [];
      return choice();
    }
    if (!store.do(growth.keep, all)) return;
    say('home.keep');
    mode = 'give';
    el.replaceChildren();
    table.give(all);
    paid();
  }
  function choice() {
    mode = 'choose';
    const { items } = store.owned.bench;
    const spots = table.spots();
    const cards = items.map((it, i) => {
      const e = thing(it);
      const b = element('button', { className: `find r${rankOf(it)}` });
      const name = it.type === 'change' ? `${toolOf(it.id).name}: ${e.name}` : e.name;
      b.append(
        element('b', { textContent: name }),
        element('span', { textContent: e.line }),
        element('em', { innerHTML: `+${it.price}${picture('coin')}` }),
      );
      if (it.type === 'gear') b.append(element('i', { className: 'pips', innerHTML: '<u></u>'.repeat(it.grade) }));
      b.setAttribute('aria-label', `Keep ${name}`);
      if (two) b.setAttribute('aria-pressed', picks.includes(i));
      b.style.left = `${spots[i].x}px`;
      b.style.width = `${spots[i].w}px`;
      b.dataset.item = i;
      b.onclick = () => keep(i);
      return b;
    });
    const { owned } = store;
    const more = [
      growth.canRedraw(owned) &&
        disc(stepFace('second-look'), 'Put them back and draw again', () => {
          store.do(growth.redraw);
          el.replaceChildren();
          table.open(store.owned.bench.items, best(store.owned.bench.items), true);
          mode = 'open';
        }),
      growth.canKeepTwo(owned) &&
        disc(
          stepFace('two-hands'),
          'Keep two',
          () => {
            two = !two;
            picks = [];
            choice();
          },
          { on: two },
        ),
    ].filter(Boolean);
    el.replaceChildren(...cards, element('div', { className: 'line extra' }, ...more));
  }
  return {
    get mode() {
      return mode;
    },
    start: next,
    stop() {
      mode = null;
      el.replaceChildren();
    },
    /** The finger on the picture. */
    press() {
      down = true;
      held = 0;
      if (mode === 'wait') begin(false);
      else hurried = true;
    },
    release: () => (down = false),
    /** How fast the den's time runs now. */
    get pace() {
      return mode && mode !== 'choose' && (hurried || (down && held > HOLD)) ? HURRY : 1;
    },
    frame(dt) {
      held += dt;
      if (mode === 'open' && table.state === 'shown') choice();
      else if (mode === 'give' && table.state === 'empty') next();
      else if (mode === 'wait' && down && held > HOLD) begin(false);
    },
    /** What lies there, for somebody who cannot see it. */
    get label() {
      const c = store.owned.chests[0];
      return c ? `Open the ${CHEST[c.kind]}` : 'Bench';
    },
  };
}
