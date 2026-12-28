// One rule per scene, read like a sentence:
//   scene('A ram stuns himself on a column', (s) => s.room('two-columns').guard('ram', 41, 6).hero(41, 14).run(6).saw('crash'));
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, step, packAim, packMove, Recorder, PLACES, IDLE, TOOLS } from '../../src/rules.js';
import { watch } from '../bots/watch.js';

class Scene {
  constructor() {
    this.setup = { place: 'bench', seed: 1, heat: 0 };
    this.events = [];
    this.acts = [];
    this.move = 0;
    this.focus = false;
    this.begin();
  }
  begin() {
    this.g = newRun({ ...this.setup, place: PLACES[this.setup.place] });
    this.rec = new Recorder(this.setup);
    this.check = watch();
  }
  place(id) {
    this.setup.place = id;
    this.begin();
    return this;
  }
  /** Stand at the entry of a room of the bench (content/rooms/bench). */
  room(id) {
    this.do(
      'jump',
      this.g.level.rooms.findIndex((r) => r.id === id),
    );
    return this.tick();
  }
  /** A guard at (x, y), already awake. The last one is this.q. A job alone means the one of the Watch, who has the first blow of his job. */
  guard(who, x, y) {
    const type = who.includes('.') || who === 'warden' ? who : `${who}.watch`;
    this.do('spawn', type, Math.round(x * 100), Math.round(y * 100)).tick();
    this.q = this.g.guards.at(-1);
    return this;
  }
  hero(x, y) {
    return this.do('move', -1, Math.round(x * 100), Math.round(y * 100)).tick();
  }
  /** Carry the last guard to (x, y). */
  takeGuard(x, y) {
    return this.do('move', this.q.id, Math.round(x * 100), Math.round(y * 100)).tick();
  }
  /** As if he carried crates of this worth. */
  carry(...worth) {
    this.g.carried = worth.map((v, i) => ({ kind: 'crate', v, seed: i }));
    this.g.bag = this.g.value = worth.reduce((a, b) => a + b, 0);
    return this;
  }
  do(...act) {
    const [what, id] = act;
    if (what === 'cast' && TOOLS[id] && !this.g.loadout.tools.includes(id)) this.acts.push(['carry', 2, id]); // he has what the scene needs
    this.acts.push(act);
    return this;
  }
  /** Carry a tool with a change on it. */
  change(tool, change) {
    if (!this.g.loadout.tools.includes(tool)) this.do('carry', 2, tool);
    return this.do('fit', tool, change).tick();
  }
  wear(id, grade = 1) {
    return this.do('wear', id, grade).tick();
  }
  /** Use a tool, aimed at a point if one is given. */
  tool(id, x, y) {
    const { p } = this.g;
    return this.do('cast', id, x === undefined ? -1 : packAim(x - p.x, y - p.y)).tick();
  }
  walk(x, y) {
    this.move = packMove(x, y);
    return this;
  }
  hold(focus) {
    this.focus = focus;
    return this;
  }
  tick() {
    const input = { ...IDLE, move: this.move, focus: this.focus, acts: this.acts };
    this.acts = [];
    this.rec.add(input);
    step(this.g, input);
    const problem = this.check(this.g);
    this.events.push(...this.g.ev.map((e) => ({ ...e, t: this.g.t })));
    this.g.ev.length = 0;
    if (problem) this.fail(problem);
    return this;
  }
  /** Real seconds. */
  run(seconds) {
    for (let n = Math.round(seconds * 60); n > 0; n--) this.tick();
    return this;
  }
  /** Until something is true, or fail after some seconds. */
  until(what, seconds = 10) {
    for (let n = seconds * 60; n > 0 && !what(this); n--) this.tick();
    return what(this) ? this : this.fail(`never happened within ${seconds}s: ${what}`);
  }
  saw(k, type) {
    return this.events.some((e) => e.k === k && (!type || e.type === type)) ? this : this.fail(`no event ${k}${type ? ` of ${type}` : ''}`);
  }
  didNotSee(k, type) {
    return this.events.some((e) => e.k === k && (!type || e.type === type)) ? this.fail(`event ${k} happened`) : this;
  }
  expect(what) {
    return what(this) ? this : this.fail(`expected ${what}`);
  }
  fail(why) {
    assert.fail(`${why}\n?dev&replay=${this.rec.code(this.g)}`);
  }
}
export const scene = (name, play) => test(name, () => void play(new Scene()));
/** A rule that is known to be broken. It runs and is reported, but does not turn the check red. */
scene.broken = (name, why, play) => test(name, { todo: why }, () => void play(new Scene()));
