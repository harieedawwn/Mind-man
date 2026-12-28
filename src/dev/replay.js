// Replay codes on the dev page: paste one, watch it at any speed, see whether it ended exactly as it was recorded.
import { TICK } from '../core/step.js';
import { element } from '../ui/dom.js';
import { button, row, section } from './parts.js';
const BEFORE_END = 5 / TICK; // ticks

export function replaySection(app, say) {
  const { game, fresh } = app;
  const box = element('textarea', { rows: 3, placeholder: 'Paste a bug report or a code here', spellcheck: false });
  const at = element('p');
  const go = (code) => {
    const url = new URL(location.href);
    if (code) url.searchParams.set('replay', code);
    else url.searchParams.delete('replay');
    location.href = url; // a clean start, the same as opening the link
  };
  app.onDevFrame = () => {
    const { tape, rec } = game;
    if (!tape) return;
    const verdict = tape.same ? 'It ended exactly as recorded.' : 'It ended differently: the rules have changed since this code was made.';
    at.textContent = `${(rec.ticks * TICK).toFixed(1)} of ${(tape.ticks * TICK).toFixed(1)} s, tick ${rec.ticks}. ${tape.done ? verdict : ''}`;
  };
  return section('Replay', [
    box,
    row([
      button('Play this code', () => {
        const found = /MM\d+\.[\w-]+/.exec(box.value);
        if (found) go(found[0]);
        else say('There is no replay code in that text.');
      }),
      button('Go to 5 s before the end', () => {
        if (game.tape) fresh(() => game.skipTo(game.tape.ticks - BEFORE_END));
      }),
      button('Leave the replay', () => go(null)),
    ]),
    at,
  ]);
}
