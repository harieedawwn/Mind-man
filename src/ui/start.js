// The title: he stands there and looks at you. One tap plays. Meanwhile the device is measured, once, to pick its quality.
import { $ } from './dom.js';
const SKIP = 12; // frames after a change: shaders and buffers settle
const LOOK = 55; // frames per try, about a second

/** Tries Medium, then High, and says which one this device holds. change(name) switches the picture. */
export function makeMeasure({ change, done }) {
  let name = 'medium';
  let frames = 0;
  let gaps = [];
  let work = [];
  const at = (list, k) => list.sort((a, b) => a - b)[Math.floor(list.length * k)];
  change(name);
  function next() {
    const [gap, script] = [at(gaps, 0.8), at(work, 0.5)];
    const smooth = gap < 20.5;
    if (name === 'medium' && smooth && script < 5) {
      name = 'high';
      frames = 0;
      gaps = [];
      work = [];
      change(name);
      return true;
    }
    done(name === 'high' ? (smooth && script < 5 ? 'high' : 'medium') : smooth ? 'medium' : 'low', true);
    return false;
  }
  return {
    /** gap: time since the last frame, script: time spent making this one. False when it has finished. */
    frame(gap, script) {
      if (++frames <= SKIP) return true;
      gaps.push(gap);
      work.push(script);
      return gaps.length < LOOK || next();
    },
    /** He would not wait: go by what is known, and measure again next time. */
    stop() {
      const slow = name === 'medium' && gaps.length > 15 && at(gaps, 0.8) >= 20.5;
      done(slow ? 'low' : 'medium', false);
    },
  };
}

/** onStart runs inside the tap, so it may ask for fullscreen and sound. */
export function makeTitle(onStart) {
  let on = false;
  const api = {
    get on() {
      return on;
    },
    show() {
      on = true;
      $('title').hidden = false;
      document.body.classList.add('titled');
    },
    start() {
      if (!on) return;
      on = false;
      $('title').hidden = true;
      document.body.classList.remove('titled');
      onStart();
    },
  };
  $('title').addEventListener('click', api.start);
  return api;
}
/** The picture for the title: the same place, but he faces you. */
export const facing = (S) => ({ ...S, p: { ...S.p, ang: Math.PI / 2 - 0.35, v: 0 } });
