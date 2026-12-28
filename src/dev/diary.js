// The last jobs played on this device, and a button that copies them for the chat.
import { element } from '../ui/dom.js';
import { copyText } from '../ui/report.js';
import { button, row, section } from './parts.js';

export function diarySection({ diary }) {
  const lines = element('pre', { className: 'dev-lines' });
  const show = () => (lines.textContent = diary.jobs.length ? diary.text().split('\n').slice(0, -1).join('\n') : 'No job played yet.');
  show();
  const el = section('Played jobs', [
    row([
      button('Copy played jobs', () => copyText(diary.text(), 'Copied. Paste it in the chat.')),
      button('Forget them', () => (diary.clear(), show())),
    ]),
    lines,
  ]);
  el.addEventListener('toggle', show);
  return el;
}
