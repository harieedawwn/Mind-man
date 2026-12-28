// The hideout as a screen: which station he stands at, what can be pressed, his coin, the next thing to look forward to, the door.
// The room itself is drawn by view/home (den); what he owns changes only through store.do().
import { TOOLS } from '../../core/registry.js';
import * as growth from '../../growth/index.js';
import { element } from '../dom.js';
import { ICONS, svg } from '../icons.js';
import { disc, face, makePurse, picture, row, stepFace } from './bits.js';
import { STATIONS, bought, wares } from './stations.js';
import { makeUnbox } from '../unbox/index.js';
const WAIT = 0.9; // seconds after he has put the chests down

/** say(cue): a sound. go(): he leaves for a job. choice: { place, conditions, heat, grudge }, kept while the page is open. */
export function makeHome({ store, den, say, go, choice }) {
  const root = document.getElementById('home');
  const part = (id, tag = 'div', props = {}) => {
    const el = element(tag, { id, ...props });
    root.append(el);
    return el;
  };
  root.innerHTML = '';
  const spots = part('spots');
  const purse = makePurse(part('purse'), say);
  const next = part('next', 'button', { className: 'disc' });
  const corner = part('home-corner', 'nav', { className: 'corner' });
  corner.innerHTML = '<button data-full class="disc"></button><button data-open="settings" class="disc" aria-label="Settings"></button>';
  const kit = part('kit');
  const sheet = part('station', 'aside');
  const finds = part('finds');
  const back = part('back', 'button', { className: 'disc', innerHTML: svg(ICONS.close), ariaLabel: 'Back to the room' });
  const leave = part('leave', 'button', { className: 'disc go', innerHTML: picture('job'), ariaLabel: 'Go on a job' });
  let on = false;
  let at = null; // the station he stands at
  let state = {}; // what is chosen on this station's sheet
  let words = null;
  let soon = 0; // until the first chest is opened by itself
  const unbox = makeUnbox({
    store,
    table: den.table,
    say,
    el: finds,
    paid: () => purse.set(store.owned.coin),
    done: () => visit(null),
  });

  /** What the sheets may use. */
  const app = {
    get owned() {
      return store.owned;
    },
    get state() {
      return state;
    },
    choice,
    tell: (e) => (words = e),
    said: () => words && element('p', { className: 'said' }, element('b', { textContent: words.name }), words.line),
    with(changes) {
      Object.assign(state, changes);
      draw();
    },
    act(sound, ...what) {
      if (store.do(...what)) say(`home.${sound}`);
      draw();
    },
    buy(offer) {
      if (!store.do(growth.buy, offer.id)) return;
      say('home.buy');
      den.show(store.owned, { ghost: ghost(), fresh: offer.id });
      draw();
    },
    refuse(el) {
      say('home.no');
      el.animate?.(
        [0, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        240,
      );
    },
    choose(changes) {
      Object.assign(choice, changes);
      say('home.wear');
      draw();
    },
  };

  const canPay = () => growth.offers(store.owned).filter((o) => !o.item && o.price <= store.owned.coin);
  /** The step that waits as a drawing in the room: the cheapest he can pay, else the next one. */
  const ghost = () => canPay()[0]?.id || growth.goal(store.owned)?.id || null;

  function spotButtons() {
    spots.replaceChildren(
      ...Object.entries(STATIONS).map(([id, [name]]) => {
        const b = element('button', { className: 'spot' });
        b.dataset.station = id;
        b.setAttribute('aria-label', name);
        b.onclick = () => visit(id);
        return b;
      }),
    );
  }
  function placeSpots() {
    for (const b of spots.children) {
      const r = den.spot(b.dataset.station);
      Object.assign(b.style, { left: `${r.x - r.w / 2}px`, top: `${r.y - r.h / 2}px`, width: `${r.w}px`, height: `${r.h}px` });
    }
  }
  /** The one thing to do now: chests, then something he can pay, then the door. */
  function mark() {
    const { owned } = store;
    const paid = canPay();
    const chests = owned.chests.length + (owned.bench ? 1 : 0);
    const now = chests
      ? 'bench'
      : growth.merges(owned).length
        ? 'merge'
        : paid[0] && growth.offers(owned).find((o) => o.id === paid[0].id).station;
    for (const b of spots.children) {
      const { station } = b.dataset;
      b.classList.toggle('now', station === now);
      const n = station === 'bench' ? chests : 0;
      const pays = !chests && paid[0] && station === now && now !== 'merge' ? paid[0].price : 0;
      b.innerHTML = n ? `<em>${n}</em>` : pays ? `<em class="pay">${picture('coin')}${pays}</em>` : '';
    }
    leave.classList.toggle('now', !now);
    leave.classList.toggle('later', chests > 0);
    const to = paid[0] || growth.goal(owned);
    next.hidden = !to || !!at;
    if (!to) return;
    next.innerHTML = stepFace(to.id);
    next.style.setProperty('--fill', Math.min(1, owned.coin / to.price));
    next.classList.toggle('full', owned.coin >= to.price);
    next.setAttribute('aria-label', `Next: ${to.price} coin`);
    next.onclick = () => visit(to.station);
  }
  function drawKit() {
    const { worn, gear } = store.owned;
    const tools = worn.tools.map((id, slot) =>
      disc(face({ type: 'tool', id }), TOOLS[id].name, () => visit('tools', { slot }), {
        extra: { carries: id },
        pips: worn.changes[id] ? 1 : 0,
      }),
    );
    const wears = worn.gear.map((g) => disc(face({ type: 'gear', id: g.id }), 'Gear', () => visit('wardrobe'), { pips: g.grade }));
    const bare = !wears.length && Object.keys(gear).length;
    kit.replaceChildren(
      row(tools),
      row(wears, bare && disc(face({ type: 'gear', id: Object.keys(gear)[0] }), 'Gear', () => visit('wardrobe'), { dim: true })),
    );
  }
  function draw() {
    const { owned } = store;
    purse.set(owned.coin);
    const busy = at === 'bench' && !!unbox.mode;
    root.dataset.at = busy ? 'opening' : at || 'room';
    back.hidden = !at || busy;
    leave.hidden = busy;
    sheet.hidden = !at || busy;
    if (at && !busy) {
      const [name, content] = STATIONS[at];
      const top = sheet.scrollTop;
      sheet.replaceChildren(
        element('h2', { textContent: name }),
        ...content(app).filter(Boolean),
        ...wares(app, at),
        bought(app, at) || '',
      );
      sheet.scrollTop = top;
    }
    drawKit();
    mark();
  }
  function visit(id, chosen = {}) {
    unbox.stop();
    at = id;
    state = chosen;
    words = null;
    if (sheet) sheet.scrollTop = 0;
    den.look(id);
    const { chests, bench } = store.owned;
    if (id === 'bench' && (chests.length || bench)) {
      den.look('opening');
      unbox.start();
    } else den.show(store.owned, { ghost: ghost() });
    draw();
  }
  root.addEventListener('pointerdown', (e) => at === 'bench' && unbox.mode && e.target.closest('button') === null && unbox.press());
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, unbox.release);
  back.onclick = () => visit(null);
  leave.onclick = () => go();
  spotButtons();

  return {
    get on() {
      return on;
    },
    get at() {
      return at;
    },
    unbox,
    draw,
    visit,
    /** back: he comes home from a job, with that many chests more. */
    enter({ coin, brought = 0 } = {}) {
      on = true;
      root.hidden = false;
      document.body.classList.add('home');
      purse.set(coin ?? store.owned.coin, true);
      den.enter(store.owned, brought, ghost());
      visit(null);
      soon = brought ? WAIT : 0;
      placeSpots();
    },
    leave() {
      on = false;
      unbox.stop();
      at = null;
      root.hidden = true;
      document.body.classList.remove('home');
    },
    /** Escape, or the phone's back button. False when there is nothing left to close. */
    back() {
      if (!at || unbox.mode === 'open' || unbox.mode === 'give') return !!at;
      visit(null);
      return true;
    },
    frame(dt) {
      purse.frame(dt);
      unbox.frame(dt);
      if (soon > 0 && !at && den.settled && (soon -= dt) <= 0) visit('bench');
      for (const k of den.draw(dt * unbox.pace, dt)) say(k);
      if (!at) placeSpots();
    },
  };
}
