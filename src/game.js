// One running job: steps the rules at a fixed 60 Hz, records the input, keeps the last seconds for the replay panel.
// Knows no page and no drawing. main.js connects it to them.
import { newRun, step, snapshot, blend, Recorder, playback, decode, makeLoadout, hashState, PLACES, TICK } from './rules.js';
const KEEP = 360; // ticks remembered for the end panel
const MOST = 6; // ticks caught up per frame; a slower device slows down instead of jumping

export function makeGame({ place = 'vault' } = {}) {
  const game = { place, speed: 1, history: [], live: null, tape: null, loadout: undefined }; // loadout: what the next job starts with
  let before = null;
  let now = null;
  let owed = 0;
  let lastKept = 0;

  function begin(setup) {
    game.setup = setup;
    game.g = newRun({ ...setup, place: PLACES[setup.place] });
    game.rec = new Recorder(setup);
    game.forget();
  }
  /** Start a new job. Every job has its own seed. */
  game.start = ({ heat = 0, seed = (Math.random() * 1e6) | 0, conditions = [], loadout = game.loadout } = {}) => {
    game.tape = null;
    begin({ place: game.place, seed, heat, ...(conditions.length && { conditions }), loadout: makeLoadout(loadout) });
  };
  /** Clears what the picture remembers, after a new run, a retry or a jump. */
  game.forget = () => {
    before = null;
    now = snapshot(game.g);
    owed = 0;
    game.history = [];
    lastKept = game.g.t;
  };
  /** Plays a pasted code instead of the player. */
  game.load = (code) => {
    const tape = decode(code);
    if (!PLACES[tape.setup.place]) throw new Error(`the code is from an unknown place: ${tape.setup.place}`);
    game.place = tape.setup.place;
    begin(tape.setup);
    game.tape = { ...tape, next: playback(tape), done: false, same: null };
  };
  game.code = () => game.rec.code(game.g);

  /** One tick with this input. Returns its events. */
  game.tick = (input, aim = null) => {
    const { g } = game;
    step(g, input);
    game.rec.add(input);
    const ev = g.ev;
    g.ev = [];
    before = now;
    now = snapshot(g, aim);
    keep({ S: now, ev });
    return ev;
  };
  /** One picture per tick of game time: in slow time and hit stops the newest replaces the last one. */
  function keep(shot) {
    const list = game.history;
    const t = game.g.t;
    if (list.length && t - lastKept < TICK * 0.9) list.push({ S: shot.S, ev: [...list.pop().ev, ...shot.ev] });
    else {
      list.push(shot);
      lastKept = t;
    }
    if (list.length > KEEP) list.shift();
  }
  /** Real time passes: runs as many ticks as are due. read() gives the player's input, waiting() says a command is queued. */
  game.advance = (dt, { read, waiting, aim }) => {
    const events = [];
    owed = Math.min(owed + dt * game.speed, TICK * MOST);
    if (waiting() && game.g.state !== 'play') owed = Math.max(owed, TICK);
    while (owed >= TICK) {
      owed -= TICK;
      const tape = game.tape;
      if (tape) {
        const input = tape.next();
        if (!input) {
          if (!tape.done) Object.assign(tape, { done: true, same: hashState(game.g) === tape.hash });
          break;
        }
        events.push(...game.tick(input));
      } else if (game.g.state === 'play' || waiting()) events.push(...game.tick(read(), aim()));
    }
    return events;
  };
  /** Runs a loaded code up to a tick without drawing. */
  game.skipTo = (tick) => {
    while (game.rec.ticks < tick) {
      const input = game.tape.next();
      if (!input) break;
      game.tick(input);
    }
  };
  game.picture = () => blend(before, now, game.speed ? owed / TICK : 1);
  return game;
}
