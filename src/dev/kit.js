// The dev page gives him anything he can bring: every tool, change and piece. Lists come from the registries.
import { SLOTS } from '../content/gear/index.js';
import { GEAR, TOOLS } from '../core/registry.js';
import { element } from '../ui/dom.js';
import { button, choice, row, section } from './parts.js';
const GRADES = [1, 2, 3, 4];

export function kitSection({ act, game }) {
  let grade = 1;
  let slot = 0;
  const now = element('p');
  /** Changes the running job, as input, and what the next jobs start with. */
  function give(...a) {
    act(...a);
    game.loadout = structuredClone(game.g.loadout);
    show();
  }
  function show() {
    const { tools, changes, gear } = game.g.loadout;
    const own = tools.map((id) => TOOLS[id].name + (changes[id] ? ` (${TOOLS[id].changes.find((c) => c.id === changes[id]).name})` : ''));
    now.textContent = [...own, ...gear.map((w) => `${GEAR[w.id].name} ${w.grade}`)].join(', ');
  }
  function tool(t) {
    const { tools } = game.g.loadout;
    if (!tools.includes(t.id)) give('carry', (slot = (slot + 1) % tools.length), t.id);
  }
  function change(t, c) {
    tool(t);
    give('fit', t.id, game.g.loadout.changes[t.id] === c.id ? '' : c.id);
  }
  function piece(p) {
    const worn = game.g.loadout.gear.find((w) => w.id === p.id);
    give('wear', p.id, worn?.grade === grade ? 0 : grade);
  }
  const hint = (b, line) => Object.assign(b, { title: line });
  const pieces = SLOTS.map((where) => Object.values(GEAR).filter((p) => p.slot === where));
  const el = section('What he brings', [
    now,
    ...Object.values(TOOLS).map((t) =>
      row([
        hint(
          button(t.name, () => tool(t)),
          t.line,
        ),
        ...t.changes.map((c) =>
          hint(
            button(c.name, () => change(t, c)),
            c.line,
          ),
        ),
      ]),
    ),
    choice('Grade', GRADES.map((n) => [n, n]), (v) => (grade = Number(v))), // prettier-ignore
    ...pieces.map((list) =>
      row(
        list.map((p) =>
          hint(
            button(p.name, () => piece(p)),
            p.line,
          ),
        ),
      ),
    ),
  ]);
  el.addEventListener('toggle', show);
  return el;
}
