// The sound decisions without a browser: every event has a cue or a stated silence, and what gives way to what.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { EVENTS } from '../../src/core/events.js';
import { GUARDS } from '../../src/rules.js';
import { MATERIAL, cueFor, cues, UI_CUES } from '../../src/audio/cues.js';
import { heardFrom, makeMixer, MOST_LOUD, SLOW_RATE } from '../../src/audio/mixer.js';
import { MUSIC, musicFor } from '../../src/audio/music.js';
import SOUNDS from '../../src/audio/sounds.json' with { type: 'json' };
const MOODS = ['calm', 'curious', 'hunting', 'furious', 'shaken'];
const here = { dx: 0, dy: 0, wall: false, slow: false };
const starts = (orders) => orders.filter((o) => o.do === 'start');
const BY_GUARD = ['notice', 'spot', 'lose', 'wake', 'signal', 'felled', 'windup', 'commit', 'strike', 'break'];

test('every event has a sound that exists, or a stated reason for silence', () => {
  for (const k of Object.keys(EVENTS)) {
    const types = BY_GUARD.includes(k) || k === 'mood' ? Object.keys(GUARDS).filter((id) => !id.includes('.')) : [undefined];
    for (const type of types) {
      for (const mood of k === 'mood' ? MOODS : [undefined]) {
        const cue = cueFor({ k, type, mood });
        const name = [k, mood, type].filter(Boolean).join('.');
        assert.ok(cue, `${name} has no cue`);
        if (cue.why) assert.ok(cue.why.length > 20, `${name}: say why it is silent`);
        else assert.ok(starts(makeMixer().hear({ k, type, mood, id: 1, ang: 0 }, here, 1)).length, `${name} is not heard`);
      }
    }
  }
  for (const c of [...Object.values(cues()), ...Object.values(UI_CUES)])
    if (c.sound) assert.ok(SOUNDS[c.sound], `${c.id}: no sound ${c.sound}`);
});
test('no two guards share a sound for what they think and do', () => {
  for (const k of ['notice', 'spot', 'lose', 'windup', 'commit', 'strike']) {
    const used = Object.keys(GUARDS)
      .filter((id) => !id.includes('.'))
      .map((type) => cueFor({ k, type }).sound);
    assert.equal(new Set(used).size, used.length, k);
  }
});
test('at most two loud things at once, and danger to the hero stays', () => {
  const m = makeMixer();
  const ids = {};
  const quieter = [];
  for (const e of [
    { k: 'seal' },
    { k: 'break', type: 'ram', id: 2 },
    { k: 'felled', type: 'ram', id: 2 },
    { k: 'strike', type: 'headsman', id: 1 },
    { k: 'hurt' },
  ]) {
    const orders = m.hear(e, here, 1);
    for (const o of starts(orders)) ids[o.sound] = o;
    quieter.push(...orders.filter((o) => o.do === 'level').map((o) => o.id));
  }
  assert.equal(m.loudAt(1.1), MOST_LOUD);
  assert.equal(ids.hurt.gain, 1);
  assert.equal(ids['strike.headsman'].gain, 1);
  assert.ok(!quieter.includes(ids.hurt.id) && !quieter.includes(ids['strike.headsman'].id));
  assert.ok(quieter.includes(ids.seal.id) || ids.seal.gain < 1);
});
test('chests in a row climb and a blow brings them back down', () => {
  const m = makeMixer();
  const pick = (t) => starts(m.hear({ k: 'loot' }, here, t))[0];
  const row = [1, 2, 3, 4].map(pick);
  assert.deepEqual(row.map((o) => o.sound), ['chest1', 'chest2', 'chest3', 'chest3']); // prettier-ignore
  assert.ok(row[3].rate > row[2].rate);
  m.hear({ k: 'hurt' }, here, 5);
  assert.equal(pick(6).sound, 'chest1');
  assert.equal(pick(60).sound, 'chest1', 'a long pause ends the row');
});
test('repeats change the take, never the pitch', () => {
  const m = makeMixer();
  const row = [1, 2, 3].map((t) => starts(m.hear({ k: 'step' }, here, t))[0]);
  assert.ok(row.every((o) => o.rate === 1));
  assert.equal(new Set(row.map((o) => o.offset)).size, 3);
});
test('distance, side and stone dull a sound; slow time slows it', () => {
  const near = heardFrom(2, 0, false);
  const far = heardFrom(-14, 0, false);
  const behind = heardFrom(2, 0, true);
  assert.ok(far.gain < near.gain && far.cut < near.cut && far.pan < 0 && near.pan > 0);
  assert.ok(behind.gain < near.gain && behind.cut < near.cut);
  const e = { k: 'windup', type: 'ram', id: 1 };
  assert.equal(starts(makeMixer().hear(e, { ...here, slow: true }, 1))[0].rate, SLOW_RATE);
});
test('a fixed aim ends the wind-up of that guard only; a crash ends the charge that points the same way', () => {
  const m = makeMixer();
  const id = (e, t) => starts(m.hear(e, here, t))[0].id;
  const one = id({ k: 'windup', type: 'ram', id: 1 }, 1);
  id({ k: 'windup', type: 'headsman', id: 2 }, 1.1);
  const stopped = (orders) => orders.filter((o) => o.do === 'stop').map((o) => o.id);
  assert.deepEqual(stopped(m.hear({ k: 'commit', type: 'ram', id: 1 }, here, 1.4)), [one]);
  const east = id({ k: 'strike', type: 'ram', id: 1, ang: 3.1 }, 2);
  id({ k: 'strike', type: 'ram', id: 3, ang: 1.5 }, 2.1);
  assert.deepEqual(stopped(m.hear({ k: 'crash', ang: -3.1 }, here, 2.6)), [east]);
});
test('music states are known and silent, and the moment picks one', () => {
  assert.ok(Object.values(MUSIC).every((f) => f === null));
  const g = { state: 'play', prize: false, room: 1, guards: [{ room: 1, st: 'idle', mind: { mood: 'calm' } }] };
  assert.equal(musicFor(g), 'sneak');
  g.guards[0].mind.mood = 'hunting';
  assert.equal(musicFor(g), 'hunted');
  assert.equal(musicFor({ ...g, prize: true }), 'escape');
});
test('sound files stay under 2.5 MB and the credits name every recording in them', () => {
  const size = readdirSync('assets/sfx').reduce((a, f) => a + statSync(`assets/sfx/${f}`).size, 0);
  assert.ok(size < 2.5e6, `${size} bytes`);
  const credits = readFileSync('assets/CREDITS.md', 'utf8');
  const make = readFileSync('lab/sound/make.py', 'utf8');
  for (const [, id] of make.matchAll(/(?<![\d.])(\d{6})(?![\d.])/g))
    assert.ok(credits.includes(`/s/${id}/`), `freesound ${id} is not credited`);
  for (const f of readdirSync('assets/sfx')) assert.ok(credits.includes(f), `${f} is not credited`);
  assert.ok(existsSync('assets/sfx/quarry.mp3'));
});
test('a family is heard under a guard who minds you, never under his blow', () => {
  const heard = (k, family, more) =>
    starts(makeMixer().hear({ k, type: 'ram', id: 1, family, ang: 0, ...more }, here, 1)).map((o) => o.sound);
  const under = Object.keys(MATERIAL).map((f) => heard('spot', f).join());
  assert.equal(new Set(under).size, 3);
  assert.ok(under.every((s) => s.startsWith('spot.ram,')));
  for (const f of Object.keys(MATERIAL)) for (const k of ['windup', 'commit', 'strike']) assert.deepEqual(heard(k, f), [`${k}.ram`]);
  assert.deepEqual(heard('wake', 'plinths', { stir: true }), ['wake']);
});
