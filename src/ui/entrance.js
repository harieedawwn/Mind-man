// The entrance of the Warden, for somebody who has seen it: shorter by itself, gone with a tap. The first time it plays in full.
import { $ } from './dom.js';
const KEY = 'mindman.warden'; // on this device: he has met him

/** hurry(1): leave it out, hurry(0): the short one. */
export function makeEntrance(storage, hurry) {
  let known = false;
  let mayskip = false;
  let g = null; // the job in which he came last
  try {
    known = storage.getItem(KEY) === '1';
  } catch {
    // blocked: he sees it in full once per visit
  }
  const skip = () =>
    mayskip && g?.scene && g.state === 'play' && ['pause', 'settings', 'count', 'turn'].every((id) => $(id).hidden) && hurry(1);
  addEventListener('pointerdown', skip);
  addEventListener('keydown', (e) => !e.repeat && skip());
  let on = false;
  return function events(list, now) {
    if (on !== !!now.scene) document.body.classList.toggle('scene', (on = !!now.scene)); // no buttons: nothing works now
    if (!list.some((e) => e.k === 'warden')) return;
    g = now;
    mayskip = known;
    if (known) hurry(0);
    known = true;
    try {
      storage.setItem(KEY, '1');
    } catch {
      // blocked
    }
  };
}
