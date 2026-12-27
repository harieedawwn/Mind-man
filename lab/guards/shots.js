// The browser side of shots.mjs: draws one picture per call.
import { ACTORS } from '../../src/actors/index.js';
import { Puppet, dress, makeStage } from './stage.js';
import { OUTLINES } from './outlines.js';
import { CASTS } from './casts/index.js';
const stage = makeStage({ preserveDrawingBuffer: true });
document.body.append(stage.gl.domElement);
const defs = Object.fromEntries(OUTLINES.map((o) => [`outline ${o.job} ${o.name}`, dress(o.job, `outline ${o.job} ${o.name}`, o.shape)]));
for (const c of CASTS) for (const g of c.guards) defs[g.def.id] = g.def;
Object.assign(defs, ACTORS);
window.names = () => ({
  outlines: OUTLINES.map((o) => `outline ${o.job} ${o.name}`),
  casts: CASTS.map((c) => c.guards.map((g) => g.def.id)),
});
window.triangles = (id) => {
  const { a } = new Puppet(defs[id]);
  const count = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  let n = 0;
  for (const g of [a.def.shape()].flat()) n += count(g);
  a.decor?.traverse((o) => o.isMesh && !o.userData.line && (n += count(o.geometry)));
  return n;
};
/** shot: { who: [[id, x, y, ang?], ...], mood, t, w, h, ...draw() of stage.js } */
window.shoot = ({ who, mood = 'calm', t = 1.4, w = 300, h = 300, ...view }) => {
  const list = who.map(([id, x, y, ang = 1.05]) => Object.assign(new Puppet(defs[id], { x, y, ang }), { mood }));
  for (const p of list) for (let i = 0; i < t * 60; i++) p.step(1 / 60);
  stage.cast(list);
  stage.size(w, h);
  stage.draw(view);
  return stage.gl.domElement.toDataURL('image/png');
};
window.ready = true;
