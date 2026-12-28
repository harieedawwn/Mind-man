// The sound button, on the title and in the pause. Its state is saved, so it must be seen before the game begins.
import { ICONS, svg } from './icons.js';

/** Returns set(on): true = no sound. */
export function makeMute(audio, save) {
  const buttons = document.querySelectorAll('[data-mute]');
  function set(on) {
    audio.mute(on);
    save.set({ mute: on });
    for (const b of buttons) {
      b.innerHTML = svg(on ? ICONS.silent : ICONS.sound);
      b.setAttribute('aria-pressed', on);
    }
  }
  for (const b of buttons) b.onclick = () => set(!audio.muted);
  return set;
}
