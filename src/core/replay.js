// A whole job as a short text: how it started plus what the player did, tick by tick. Paste it after ?dev&replay=
// Packed with a small adaptive coder: common things (keep running straight) cost a fraction of a bit.
import { hashState } from './hash.js';
import { IDLE } from './input.js';
const PREFIX = 'MM';
const VERSION = 2; // 1: without the loadout. It still plays: three first tools, nothing worn
const MOVE = 1;
const FOCUS = 2;
const ACT = 3;
const DIRS = 64;
const LEVELS = 8;

/* ---------- recording ---------- */
export class Recorder {
  /** setup: the job, { place (id), seed, heat, conditions?, loadout? } */
  constructor(setup) {
    this.setup = setup;
    this.ticks = 0;
    this.changes = [];
    this.move = 0;
    this.focus = false;
  }
  /** Call once for every step, with the same input. */
  add(input) {
    const tick = this.ticks++;
    if (input.move !== this.move) this.changes.push({ tick, kind: MOVE, move: (this.move = input.move) });
    if (input.focus !== this.focus) {
      this.focus = input.focus;
      this.changes.push({ tick, kind: FOCUS });
    }
    for (const act of input.acts) this.changes.push({ tick, kind: ACT, act });
  }
  code(g) {
    return encode(this, hashState(g));
  }
}
/** Gives back the inputs of a decoded recording, one per call, then null. */
export function playback(rec) {
  let tick = 0;
  let i = 0;
  let move = 0;
  let focus = false;
  return () => {
    if (tick >= rec.ticks) return null;
    let acts = IDLE.acts;
    for (; i < rec.changes.length && rec.changes[i].tick === tick; i++) {
      const c = rec.changes[i];
      if (c.kind === MOVE) move = c.move;
      else if (c.kind === FOCUS) focus = !focus;
      else acts = [...acts, c.act];
    }
    tick++;
    return { move, focus, acts };
  };
}

/* ---------- the coder: guesses each bit from what the same place held before ---------- */
class Coder {
  constructor(bytes) {
    this.reading = !!bytes;
    this.bytes = bytes || [];
    this.pos = 0;
    this.lo = 0;
    this.hi = 0xffffffff;
    this.odds = new Map();
    this.code = 0;
    if (bytes) for (let i = 0; i < 4; i++) this.code = this.code * 256 + this.next();
  }
  next() {
    return this.bytes[this.pos++] ?? 0;
  }
  bit(ctx, value) {
    const seen = this.odds.get(ctx) || { p: 32768, n: 0 };
    const mid = this.lo + Math.floor(((this.hi - this.lo) * seen.p) / 65536);
    const one = this.reading ? this.code <= mid : !!value;
    if (one) this.hi = mid;
    else this.lo = mid + 1;
    seen.n = Math.min(seen.n + 1, 22);
    seen.p = Math.round(seen.p + ((one ? 65400 : 136) - seen.p) / (seen.n + 1.5));
    this.odds.set(ctx, seen);
    while (Math.floor(this.lo / 16777216) === Math.floor(this.hi / 16777216)) {
      if (!this.reading) this.bytes.push(Math.floor(this.lo / 16777216));
      else this.code = (this.code % 16777216) * 256 + this.next();
      this.lo = (this.lo % 16777216) * 256;
      this.hi = (this.hi % 16777216) * 256 + 255;
    }
    return one ? 1 : 0;
  }
  /** A number of fixed width. */
  bits(ctx, width, value) {
    let node = 1;
    for (let i = width - 1; i >= 0; i--) node = node * 2 + this.bit(`${ctx}:${node}`, (value >>> i) & 1);
    return node - 2 ** width;
  }
  /** Any whole number from 0; small ones are cheap. */
  count(ctx, value) {
    const v = this.reading ? 0 : value + 1;
    let width = 0;
    while (this.bit(`${ctx}w${width}`, !this.reading && v >= 2 ** (width + 1))) width++;
    let out = 1;
    for (let i = width - 1; i >= 0; i--)
      out = out * 2 + this.bit(`${ctx}${width}.${i}${i === width - 1 ? '' : out & 1}`, Math.floor(v / 2 ** i) % 2);
    return out - 1;
  }
  signed(ctx, value) {
    const n = this.count(ctx, value < 0 ? -value * 2 - 1 : value * 2);
    return n % 2 ? -(n + 1) / 2 : n / 2;
  }
  text(value) {
    const n = this.count('len', value?.length);
    let out = '';
    for (let i = 0; i < n; i++) out += String.fromCharCode(this.bits('chr', 7, value?.charCodeAt(i)));
    return out;
  }
  finish() {
    let lo = this.lo;
    for (let i = 0; i < 4; i++) {
      this.bytes.push(Math.floor(lo / 16777216));
      lo = (lo % 16777216) * 256;
    }
    while (this.bytes.at(-1) === 0) this.bytes.pop();
    return this.bytes;
  }
}

