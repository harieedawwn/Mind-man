// Between two jobs: what a finished job changes, the way home, the next door. Connects what he owns (growth), the job (game.js), the den and the page.
import { jobFor, leave, mend, settle } from './growth/index.js';
import { makeHome } from './ui/home/index.js';
import { hidePanel, panel } from './ui/words.js';

/** The one record of what he owns: read it, change it with do(), and it is on the device. */
export function makeStore(save, seed = (Math.random() * 1e9) | 0) {
  let owned = mend(save.data.owned, seed);
  return {
    get owned() {
      return owned;
    },
    /** Runs a function of growth. False when it was not possible and nothing changed. */
    do(action, ...what) {
      const next = action(...what, owned);
      if (next === owned) return false;
      this.put(next);
      return true;
    },
    reread() {
      save.reread();
      owned = mend(save.data.owned, seed);
    },
    put(next) {
      owned = next;
      save.set({ owned });
    },
  };
}

/** Made before the first picture, because it knows which job stands behind the title; open(view) then furnishes the den.
 *  fresh(change): starts the picture of another job. look(): shows the last seconds again. */
export function makeEvening({ save, game, audio, fresh, look }) {
  const store = makeStore(save);
  const choice = { place: 'vault', conditions: [], heat: 0, grudge: false };
  const job = () => jobFor({ ...choice, seed: store.owned.jobs ? undefined : 0 }, store.owned); // the first job is the one built by hand
  let home = null;

  /** To the door and through it. The same job again when he never finished it. */
  function go() {
    store.do(leave, job());
    home.leave();
    hidePanel();
    fresh(() => game.start(store.owned.job));
    choice.grudge = false; // that was one job
  }
  function goHome(from) {
    hidePanel();
    home.enter(from);
  }
  return {
    store,
    open: (view) => (home = makeHome({ store, den: view.den, say: (k) => audio.say(k), go, choice })),
    get home() {
      return home;
    },
    go,
    goHome,
    /** He plays in another tab too. A job that runs here goes on; it pays only if it was not finished over there. */
    elsewhere() {
      store.reread();
      if (home.on) home.visit(null);
    },
    /** The job whose picture stands behind the title. */
    prepare: () => game.start(job()),
    /** From the title: home, or straight to the job for somebody who has never been there. */
    begin: () => (store.owned.jobs ? goHome() : go()),
    /** The job is over, either way. */
    end() {
      const { g } = game;
      const before = store.owned;
      const out = g.state === 'out';
      store.do(settle, {
        out,
        chests: g.carried,
        seconds: Math.round(g.t),
        felled: g.stats.breaks,
        place: game.place,
        heat: g.heat,
        seed: g.seed,
      });
      save.set({ best: Math.max(save.data.best, out ? g.bag : 0) });
      const now = store.owned;
      const brought = now.chests.length - before.chests.length;
      if (out) return goHome({ brought, coin: before.coin });
      const safe = new Set([...now.chests, ...(now.lost || [])].map((c) => c.seed));
      const again = ['again', 'Another job', go];
      const den = ['den', 'Home', () => goHome({ brought })];
      const first = !before.jobs; // the first time he should see where the chests go
      panel({
        cause: g.cause,
        lost: g.carried.filter((c) => !safe.has(c.seed)).map((c) => c.kind),
        waits: brought,
        main: first ? den : again,
        other: first ? again : den,
        alt: ['look', 'See it again', look],
      });
    },
  };
}
