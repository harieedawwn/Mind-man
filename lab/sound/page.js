// The listening page: one recorded job through the game's own mixer and graph, every cue on a pad, and the verdict to copy.
// Bundled in place by build.mjs, because it uses the game's code.
import '../../src/rules.js'; // registers the guards
import { makeGraph } from '../../src/audio/graph.js';
import { makeMixer } from '../../src/audio/mixer.js';
import { loadSounds } from '../../src/audio/player.js';
import JOB from './job.json';
import { drawMap } from './map.js';
import { makeVerdict } from './verdict.js';
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const AHEAD = 0.15; // seconds events are scheduled before they are due
const GUARDS = {
  headsman: ['Headsman', 'phiến đá kéo lê'],
  ram: ['Ram', 'móng guốc trên sỏi'],
  shade: ['Shade', 'cát chảy'],
  lodestar: ['Lodestar', 'sỏi lăn dồn lại'],
};
const PHASES = {
  notice: 'Nghi ngờ',
  spot: 'Thấy mình',
  windup: 'Lấy đà',
  commit: 'Khoá hướng',
  strike: 'Ra đòn',
  temper: 'Bị lừa',
  lose: 'Mất dấu',
};
const REST = {
  'Đòn mượn và chiến lợi phẩm': {
    chest: 'Sáu rương liên tiếp',
    trick: 'Lừa trúng 4 lần liền',
    crash: 'Ram đâm sầm',
    seal: 'Ấn đá vỡ',
    felled: 'Lính gục hẳn',
    prize: 'Lấy báu vật',
    out: 'Thoát ra',
  },
  'Mình và đồ nghề': {
    step: 'Bước chân',
    graze: 'Né sát',
    hurt: 'Trúng đòn',
    dead: 'Gục',
    focus: 'Vào chậm',
    unfocus: 'Ra khỏi chậm',
    swap: 'Swap',
    barrier: 'Barrier',
    plant: 'Cắm neo',
    recall: 'Về neo',
  },
  'Hầm đá': {
    door: 'Cửa mở',
    shut: 'Phòng sập lại',
    wake: 'Tượng tỉnh dậy',
    signal: 'Gọi đồng bọn',
    far: 'Đòn chém ở xa',
    wall: 'Đòn chém sau tường',
  },
};

let ctx = null;
let sounds = null;
let run = null; // the job while it plays: { mixer, graph, t0, i, timer }
let start = 0;

/** Schedules the job's events up to a time. Returns the orders, for measuring. */
function feed(r, until) {
  const all = [];
  for (; r.i < JOB.events.length && JOB.events[r.i].t < until; r.i++) {
    const e = JOB.events[r.i];
    const at = r.t0 + e.t;
    const orders = r.mixer.hear(e, { dx: e.dx, dy: e.dy, wall: !!e.wall, slow: !!e.slow }, at);
    r.graph.run(orders);
    if (e.k === 'focus' || e.k === 'unfocus') r.graph.slow(e.k === 'focus', at);
    all.push(...orders);
  }
  return all;
}
function open() {
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  ctx ??= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  return ctx.state === 'running' ? null : ctx.resume();
}
const now = () => (run ? ctx.currentTime - run.t0 : start);
function stop(at = now()) {
  if (run) {
    const { master } = run.graph.bus;
    clearInterval(run.timer);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    setTimeout(() => master.disconnect(), 200);
  }
  run = null;
  start = at >= JOB.seconds ? 0 : Math.max(0, at);
  $('#at').value = start;
  $('#go').textContent = start ? 'Nghe tiếp' : 'Nghe ván chơi';
}
function play() {
  const first = JOB.events.findIndex((e) => e.t >= start);
  run = { mixer: makeMixer(), graph: makeGraph(ctx, sounds), t0: ctx.currentTime + 0.08 - start, i: first < 0 ? JOB.events.length : first };
  run.timer = setInterval(() => {
    feed(run, now() + AHEAD);
    if (now() > JOB.seconds + 2) stop(0);
  }, 40);
  $('#go').textContent = 'Dừng';
}
$('#go').onclick = async () => {
  const wait = open();
  if (run) return stop();
  if (wait) await wait;
  play();
};
$('#at').max = JOB.seconds;
$('#at').oninput = () => {
  const to = Number($('#at').value);
  const was = !!run;
  stop(to);
  if (was) play();
};
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !ctx) return;
  if (run) stop();
  ctx.suspend();
});

