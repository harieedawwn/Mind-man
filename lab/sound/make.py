#!/usr/bin/env python3
"""Builds every sound of the game. python3 lab/sound/make.py <work dir outside the repo>; missing recordings are downloaded there (needs ffmpeg, numpy, scipy, soundfile).
With `add` behind it only the sounds of home() are made and put behind the others in quarry.mp3, without encoding those again.
Every sound is a stack of slices from CC0 recordings (source ids below, licences in assets/CREDITS.md). Names are cue names of src/audio/cues.js.
Out: assets/sfx/quarry.mp3 (all takes in one file), assets/sfx/room.mp3 (recorded impulse response), src/audio/sounds.json (where each take
lies: start, length, body = seconds until it is 10 dB below its loudest; and its loudness)."""
import sys, os, re, inspect, time, json, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, lfilter
SR = 44100
W = sys.argv[1] if len(sys.argv) > 1 else ""; ROOT = os.path.abspath(f'{os.path.dirname(os.path.abspath(__file__))}/../..'); used = set(); cache = {}

def fetch(text=None):
    """every freesound id named below (or in this text), as fs/<id>.mp3 and w/<id>.wav, and the Kenney pack"""
    os.makedirs(f'{W}/fs', exist_ok=True); os.makedirs(f'{W}/w', exist_ok=True)
    if not text and not os.path.exists(f'{W}/src/ken'): subprocess.run(['git', 'clone', '-q', '--depth', '1', 'https://github.com/zuujis-cc0/opengameart-kenney-sound-effect', f'{W}/src/ken'], check=True)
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
    with ThreadPoolExecutor(3) as ex: list(ex.map(one, sorted(set(re.findall(r'(?<![\d.])\d{5,6}(?![\d.])', text or open(__file__).read())) - {'44100'})))

def src(i):
    if i not in cache:
        if isinstance(i, int): y, _ = sf.read(f'{W}/w/{i}.wav')
        else:
            raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{W}/src/ken/50-rpg-sound-effects/RPGsounds_Kenney/OGG/{i}.ogg', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
            y = np.frombuffer(raw, '<f4')
        cache[i] = np.asarray(y, float)
    used.add(i); return cache[i]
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

# loudness of each sound (K-weighted, loudest 100 ms). The mind of a guard stays under his body, his body under the blow.
TARGET = {'step': -27, 'windup.headsman': -23, 'commit.headsman': -20, 'strike.headsman': -13, 'windup.ram': -22, 'commit.ram': -19, 'strike.ram': -21, 'hoof': -20,
          'windup.shade': -23, 'commit.shade': -20, 'strike.shade': -15, 'windup.lodestar': -23, 'commit.lodestar': -20, 'strike.lodestar': -19,
          'crash': -12, 'seal': -14, 'break': -16, 'break2': -15, 'column': -13, 'chip': -17, 'trick1': -21, 'trick2': -20, 'trick3': -19, 'felled': -13, 'chest1': -20, 'chest2': -19, 'chest3': -18, 'prize': -15,
          'hurt': -15, 'dead': -13, 'graze': -22, 'slowin': -22, 'slowout': -21, 'swap': -19, 'barrier': -19, 'plant': -21, 'recall': -19,
          'door': -21, 'shut': -14, 'out': -18, 'wake': -23, 'signal': -23, 'press': -28, 'confirm': -23, 'set1': -19, 'set2': -17, 'set3': -18, 'lock1': -21, 'lock2': -20, 'lock3': -21, 'tell0': -27, 'tell1': -23, 'tell2': -20, 'tell3': -18, 'lid1': -17, 'lid2': -14, 'lid3': -17, 'rise': -24, 'keep': -20, 'coin': -24, 'buy': -17, 'wear': -24, 'merge': -16,
          **{f'{k}.{g}': v for k, v in (('notice', -26), ('spot', -21), ('lose', -27), ('temper', -20)) for g in ('headsman', 'ram', 'shade', 'lodestar', 'warden')},
          'windup.warden': -21, 'commit.warden': -18, 'strike.warden': -13, 'warden': -13, 'threat': -19, 'spill': -15, 'claim': -18, 'lift': -25, 'return': -15}
semi = lambda n: 2 ** (n / 12)
CLIMB = [0, 2, 5]  # the three chests: fixed steps, chosen

