// The few things said over the picture: how a run was lost, a toast, and once per page the picture that explains the seals.
import { $ } from './dom.js';
import { ICONS, LESSON, svg } from './icons.js';
const LESSON_TIME = 5; // seconds
let toastTimer = 0;

export function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 2600);
}
function fill(button, [icon, label, action]) {
  button.innerHTML = svg(ICONS[icon]);
  button.setAttribute('aria-label', label);
  button.onclick = action;
}
/** cause: how he was caught, in words. lost: kinds of the chests that are gone, in the order he took them. waits: how many wait for him
 *  at home. main, other and alt: [icon, label, action]. */
export function panel({ cause, lost, waits, main, other, alt }) {
  $('cause').textContent = cause;
  $('lost').innerHTML = lost.map((kind, i) => `<span style="--i:${i}">${svg(ICONS[kind])}</span>`).join('');
  $('lost').setAttribute('aria-label', `Lost: ${lost.join(', ')}`);
  $('lost').hidden = !lost.length;
  fill($('main'), main);
  fill($('other'), other);
  fill($('alt'), alt);
  const home = [main, other].findIndex(([icon]) => icon === 'den');
  if (waits > 0) $(home ? 'other' : 'main').insertAdjacentHTML('beforeend', `<em>${waits}</em>`);
  $('panel').hidden = false;
  document.body.classList.add('ended');
}
export function hidePanel() {
  $('panel').hidden = true;
  document.body.classList.remove('ended');
}

/** Shows the picture of the seals the first time a strongroom shuts behind him. */
export function makeStory() {
  let shown = false;
  let left = 0;
  const hide = () => {
    left = 0;
    $('lesson').hidden = true;
  };
  return {
    hide,
    events(list) {
      if (shown || !list.some((e) => e.k === 'shut')) return;
      shown = true;
      left = LESSON_TIME;
      $('lesson').innerHTML = LESSON;
      $('lesson').hidden = false;
    },
    update(dt) {
      if (left > 0 && (left -= dt) <= 0) hide();
    },
  };
}
