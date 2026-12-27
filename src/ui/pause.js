// Why the game stands still, and how it goes on: the pause menu, a phone held upright, a hidden page, the short countdown.
// While `frozen` nobody steps the rules. main.js asks before every frame.
import { $ } from './dom.js';
const COUNT = 1.5; // seconds, three marks

/** playing(): is a job running. onFreeze(): forget fingers and sounds in the air. */
export function makePause({ playing, onFreeze }) {
  let menu = false;
  let upright = false;
  let left = 0; // of the countdown
  const count = $('count');
  function show() {
    $('pause').hidden = !menu;
    document.body.classList.toggle('paused', menu);
    $('turn').hidden = !upright;
    count.hidden = !(left > 0) || menu || upright;
    if (!count.hidden) count.dataset.n = Math.ceil((left / COUNT) * 3);
  }
  const api = {
    get frozen() {
      return menu || upright || left > 0;
    },
    get open() {
      return menu;
    },
    get upright() {
      return upright;
    },
    enter() {
      if (menu) return;
      menu = true;
      left = 0;
      onFreeze();
      show();
    },
    resume() {
      if (!menu) return;
      menu = false;
      left = playing() ? COUNT : 0;
      show();
    },
    /** Out of the menu without a countdown: another job begins. */
    drop() {
      menu = false;
      left = 0;
      show();
    },
    turned(on) {
      if (on === upright) return;
      upright = on;
      if (on) onFreeze();
      left = playing() ? COUNT : 0;
      show();
    },
    /** Real time passes. */
    tick(dt) {
      if (!(left > 0) || menu || upright) return;
      left -= dt;
      show();
    },
  };
  show();
  return api;
}