def quarry():
    S = {}
    grit = [2.14, 3.31, 4.24, 6.34, 9.40, 10.38]; peb = [.61, 1.49, 2.64, 4.14, 4.52, 5.33]; drop = [.92, .73, .92, .73, .92, .73]
    S['step'] = [[L(530589, grit[i], .2, rate=.88), L(488660, peb[i], .12, at=.05 + .012 * (i % 3), g=-8), L(325270, drop[i], .2, at=.03, g=-7, lp=1800, rate=.9 + .03 * (i % 3), fi=.02)] for i in range(6)]
    S['windup.headsman'] = [[x for n, b in enumerate((0, .3, .56)) for x in (L(530987, t + .13 * n, .3 - .03 * n, at=b, g=-7 + 3.5 * n, rate=.8 + .05 * n, swell=.7, fo=.03, snap=False), L(552483, .4 + n, .24, at=b, g=-9 + 3 * n, hp=90, fi=.03, fo=.05, snap=False))]
                   + [L(488660, p, .12, at=q, g=-9, rate=.9) for p, q in ((4.14, .27), (1.49, .53), (2.64, .66), (.61, .74))] for t in (.1, .32)]
    S['commit.headsman'] = [[L(530987, 1.22, .16, d=.05), L(583064, t, .14, at=.035, g=-5)] for t in (8.02, 6.28)]
    smash = [(.37, 703247, .14, 843339, 6.16), (2.65, 703248, .03, 843339, 3.20), (4.27, 418861, .09, 583064, 9.44), (6.68, 703247, .30, 583064, 4.96)]
    run = [[(321478, .45), (593473, .27), (583064, 1.28), (488660, 4.14)], [(593473, 2.12), (583064, 6.28), (321478, .45), (488660, 1.49)], [(583064, 1.28), (321478, .45), (593473, .27), (488660, 2.64)], [(583064, 6.28), (593473, 2.12), (321478, .45), (488660, .01)]]
    S['strike.headsman'] = [[L(512243, a, .35, d=.12), L(b, bt, .8, at=.004, g=-2, rate=.9, d=.3, fo=.3), L(c, ct, .4, at=.015, g=-5, rate=.85), L(522097, .58, 1.2, at=.18, g=-13, fo=.6, d=.5)]
                 + [L(s, t, .14, at=.09 + .085 * n + .01 * ((n * k) % 3), g=-8 - 2.5 * n, rate=.95 - .05 * n) for n, (s, t) in enumerate(run[k])] for k, (a, b, bt, c, ct) in enumerate(smash)]
    S['crash'] = [[L(512243, a, .4), L(703248, t, 1.5, g=-1, rate=.86, d=.6, fo=.5), L(418861, .09, .6, at=.01, g=-5, rate=.8, d=.25), L(583064, u, .3, at=.02, g=-7, rate=.8), L(567249, w, 1.5, at=.22, g=-10, fo=.7, d=.7, rate=.95), L(488660, x, .5, at=1.25, g=-19)]
                  for a, t, u, w, x in ((2.65, .03, 1.28, .64, 1.49), (.37, .19, 9.44, 1.56, 4.14), (6.68, .03, 6.28, 1.04, 2.41), (2.65, .19, 4.96, 1.81, 4.52))]
    S['seal'] = [[L(321478, .45, .2), L(593473, a, .15, at=.02, g=-3), L(583064, b, .2, at=.10, g=-4), L(703247, .14, .8, at=.17, g=0, d=.35, fo=.3), L(567249, c, 1.0, at=.2, g=-4, fo=.5, d=.5), L(467301, 1.4, .9, at=.45, g=-17, lp=6000, fi=.2, fo=.5, snap=False)] for a, b, c in ((.27, 9.44, .02), (2.12, 6.28, .64), (.27, 1.28, 1.56), (2.12, 4.96, .25))]
    S['strike.shade'] = [[L(655368, a, .5, rate=.9, d=.2), L(703248, b, .5, g=-2, d=.18, rate=1.05), L(325270, .92, .3, g=-5), L(467301, 1.5, .6, at=.03, g=-12, d=.25, lp=7000, fo=.3, snap=False), L(488660, c, .4, at=.28, g=-15)] for a, b, c in ((2.25, .19, 1.49), (2.84, .03, 4.14), (7.37, .19, 2.64), (6.08, .03, 5.33))]
    S['break'] = [[L(503277, a, .25, hp=230), L(583064, b, .28, g=-2, rate=.85), L(703247, .14, .35, g=-2, d=.1, rate=1.1), L(512243, c, .3, g=-5, d=.1, hp=110), L(488660, e, .35, at=.12, g=-13)] for a, b, c, e in ((.37, 1.28, .37, 1.49), (1.95, 6.28, 6.68, 2.64), (3.5, 9.44, 2.65, 4.14), (5.13, 4.96, 4.27, .61))]
    # a seal cracks: the first half of its breaking, dry, two crumbs, nothing falls yet
    S['chip'] = [[L(321478, .45, .2), L(593473, a, .15, at=.02, g=-3), L(583064, b, .2, at=.07, g=-4), L(488660, c, .15, at=.2, g=-10), L(488660, d, .15, at=.31, g=-14)] for a, b, c, d in ((.27, 9.44, 1.49, 4.14), (2.12, 6.28, 2.64, .61), (.27, 1.28, 4.14, 5.33))]
    # armour gives way: the blow, a plate torn off, then the plate lands on stone and turns over once. Metal kept short, so it rattles and does not sing
    S['break2'] = [[L(503277, a, .25, hp=230), L(583064, b, .28, g=-2, rate=.85), L(703247, .14, .35, g=-2, d=.1, rate=1.1), L(587442, .0, .3, at=.02, g=-3, rate=.8, d=.05, hp=180), L(587442, m, .3, at=.52, g=-5, rate=.78, d=.06, hp=150), L(583064, c, .16, at=.52, g=-6), L(587442, m + .1, .22, at=.71, g=-11, rate=.84, d=.045, hp=200), L(488660, e, .3, at=.74, g=-15)] for a, b, c, m, e in ((.37, 1.28, 6.28, 2.95, 1.49), (1.95, 6.28, 9.44, 5.75, 2.64), (3.5, 9.44, 1.28, 2.95, 4.14))]
    # a column: the shaft snaps, then its three drums land one after another (view/effects/column.js: 0.28, 0.39, 0.5 s) and break
    S['column'] = [[L(321478, .45, .2, g=-1), L(593473, a, .16, at=.015, g=-2, rate=.8), L(552483, .8, .3, at=.02, g=-10, rate=.8, fo=.05, snap=False)] + [x for n, t in enumerate((.28, .39, .5)) for x in (L(512243, (.37, 6.68, 2.65)[(n + k) % 3], .4, at=t, g=-5 + 2 * n, rate=.8 - .05 * n, d=.14), L(583064, (1.28, 6.28, 9.44)[(n + k) % 3], .3, at=t + .004, g=-6 + 2 * n, rate=.75 - .04 * n))]
                   + [L(703247, .14, 1.1, at=.5, g=0, rate=.8, d=.4, fo=.4), L(567249, w, 1.2, at=.62, g=-9, d=.6, fo=.6), L(488660, p, .4, at=1.05, g=-17)] for k, (a, w, p) in enumerate(((.27, .64, 1.49), (2.12, 1.56, 4.14)))]
    for n in range(3):
        S[f'chest{n+1}'] = [[L(530987, 1.22, .18, rate=semi(CLIMB[n]) * .85), L(271378, 4.66, .2, g=-6, hp=110, rate=semi(CLIMB[n]) * .8), L(583064, t, .16, g=-6, rate=semi(CLIMB[n])), L('handleCoins' if v % 2 else 'handleCoins2', .02, .35, at=.05 + v * .006, g=-9 + 2 * n, rate=semi(CLIMB[n]) * .9)] + [L(488660, p, .1, at=.12 + .05 * m, g=-10, rate=semi(CLIMB[n])) for m, p in enumerate((1.49, 4.14)[:n])] for v, t in enumerate((1.28, 6.28, 8.02, 9.44))]
    S['hurt'] = [[L(503277, a, .25, hp=230, rate=1.1), L(325270, .92, .25, g=-1, hp=90), L(495390, b, .3, g=-6, hp=150), L(488660, c, .2, at=.03, g=-8), L(344407, .15, .3, at=.09, g=-9, rate=1.22, snap=False)] for a, b, c in ((.37, .2, 1.49), (1.95, 1.58, 2.64), (3.5, 3.04, 4.14), (5.13, 5.29, .61))]
    S['slowin'] = [[L(703248, .03, .7, rev=True, fi=.25, fo=.012, lp=5000), L(522099, .08, .6, at=.7, g=-5, lp=500, d=.25, fo=.3)]]
    S['slowout'] = [[L(608957, 5.0, .22, swell=2, fo=.01, snap=False, g=-4), L(583064, 6.28, .2, at=.22), L(655368, 2.25, .4, at=.225, g=-5, d=.15)]]
    # --- the Ram: he paws the ground, stamps, then every foot is a rock
    foot = lambda n, g=0., at=0.: [L(512243, (.37, 2.65)[n % 2], .2, at=at, g=g - 3, rate=.8 + .02 * (n % 3), d=.07, hp=80), L(583064, (1.28, 6.28, 9.44)[n % 3], .12, at=at, g=g - 6, rate=.6, lp=2500), L(530589, grit[n % 6], .2, at=at + .006, g=g, rate=.75)]
    S['hoof'] = [foot(n) for n in range(6)]
    S['windup.ram'] = [[L(530589, grit[v], .3, g=-9, rate=.6, fi=.03), L(522097, .39, .22, at=.05, g=-8, rate=.7, lp=3500), L(530589, grit[v + 2], .3, at=.36, g=-6, rate=.62, fi=.03), L(522097, 1.06, .22, at=.4, g=-6, rate=.7, lp=3500)] + foot(v, -4, .7) + foot(v + 1, 0, .93) for v in range(2)]
    S['commit.ram'] = [[L(530987, 1.22, .18, d=.06, rate=.7)] + foot(v, 1) + [L(488660, peb[v], .12, at=.09, g=-10)] for v in range(2)]
    S['strike.ram'] = [[L(608957, 4.4, 2.4, g=0, rate=.72, lp=1600, fi=.25, fo=.5, snap=False), L(655368, t, 1.6, at=.3, g=-9, rate=.8, lp=3000, fi=.3, fo=.6, snap=False)] for t in (2.25, 6.08)]
    # --- the Shade: sand. It sinks, runs along under the floor, one dry crack, then out
    S['windup.shade'] = [[L(522097, t + .23 * n, .22, at=b, g=-2.5 * n, rate=.85 - .07 * n, lp=5000 - 1000 * n) for n, b in enumerate((0, .1, .24))] + [L(467301, 1.4, .5, g=-6, rate=.8, lp=2600, fi=.03, d=.2, fo=.3, snap=False), L(467301, 1.2, .62, at=.36, g=-4, rate=.75, hp=300, swell=1.3, fo=.04, snap=False)] for t in (.39, 1.06)]
    S['commit.shade'] = [[L(583064, t, .1, rate=1.25, hp=250), L(321478, .45, .08, at=.055, g=-5, rate=1.2, hp=300), L(467301, 1.5, .3, at=.05, g=-9, hp=400, fo=.2, snap=False)] for t in (8.02, 6.28)]
    # --- the Lodestar: loose pebbles that run together, two stones that click shut, a long grind that pulls
    S['windup.lodestar'] = [[L(488660, peb[(n + v) % 6], .09, at=.78 * (1 - (1 - n / 10) ** 1.6), g=-10 + n * .8, rate=1.1) for n in range(10)] + [L(513236, .5 + v * .7, .8, g=-9, rate=.8, hp=90, swell=1.2, fo=.04, snap=False)] for v in range(2)]
    S['commit.lodestar'] = [[L(530987, 1.22, .1, d=.04, rate=1.1), L(530987, 1.22, .12, at=.085, d=.05, g=1, rate=.9), L(488660, p, .1, at=.1, g=-9)] for p in (1.49, 4.14)]
    S['strike.lodestar'] = [[L(552483, .4, 1.1, g=-2, rate=.6, hp=60, fi=.3, fo=.4, snap=False), L(552483, 1.6, 1.0, at=1.0, g=-3, rate=.6, hp=60, fi=.4, fo=.7, snap=False), L(513236, .5, 1.6, at=.1, g=-4, rate=.75, fi=.3, fo=.7, snap=False)] + [L(488660, peb[n % 6], .1, at=.25 + .19 * n, g=-13, rate=.9) for n in range(11)]]
    # --- what a guard thinks. Same order for all: notice = one unsure sound, spot = two, the second hard; lose = falls away; temper = he has had enough
    slab = lambda at, g, r, t=.1: L(530987, t, .24, at=at, g=g, rate=r, swell=.6, fo=.03, snap=False)
    S['notice.headsman'] = [[slab(0, 0, .95, t)] for t in (.1, .32)]
    S['spot.headsman'] = [[slab(0, -4, .9, t), L(530987, 1.22, .22, at=.25, d=.08, rate=.75), L(583064, 8.02, .15, at=.255, g=-4, rate=.8)] for t in (.1, .32)]
    S['lose.headsman'] = [[slab(0, 0, .8), slab(.27, -6, .65, .32)]]
    S['temper.headsman'] = [[slab(0, -2, 1.1), slab(.17, 0, 1.2, .3), L(512243, 4.27, .25, at=.36, g=2, d=.09, hp=90, rate=.9), L(488660, 1.49, .2, at=.46, g=-9)]]
    S['notice.ram'] = [[L(530589, grit[v], .22, rate=.62, fi=.02), L(522097, .39, .2, at=.03, g=-3, rate=.7, lp=3000)] for v in (0, 3)]
    S['spot.ram'] = [[L(530589, grit[v], .22, g=-3, rate=.62)] + foot(v, 1, .2) for v in (1, 4)]
    S['lose.ram'] = [[L(530589, grit[2], .25, rate=.7, hp=150), L(488660, 2.64, .12, at=.06, g=-6, rate=.8), L(530589, grit[5], .3, at=.3, g=-5, rate=.6, hp=150)]]
    S['temper.ram'] = [foot(0, 0) + foot(1, 1, .17) + foot(2, 3, .34) + [L(418861, .09, .3, at=.35, g=-5, rate=.8, d=.12)]]
    S['notice.shade'] = [[L(467301, t, .4, rate=1.05, hp=350, fi=.12, fo=.2, snap=False)] for t in (1.3, 1.6)]
    S['spot.shade'] = [[L(467301, t, .32, rate=1.1, hp=300, swell=1.6, fo=.02, snap=False), L(583064, 8.02, .1, at=.29, rate=1.35, hp=300), L(467301, 1.5, .25, at=.3, g=-8, hp=500, fo=.2, snap=False)] for t in (1.2, 1.5)]
    S['lose.shade'] = [[L(467301, 1.4, .7, rate=.8, hp=250, lp=3000, fi=.03, d=.25, fo=.4, snap=False)]]
    S['temper.shade'] = [[L(513236, .5, .7, rate=1.7, hp=500, fi=.06, fo=.15, snap=False), L(552483, 1.4, .8, g=-2, rate=1.6, hp=450, fi=.03, fo=.2, snap=False), L(467301, 1.4, .6, at=.05, g=-6, hp=600, fo=.3, snap=False)]]
    S['notice.lodestar'] = [[L(488660, peb[v], .09, rate=1.1), L(488660, peb[v + 1], .09, at=.12, g=-4, rate=1.1)] for v in (0, 3)]
    S['spot.lodestar'] = [[L(488660, peb[v], .09, g=-5, rate=1.1), L(488660, peb[v + 1], .09, at=.08, g=-4, rate=1.1), L(530987, 1.22, .1, at=.17, d=.04, rate=1.15), L(530987, 1.22, .1, at=.25, d=.04, g=-1, rate=1.0)] for v in (0, 3)]
    S['lose.lodestar'] = [[L(488660, peb[n], .1, at=a, g=-3 * n, rate=1.05 - .08 * n) for n, a in enumerate((0, .1, .24, .42))]]
    S['temper.lodestar'] = [[L(488660, peb[n % 6], .08, at=.055 * n + .006 * (n * n % 3), g=-abs(n - 4), rate=1.15) for n in range(10)] + [L(567249, .64, .5, g=-6, hp=300, fo=.3, d=.25)]]
    # --- the Warden: slabs an octave below the Headsman's, and under everything he does the rattle of the loot he never put down
    loot = lambda at, g, r=.7, dur=.35, two=False: L('handleCoins2' if two else 'handleCoins', .02, dur, at=at, g=g, rate=r)
    low = lambda at, g, r=.6: L(512243, 2.65, .4, at=at, g=g, rate=r, hp=45, d=.13)
    S['windup.warden'] = [[slab(0, -4, .5, t), slab(.38, -1, .58, t), loot(.1, -10, .6), loot(.45, -7, .72, two=True)] for t in (.1, .32)]
    S['commit.warden'] = [[L(530987, 1.22, .2, d=.07, rate=.6), low(0, -3, .8), loot(.02, -8, .9, .16)], [L(530987, 1.22, .2, d=.07, rate=.56), low(0, -3, .75), loot(.02, -8, .85, .16, True)]]
    S['strike.warden'] = [[low(0, 0), L(703248, a, .7, at=.004, g=-2, rate=.75, d=.25, fo=.3), L(608957, 4.4, 1.0, at=.03, g=-6, rate=.62, lp=1500, fi=.05, fo=.6, snap=False), L(552483, .4, .7, at=.05, g=-8, rate=.7, hp=80, fi=.05, fo=.4, snap=False), loot(.03, -9)] for a in (.03, .19)]
    S['notice.warden'] = [[loot(0, 0, .62, .22), slab(.05, -5, .55)]]
    S['spot.warden'] = [[slab(0, -3, .55, t), low(.3, 0, .7), loot(.3, -4, .75)] for t in (.1, .32)]
    S['lose.warden'] = [[loot(0, 0, .7), loot(.3, -5, .55, two=True), slab(.1, -6, .5)]]
    S['temper.warden'] = [[L(583064, 1.28, .2, rate=.6), low(0, -4, .9), L(583064, 6.28, .2, at=.3, g=2, rate=.55), low(.3, -2, .8), loot(.31, -6)]]
    # his entrance, as long as it lasts (core/entrance.js): the door, three steps with the loot behind them, then nothing
    S['warden'] = [[low(.0, -1, .5), L(703247, .14, 1.4, g=-4, rate=.6, d=.5, fo=.6), L(608957, 4.4, 1.5, at=.05, g=-12, rate=.5, lp=700, fi=.4, fo=.7, snap=False)] + [x for n, at in enumerate((.62, 1.1, 1.58)) for x in (low(at, -5 + 2 * n, .62 - .03 * n), L(530589, grit[n], .22, at=at + .01, g=-8, rate=.6), loot(at + .09, -9 + n, .66, .4, n % 2 == 1))]]
    # the place notices: something heavy moves far away and grit comes down
    S['threat'] = [[L(552483, t, .9, rate=.45, lp=1100, fi=.25, fo=.5, snap=False), L(608957, 5.0, .9, at=.1, g=-5, rate=.45, lp=500, fi=.4, fo=.6, snap=False), L(567249, w, 1.2, at=.8, g=-8, fo=.7, d=.6)] for t, w in ((.8, .64), (2.0, 1.56))]
    S['spill'] = [[L(512243, a, .3, g=-3, rate=.9, d=.1), L(530987, 1.22, .2, at=.01, g=-2, rate=.8), loot(.03, -1, .95, .45), loot(.24, -7, 1.05, .4, True), L(583064, b, .2, at=.26, g=-6, rate=.8)] for a, b in ((.37, 1.28), (6.68, 6.28))]
    S['claim'] = [[L(530987, 1.22, .2, rate=.6), loot(.05, -2, .6), low(.02, -5, .8), slab(.2, -6, .5)]]
    S['lift'] = [[L(552483, t, .55, rate=1.0, hp=120, swell=.6, fi=.05, fo=.1, snap=False), loot(.3, -9, 1.0, .2)] for t in (.4, 1.4)]
    S['return'] = [[L(583064, a, .2, rate=.8), L(503277, 1.95, .25, g=-3, hp=230), L(655368, 2.25, .5, at=.01, g=-2, rate=.8, d=.2), L(608957, 5.0, .5, at=.05, g=-6, rate=.7, lp=1600, fo=.3, snap=False)] for a in (9.44, 1.28)]
    S['wake'] = [[L(552483, t, .7, g=-1, rate=.75, fi=.08, fo=.2, snap=False), L(467301, 1.4, .7, at=.15, g=-5, lp=6000, fi=.1, fo=.4, snap=False), L(488660, 4.14, .3, at=.45, g=-9)] for t in (.8, 2.0)]
    S['signal'] = [[L(583064, 8.02, .12, rate=.9), L(583064, t, .14, at=.15, g=2, rate=.9)] for t in (6.28, 1.28)]
    # --- tricks climb like chests, on the same steps
    for n in range(3):
        S[f'trick{n+1}'] = [[L(530987, 1.22, .2, rate=semi(CLIMB[n]) * 1.05), L(583064, 6.28, .16, at=.004, g=-5, rate=semi(CLIMB[n]) * 1.1)] + [L(530987, 1.22, .14, at=.09 * (m + 1), g=-5, rate=semi(CLIMB[n]) * 1.05) for m in range(n)]]
    S['felled'] = [[L(530987, .45, .4, g=-12, rate=.7, swell=1, fo=.04, snap=False), L(512243, a, .5, at=.36, g=0, rate=.75), L(703247, .14, 1.6, at=.36, g=0, rate=.75, d=.6, fo=.6), L(325270, .92, .3, at=.36, g=-3), L(567249, w, 1.8, at=.55, g=-9, fo=.8, d=.8, rate=.9)] for a, w in ((2.65, .64), (6.68, 1.56))]
    S['prize'] = [[L(530987, .1, .42, g=-9, rate=.8, swell=.5, fo=.04, snap=False), L(512243, 4.27, .3, at=.5, g=-2, rate=.8, hp=70), L(530987, 1.22, .2, at=.505, rate=.7), L('handleCoins', .02, .35, at=.56, g=-9, rate=.8), L(608957, 4.4, 2.2, at=.75, g=-3, rate=.6, lp=900, fi=.5, fo=1.2, snap=False), L(567249, 1.04, 1.4, at=1.1, g=-13, fo=.8, d=.8, lp=4000)]]
    S['dead'] = [[L(503277, .37, .25, hp=200, g=-2), L(325270, .92, .3, rate=.8), L(703248, .03, 1.2, at=.01, g=-1, rate=.7, d=.45, fo=.5), L(325270, .73, .3, at=.62, g=-7, rate=.75), L(467301, 1.4, 1.2, at=.7, g=-14, lp=4000, fi=.2, fo=.8, snap=False), L(488660, 1.49, .4, at=.95, g=-17)]]
    S['graze'] = [[L(495390, t, .28, hp=250, rate=1.15), L(488660, p, .1, at=.09, g=-9, rate=1.1)] for t, p in ((.2, 1.49), (1.58, 2.64), (3.04, .61))]
    S['swap'] = [[L(495390, a, .22, g=-5, hp=200, rate=1.3, rev=True, fo=.02), L(583064, b, .16, at=.15, rate=1.05), L(655368, c, .3, at=.155, g=-4, d=.1), L(488660, 1.49, .15, at=.22, g=-11)] for a, b, c in ((.2, 1.28, 2.25), (1.58, 6.28, 2.84), (3.04, 9.44, 7.37))]
    S['barrier'] = [[L(552483, t, .4, rate=1.1, g=-2, swell=.6, fo=.03, snap=False), L(530987, 1.22, .22, at=.33, rate=.85), L(583064, u, .2, at=.335, g=-3, rate=.75), L(488660, 4.14, .2, at=.42, g=-11)] for t, u in ((.8, 1.28), (2.6, 6.28))]
    S['plant'] = [[L(321478, .45, .15, g=0), L(530987, 1.22, .14, at=.01, g=-1, rate=1.0), L(488660, p, .15, at=.07, g=-9)] for p in (1.49, .61)]
    S['recall'] = [[L(655368, a, .3, rev=True, fi=.12, fo=.01, hp=120), L(583064, 1.28, .18, at=.3, g=2, rate=.9), L(325270, .92, .2, at=.3, g=-3), L(530589, grit[1], .2, at=.34, g=-7)] for a in (2.25, 2.84)]
    S['door'] = [[L(530987, 1.22, .12, g=-4, rate=.8), L(552483, .4, 1.7, at=.1, g=0, rate=.85, fi=.1, fo=.3, snap=False), L(467301, 1.4, 1.0, at=.3, g=-9, lp=5000, fi=.2, fo=.5, snap=False), L(583064, 1.28, .25, at=1.95, g=-1, rate=.7)]]
    S['shut'] = [[L(552483, 1.4, .5, g=-9, rate=1.1, swell=1, fo=.02, snap=False), L(512243, 2.65, .4, at=.42, g=-2, rate=.7), L(530987, 1.22, .3, at=.42, rate=.6), L(703247, .14, 1.2, at=.425, g=-2, rate=.65, d=.4, fo=.5), L(567249, .64, 1.0, at=.65, g=-14, d=.5, fo=.5)]]
    S['out'] = [[L(325270, .92, .3, g=-1, rate=.85), L('handleCoins2', .02, .4, at=.02, g=-5, rate=.8), L(552483, .4, .7, at=.35, g=-8, rate=1.0, fi=.06, fo=.05, snap=False), L(530987, 1.22, .3, at=1.05, g=1, rate=.8), L(583064, 1.28, .3, at=1.055, g=-3, rate=.7)]]
    S['press'] = [[L(488660, 1.49, .07, rate=1.0)], [L(488660, 4.14, .07, rate=1.0)]]
    S['confirm'] = [[L(530987, 1.22, .14, d=.05, rate=.95), L(488660, 1.49, .08, at=.05, g=-8)]]
    return S
