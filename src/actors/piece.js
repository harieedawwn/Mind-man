// The part of his armour that comes off: flies, bounces once and lies there, while he walks on. Drawn with the materials of the body.
import * as T from 'three';
const FALL = 9;
const m = new T.Matrix4();
const q = new T.Quaternion();
const spin = new T.Quaternion();
const axis = new T.Vector3();
const size = new T.Vector3();

/**
 * A body in three: worn whole, what is left of it, and the piece that falls; all share their points.
 * off: [[from, to, spare]] in the index; spare: not on him before it falls, because something else shows it.
 */
export function split(g, index, off) {
  const line = g.userData.contour || g;
  const cut = (geo, keep) => {
    const out = new T.BufferGeometry();
    for (const name in geo.attributes) out.setAttribute(name, geo.attributes[name]);
    return out.setIndex(index.filter((_, i) => keep(off.find(([from, to]) => i >= from && i < to))));
  };
  const pair = (keep) => ({ skin: cut(g, keep), line: cut(line, keep) });
  return { whole: pair((o) => !o || !o[2]), torn: pair((o) => !o), piece: pair((o) => !!o) };
}

export class Piece {
  /** from: the geometry pair { skin, line } in the resting body. */
  constructor(actor, from, paint) {
    this.a = actor;
    this.mat = paint.body();
    const box = new T.Box3();
    const p = new T.Vector3();
    const { index, attributes } = from.skin;
    const count = new Map(); // which bone it hangs on
    for (const i of index.array) {
      box.expandByPoint(p.fromBufferAttribute(attributes.position, i));
      const b = attributes.skinIndex.getX(i);
      count.set(b, (count.get(b) || 0) + 1);
    }
    this.bone = [...count].sort((x, y) => y[1] - x[1])[0][0];
    this.middle = box.getCenter(new T.Vector3());
    box.getSize(size);
    this.thick = Math.min(size.x, size.y, size.z) / 2;
    this.flat = new T.Vector3(+(size.x / 2 === this.thick), +(size.y / 2 === this.thick), +(size.z / 2 === this.thick)); // lies on this side
    this.one = new T.Bone(); // all bones of its skeleton are this one, so it is stiff
    this.one.matrixAutoUpdate = false;
    const bones = actor.sk.bones.map(() => this.one);
    const skeleton = new T.Skeleton(bones, bones.map(() => new T.Matrix4())); // prettier-ignore
    this.g = new T.Group();
    for (const [geo, mat] of [
      [from.skin, this.mat],
      [from.line, paint.line],
    ]) {
      const mesh = new T.SkinnedMesh(geo, mat);
      mesh.bind(skeleton, new T.Matrix4());
      mesh.frustumCulled = false;
      mesh.castShadow = mat === this.mat;
      this.g.add(mesh);
    }
    this.off = this.g.visible = false;
    this.at = new T.Vector3();
    this.v = new T.Vector3();
    this.turn = new T.Quaternion();
  }
  /** Off it comes, from where it is now. */
  start() {
    const { a } = this;
    a.g.updateMatrixWorld(true);
    m.multiplyMatrices(a.sk.bones[this.bone].matrixWorld, a.sk.boneInverses[this.bone]);
    this.at.copy(this.middle).applyMatrix4(m);
    m.decompose(axis, this.turn, size);
    const side = a.facing + (this.middle.x < -0.05 ? -1.9 : 1.9);
    this.v.set(Math.sin(side) * 1.9, 3.2, Math.cos(side) * 1.9);
    this.rest = new T.Quaternion().setFromUnitVectors(this.flat, axis.set(0, 1, 0));
    this.bounced = 0;
    this.off = this.g.visible = true;
    this.step(0);
  }
  step(dt) {
    if (!this.off) return;
    const floor = this.thick * this.a.g.scale.x + 0.03;
    if (this.bounced < 3 && dt) {
      this.v.y -= FALL * dt;
      this.at.addScaledVector(this.v, dt);
      if (this.at.y <= floor && this.v.y < 0) {
        this.at.y = floor;
        this.bounced++;
        this.v.set(this.v.x * 0.45, this.bounced < 3 ? -this.v.y * 0.32 : 0, this.v.z * 0.45);
      }
      if (!this.bounced) this.turn.premultiply(spin.setFromAxisAngle(axis.set(this.v.z, 0.4, -this.v.x).normalize(), dt * 9));
      else this.turn.slerp(this.rest, 1 - Math.exp(-dt * 14));
    }
    size.setScalar(this.a.g.scale.x);
    m.makeTranslation(-this.middle.x, -this.middle.y, -this.middle.z);
    this.one.matrixWorld.compose(this.at, q.copy(this.turn), size).multiply(m);
  }
}
