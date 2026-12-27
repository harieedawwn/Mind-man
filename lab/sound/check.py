#!/usr/bin/env python3
"""Measures the published sound files. python3 lab/sound/check.py [sheet prefix]
loud: K-weighted loudest 100 ms; on: ms until 50% of peak; ring: longest narrow tone 250-2900 Hz; tone: share of the body's
energy in one moving partial under 800 Hz, with how far it slides; phone: loudness left above 300 Hz."""
import sys, os, json, subprocess, numpy as np
from make import loud, filt, SR
D = os.path.dirname(os.path.abspath(__file__)); M = json.load(open(f'{D}/sounds.json')); IMPACT = 'blow crash seal burst hit hurt lid'.split()
def dec(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def tone(y):
    b = y[:int(.3 * SR)]; N, H = 4096, 512; f = np.fft.rfftfreq(N, 1 / SR); b = np.pad(b, (0, SR)); hits = tot = 0; fr = []
    P = [np.abs(np.fft.rfft(b[i:i + 2048] * np.hanning(2048), N)) ** 2 for i in range(0, int(.25 * SR), H)]
    for p in P:
        q = p.copy(); q[(f < 35) | (f > 800)] = 0; k = q.argmax(); hits += p[max(0, k - 3):k + 4].sum(); tot += p.sum(); fr.append((f[k], p[k]))
    top = max(e for _, e in fr); fr = [x for x, e in fr if e > top * .05]
    return hits / tot * 100, (fr[0] / fr[-1]) if fr else 1
def ring(y):
    N, H = 1024, 256; f = np.fft.rfftfreq(N, 1 / SR); m = np.pad(y, (N // 2, N)); S = np.abs([np.fft.rfft(m[i:i + N] * np.hanning(N)) for i in range(0, len(y), H)]).T
    d = 20 * np.log10(S + 1e-9); top = d.max(); best = (0, 0)
    for b in np.where((f >= 400) & (f <= 2900))[0]:
        r = np.r_[max(0, b - 8):b - 2, b + 3:b + 9]; t = (d[b] - np.median(d[r], 0) > 18) & (d[b] > top - 24) & (d[b] >= d[b - 1]) & (d[b] >= d[b + 1]); run = 0
        for v in t:
            run = run + 1 if v else 0
            if run > best[0]: best = (run, f[b])
    return best[0] * H / SR * 1000, best[1], d
if __name__ == '__main__':
    avg = {}
    for c in 'abc':
        y = dec(f'{D}/{c}.mp3'); off = np.argmax(np.abs(y[:SR // 4])) / SR - .1; tiles = []; print(f'\n{c}: {len(y)/SR:.0f} s, {sum(os.path.getsize(f"{D}/{c}{e}") for e in (".mp3","-room.mp3"))/1e6:.2f} MB')
        for ev, T in M[c]['events'].items():
            R = []
            for a, d in T:
                x = y[int((a + off) * SR):int((a + d + off) * SR)]; t, sl = tone(x); r, rf, sp = ring(x); e = np.abs(x); cen = np.abs(np.fft.rfft(x)) ** 2; fq = np.fft.rfftfreq(len(x), 1 / SR)
                R.append((d, e.max(), loud(x), np.argmax(e > e.max() * .5) / SR * 1000, (fq * cen).sum() / cen.sum(), r, rf, t, sl, loud(filt(x, 'high', 300, 4)))); tiles.append((ev, sp))
            m = np.array(R); w = m[m[:, 5].argmax()]; t = m[m[:, 7].argmax()]; fl = []
            if w[5] > 45: fl.append('RING')
            if ev in IMPACT and t[7] > 55 and abs(np.log2(t[8])) > .25: fl.append('GLIDE')
            if ev in IMPACT and t[7] > 60: fl.append('TONAL')
            if m[:, 1].max() >= .99: fl.append('CLIP')
            if (m[:, 2] - m[:, 9]).max() > 8: fl.append('PHONE-THIN')
            print(f'{ev:8} x{len(T)} {m[:,0].mean():.2f}s peak {m[:,1].max():.2f} loud {m[:,2].min():.1f}..{m[:,2].max():.1f} on {m[:,3].max():4.0f} cen {m[:,4].mean():5.0f} ring {w[5]:3.0f}@{w[6]:4.0f} tone {t[7]:2.0f}% x{t[8]:.2f} phone {m[:,9].mean():.1f} {" ".join(fl)}')
            avg.setdefault(ev, []).append(m[:, 2].mean())
        if len(sys.argv) > 1:
            import cv2; out = []; last = None
            for ev, sp in tiles:
                im = np.clip((sp - sp.max() + 65) / 65 * 255, 0, 255).astype(np.uint8)[:300][::-1]; wd = min(240, max(8, int(im.shape[1] * 256 / SR * 130)))
                im = cv2.applyColorMap(cv2.resize(im, (wd, 100), interpolation=cv2.INTER_AREA), 2 + 11); t = np.zeros((118, 244, 3), np.uint8); t[18:, :wd] = im; cv2.putText(t, ev, (3, 13), 0, .45, (255,) * 3, 1); out.append(t)
            while len(out) % 6: out.append(np.zeros_like(out[0]))
            cv2.imwrite(f'{sys.argv[1]}{c}.png', np.vstack([np.hstack(out[i:i + 6]) for i in range(0, len(out), 6)]))
    print('\nspread between directions, dB:', {k: round(max(v) - min(v), 1) for k, v in avg.items()})