def home():
    """Opening chests and spending. Times follow view/home/opening.js: how long a lock is worked, a lid moves, a new piece falls into place."""
    S = {}; thud = lambda at, g, r=.9: L(325270, .92, .25, at=at, g=g, rate=r); stone = lambda t, at, g, r: L(583064, t, .2, at=at, g=g, rate=r)
    S['set1'] = [[thud(0, 0, r), L(271378, 4.66, .2, at=.004, g=-4, hp=110, rate=.75), L(557378, 3.5, .14, at=.05, g=-15)] for r in (.95, .85)]
    S['set2'] = [[L(512243, a, .35, g=0, rate=.75, d=.11), thud(.003, -3, .7), L(587442, 2.95, .25, at=.005, g=-9, rate=.7, d=.04, hp=160)] for a in (.37, 2.65)]
    S['set3'] = [[L(530987, 1.22, .2, rate=.8), thud(.003, -3, .8), L(733333, t, .3, at=.02, g=-9, rate=.8, d=.08), L(733333, 10.52, .2, at=.21, g=-15, rate=.8)] for t in (4.49, 13.16)]
    # rope: two pulls that hold, one that gives, the rest slides off and lands
    S['lock1'] = [[L(664929, 1.53, .26, g=-5, fi=.02, fo=.05), L(664929, 1.76, .24, at=.27, g=-3, fi=.02, fo=.05), L(664929, 2.28, .12, at=.5, g=0), L(540266, .04, .1, at=.54, g=-2, rate=.8), L(540266, .30, .22, at=.62, g=-8, rate=.7, fo=.1), thud(.93, -8, 1.1)]]
    # the dial: ticks that run and stop, three times, then the bolts draw back
    tick = lambda n, at, g=0: L(678254, (.34, .50, .79, .97, 1.15)[n % 5], .035, at=at, g=g, rate=.72, d=.015)
    S['lock2'] = [[tick(n + 2 * m, .35 * m + .012 + .036 * n + .003 * n * n, -7 + .8 * n) for m in range(3) for n in range(6)] + [L(17972, .39, .16, at=1.07, g=1, rate=.8), L(191095, .58, .3, at=1.09, g=2, rate=.8, d=.07), L(512243, 4.27, .2, at=1.1, g=-4, rate=.9, d=.06)]]
    # three pins, each a step higher: the last one lets go
    S['lock3'] = [[x for n, at in enumerate((.15, .49, .83)) for x in (L(530987, 1.22, .09, at=at, g=-3 + n, rate=1.25 * semi(CLIMB[n]), d=.03), L(435780, 1.26, .07, at=at + .003, g=-7 + n, rate=.62 * semi(CLIMB[n]), d=.03), L(692071, .15, .12, at=at + .24, g=-17, rate=.8))]]
    # the light grows: stone under strain and air pressed through the gap. It stops dead before the lid
    strain = lambda n, d: [L(552483, .4, min(d, 1.2), at=max(0, d - 1.2), g=-3, rate=1.25 - .1 * n, hp=90, fi=.05, swell=1.4, fo=.03, snap=False), L(608957, 4.4, d, g=-2, rate=.95, hp=120, lp=1500 + 900 * n, fi=.1, swell=1.8, fo=.02, snap=False)]
    S['tell0'] = [strain(0, .32)]; S['tell1'] = [strain(1, .86)]
    S['tell2'] = [strain(2, 1.5) + [L(733333, 4.49, .16, at=1.5 - .16 * k, g=-9 - 3 * k, rate=.7, rev=True, fo=.02) for k in (1, 3, 5)]]
    S['tell3'] = [strain(3, 2.24) + [L(733333, (4.49, 7.74, 16.46)[k % 3], .16, at=2.24 - .16 * k, g=-6 - 2.2 * k, rate=.7 * semi(CLIMB[2 - min(2, k // 2)]), rev=True, fo=.02) for k in range(1, 7)] + [L(522099, .08, .7, at=.6, g=-7, lp=400, fi=.2, fo=.3, snap=False)]]
    S['lid1'] = [[L(557378, 3.68, .28, g=-3, rate=.9, fi=.01), L(557378, 3.50, .14, at=.06, g=-6, rate=.7), L(271378, 4.66, .25, at=.47, g=0, hp=90, rate=.7), thud(.475, -2, .8), L(488660, 1.49, .2, at=.6, g=-16)]]
    S['lid2'] = [[L(530987, .45, .5, g=-9, rate=.9, swell=.7, fo=.03, snap=False), L(17972, 2.20, .4, at=.05, g=-14, rate=.8, fo=.1, snap=False), L(512243, 2.65, .4, at=.57, g=0, rate=.7, d=.14), L(530987, 1.22, .3, at=.572, g=-1, rate=.65), L(587442, 5.75, .3, at=.575, g=-6, rate=.65, d=.07, hp=140), L(567249, .64, .7, at=.75, g=-17, fo=.4, d=.4)]]
    S['lid3'] = [[L(530987, .1, .4, g=-9, rate=1.2, swell=.5, fo=.05, snap=False), L(485770, 6.66, .5, at=.1, g=-13, rate=.7, fi=.1, fo=.2), L(530987, 1.22, .2, at=.5, g=0, rate=.95), stone(8.02, .5, -5, .8), L(530987, 1.22, .2, at=.58, g=-2, rate=.85), stone(6.28, .58, -6, .75), L(733333, 10.52, .2, at=.66, g=-14, rate=.8)]]
    S['rise'] = [[L(467301, t, .3, g=0, rate=1.2, hp=250, fi=.05, fo=.18, snap=False), L(488660, p, .1, at=.12, g=-7)] for t, p in ((1.3, 1.49), (1.5, 4.14), (1.6, 2.64))]
    S['keep'] = [[L(495390, a, .26, hp=170, rate=1.05), L(733333, 7.74, .14, at=.05, g=-10, rate=.75, d=.05), thud(.42, -1, 1.0), L(271378, 4.66, .14, at=.5, g=-7, hp=140, rate=1.05)] for a in (.2, 1.58)]
    S['coin'] = [[L(435780, t, .11, rate=.66, d=.035, hp=300), L(488660, p, .06, g=-8, rate=1.1)] for t, p in ((1.26, 1.49), (3.58, 4.14), (2.38, 2.64), (.17, .61))]
    S['buy'] = [[L(792317, a, .22, g=-7, rate=.8, d=.09), L(512243, 4.27, .3, at=.44, g=0, rate=.8, d=.12), thud(.443, -2, .8), stone(1.28, .445, -5, .7), L(530987, 1.22, .13, at=.72, g=-5, rate=1.0, d=.04), L(530987, 1.22, .13, at=.88, g=-3, rate=1.0, d=.04)] for a in (4.47, .25)]
    S['wear'] = [[L(495390, a, .22, hp=180, rate=1.15), L(587442, 2.95, .1, at=.12, g=-10, rate=1.2, d=.02, hp=400)] for a in (3.04, 5.29)]
    S['merge'] = [[L(552483, .8, .5, g=-6, rate=.9, hp=80, swell=1, fo=.03, snap=False), L(512243, 2.65, .4, at=.52, g=0, rate=.7, d=.14), L(583064, 9.44, .3, at=.524, g=-3, rate=.7), L(703247, .14, .5, at=.53, g=-6, rate=.9, d=.15)] + [L(435780, 3.58, .16, at=.66, g=-9, rate=.75, d=.06)]]
    return S

ROOM = (873476, 1.1, .28)
def body(y):
    n = SR // 10; e = np.cumsum(np.r_[0, y ** 2, np.zeros(n)]); e = e[n:] - e[:-n]; return np.where(e > e.max() * .1)[0][-1] / SR + .1
def lay(done, start=0.):
    """All takes in a row behind a click at 0.1 s, which lets the player find where a decoder really starts (mp3 decoders pad differently)."""
    gap = int(.03 * SR); parts = [np.zeros(int(.1 * SR)), np.array([.9, -.9]), np.zeros(int(.1 * SR))]; pos = sum(map(len, parts)); where = {}
    for k, takes in done.items():
        where[k] = dict(loud=round(max(map(loud, takes)), 1), takes=[])
        for y in takes:
            where[k]['takes'].append([round(start + pos / SR, 4), round(len(y) / SR, 3), round(min(body(y), len(y) / SR), 2)]); parts += [y, np.zeros(gap)]; pos += len(y) + gap
    return np.concatenate(parts), where
def mp3(wav, out): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', out], check=True)
def write(sounds):
    with open(f'{ROOT}/src/audio/sounds.json', 'w') as f: f.write('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in sounds.items()) + '\n}\n')
    subprocess.run(['npx', '--no-install', 'prettier', '--write', '--log-level', 'warn', f'{ROOT}/src/audio/sounds.json'], cwd=ROOT, check=True)
    print(len(sounds), 'sounds, used:', ' '.join(sorted(map(str, used))))
def add():
    """home() behind what is there. The second click tells where the new part really begins."""
    big = f'{ROOT}/assets/sfx/quarry.mp3'; old = json.load(open(f'{ROOT}/src/audio/sounds.json')); S = home()
    keep = f'{W}/before.mp3'
    if not os.path.exists(keep): subprocess.run(['git', 'show', f'{BEFORE}:assets/sfx/quarry.mp3'], cwd=ROOT, stdout=open(keep, 'wb'), check=True)
    done = {k: [mix(t, TARGET[k]) for t in S[k]] for k in S}; y, _ = lay(done); sf.write(f'{W}/home.wav', y, SR, subtype='PCM_16'); mp3(f'{W}/home.wav', f'{W}/home.mp3')
    open(f'{W}/list.txt', 'w').write(f"file '{keep}'\nfile '{W}/home.mp3'\n")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{W}/list.txt', '-c', 'copy', '-map_metadata', '-1', big], check=True)
    pcm = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4')
    all_, n = pcm(big), len(pcm(keep)); at = lambda a, b: a + int(np.argmax(np.abs(all_[a:b])))
    first, second = at(0, int(.19 * SR)), at(n - int(.05 * SR), n + int(.19 * SR)); print('clicks at', first / SR, second / SR)
    write({**{k: v for k, v in old.items() if k not in S}, **lay(done, (second - first) / SR)[1]})
BEFORE = 'edc6835'  # the last commit whose quarry.mp3 was made by pack() alone
def pack():
    S = {**quarry(), **home()}; assert set(S) == set(TARGET), set(S) ^ set(TARGET)
    y, sounds = lay({k: [mix(t, TARGET[k]) for t in S[k]] for k in S}); sf.write(f'{W}/quarry.wav', y, SR, subtype='PCM_16')
    i, dur, d = ROOM; used.add(i)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{W}/fs/{i}.mp3', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    r = np.frombuffer(raw, '<f4').reshape(-1, 2).astype(float); a = int(np.argmax(np.abs(r).max(1) > np.abs(r).max() * .3)); r = r[a:a + int(dur * SR)].copy()
    x = np.arange(len(r)) / SR; r *= (np.exp(-x / d) * np.minimum(1, (len(r) - np.arange(len(r))) / 3000))[:, None]
    r = np.stack([filt(filt(r[:, c], 'high', 140), 'low', 6000) for c in (0, 1)], 1); r /= np.sqrt((r ** 2).sum(0).mean())
    sf.write(f'{W}/room.wav', r * .5 / np.abs(r).max(), SR, subtype='PCM_16'); os.makedirs(f'{ROOT}/assets/sfx', exist_ok=True)
    for n in ('quarry', 'room'): mp3(f'{W}/{n}.wav', f'{ROOT}/assets/sfx/{n}.mp3')
    write(sounds)
if __name__ == '__main__':
    if sys.argv[2:] == ['add']: fetch(inspect.getsource(home)); add()
    else: fetch(); pack()
