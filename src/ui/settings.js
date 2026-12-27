// The settings: one list of rows, built from the table below. Changing one saves it and hands it to apply(), which makes it true.
import { SETTINGS } from '../core/save.js';
import { $, element } from './dom.js';
import { ICONS, svg } from './icons.js';

const steps = (...list) => list;
/** [key, name, choices as [value, label], or 'switch', or 'volume'] */
const GROUPS = [
  [
    ['quality', 'Quality', steps(['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'])],
    ['fps', 'Frame limit', steps([0, 'Auto'], [30, '30'], [60, '60'], [90, '90'], [120, '120'])],
    ['shake', 'Screen shake', steps([0, 'Off'], [0.5, 'Half'], [1, 'Full'])],
    ['calm', 'Reduce flashes', 'switch'],
    ['contrast', 'Strong warnings', 'switch'],
  ],
  [
    ['sound', 'Sound', 'volume'],
    ['music', 'Music', 'volume'],
    ['ui', 'Interface', 'volume'],
    ['vibration', 'Vibration', 'switch'],
    ['size', 'Button size', steps([0.85, 'S'], [1, 'M'], [1.15, 'L'])],
    ['side', 'Buttons on the', steps(['left', 'Left'], ['right', 'Right'])],
    ['aimHelp', 'Aim help', 'switch'],
  ],
];

/** apply(values, changed keys). onReport: copies the bug report. canBuzz: hides the switch where nothing can vibrate. */
export function makeSettings({ save, apply, onReport, canBuzz }) {
  const values = save.data.settings;
  const refresh = [];
  function set(changes) {
    Object.assign(values, changes);
    save.set({ settings: values });
    apply(values, Object.keys(changes));
    for (const f of refresh) f();
  }
  function control(key, kind, name) {
    if (kind === 'volume') {
      const input = element('input', { type: 'range', min: 0, max: 1, step: 0.05 });
      input.setAttribute('aria-label', name);
      input.oninput = () => set({ [key]: Number(input.value) });
      refresh.push(() => {
        input.value = values[key];
        input.style.setProperty('--at', values[key]);
      });
      return input;
    }
    if (kind === 'switch') {
      const b = element('button', { className: 'switch' });
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-label', name);
      b.onclick = () => set({ [key]: !values[key] });
      refresh.push(() => b.setAttribute('aria-checked', values[key]));
      return b;
    }
    const row = element('div', { className: 'choice', role: 'group' });
    row.setAttribute('aria-label', name);
    for (const [value, label] of kind) {
      const b = element('button', { textContent: label, onclick: () => set({ [key]: value }) });
      b.dataset.value = value;
      refresh.push(() => b.setAttribute('aria-pressed', values[key] === value));
      row.append(b);
    }
    return row;
  }
  const rows = (group) =>
    group
      .filter(([key]) => key !== 'vibration' || canBuzz)
      .map(([key, name, kind]) => {
        const row = element('div', { className: 'row' }, element('span', { textContent: name }), control(key, kind, name));
        row.dataset.set = key;
        return row;
      });
  const reset = element('button', { id: 'reset', textContent: 'Reset settings', onclick: () => set({ ...SETTINGS }) });
  const report = element('button', { id: 'report', textContent: 'Copy bug report', onclick: onReport });
  const close = element('button', { id: 'settings-close', className: 'disc', innerHTML: svg(ICONS.close), onclick: () => api.close() });
  close.setAttribute('aria-label', 'Close settings');
  $('settings').append(
    close,
    element('div', { className: 'sheet' }, ...GROUPS.map((g) => element('div', {}, ...rows(g))), element('footer', {}, report, reset)),
  );
  for (const f of refresh) f();
  const api = {
    values,
    set,
    get on() {
      return !$('settings').hidden;
    },
    open: () => ($('settings').hidden = false),
    close: () => ($('settings').hidden = true),
  };
  return api;
}
