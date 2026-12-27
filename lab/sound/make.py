#!/usr/bin/env python3
"""Builds the three sound sets. python3 lab/sound/make.py <work dir outside the repo>; missing recordings are downloaded there (needs ffmpeg, numpy, scipy, soundfile).
Every sound is a stack of slices from CC0 recordings (source ids below, licences in assets/CREDITS.md).
Out: lab/sound/{a,b,c}.mp3 (all takes in one file), {a,b,c}-room.mp3 (recorded impulse response), sounds.json."""
import sys, os, re, time, json, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, lfilter
SR = 44100
W = sys.argv[1] if len(sys.argv) > 1 else ""; OUT = os.path.dirname(os.path.abspath(__file__)); used = {'a': set(), 'b': set(), 'c': set()}; cur = 'a'; cache = {}

def fetch():
    """every freesound id named below, as fs/<id>.mp3 and w/<id>.wav, and the Kenney pack"""
    os.makedirs(f'{W}/fs', exist_ok=True); os.makedirs(f'{W}/w', exist_ok=True)
    if not os.path.exists(f'{W}/src/ken'): subprocess.run(['git', 'clone', '-q', '--depth', '1', 'https://github.com/zuujis-cc0/opengameart-kenney-sound-effect', f'{W}/src/ken'], check=True)
    def one(i):
        m, w = f'{W}/fs/{i}.mp3', f'{W}/w/{i}.wav'
        if not os.path.exists(m):
            for n in range(5):  # the site refuses bursts
                h = subprocess.run(['curl', '-sL', '-m', '60', f'https://freesound.org/s/{i}/'], capture_output=True, text=True).stdout
                if 'data-mp3' in h: break
                time.sleep(3 + 4 * n)
            u = re.search(r'data-mp3="([^"]*/%s_\d+)-lq.mp3"' % i, h); assert u and 'publicdomain/zero' in h, f'{i}: not found or no longer CC0'
            subprocess.run(['curl', '-sfL', '-m', '60', u[1] + '-hq.mp3', '-o', m], check=True)
        if not os.path.exists(w): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', m, '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_f32le', w], check=True)
    with ThreadPoolExecutor(3) as ex: list(ex.map(one, sorted(set(re.findall(r'(?<![\d.])\d{5,6}(?![\d.])', open(__file__).read())) - {'44100'})))

def src(i):
    if i not in cache:
        if isinstance(i, int): y, _ = sf.read(f'{W}/w/{i}.wav')
        else:
            raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{W}/src/ken/50-rpg-sound-effects/RPGsounds_Kenney/OGG/{i}.ogg', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
            y = np.frombuffer(raw, '<f4')
        cache[i] = np.asarray(y, float)
    used[cur].add(i); return cache[i]
def filt(y, kind, f, order=2): return sosfiltfilt(butter(order, f, kind, fs=SR, output='sos'), np.pad(y, 400))[400:-400]
def loud(y):  # K-weighted, loudest 100 ms
    k = lfilter([1.5308, -2.6510, 1.1691], [1, -1.6637, .7126], y); k = lfilter([1, -2, 1], [1, -1.98917, .98920], k)
    n = SR // 10; e = np.cumsum(np.r_[0, k ** 2, np.zeros(n)]); return -.691 + 10 * np.log10((e[n:] - e[:-n]).max() / n + 1e-12)
db = lambda x: 10 ** (x / 20)

