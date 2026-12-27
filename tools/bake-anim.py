"""Pack the CC0 human clips from mesh2motion into one small file. A new clip: add its file name to CLIPS and run
python3 tools/bake-anim.py <empty working folder> src/actors/anim.json
Files that are not in the folder are fetched; compressed ones (EXT_meshopt_compression) are unpacked with the decoder that three.js ships."""
import json, os, struct, subprocess, sys, base64, urllib.request, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
FROM = 'https://raw.githubusercontent.com/scottpetrovic/mesh2motion-app/main/static/assets/human/animations'
FPS = 24
CLIPS = """idle-a idle-sword idle-subtle run-stealth jog run-anime walk-formal walk-large walk-cautious crouch-idle
two-handed-overhead-slam two-handed-horizontal-swing shield-dash-rm attack-ground-pound angry dizzy tired-kneeling
hit-chest hit-knockback death-a pick-up overhandthrow spell-simple-enter spell-simple-idle spell-simple-exit spell-simple-shoot
two-hand-blast levitate-idle jump-attack land-three-point dual-wield-cross-slash zombie-rise kneel polearm-idle power-up""".split()
# rewrites every compressed buffer view of the given .glb files in place
UNPACK = """
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
await MeshoptDecoder.ready;
for (const file of process.argv.slice(1)) {
  const b = readFileSync(file);
  const n = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + n));
  const bin = b.subarray(28 + n);
  if (!j.extensionsRequired?.includes('EXT_meshopt_compression')) continue;
  const parts = [];
  let at = 0;
  for (const v of j.bufferViews) {
    const e = v.extensions?.EXT_meshopt_compression;
    const out = new Uint8Array(Math.ceil(v.byteLength / 4) * 4);
    const src = e || v;
    const raw = bin.subarray(src.byteOffset || 0, (src.byteOffset || 0) + src.byteLength);
    if (e) MeshoptDecoder.decodeGltfBuffer(out.subarray(0, e.count * e.byteStride), e.count, e.byteStride, raw, e.mode, e.filter);
    else out.set(raw);
    Object.assign(v, { buffer: 0, byteOffset: at });
    delete v.extensions;
    parts.push(out);
    at += out.length;
  }
  j.buffers = [{ byteLength: at }];
  j.extensionsRequired = j.extensionsUsed = undefined;
  let text = Buffer.from(JSON.stringify(j));
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
  const head = Buffer.alloc(20);
  [0x46546c67, 2, 28 + text.length + at, text.length, 0x4e4f534a].forEach((x, i) => head.writeUInt32LE(x, i * 4));
  const mid = Buffer.alloc(8);
  mid.writeUInt32LE(at, 0);
  mid.writeUInt32LE(0x004e4942, 4);
  writeFileSync(file, Buffer.concat([head, text, mid, ...parts]));
}
"""
os.makedirs(SRC, exist_ok=True)
for c in CLIPS:
    if not os.path.exists(f'{SRC}/{c}.glb'): urllib.request.urlretrieve(f'{FROM}/{c}.glb', f'{SRC}/{c}.glb')
