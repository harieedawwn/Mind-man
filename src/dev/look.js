// The character viewer: any character, any clip, or the character's own motion in any state.
import { clipNames } from '../actors/rig.js';
import { choice, row, section, slider, toggle } from './parts.js';
const STATES = ['sleep', 'idle', 'lock', 'commit', 'fire', 'rest', 'crash', 'broken'];

export function lookSection({ view }) {
  const { people } = view;
  const guest = { id: people.ids()[0], clip: null, ang: Math.PI / 2, speed: 1, state: { st: 'idle', p: 0, hurt: 9, id: -1 } };
  let on = false;
  const update = () => (people.guest = on ? { ...guest } : null);
  const set = (k) => (v) => {
    guest[k] = v;
    update();
  };
  const motions = [...STATES.map((s) => [`state:${s}`, `own motion: ${s}`]), ...clipNames().map((c) => [c, c])];
  const phase = slider('Progress', 0, 1, 0.01, 0.5, (p) => {
    guest.state = { ...guest.state, p };
    update();
  });
  guest.state.p = 0.5;
  guest.state.st = STATES[0];
  return section('Look at a character', [
    row([
      toggle('Show', false, (v) => {
        on = v;
        update();
      }),
    ]),
    choice(
      'Who',
      people.ids().map((id) => [id, id]),
      set('id'),
    ),
    choice('Motion', motions, (v) => {
      guest.clip = v.startsWith('state:') ? null : v;
      if (!guest.clip) guest.state = { ...guest.state, st: v.slice(6) };
      update();
    }),
    slider('Turn', -3.14, 3.14, 0.01, 1.57, set('ang')).el,
    slider('Clip speed', 0, 2, 0.05, 1, set('speed')).el,
    phase.el,
  ]);
}
