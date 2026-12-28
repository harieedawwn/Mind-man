// The motion bench: any character, any motion or recorded clip, scrubbed or running, layer by layer, with skeleton and hit circle.
import { ACTORS } from '../actors/index.js';
import { clipNames } from '../actors/mix.js';
import { TUNE } from '../content/tuning.js';
import { GUARDS } from '../core/registry.js';
import { element } from '../ui/dom.js';
import { copyText } from '../ui/report.js';
import { button, choice, row, section, slider, toggle } from './parts.js';
const STATES = ['sleep', 'idle', 'lock', 'commit', 'fire', 'rest', 'crash', 'broken'];
const EYES = ['as the motion says', 'neutral', 'narrow', 'wide', 'tired', 'blink'];
const LAYERS = { pose: 'Pose', springs: 'Springs', feet: 'Feet', look: 'Head', cloth: 'Cloth' };

/** Sliders for the plain numbers of a character's tune object; the values work at once. */
function tuneRows(def) {
  if (!def.tune) return [element('p', { textContent: 'No numbers to tune yet.' })];
  const numbers = Object.entries(def.tune).filter(([, v]) => typeof v === 'number');
  return numbers.map(([k, v]) => {
    const [lo, hi] = [Math.min(0, v * 3), Math.max(0, v * 3)];
    return slider(k, Number(lo.toFixed(3)), Number(hi.toFixed(3)), 0.001, v, (x) => (def.tune[k] = x)).el;
  });
}

export function lookSection({ view }) {
  const { people } = view;
  const guest = { id: people.ids()[0], clip: null, take: 'idle', ang: 0.9, speed: 1, at: null, layers: {}, skeleton: false, radius: 0 };
  guest.state = { st: 'idle', p: 0.5, hurt: 9, id: -1 };
  let on = false;
  let circle = false;
  let how = 'own:idle';
  const def = () => ACTORS[guest.id];
  function update() {
    const [kind, name] = [how.slice(0, how.indexOf(':')), how.slice(how.indexOf(':') + 1)];
    guest.clip = kind === 'clip' ? name : null;
    guest.take = def().takes && kind === 'own' ? name : null;
    if (kind === 'own' && !def().takes) guest.state = { ...guest.state, st: name };
    guest.radius = circle ? (GUARDS[def().job]?.r ?? TUNE.radius) : 0;
    people.guest = on ? { ...guest, layers: { ...guest.layers } } : null;
  }
  const set = (k) => (v) => {
    guest[k] = v;
    update();
  };
  const motions = element('div');
  const numbers = element('div');
  function pick(id) {
    guest.id = id;
    const own = def().takes ? Object.keys(def().takes) : STATES;
    how = `own:${own[0]}`;
    const list = [...own.map((m) => [`own:${m}`, `own motion: ${m}`]), ...clipNames().map((c) => [`clip:${c}`, `recorded: ${c}`])];
    motions.replaceChildren(
      choice('Motion', list, (v) => {
        how = v;
        update();
      }),
    );
    numbers.replaceChildren(...tuneRows(def()));
    update();
  }
  const copy = () => {
    const text = JSON.stringify(def().tune || {}, null, 2);
    copyText(text, 'Values copied');
  };
  pick(guest.id);
  const scrub = slider('Scrub', 0, 1, 0.005, 0, (v) => {
    guest.at = v;
    guest.state = { ...guest.state, p: v };
    update();
  });
  const box = section('Look at a character', [
    row([
      toggle('Show', false, (v) => {
        on = v;
        update();
      }),
      button('Run', () => {
        guest.at = null;
        update();
      }),
      toggle('Skeleton', false, set('skeleton')),
      toggle('Hit circle', false, (v) => {
        circle = v;
        update();
      }),
    ]),
    choice(
      'Who',
      people.ids().map((id) => [id, id]),
      pick,
    ),
    motions,
    scrub.el,
    slider('Motion speed', 0, 2, 0.05, 1, set('speed')).el,
    slider('Turn', -3.14, 3.14, 0.01, guest.ang, set('ang')).el,
    slider('Bag value', 0, 1000, 10, 150, set('bag')).el,
    choice(
      'Eyes',
      EYES.map((e, i) => [i ? e : '', e]),
      set('eyes'),
    ),
    row(
      Object.entries(LAYERS).map(([k, label]) =>
        toggle(label, true, (v) => {
          guest.layers[k] = v;
          update();
        }),
      ),
    ),
    element('p', { textContent: 'Numbers of this character' }),
    numbers,
    row([button('Copy values', copy)]),
  ]);
  return box;
}
