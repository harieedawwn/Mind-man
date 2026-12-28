// The stations where he changes what he takes along: tool wall, wardrobe, merge table. See stations.js.
import { GEAR, TOOLS } from '../../core/registry.js';
import * as growth from '../../growth/index.js';
import { element } from '../dom.js';
import { STEP, disc, face, has, item, row, stepFace, told } from './bits.js';

export function tools(app) {
  const { owned, state } = app;
  const { worn } = owned;
  const slot = (state.slot ??= 0);
  const carried = worn.tools[slot];
  const put = (id) => {
    const next = [...worn.tools];
    const at = next.indexOf(id);
    if (at >= 0) next[at] = next[slot];
    next[slot] = id;
    app.act('wear', growth.equip, { tools: next });
  };
  const fitted = owned.changes.filter((id) => id.startsWith(`${carried}.`));
  return [
    row(
      worn.tools.map((id, i) =>
        item(app, { type: 'tool', id }, { on: i === slot, kind: 'big', extra: { slot: i } }, () => app.with({ slot: i })),
      ),
    ),
    owned.tools.length > 3 &&
      row(
        owned.tools
          .filter((id) => !worn.tools.includes(id))
          .map((id) => item(app, { type: 'tool', id }, { extra: { put: id } }, () => put(id))),
      ),
    fitted.length &&
      row(
        fitted.map((id) => {
          const change = id.split('.')[1];
          const on = worn.changes[carried] === change;
          return item(app, { type: 'change', id }, { on, extra: { fit: id } }, () =>
            app.act('wear', growth.equip, { changes: { [carried]: on ? null : change } }),
          );
        }),
      ),
    app.said(),
    has(owned, 'blueprint') &&
      wishes(
        app,
        'blueprint',
        'tool',
        Object.keys(TOOLS).filter((id) => !owned.tools.includes(id)),
      ),
    has(owned, 'pattern-book') && wishes(app, 'pattern-book', 'changes', owned.tools),
  ];
}
/** Naming what should turn up: a row of tools behind the picture of the step that allows it. */
function wishes(app, step, key, ids) {
  const { owned } = app;
  const good = ids.filter((id) => owned.wish[key] === id || growth.wish({ [key]: id }, owned) !== owned);
  if (!good.length) return null;
  const list = good.map((id) =>
    disc(face({ type: 'tool', id }), TOOLS[id].name, () => app.act('wear', growth.wish, { [key]: owned.wish[key] === id ? null : id }), {
      on: owned.wish[key] === id,
      extra: { wish: id },
    }),
  );
  return element('div', { className: 'wish' }, told(stepFace(step), STEP[step]), row(list));
}

export function wardrobe(app) {
  const { owned } = app;
  const { worn } = owned;
  const rows = growth.slots(owned).map((slot) => {
    const mine = Object.keys(owned.gear).filter((id) => GEAR[id].slot === slot);
    return row(
      mine.map((id) => {
        const grade = owned.gear[id].findLastIndex((n) => n > 0) + 1;
        const on = worn.gear.some((g) => g.id === id);
        const what = on ? { off: slot } : { gear: [{ id, grade }] };
        return item(app, { type: 'gear', id }, { on, pips: grade, extra: { wear: id } }, () => app.act('wear', growth.equip, what));
      }),
    );
  });
  const outfits =
    has(owned, 'outfits') &&
    row(
      owned.outfits.map((o, i) =>
        element(
          'span',
          { className: 'outfit' },
          disc(
            o ? face({ type: 'tool', id: o.tools[0] }) : stepFace('outfits'),
            `Outfit ${i + 1}`,
            () => o && app.act('wear', growth.equip, { outfit: i }),
            {
              dim: !o,
              on: !!o && JSON.stringify(o) === JSON.stringify(worn),
            },
          ),
          element('button', { className: 'word', textContent: 'Save', onclick: () => app.act('wear', growth.remember, i) }),
        ),
      ),
    );
  return [...rows, app.said(), outfits];
}

export function merge(app) {
  const { owned, state } = app;
  const can = growth.merges(owned).map((m) => {
    const one = (id, grade) => element('span', { className: 'disc', innerHTML: face({ type: 'gear', id }) }, pipsOf(grade));
    const go = disc(face({ type: 'gear', id: m.id }), `Merge ${GEAR[m.id].name}`, () => app.act('merge', growth.merge, m), {
      pips: m.grade + 1,
      kind: 'big gold',
      extra: { merge: m.id },
    });
    return element('div', { className: 'line three' }, one(m.id, m.grade), one(m.id, m.grade), one(m.with || m.id, m.grade), go);
  });
  return [...can, has(owned, 'recast') && recast(app, state), app.said()];
}
const pipsOf = (n) => element('i', { className: 'pips', innerHTML: '<u></u>'.repeat(n) });
/** Two pieces of one place and grade, then the one they become. */
function recast(app, state) {
  const { owned } = app;
  const picked = (state.recast ||= []);
  const same = (a, b) => a.grade === b.grade && GEAR[a.id].slot === GEAR[b.id].slot;
  const have = Object.entries(owned.gear).flatMap(([id, n]) => n.flatMap((many, i) => Array(Math.min(2, many)).fill({ id, grade: i + 1 })));
  const pairs = have.filter((a, i) => have.some((b, j) => j !== i && same(a, b)));
  if (!pairs.length) return null;
  const used = [...picked];
  const shown = pairs.map((g) => {
    const at = used.findIndex((p) => p.id === g.id && p.grade === g.grade);
    if (at >= 0) used.splice(at, 1);
    const pick = () => {
      if (at >= 0)
        picked.splice(
          picked.findIndex((p) => p.id === g.id && p.grade === g.grade),
          1,
        );
      else if (!picked.length || (picked.length < 2 && same(picked[0], g))) picked.push(g);
      else state.recast = [g];
      app.with({});
    };
    return item(app, { type: 'gear', id: g.id }, { on: at >= 0, pips: g.grade }, pick);
  });
  const into =
    picked.length === 2 &&
    row(
      Object.values(GEAR)
        .filter((e) => e.slot === GEAR[picked[0].id].slot)
        .map((e) =>
          item(app, { type: 'gear', id: e.id }, { pips: picked[0].grade, kind: 'gold' }, () => {
            state.recast = [];
            app.act('merge', growth.recast, picked, e.id);
          }),
        ),
    );
  return element('div', { className: 'wish' }, told(stepFace('recast'), STEP.recast), row(shown), into || '');
}
