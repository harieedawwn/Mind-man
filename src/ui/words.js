// Short words over the picture: notes, the panel at the end of a run, a toast. And when a note is due.
import { GUARDS } from '../core/registry.js';
import { $, element } from './dom.js';
let noteLeft = 0;
let toastTimer = 0;

export function note(big, small = '', seconds = 3) {
  const el = $('note');
  el.replaceChildren(element('b', { textContent: big }), element('span', { textContent: small }));
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetWidth; // starts the animation again
  el.style.animation = '';
  noteLeft = seconds;
}
export function hideNote() {
  noteLeft = 0;
  $('note').hidden = true;
}
export function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 2600);
}
/** main and alt: [label, action]. */
export function panel(title, sub, main, alt) {
  $('title').textContent = title;
  $('sub').textContent = sub;
  [$('main').textContent, $('main').onclick] = main;
  [$('alt').textContent, $('alt').onclick] = alt;
  $('panel').hidden = false;
}
export const hidePanel = () => ($('panel').hidden = true);

/** Says things once: the rule of the seals, the reliquary, the name of each new guard. */
export function makeStory() {
  const met = new Set();
  let room = 0;
  return {
    start: (g) => (room = g.room),
    events(list) {
      for (const e of list) {
        if (e.k !== 'wake' || met.has(e.type)) continue;
        met.add(e.type);
        note(GUARDS[e.type].name, '', 2.6);
      }
    },
    update(g, dt) {
      if (noteLeft > 0 && (noteLeft -= dt) <= 0) hideNote();
      if (g.room === room) return;
      room = g.room;
      if (room === 1 && !g.prize)
        note('Only their blows can break the seals.', 'Stand so the strike goes through you and into the stone. Then move.', 6);
      if (g.level.rooms[room]?.prize && !g.prize) note('The reliquary', 'Lift it and they wake.', 4);
    },
  };
}
