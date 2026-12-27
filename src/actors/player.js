// Plays one character without the game: a scripted take, a recorded clip, or a state held still. For the bench, films and checks.
import { clipLength } from './mix.js';
import { startOf } from './hero/takes.js';
const TICK = 1 / 60;
const SETTLE = 30; // frames to let cloth hang before a take begins

export class Player {
  /** what: { take } for a character with takes, or { clip }; ang, bag, eyes: held for the whole time */
  constructor(actor, what) {
    this.a = actor;
    this.def = actor.def;
    this.what = what;
    this.restart();
  }
  get length() {
    return this.what.clip ? clipLength(this.what.clip) : this.def.takes[this.what.take].time;
  }
  restart() {
    this.a.memory = null;
    this.a.posed = false;
    this.a.facing = null;
    this.a.turn = 0;
    this.p = startOf(this.what.ang);
    this.hold();
    this.frame = 0;
    for (let i = 0; i < SETTLE; i++) this.def.pose(this.a, this.p, TICK, 0);
  }
  hold() {
    const { bag, eyes, clip } = this.what;
    if (bag !== undefined) this.p.bag = bag;
    if (eyes) this.p.eyes = eyes;
    if (clip) Object.assign(this.p, { clip, clipT: (this.frame || 0) * TICK });
  }
  /** Runs to a time; back in time means from the start again. each(actor, time): after every frame. */
  seek(t, each) {
    const to = Math.round(t / TICK);
    if (to < this.frame - 1) this.restart();
    while (this.frame <= to) {
      if (!this.what.clip) this.def.takes[this.what.take].at(this.frame * TICK, TICK, this.p);
      this.hold();
      this.def.pose(this.a, this.p, TICK, this.p.dead);
      each?.(this.a, this.frame * TICK);
      this.frame++;
    }
    return this.a;
  }
}