// ---- pads
const cut = { k: 'strike', type: 'headsman', id: 1 };
/** Pads that are more than one event: [seconds, event, place]. */
const LISTS = {
  chest: [0, 0.5, 1, 1.5, 2, 2.5].map((t) => [t, { k: 'loot' }]),
  trick: [0, 0.7, 1.4, 2.1].map((t) => [t, { k: 'break', type: 'headsman', id: 1 }]),
  far: [[0, cut, { dx: 14 }]],
  wall: [[0, cut, { dx: 6, wall: true }]],
  'strike.ram': [
    [0, { k: 'strike', type: 'ram', id: 1, ang: 0 }, { dx: -8 }],
    ...Array.from({ length: 9 }, (_, i) => [0.3 + i * 0.13, { k: 'hoof', ang: 0 }, { dx: -7 + i * 1.6 }]),
    [1.5, { k: 'crash', ang: 0 }, { dx: 8 }],
  ],
};
function eventsOf(id) {
  if (LISTS[id]) return LISTS[id];
  const [k, type] = id.split('.');
  if (k === 'temper') return [[0, { k: 'mood', mood: type === 'lodestar' ? 'shaken' : 'furious', type, id: 1 }]];
  return [[0, { k, type, id: type && 1, ang: 0 }]];
}
const mixers = {}; // one per pad, so a second press gives the next take
let padGraph = null;
async function pad(id, button) {
  const wait = open();
  if (wait) await wait;
  if (run) stop();
  padGraph ??= makeGraph(ctx, sounds);
  const mixer = LISTS[id] ? makeMixer() : (mixers[id] ??= makeMixer());
  for (const [t, e, at] of eventsOf(id)) padGraph.run(mixer.hear(e, { dx: 0, dy: 0, ...at }, ctx.currentTime + 0.01 + t));
  button.classList.add('hit');
  setTimeout(() => button.classList.remove('hit'), 140);
}

// ---- page
const verdict = makeVerdict(el, $('#copy'), $('#out'));
function group(title, about, list) {
  const box = el('div', { className: 'say', hidden: true });
  const pads = el('div', { className: 'pads' });
  for (const [id, name, long = name] of list) {
    const b = el('button', { className: 'pad', textContent: name, disabled: true });
    b.dataset.v = verdict.name(id, long);
    b.onclick = () => {
      pad(id, b);
      for (const o of document.querySelectorAll('.pad')) o.classList.toggle('open', o === b);
      for (const o of document.querySelectorAll('#rows .say')) o.hidden = true;
      verdict.ask(box, id, long, b);
    };
    pads.append(b);
  }
  $('#rows').append(el('h3', { textContent: title }), ...(about ? [el('p', { textContent: about })] : []), pads, box);
}
verdict.name('all', 'CẢ BỘ');
verdict.ask($('#whole'), 'all', 'Chấm cả ván');
for (const [type, [name, about]] of Object.entries(GUARDS)) {
  const list = Object.entries(PHASES).map(([k, label]) => [`${k}.${type}`, label, `${name} · ${label}`]);
  group(name, `Nhận ra nhờ: ${about}`, list);
}
for (const [title, list] of Object.entries(REST)) group(title, '', Object.entries(list));

(function loop() {
  const t = Math.max(0, now() - (run ? ctx.outputLatency || 0 : 0));
  drawMap($('#cv'), JOB, t, GUARDS);
  if (run) $('#at').value = t;
  requestAnimationFrame(loop);
})();
const ready = loadSounds('../../sfx').then((s) => {
  sounds = s;
  $('#go').disabled = false;
  $('#go').textContent = 'Nghe ván chơi';
  for (const b of document.querySelectorAll('.pad')) b.disabled = false;
});
ready.catch(() => ($('#go').textContent = 'Không tải được, hãy mở lại trang'));

/** For render.mjs: the whole job offline. Returns both ears and every order the mixer gave. */
window.__lab = {
  async render(rate = 44100) {
    await ready;
    const off = new OfflineAudioContext(2, Math.ceil((JOB.seconds + 2.5) * rate), rate);
    const orders = feed({ mixer: makeMixer(), graph: makeGraph(off, sounds), t0: 0.05, i: 0 }, Infinity);
    const out = await off.startRendering();
    return { orders, left: out.getChannelData(0), right: out.getChannelData(1) };
  },
};
