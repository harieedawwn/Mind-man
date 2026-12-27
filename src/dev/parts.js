// Plain controls for the dev page: button, toggle, slider, choice, section.
import { element } from '../ui/dom.js';

export const button = (label, onclick) => element('button', { type: 'button', textContent: label, onclick });
export const row = (children) => element('div', { className: 'dev-row' }, ...children);
export function toggle(label, on, change) {
  const b = button(label, () => {
    on = !on;
    b.setAttribute('aria-pressed', on);
    change(on);
  });
  b.setAttribute('aria-pressed', on);
  return b;
}
export function slider(label, min, max, step, value, change) {
  const input = element('input', { type: 'range', min, max, step, value });
  const shown = element('output', { textContent: value });
  const s = { el: element('label', { className: 'dev-slider' }, element('span', { textContent: label }), input, shown), value };
  s.set = (v) => {
    s.value = v;
    input.value = v;
    shown.textContent = v;
    change(v);
  };
  input.addEventListener('input', () => s.set(Number(input.value)));
  return s;
}
/** options: [value, label][]. */
export function choice(label, options, change) {
  const select = element('select', {}, ...options.map(([value, text]) => element('option', { value, textContent: text })));
  select.addEventListener('change', () => change(select.value));
  return element('label', { className: 'dev-slider' }, element('span', { textContent: label }), select);
}
export function section(title, children) {
  const d = element('details', {}, element('summary', { textContent: title }), ...children);
  d.open = title === 'Play' || title === 'Rooms';
  return d;
}