def L(i, t, dur, at=0., g=0., hp=0, lp=0, rate=1., fi=.002, fo=.08, d=0, rev=False, swell=0, snap=True):
    """slice of recording i: from t for dur seconds, placed at `at`, g dB, rate<1 = bigger, d = extra decay constant, swell = rising exponent"""
    y = src(i); a = int(t * SR)
    if snap:  # start 2 ms before the real attack
        lo = max(0, a - int(.015 * SR)); e = np.convolve(np.abs(y[lo:a + int(.06 * SR)]), np.ones(64) / 64, 'same')
        a = max(0, lo + int(np.argmax(e > e.max() * .3)) - 88)
    y = y[a:a + int(dur * SR)].copy()
    if rev: y = y[::-1].copy()
    if rate != 1:
        n = int(len(y) / rate); y = np.interp(np.arange(n) * rate, np.arange(len(y)), y)
    if hp: y = filt(y, 'high', hp)
    if lp: y = filt(y, 'low', lp)
    x = np.arange(len(y)) / SR
    if d: y *= np.exp(-x / d)
    if swell: y *= (x / x[-1]) ** swell
    f = min(len(y), max(1, int(fi * SR))); y[:f] *= np.linspace(0, 1, f) ** 1.5
    f = min(len(y), int(fo * SR)); y[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
    return at, y * db(g - loud(y))

CEIL = .84
def mix(layers, target):
    n = max(int(a * SR) + len(y) for a, y in layers); o = np.zeros(n + 200)
    for a, y in layers: s = int(a * SR); o[s:s + len(y)] += y
    o = filt(o, 'high', 32)
    for _ in range(3):  # loudness, then a soft ceiling, a few rounds until both hold
        o *= db(target - loud(o)); k = .6; c = np.abs(o) > k
        o[c] = np.sign(o[c]) * (k + (CEIL - k) * np.tanh((np.abs(o[c]) - k) / (CEIL - k)))
    live = np.where(np.abs(o) > 4e-4)[0]; o = o[:live[-1] + 1]; f = min(500, len(o)); o[-f:] *= np.linspace(1, 0, f)
    return o

# loudness of each event, the same in all three directions
TARGET = dict(step=-27, windup=-25, fixed=-24, blow=-13, charge=-20, crash=-12, seal=-14, sink=-24, burst=-15, hit=-16,
              chest1=-20, chest2=-19, chest3=-18, hurt=-16, slowin=-22, slowout=-21, lock=-20, lid=-16)
semi = lambda n: 2 ** (n / 12)
CLIMB = [0, 2, 5]  # the three chests: fixed steps, chosen

def quarry():
    S = {}
    grit = [2.14, 3.31, 4.24, 6.34, 9.40, 10.38]; peb = [.61, 1.49, 2.64, 4.14, 4.52, 5.33]; drop = [.92, .73, .92, .73, .92, .73]
    S['step'] = [[L(530589, grit[i], .2, rate=.88), L(488660, peb[i], .12, at=.05 + .012 * (i % 3), g=-8), L(325270, drop[i], .2, at=.03, g=-7, lp=1800, rate=.9 + .03 * (i % 3), fi=.02)] for i in range(6)]
    S['windup'] = [[x for n, b in enumerate((0, .3, .56)) for x in (L(530987, t + .13 * n, .3 - .03 * n, at=b, g=-7 + 3.5 * n, rate=.8 + .05 * n, swell=.7, fo=.03, snap=False), L(552483, .4 + n, .24, at=b, g=-9 + 3 * n, hp=90, fi=.03, fo=.05, snap=False))]
                   + [L(488660, p, .12, at=q, g=-9, rate=.9) for p, q in ((4.14, .27), (1.49, .53), (2.64, .66), (.61, .74))] for t in (.1, .32)]
    S['fixed'] = [[L(530987, 1.22, .16, d=.05), L(583064, t, .14, at=.035, g=-5)] for t in (8.02, 6.28)]
    smash = [(.37, 703247, .14, 843339, 6.16), (2.65, 703248, .03, 843339, 3.20), (4.27, 418861, .09, 583064, 9.44), (6.68, 703247, .30, 583064, 4.96)]
    run = [[(321478, .45), (593473, .27), (583064, 1.28), (488660, 4.14)], [(593473, 2.12), (583064, 6.28), (321478, .45), (488660, 1.49)], [(583064, 1.28), (321478, .45), (593473, .27), (488660, 2.64)], [(583064, 6.28), (593473, 2.12), (321478, .45), (488660, .01)]]
    S['blow'] = [[L(512243, a, .35, d=.12), L(b, bt, .8, at=.004, g=-2, rate=.9, d=.3, fo=.3), L(c, ct, .4, at=.015, g=-5, rate=.85), L(522097, .58, 1.2, at=.18, g=-13, fo=.6, d=.5)]
                 + [L(s, t, .14, at=.09 + .085 * n + .01 * ((n * k) % 3), g=-8 - 2.5 * n, rate=.95 - .05 * n) for n, (s, t) in enumerate(run[k])] for k, (a, b, bt, c, ct) in enumerate(smash)]
    beat = [0, .27, .51, .72, .9, 1.05, 1.18]
    S['charge'] = [[x for n, b in enumerate(beat) for x in (L(512243, (.37, 2.65)[(n + v) % 2], .22, at=b, g=-12 + n * 1.7, rate=.8 + .02 * ((n + v) % 3), d=.07, hp=80), L(583064, (1.28, 6.28, 9.44)[(n + v) % 3], .12, at=b, g=-15 + n * 1.7, rate=.6, lp=2500), L(530589, grit[(n + v) % 6], .2, at=b + .006, g=-9 + n * 1.5, rate=.75))]
                   + [L(608957, 4.4 + v * 3, 1.21, g=-8, swell=1.6, rate=.9, fo=.03, snap=False)] for v in range(2)]
    S['crash'] = [[L(512243, a, .4), L(703248, t, 1.5, g=-1, rate=.86, d=.6, fo=.5), L(418861, .09, .6, at=.01, g=-5, rate=.8, d=.25), L(583064, u, .3, at=.02, g=-7, rate=.8), L(567249, w, 1.5, at=.22, g=-10, fo=.7, d=.7, rate=.95), L(488660, x, .5, at=1.25, g=-19)]
                  for a, t, u, w, x in ((2.65, .03, 1.28, .64, 1.49), (.37, .19, 9.44, 1.56, 4.14), (6.68, .03, 6.28, 1.04, 2.41), (2.65, .19, 4.96, 1.81, 4.52))]
    S['seal'] = [[L(321478, .45, .2), L(593473, a, .15, at=.02, g=-3), L(583064, b, .2, at=.10, g=-4), L(703247, .14, .8, at=.17, g=0, d=.35, fo=.3), L(567249, c, 1.0, at=.2, g=-4, fo=.5, d=.5), L(467301, 1.4, .9, at=.45, g=-17, lp=6000, fi=.2, fo=.5, snap=False)] for a, b, c in ((.27, 9.44, .02), (2.12, 6.28, .64), (.27, 1.28, 1.56), (2.12, 4.96, .25))]
    S['sink'] = [[L(522097, t + .23 * n, .22, at=b, g=-2.5 * n, rate=.85 - .07 * n, lp=5000 - 1000 * n) for n, b in enumerate((0, .1, .24, .43))] + [L(467301, 1.4, .5, g=-8, rate=.8, lp=2600, fi=.03, d=.2, fo=.3, snap=False), L(703247, .92, .5, at=.4, g=-9, rate=.7, d=.2, fo=.3)] for t in (.39, 1.06)]
    S['burst'] = [[L(655368, a, .5, rate=.9, d=.2), L(703248, b, .5, g=-2, d=.18, rate=1.05), L(325270, .92, .3, g=-5), L(467301, 1.5, .6, at=.03, g=-12, d=.25, lp=7000, fo=.3, snap=False), L(488660, c, .4, at=.28, g=-15)] for a, b, c in ((2.25, .19, 1.49), (2.84, .03, 4.14), (7.37, .19, 2.64), (6.08, .03, 5.33))]
    S['hit'] = [[L(503277, a, .25, hp=230), L(583064, b, .28, g=-2, rate=.85), L(703247, .14, .35, g=-2, d=.1, rate=1.1), L(512243, c, .3, g=-5, d=.1, hp=110), L(488660, e, .35, at=.12, g=-13)] for a, b, c, e in ((.37, 1.28, .37, 1.49), (1.95, 6.28, 6.68, 2.64), (3.5, 9.44, 2.65, 4.14), (5.13, 4.96, 4.27, .61))]
    for n in range(3):
        S[f'chest{n+1}'] = [[L(530987, 1.22, .18, rate=semi(CLIMB[n]) * .85), L(271378, 4.66, .2, g=-6, hp=110, rate=semi(CLIMB[n]) * .8), L(583064, t, .16, g=-6, rate=semi(CLIMB[n])), L('handleCoins' if v % 2 else 'handleCoins2', .02, .35, at=.05 + v * .006, g=-9 + 2 * n, rate=semi(CLIMB[n]) * .9)] + [L(488660, p, .1, at=.12 + .05 * m, g=-10, rate=semi(CLIMB[n])) for m, p in enumerate((1.49, 4.14)[:n])] for v, t in enumerate((1.28, 6.28, 8.02, 9.44))]
    S['hurt'] = [[L(503277, a, .25, hp=230, rate=1.1), L(325270, .92, .25, g=-1, hp=90), L(495390, b, .3, g=-6, hp=150), L(488660, c, .2, at=.03, g=-8), L(344407, .15, .3, at=.09, g=-9, rate=1.22, snap=False)] for a, b, c in ((.37, .2, 1.49), (1.95, 1.58, 2.64), (3.5, 3.04, 4.14), (5.13, 5.29, .61))]
    S['slowin'] = [[L(703248, .03, .7, rev=True, fi=.25, fo=.012, lp=5000), L(522099, .08, .6, at=.7, g=-5, lp=500, d=.25, fo=.3)]]
    S['slowout'] = [[L(608957, 5.0, .22, swell=2, fo=.01, snap=False, g=-4), L(583064, 6.28, .2, at=.22), L(655368, 2.25, .4, at=.225, g=-5, d=.15)]]
    S['lock'] = [[L(530987, 1.22, .12), L(552483, a, .45, at=.12, g=-3, fi=.03, fo=.05, snap=False), L(583064, b, .2, at=.58, g=2, rate=.9)] for a, b in ((.8, 1.28), (2.6, 6.28))]
    S['lid'] = [[L(530987, .1, .42, g=-12, rate=.9, swell=.5, fo=.04, snap=False), L(530987, .45, .5, at=.62, g=-9, rate=.95, swell=.6, fo=.04, snap=False), L(513236, a, .45, g=-13, hp=120, fi=.05, snap=False), L(488660, 4.14, .15, at=.5, g=-17), L(512243, 4.27, .3, at=1.24, g=-3, rate=.85, hp=70), L(530987, 1.22, .2, at=1.245, g=-1, rate=.8), L(583064, 1.28, .3, at=1.25, g=-4, rate=.7), L(522097, .85, .8, at=1.27, g=-12, fo=.4, d=.3)] for a in (.5, 1.2)]
    return S

def deep():
    S = {}
    boot = [4.31, 5.09, 18.65, 17.71, 15.15, 16.02]; crk = [.32, .67, 1.15, 1.45, .86, 1.85]
    S['step'] = [[L(798870, boot[i], .16, rate=.92, hp=130), L(802593, crk[i], .1, at=.05 + .01 * (i % 2), g=-5, rate=.8, lp=3000, fi=.01), L(438988, 1.08, .2, at=.012, g=-6, lp=900)] for i in range(6)]
    S['windup'] = [[L(455757, t, .85, rate=.78, swell=.8, fo=.04, snap=False), L(802595, u, .7, at=.2, g=-9, rate=.55, swell=1, fo=.04, lp=1800, snap=False)] for t, u in ((6.72, .8), (7.4, 1.5))]
    S['fixed'] = [[L(141284, .33, .12, rate=.8), L(262635, t, .06, at=.004, g=-9, lp=6000)] for t in (.13, .55)]
    S['blow'] = [[L(a, at, 1.0, rate=.85, d=.4, fo=.5), L(869103, 6.94, .4, g=-4, hp=140, rate=.85 + .04 * k), L(443293, .01, .35, at=.006, g=-5, rate=.62 + .03 * k, d=.12), L(591152, .01, .3, at=.02, g=-6)] + [L(342546, t, .1, at=.13 + .13 * n + .015 * k, g=-11 - 3 * n, rate=.6, lp=5000) for n, t in enumerate(ic)] for k, (a, at, ic) in enumerate(((218888, 1.04, (.59, 1.35)), (218889, 1.97, (4.07, 4.83)), (218890, 2.01, (1.92, 2.56)), (218888, 1.04, (4.53, .59))))]
    beat = [0, .38, .7, .97, 1.2]
    S['charge'] = [[L(s, t, .3, at=b, g=-11 + n * 2.6, rate=.72 + .02 * ((n + v) % 3), d=.12, hp=100) for n, b in enumerate(beat) for s, t in (((402465, 3.11), (372877, .05))[(n + v) % 2],)] + [L(577455, (.11, .65)[(n + v) % 2], .12, at=b + .004, g=-15 + n * 2.6, rate=.7) for n, b in enumerate(beat)] + [L(478238, (1.97, 4.52, 3.18, 6.63)[n], .1, at=b + .13, g=-17 + n * 2.6, rate=.8) for n, b in enumerate(beat[:4])] + [L(496836, 5.2 + v, .94, g=-14, swell=1.5, rate=.7, lp=1400, fo=.04, snap=False)] for v in range(2)]
    S['crash'] = [[L(218890, 2.01, 1.4, rate=r, d=.6, fo=.6, hp=75), L(335976, .01, 1.0, g=-13, rate=.75, d=.25, lp=2500, fo=.4), L(443293, .01, .6, at=.004, g=-2, rate=.7, d=.2), L(478238, p, .5, at=.42, g=-13, rate=.75)] for r, p in ((.8, .08), (.86, 1.57), (.83, 3.18), (.78, 6.63))]
    S['seal'] = [[L(a, at, .3, rate=.8), L(218889, 1.97, .9, at=.09, g=-1, rate=.75, d=.35, fo=.4), L(591152, .01, .5, at=.095, g=-3, rate=.8), L(624163, .05, .5, at=.2, g=-10, rate=.7), L(342546, t, .4, at=.6, g=-19, rate=.8)] for a, at, t in ((719973, .02, .59), (719169, .05, 1.35), (719973, .26, 4.53), (719169, .05, 4.83))]
    S['sink'] = [[L(65619, .3, .8, rate=.62, lp=1500, fi=.12, fo=.6, d=.6, snap=False), L(470084, .04, .6, g=-8, rate=1.1, hp=60, d=.25, fo=.4), L(802595, t, .3, at=.1, g=-12, rate=.5, lp=900, fi=.05, snap=False)] for t in (1.0, 2.2)]
    S['burst'] = [[L(273979, 3.2, .5, rate=.8, hp=120, d=.25), L(a, at, .4, at=.01, g=-2, rate=.85), L(417994, .41, .35, at=.01, g=-4, rate=r, hp=60), L(869103, t, .1, at=.12, g=-9)] for a, at, r, t in ((719169, .05, .9, 3.48), (443293, .01, .85, 3.86), (719973, .02, .95, 4.25), (624150, .93, .88, 2.64))]
    S['hit'] = [[L(438988, 1.08, .35, rate=r, hp=80), L(a, at, .3, g=-3, rate=.8), L(624150, t, .25, at=.012, g=-4, rate=.85, hp=150), L(577455, u, .16, g=-5, rate=.72)] for a, at, r, t, u in ((675927, 1.0, .9, .2, .11), (438311, 2.76, .85, .54, .65), (675927, 4.31, .95, .93, .90), (438311, 2.76, .8, .37, .11))]
    for n in range(3):
        S[f'chest{n+1}'] = [[L(271378, 4.66, .25, rate=.9 * semi(CLIMB[n])), L(s, t, .14, at=.02, g=-7, rate=.9 * semi(CLIMB[n])), L(802593, crk[v], .14, at=.09, g=-13 + 2 * n, rate=.8 * semi(CLIMB[n]))] + [L(478238, p, .16, at=.13 + .07 * m, g=-9, rate=semi(CLIMB[n]) * .9) for m, p in enumerate((1.97, 4.52)[:n])] for v, (s, t) in enumerate(((573650, .88), (573654, .47), (573650, 1.87), (573654, 1.09)))]
    S['hurt'] = [[L(438988, 1.08, .3, rate=r, hp=90), L(417994, .41, .35, g=-5, rate=1.05, hp=110), L(344415, .18, .35, at=.07, g=-7, rate=1.2, lp=1400, snap=False)] + [L(675927, t, .2, g=-1, hp=200), L(573654, .47, .08, g=-10, rate=.8)] for r, t in ((1, 1.0), (1.08, 4.31), (.94, 1.18), (1.04, 3.88))]
    S['slowin'] = [[L(65619, .3, .75, rev=True, rate=.8, fi=.3, fo=.02, snap=False), L(218889, 1.97, .8, at=.9, g=-5, rate=.55, lp=350, d=.35, fo=.4)]]
    S['slowout'] = [[L(65619, .3, .45, rate=1.15, fi=.04, fo=.3, snap=False), L(141284, .33, .12, at=.0, g=-3), L(402465, 3.11, .25, at=.02, g=-4)]]
    S['lock'] = [[L(805644, 2.95, .5, rate=.9, g=2, at=.42), L(271378, t, .15, at=0, g=-4, rate=.85), L(271378, 1.0, .12, at=.2, g=-8, rate=.85)] for t in (1.49, 2.23)]
    S['lid'] = [[L(455757, t, .9, rate=.8, g=-9, swell=.4, fo=.1, snap=False), L(218888, 1.04, 1.0, at=1.3, rate=.9, d=.35, fo=.5), L(573654, .47, .2, at=1.3, g=-7)] for t in (6.72, 7.9)]
    return S

def steel():
    S = {}
    ch = [1.61, 2.83, 4.93, 5.33, 6.51, .15]; lea = [4.43, 4.61, 5.94, 6.65, 2.12, .4]
    S['step'] = [[L(f'footstep0{i}', 0, .2, rate=.92), L(565700, (.23, .49, .71, .98, .49, .23)[i], .1, at=.05 + .01 * (i % 3), g=-12, lp=7000, rate=.8), L(454624, lea[i], .1, at=.025, g=-9, rate=.8), L(767312, (2.07, 3.65, 4.04, 5.39, 6.35, 2.98)[i], .12, at=.0, g=-5)] for i in range(6)]
    S['windup'] = [[L(664929, t, .4, g=-3, rate=.8), L(395364, .4, .8, at=.12, g=-3, rate=r, swell=1.2, lp=7000, fo=.02, snap=False), L(505669, .24, .1, at=.02, g=-10)] for t, r in ((2.28, .85), (2.82, .8))]
    S['fixed'] = [[L(505669, .71, .16, d=.05, rate=r), L(140719, .06, .1, g=-3, d=.04)] for r in (1.0, .9)]
    S['blow'] = [[L(a, at, .4, d=.13, g=-3, lp=9000), L(859154, .05, .5, g=0, rate=r, d=.16), L(503277, p, .2, hp=230, g=-3), L(394875, .15, .15, g=-9)] + [L(s, t, .16, at=.07 + .055 * n, g=-7 - 2 * n, rate=.9, d=.05) for n, (s, t) in enumerate(((371353, (1.81, .57, 1.2, 1.81)[k]), (593473, .27), (530209, (.21, .68, 1.16, .97)[k])))] for k, (a, at, r, p) in enumerate(((547042, .07, .9, .37), (326868, .03, .85, 1.95), (547042, .07, .95, 3.5), (326868, .03, .8, 5.13)))]
    beat = [0, .2, .28, .55, .73, .8, 1.02, 1.17, 1.23]; hoof = [2.41, 3.37, 3.84, 7.68]
    S['charge'] = [[x for n, b in enumerate(beat) for x in (L(165532, hoof[(n + v) % 4], .14, at=b, g=-10 + n, rate=.75, hp=130), L(767312, (2.07, 5.39, 6.35)[(n + v) % 3], .1, at=b, g=-9 + n, rate=.8))] + [L(189219, 7.8, 1.01, g=-9, swell=1.6, rate=.75, lp=5000, fo=.02, snap=False)] for v in range(2)]
    S['crash'] = [[L(859154, .05, .7, rate=.75, d=.22), L(530209, t, .6, g=-2, rate=.8, d=.2, fo=.3), L(189219, 2.41, .5, at=.015, g=-8, rate=.8, d=.2), L(503277, 1.95, .25, hp=230, g=-3, rate=.85), L(581596, .03, .7, at=.32 + .02 * k, g=-14, rate=.9, d=.2, lp=6000), L(167913, .2, .6, at=.5, g=-19, lp=7000)] for k, t in enumerate((.05, .45, .97, .21))]
    S['seal'] = [[L(505669, .71, .15, g=-2), L(371353, a, .12, at=.045, g=-2), L(859154, .05, .5, at=.1, rate=1.0, d=.15), L(167917, t, .7, at=.105, g=-5, rate=.85, d=.22, lp=7000, fo=.3), L(593473, .27, .1, at=.1, g=-3), L(167913, .2, .7, at=.33, g=-10, lp=7500)] for a, t in ((1.81, .4), (.57, .56), (1.2, .73), (1.81, .2))]
    S['sink'] = [[L(495390, a, .22, g=0, hp=120, fo=.08), L(495390, b, .28, at=.17, g=-3, hp=120, rate=.8, lp=5000, fo=.12), L(391945, .22, .3, at=.3, g=-7, rate=.75, lp=2500, hp=120, fo=.2), L(454624, 5.94, .12, g=-9), L(536414, .03, .1, at=.42, g=-11, rate=.7, lp=7000)] for a, b in ((.2, 1.58), (5.29, 4.14))]
    S['burst'] = [[L(394875, .15, .25, g=0), L(391945, .22, .35, g=-3, rate=1.2), L(a, at, .3, at=.05, g=-3, lp=8000, d=.1), L(503277, p, .2, hp=230, at=.045, g=-3)] for a, at, p in ((733887, .05, .37), (211072, 3.08, 1.95), (733887, .24, 3.5), (211072, 2.37, 5.13))]
    S['hit'] = [[L(859154, .05, .3, g=-3, d=.07, rate=1.25 * r), L(370203, .01, .35, hp=180, d=.1, rate=r), L(503277, p, .22, hp=230, g=-1), L(a, at, .25, g=-4, d=.08, lp=8000), L(767312, 5.39, .12, at=.05, g=-8)] for r, p, a, at in ((1, .37, 326868, .03), (.92, 1.95, 371353, 1.81), (1.06, 3.5, 547042, .07), (.88, 5.13, 371353, .57))]
    for n in range(3):
        S[f'chest{n+1}'] = [[L(573654, .47, .09, g=-1, rate=.72 * semi(CLIMB[n])), L('dropLeather', 0, .2, g=-1, rate=.9 * semi(CLIMB[n])), L(505669, .71, .1, at=.012, g=-5, d=.03, rate=.85 * semi(CLIMB[n]))] + [L(565699, .73 + .02 * ((m + v) % 3), .045, at=.09 + .055 * m + .006 * ((m * v) % 3), g=-9 - m, rate=(.72 + .03 * v) * semi(CLIMB[n]), lp=9000, d=.02, fo=.02) for m in range(2 * n + 1)] for v in range(4)]
    S['hurt'] = [[L(503277, a, .22, hp=230, rate=1.12), L(438988, 1.08, .2, g=-3, hp=110, d=.07), L(767312, t, .13, g=-3, rate=1.1), L(565700, .49, .16, at=.06, g=-14, lp=7000), L(344415, .2, .22, at=.05, g=-8, rate=1.28, snap=False)] for a, t in ((.37, 2.07), (1.95, 3.65), (3.5, 5.39), (5.13, 6.79))]
    S['slowin'] = [[L(395364, .4, .9, rate=.6, lp=3500, fi=.02, d=.5, fo=.5, snap=False), L(505669, .71, .14, g=-2, rate=.7), L(859154, .05, .5, g=-5, rate=.6, lp=400, d=.2, fo=.2)]]
    S['slowout'] = [[L(395364, .8, .3, swell=1.5, fo=.01, rate=1.3, lp=8000, g=-5, snap=False), L(505669, .71, .13, at=.23), L(394875, .15, .2, at=.235, g=-3)]]
    S['lock'] = [[L(874473, .77, .08, lp=9000, rate=.8, g=-4), L(874473, 2.46, .08, at=.13, g=-5, lp=9000, rate=.8), L(505669, .71, .14, at=.42, g=0, rate=r), L(536414, .03, .15, at=.425, g=-3, lp=9000, rate=.75), L('metalLatch', .0, .25, at=.42, g=-2)] for r in (.95, .85)]
    S['lid'] = [[L(573654, .47, .08, g=-9, rate=.9), L(573654, 1.09, .08, at=.33, g=-8, rate=.9), L(496836, t, .5, at=.66, g=-10, rate=1.0, lp=3500, fi=.05, fo=.08, snap=False), L(859154, .05, .5, at=1.24, rate=.95, d=.14), L(573654, .47, .2, at=1.24, g=-3), L(565699, .73, .35, at=1.36, g=-10, rate=.75, lp=9000)] for t in (5.6, 6.6)]
    return S

ROOM = dict(a=(873476, 0, 1.1, .28), b=(423712, 0, 2.6, .9), c=(707235, 0, .4, .09))
if __name__ == '__main__':
    fetch(); meta = {}
    for cur, fn in (('a', quarry), ('b', deep), ('c', steel)):
        S = fn(); gap = int(.03 * SR); parts = [np.zeros(int(.1 * SR)), np.array([.9, -.9]), np.zeros(int(.1 * SR))]; pos = sum(map(len, parts)); events = {}
        for ev, takes in S.items():
            events[ev] = []
            for t in takes:
                y = mix(t, TARGET[ev]); events[ev].append([round(pos / SR, 5), round(len(y) / SR, 4)]); parts += [y, np.zeros(gap)]; pos += len(y) + gap
        # the click at 0.1 s lets the page find where a decoder really starts (mp3 decoders pad differently)
        sf.write(f'{W}/{cur}.wav', np.concatenate(parts), SR, subtype='PCM_16')
        i, t, dur, d = ROOM[cur]; used[cur].add(i)
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{W}/fs/{i}.mp3', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        r = np.frombuffer(raw, '<f4').reshape(-1, 2).astype(float); a = int(np.argmax(np.abs(r).max(1) > np.abs(r).max() * .3)); r = r[a:a + int(dur * SR)].copy()
        x = np.arange(len(r)) / SR; r *= (np.exp(-x / d) * np.minimum(1, (len(r) - np.arange(len(r))) / 3000))[:, None]
        r = np.stack([filt(filt(r[:, c], 'high', 140), 'low', dict(a=6000, b=3800, c=9000)[cur]) for c in (0, 1)], 1); r /= np.sqrt((r ** 2).sum(0).mean())
        k = .5 / np.abs(r).max(); sf.write(f'{W}/{cur}-room.wav', r * k, SR, subtype='PCM_16')
        for n, br in ((cur, '128k'), (f'{cur}-room', '128k')): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{W}/{n}.wav', '-c:a', 'libmp3lame', '-b:a', br, '-map_metadata', '-1', f'{OUT}/{n}.mp3'], check=True)
        meta[cur] = dict(events=events)
    json.dump(meta, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':')); json.dump({k: sorted(map(str, v)) for k, v in used.items()}, open(f'{W}/used.json', 'w'))