subprocess.run(['node', '--input-type=module', '-e', UNPACK, *(os.path.abspath(f'{SRC}/{c}.glb') for c in CLIPS)], check=True, cwd=os.path.dirname(os.path.abspath(__file__)))
KEEP = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [b + s for s in ('_l', '_r') for b in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball')]
CT = {5126: ('f4', 4), 5123: ('u2', 2), 5122: ('i2', 2), 5121: ('u1', 1), 5120: ('i1', 1)}; NC = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}
def load(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
def acc(j, bin_, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t, s = CT[a['componentType']]; n = NC[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', s * n)
    r = np.array([np.frombuffer(bin_, t, n, o + k * st) for k in range(a['count'])]).astype('f8')
    return r / {'i2': 32767, 'i1': 127}.get(t, 1) if a.get('normalized') else r
j, _ = load(f'{SRC}/{CLIPS[0]}.glb'); N = j['nodes']; par = {c: i for i, n in enumerate(N) for c in n.get('children', [])}; idx = {n['name']: i for i, n in enumerate(N)}
bones = [{'n': b, 'p': KEEP.index(N[par[idx[b]]]['name']) if b != 'root' else -1, 't': [round(x, 5) for x in N[idx[b]].get('translation', [0, 0, 0])], 'q': [round(x, 5) for x in N[idx[b]].get('rotation', [0, 0, 0, 1])]} for b in KEEP]
def slerp(t, T, Q):
    i = np.clip(np.searchsorted(T, t) - 1, 0, max(0, len(T) - 2)); 
    if len(T) == 1: return Q[0]
    f = np.clip((t - T[i]) / max(1e-9, T[i + 1] - T[i]), 0, 1); a, b = Q[i], Q[i + 1]
    if a.shape[0] == 4 and a @ b < 0: b = -b
    r = a + (b - a) * f; return r / np.linalg.norm(r) if a.shape[0] == 4 else r
def qmat(q): x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
blob = b''; meta = {}
for c in CLIPS:
    j, b = load(f'{SRC}/{c}.glb'); a = j['animations'][0]; names = [n.get('name') for n in j['nodes']]; tr = {}
    for ch in a['channels']:
        s = a['samplers'][ch['sampler']]; tr[(names[ch['target']['node']], ch['target']['path'])] = (acc(j, b, s['input'])[:, 0], acc(j, b, s['output']))
    dur = max(v[0][-1] for v in tr.values()); n = max(2, int(round(dur * FPS)) + 1); q = np.zeros((n, len(KEEP), 4)); p = np.zeros((n, 3)); hand = []
    for f in range(n):
        t = dur * f / (n - 1); W = {}
        for i, B in enumerate(bones):
            q[f, i] = slerp(t, *tr[(B['n'], 'rotation')]) if (B['n'], 'rotation') in tr else B['q']
            pos = slerp(t, *tr[(B['n'], 'translation')]) if B['n'] in ('pelvis', 'root') and (B['n'], 'translation') in tr else np.array(B['t'])
            if B['n'] == 'root': pos = np.zeros(3)
            if B['n'] == 'pelvis': p[f] = pos
            R = qmat(q[f, i]); W[i] = (R, pos) if B['p'] < 0 else (W[B['p']][0] @ R, W[B['p']][0] @ pos + W[B['p']][1])
        hand.append(np.r_[W[KEEP.index('hand_r')][1], W[KEEP.index('pelvis')][1], W[KEEP.index('foot_l')][1]])
    meta[c] = {'o': len(blob), 'n': n, 'd': round(float(dur), 4)}
    blob += (np.clip(q, -1, 1) * 32767).round().astype('<i2').tobytes() + (np.clip(p, -4, 4) * 8000).round().astype('<i2').tobytes()
    h = np.array(hand); v = np.linalg.norm(np.diff(h[:, :3], axis=0), axis=1) * (n - 1) / dur
    print(f"{c:30s} {dur:.2f}s  hand top {dur*h[:,1].argmax()/(n-1):.2f}s y{h[:,1].max():.2f} | fastest {dur*v.argmax()/(n-1):.2f}s {v.max():.1f}m/s | hand low {dur*h[:,1].argmin()/(n-1):.2f}s y{h[:,1].min():.2f} | pelvis {h[:,4].min():.2f}-{h[:,4].max():.2f} dz {h[-1,5]-h[0,5]:.2f} foot z {h[:,8].min():.2f}..{h[:,8].max():.2f}")
json.dump({'fps': FPS, 'bones': bones, 'clips': meta, 'data': base64.b64encode(blob).decode()}, open(OUT, 'w'), separators=(',', ':'))
print(len(blob) // 1024, 'KB')