/** The same walk through the data writes or reads, so the two can never disagree. */
function run(c, rec, version = VERSION) {
  const out = { setup: {}, changes: [] };
  out.setup.place = c.text(rec?.setup.place);
  out.setup.seed = c.count('seed', rec?.setup.seed);
  out.setup.heat = c.count('heat', rec?.setup.heat);
  if (version > 1) kit(c, out.setup, rec?.setup);
  out.ticks = c.count('ticks', rec?.ticks);
  out.hash = c.bits('hash', 16, rec && rec.hash >>> 16) * 65536 + c.bits('hash2', 16, rec && rec.hash & 65535);
  const n = c.count('n', rec?.changes.length);
  const names = [];
  let last = { tick: 0, kind: 0 };
  let dir = 0;
  let level = 0;
  for (let i = 0; i < n; i++) {
    const ch = rec?.changes[i];
    const tick = last.tick + c.count(`gap${last.kind}`, ch && ch.tick - last.tick);
    const kind = c.bits(`kind${last.kind}`, 2, ch?.kind);
    const next = { tick, kind };
    if (kind === MOVE) {
      const newLevel = c.bits(`level${level}`, 4, ch?.move && ((ch.move - 1) % LEVELS) + 1);
      if (newLevel) dir = (dir + c.bits('turn', 6, ch && (Math.floor((ch.move - 1) / LEVELS) - dir + DIRS) % DIRS)) % DIRS;
      level = newLevel;
      next.move = level ? dir * LEVELS + level : 0;
    } else if (kind === ACT) next.act = act(c, names, ch?.act);
    out.changes.push(next);
    last = next;
  }
  return out;
}
/** A list of any length: each(value) reads or writes one entry. */
function list(c, values, each) {
  const n = c.count('list', values?.length);
  return Array.from({ length: n }, (_, i) => each(values?.[i]));
}
/** Conditions and loadout, when the job had them. */
function kit(c, out, setup) {
  const word = (v) => c.text(v);
  if (c.bit('conditions', !!setup?.conditions)) out.conditions = list(c, setup?.conditions, word);
  if (!c.bit('loadout', !!setup?.loadout)) return;
  const l = setup?.loadout;
  const tools = list(c, l?.tools, word);
  const pairs = list(c, l && Object.entries(l.changes), (v) => [c.text(v?.[0]), c.text(v?.[1])]);
  const gear = list(c, l?.gear, (v) => ({ id: c.text(v?.id), grade: c.bits('grade', 3, v?.grade) }));
  out.loadout = { tools, changes: Object.fromEntries(pairs), gear, relics: list(c, l?.relics, word) };
}
function act(c, names, value) {
  const size = c.count('args', value?.length);
  const out = [];
  for (let i = 0; i < size; i++) {
    const v = value?.[i];
    if (!c.bit(`str${i}`, typeof v === 'string')) {
      out.push(c.signed(`arg${i}`, v));
      continue;
    }
    const known = c.count('name', value && (names.includes(v) ? names.indexOf(v) : names.length));
    if (known === names.length) names.push(c.text(v));
    out.push(names[known]);
  }
  return out;
}

export function encode(rec, hash = 0) {
  const c = new Coder();
  run(c, { ...rec, setup: rec.setup, changes: rec.changes, ticks: rec.ticks, hash });
  const text = btoa(String.fromCharCode(...c.finish()));
  return `${PREFIX}${VERSION}.${text.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`;
}
/** Finds the code inside any pasted text. Returns { setup, ticks, hash, changes }. */
export function decode(text) {
  const found = /MM(\d+)\.([\w-]+)/.exec(text);
  if (!found) throw new Error('no replay code in this text');
  const version = Number(found[1]);
  if (version > VERSION) throw new Error('it was made by a newer version of the game');
  const raw = atob(found[2].replaceAll('-', '+').replaceAll('_', '/'));
  return run(new Coder(Uint8Array.from(raw, (ch) => ch.charCodeAt(0))), null, version);
}
