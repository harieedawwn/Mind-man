// The end panel's short look back: plays the last pictures of the job again. Reads game.history, steps no rules.
export function makeLookBack(game, view) {
  let now = null; // { list, t, loop, shown }
  return {
    get on() {
      return !!now;
    },
    stop: () => (now = null),
    start(ticks, loop) {
      now = { list: game.history.slice(-ticks), t: 0, loop, shown: 0 };
      view().reset();
    },
    /** The picture to draw, or null when it is over. */
    picture(dt) {
      if (!now) return null;
      const { list } = now;
      const i = Math.floor(now.t * 60);
      now.t += dt;
      if (!list.length || i >= list.length + 45) {
        view().reset();
        if (!now.loop || !list.length) return (now = null);
        now.t = 0;
        now.shown = 0;
        return list[0].S;
      }
      const at = Math.min(i, list.length - 1);
      for (; now.shown <= at; now.shown++) view().events(list[now.shown].ev);
      return list[at].S;
    },
  };
}
