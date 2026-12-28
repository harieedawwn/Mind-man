// The solid form of the pictures: gear, goods and relics cut out of thick plate from their 32 x 32 drawings, tools and changes struck as
// medals with their picture on the face. For what rises from a chest and what stands on the shelves.
import * as T from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { build, moved, tube } from './pile.js';

/** base, inner tone, dark mark: the leading colours of ui/home/emblem.js. */
const COLOURS = {
  goods: ['#d3924f', '#8f5a30', '#3a2413'],
  gear: ['#35a58c', '#f0b83e', '#143f3a'],
  relic: ['#e2d6c2', '#a98be0', '#3b2c52'],
};
const loader = new SVGLoader();
const cut = new Map();
/** Parts of a drawing as thick shapes, one unit high and wide, about its middle. */
function cutOut(type, icon) {
  if (cut.has(icon)) return cut.get(icon);
  const { paths } = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg">${icon}</svg>`);
  const parts = paths.map((path) => {
    const mark = path.userData.node.getAttribute('class');
    const level = mark === 't' ? 1 : mark === 'd' ? 2 : 0;
    const depth = [6, 7.4, 8.2][level];
    const geo = new T.ExtrudeGeometry(SVGLoader.createShapes(path), { depth, bevelEnabled: false, curveSegments: 5 });
    geo
      .translate(-16, -16, -depth / 2)
      .rotateX(Math.PI)
      .scale(1 / 32, 1 / 32, 1 / 32); // y goes down in a drawing
    return { geo, c: COLOURS[type][level], thin: level > 0 };
  });
  cut.set(icon, parts);
  return parts;
}
const faces = new Map();
/** A picture as a texture. It arrives a moment later; the medal is blank until then. */
function printed(art, key) {
  if (faces.has(key)) return faces.get(key);
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const image = new Image();
  image.onload = () => {
    canvas.getContext('2d').drawImage(image, 0, 0, 256, 256);
    map.needsUpdate = true;
  };
  image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">${art}</svg>`)}`;
  const face = new T.MeshBasicMaterial({ map });
  faces.set(key, face);
  return face;
}
const FACE = new T.CircleGeometry(0.44, 28);
/** The parts of a thing that is cut from plate, to be built into something larger. */
export const plate = (type, icon) => cutOut(type, icon);
const RIM = () => tube('#c79a4a', 0.5, 0.5, 0.13, 20, 0, 0, 0, Math.PI / 2);
function faceOf(art, key) {
  const face = new T.Mesh(FACE.clone(), printed(art, key));
  face.position.z = 0.068;
  return face;
}
export const medal = (art, key) => build([RIM()]).add(faceOf(art, key));
/** Many at once, their rims in one piece. all: [{ art, key, x, y, z, s }] */
export function medals(all) {
  const g = build(all.flatMap(({ x, y, z, s }) => moved([RIM()], x, y, z, 0, s)));
  for (const { art, key, x, y, z, s } of all) {
    const face = faceOf(art, key);
    face.position.set(x, y, z + 0.068 * s);
    face.scale.setScalar(s);
    g.add(face);
  }
  return g;
}
/** what: { type, icon, key }. One metre high; faces z. */
export const figure = ({ type, icon, key }) => (type === 'tool' || type === 'change' ? medal(icon, key) : build(cutOut(type, icon)));
