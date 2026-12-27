// Fullscreen and the landscape lock. The browser allows both only inside a tap or a click.
// `wanted` remembers what the player chose: leaving by the button is respected, leaving by a slip of the thumb is not.
import { ICONS, svg } from './icons.js';

export const inApp = /MindmanApp/.test(navigator.userAgent);

/** onLeft(): fullscreen ended without the button. Every [data-full] in the page becomes such a button. */
export function makeFull({ onLeft }) {
  const root = document.documentElement;
  const possible = !inApp && !!root.requestFullscreen && document.fullscreenEnabled !== false;
  const buttons = [...document.querySelectorAll('[data-full]')];
  const on = () => !!document.fullscreenElement;
  let wanted = true;
  let leaving = false;
  function show() {
    for (const b of buttons) {
      b.hidden = !possible;
      b.innerHTML = svg(on() ? ICONS.window : ICONS.full);
      b.setAttribute('aria-pressed', on());
      b.setAttribute('aria-label', on() ? 'Leave fullscreen' : 'Fullscreen');
    }
  }
  async function enter() {
    wanted = true;
    if (!possible || on()) return;
    try {
      await root.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation?.lock?.('landscape');
    } catch {
      // refused, or a device that cannot be locked: the turn picture does the rest
    }
  }
  function leave() {
    wanted = false;
    leaving = true;
    document.exitFullscreen();
  }
  for (const b of buttons) b.addEventListener('click', () => (on() ? leave() : enter()));
  document.addEventListener('fullscreenchange', () => {
    show();
    if (!on() && !leaving) onLeft();
    leaving = false;
  });
  show();
  return {
    enter,
    get on() {
      return on();
    },
    /** Any later tap: comes back if he did not leave on purpose. */
    tapped(e) {
      if (wanted && !e.target.closest?.('[data-full]')) enter();
    },
  };
}
