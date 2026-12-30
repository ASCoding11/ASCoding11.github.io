"""Makes every sound effect from nothing: noise, tones, filters and rooms.  python sfx.py <cache folder>   -> assets/audio/sfx.bin
   A heavy blow here is three things on top of each other: a sharp front, a body you feel, and a tail that says how big the place is."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pack
from scipy.signal import butter, sosfilt, sosfiltfilt
SR = 32000; R = np.random.default_rng(14); CACHE = sys.argv[1] if len(sys.argv) > 1 else '.cache'
T = lambda s: np.arange(int(s * SR)) / SR
N = lambda s: R.standard_normal(int(s * SR)).astype(np.float32)
def F(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, min(lo, SR * .49), 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, min(hi, SR * .49), 'lp', fs=SR, output='sos'), x)
    return x
def sweep(x, f0, f1, q=1.2):   # a band that moves
    n = len(x); o = np.zeros(n); b = 1024; w = np.hanning(b * 2); i = 0
    while i < n:
        f = f0 * (f1 / f0) ** (i / n); s = x[max(0, i - b):i + b]; s = np.pad(s, (0, 2 * b - len(s))); X = np.fft.rfft(s * w); h = np.fft.rfftfreq(2 * b, 1 / SR) + 1; X *= np.exp(-.5 * (np.log2(h / f) * q) ** 2); y = np.fft.irfft(X); a = max(0, i - b); m = min(n - a, 2 * b); o[a:a + m] += y[:m]; i += b
    return o
def env(s, a=.002, d=6.): t = T(s); return np.minimum(1, t / a) * np.exp(-t * d)
def tone(s, f0, f1=None, k=8.): t = T(s); f1 = f1 or f0; f = f1 + (f0 - f1) * np.exp(-t * k); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def mix(*p):  # (sound, gain, start)
    n = max(int(q[2] * SR) + len(q[0]) for q in p); o = np.zeros(n)
    for x, g, a in p: i = int(a * SR); o[i:i + len(x)] += x * g
    return o
def sat(x, k): return np.tanh(x * k) / np.tanh(k)
def norm(x, p=.89): x = x - np.mean(x); x = x * p / (np.max(np.abs(x)) + 1e-9); n = min(300, len(x) // 4); x[-n:] *= np.linspace(1, 0, n); return x
def debris(s, n, lo=500, hi=5000, d=2.5):
    o = np.zeros(int(s * SR)); 
    for _ in range(n): t = R.beta(1, d) * s * .9; L = R.uniform(.02, .09); f = R.uniform(lo, hi); x = F(N(L), f * .6, f * 1.6) * env(L, .001, 45) + .4 * tone(L, f * .5) * env(L, .001, 60); i = int(t * SR); m = min(len(x), len(o) - i); o[i:i + m] += x[:m] * R.uniform(.2, 1) * (1 - t / s)
    return o
def thud(s, f0, f1, k=14, d=7): return tone(s, f0, f1, k) * env(s, .002, d)
def blow(w, deep, tail): return sat(mix((F(N(.05), 900, 9000) * env(.05, .0005, 90), .9 * w, 0), (thud(.5 + tail, 190 * deep, 42 * deep, 22, 7 / (1 + tail)), 1.2, 0), (F(N(.25 + tail), 60, 900) * env(.25 + tail, .001, 14 / (1 + tail * 2)), .9, .002), (F(N(.3 + tail * 2), 200, 2600) * env(.3 + tail * 2, .01, 5 / (.5 + tail)), .22 + .3 * tail, .01)), 1.7)
def voice(s, f0, f1, vow=(700, 1150), breath=.3):  # an effort, not a word
    t = T(s); f = f0 + (f1 - f0) * t / s; ph = np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 6 * t))) / SR; g = ((ph % 1) * 2 - 1) + breath * N(s); o = 0
    for q, b, a in ((vow[0], 110, 1), (vow[1], 140, .6), (2750, 220, .28), (3700, 300, .15)): o = o + F(g, q - b, q + b, 1) * a
    return o * np.minimum(1, t / .03) * np.exp(-t * 2.2 / s)
S = {}
def add(n, *v, **k):
    for i, x in enumerate(v): S[n + ('' if i == 0 else '_%d' % (i + 1))] = (norm(x), k.get('vol', 1), k.get('loop'))
# -------------------------------------------------------------------- hands
add('hitS', *[blow(1.1, 1.25 + .12 * i, .02) for i in range(3)], vol=.62)
add('hitL', *[mix((blow(1.2, .95 + .1 * i, .25), 1, 0), (debris(.4, 8), .25, .03)) for i in range(2)], vol=.85)
add('hitHay', *[mix((blow(1.5, .72 + .05 * i, .9), 1, 0), (sweep(N(1.6), 1800, 90) * env(1.6, .02, 2.4), .5, .03), (thud(1.5, 70, 27, 5, 2.6), .9, .01)) for i in range(2)])
add('swing', *[sweep(N(.24), 500, 1900 + 300 * i, 1.6) * np.hanning(int(.24 * SR)) for i in range(3)], vol=.4)
add('swingL', sweep(N(.42), 260, 1500, 1.5) * np.hanning(int(.42 * SR)), vol=.6)
add('clap', mix((F(N(.03), 700) * env(.03, .0003, 120), 1.4, 0), (blow(1.4, .9, .5), 1, 0), (sweep(N(1.5), 3000, 160) * env(1.5, .01, 3), .8, .02)))
add('lift', mix((F(N(.7), 120, 900) * env(.7, .08, 5), .6, 0), (tone(.7, 62, 94, 3) * env(.7, .1, 4), .5, 0), (debris(.7, 18), .6, .05)), vol=.8)
add('throw', mix((sweep(N(.5), 220, 1300, 1.3) * env(.5, .06, 6), 1, 0), (thud(.4, 130, 60), .6, 0)), vol=.8)
add('coil', mix((tone(.9, 40, 92, -.1) * np.linspace(0, 1, int(.9 * SR)) ** 1.5, .7, 0), (sweep(N(.9), 120, 700) * np.linspace(0, 1, int(.9 * SR)) ** 2, .7, 0)), vol=.35)
# -------------------------------------------------------------------- legs and air
add('leapS', mix((thud(.35, 150, 60), 1, 0), (sweep(N(.5), 300, 1500) * env(.5, .03, 7), .7, 0)), vol=.6)
add('leapL', mix((blow(1.2, .8, .6), 1, 0), (debris(.9, 30), .5, .04), (sweep(N(1.2), 200, 2200) * env(1.2, .05, 3.4), .8, .02)))
add('hop', mix((thud(.16, 170, 90, 30, 20), 1, 0), (F(N(.1), 300, 2500) * env(.1, .002, 40), .4, 0)), vol=.35)
add('landS', mix((thud(.22, 140, 62, 25, 16), 1, 0), (F(N(.16), 200, 2200) * env(.16, .001, 30), .5, 0)), vol=.55)
add('slam', mix((blow(1.5, .62, 1.3), 1, 0), (thud(2.2, 60, 24, 4, 1.8), 1, 0), (debris(2.0, 70), .7, .06)))
add('whoosh', *[sweep(N(.6), 300 + 80 * i, 1200, 1.2) * np.hanning(int(.6 * SR)) for i in range(2)], vol=.6)
add('push', mix((sweep(N(1.3), 160, 1700) * env(1.3, .04, 3), 1, 0), (thud(.9, 95, 38, 6, 4), .9, 0)), vol=.85)
add('boom', mix((F(N(.02), 400) * env(.02, .0003, 150), 1.3, 0), (F(N(.02), 400) * env(.02, .0003, 150), 1.1, .055), (thud(2.4, 74, 26, 5, 1.7), 1.5, 0), (F(N(2.6), 30, 420) * env(2.6, .004, 1.9), 1.5, 0)))
add('wall', *[mix((blow(1.2, .8 + .1 * i, .4), 1, 0), (debris(1.1, 55), .9, .02), (F(N(.8), 100, 1200) * env(.8, .004, 5), .7, 0)) for i in range(3)], vol=.95)
add('glass', *[mix((F(N(.05), 3000) * env(.05, .0004, 70), .8, 0), *[(tone(.5, f) * env(.5, .001, R.uniform(9, 26)), .16, R.uniform(0, .28)) for f in R.uniform(2300, 8200, 34)]) for i in range(2)], vol=.5)
add('crash', *[mix((blow(1, .85, .5), 1, 0), (debris(1.0, 34), .7, .03)) for i in range(2)], vol=.85)
add('crashL', mix((blow(1.4, .6, 1.2), 1, 0), (debris(2.2, 90), .9, .05), (F(N(2.4), 40, 500) * env(2.4, .01, 2), .9, 0)))
add('carHit', *[mix((blow(1, 1, .3), .8, 0), (sum(tone(.6, f) * env(.6, .001, 9) for f in (310 + 30 * i, 523, 811, 1290)) * .25, .9, 0), (F(N(.5), 1500, 7000) * env(.5, .002, 9), .35, .01)) for i in range(2)], vol=.8)
add('splash', mix((sweep(N(1.6), 2200, 380) * env(1.6, .02, 2.6), 1, 0), (thud(.6, 90, 40), .8, 0), (F(N(2.), 1800, 7000) * env(2., .2, 2.2), .35, .1)))
add('groan', mix((F(sat(tone(3.2, 47, 38, 1) + .6 * tone(3.2, 71, 55, .8) + .35 * N(3.2), 2.5), 40, 700) * np.hanning(int(3.2 * SR)) ** .5, 1, 0), (debris(3.2, 26, 200, 1600, 1), .5, 0)), vol=.8)
add('crumble', mix((F(N(5.), 30, 380) * np.minimum(1, T(5.) / .5) * np.exp(-T(5.) * .55), 1.3, 0), (debris(5., 230, 160, 3800, 1.6), .9, .1), (thud(3., 55, 24, 2, 1.2), .9, .9)))
add('creak', mix((F(sat(tone(1.7, 180, 118, 2) * (1 + .8 * np.sign(tone(1.7, 23))) + .2 * N(1.7), 3), 150, 1500) * np.hanning(int(1.7 * SR)), 1, 0)), vol=.45)
add('snap', mix((F(N(.03), 1200) * env(.03, .0003, 110), 1.3, 0), (tone(1.1, 640, 210, 9) * env(1.1, .001, 6), .6, 0), (sweep(N(.6), 5000, 700) * env(.6, .004, 7), .7, .01)), vol=.85)
# -------------------------------------------------------------------- Rafa
add('effort', voice(.3, 168, 122, (560, 1080)), voice(.26, 182, 140, (480, 1220)), vol=.36); add('hurt', voice(.36, 205, 118, (660, 1090)), voice(.3, 186, 112, (560, 1010)), vol=.46)
add('down', mix((blow(1, .7, .9), 1, 0), (tone(2.2, 62, 36, 1) * env(2.2, .05, 1.4), .9, 0)), vol=.9); add('rise', mix((tone(1.6, 55, 110, -.4 + 1.2) * np.hanning(int(1.6 * SR)), .5, 0), (sweep(N(1.4), 150, 1600) * np.linspace(0, 1, int(1.4 * SR)) ** 2, .7, 0), (blow(1.2, .8, .7), 1, 1.32)), vol=.95)
add('heart', mix((thud(.22, 78, 44, 20, 16), 1, 0), (thud(.2, 70, 40, 20, 20), .7, .21)), vol=.8)
add('stepA', *[mix((thud(.07, 160 + 15 * i, 90, 40, 45), .8, 0), (F(N(.06), 500, 3800) * env(.06, .001, 70), .6, 0)) for i in range(4)], vol=.16)
# -------------------------------------------------------------------- the Tally: chalk, slate, beads and a voice with nobody in it
def chalk(s, f): x = F(N(s), f * .7, f * 1.5) * (.6 + .4 * np.sign(tone(s, 41))) + .35 * tone(s, f, f * 1.15, 3) * (.5 + .5 * tone(s, 67)); return x * np.hanning(int(s * SR)) ** .4
add('chalk', *[chalk(.17, 2500 + 300 * i) for i in range(3)], vol=.4); add('tell', mix((chalk(.13, 2900), 1, 0), (chalk(.13, 3300), 1, .16)), vol=.5); add('tellBig', mix(*[(chalk(.1, 2200 + 200 * i), 1, i * .13) for i in range(4)], (tone(.7, 58, 84, 2) * np.hanning(int(.7 * SR)), .9, 0)), vol=.65)
add('levy', mix((chalk(.6, 1500), .8, 0), (sweep(N(.8), 2400, 300) * env(.8, .05, 4), .7, 0), (tone(.8, 92, 60) * env(.8, .02, 5), .8, 0)), vol=.7)
def bead(f, s=.16): return mix((F(N(.012), 2000) * env(.012, .0003, 200), .5, 0), (tone(s, f) * env(s, .0005, 38), 1, 0), (tone(s, f * 2.71) * env(s, .0005, 60), .4, 0))
add('bead', bead(1650), bead(1840), bead(1480), vol=.42); add('rubout', mix((F(N(1.), 900, 6500) * env(1., .03, 5), 1, 0), (thud(.5, 110, 50), .6, 0), *[(bead(1300 + 210 * i), .5, .05 + .06 * i) for i in range(5)]), vol=.75)
add('abacus', mix((blow(1.2, .55, 1.4), .9, 0), (sum(tone(3., f) * env(3., .002, 1.7) for f in (82, 131, 207, 331)) * .3, 1, 0), (bead(620, .4), .8, 0)))
add('toll', sum(tone(4.5, f * (1 + .001 * i)) * env(4.5, .004, d) * g for i, (f, d, g) in enumerate(((98, .7, 1), (196, .9, .6), (235, 1.3, .5), (294, 1.6, .35), (392, 2.2, .3), (588, 3, .2)))), vol=.8)
add('immune', mix((bead(700, .3), 1, 0), (blow(.6, 1.2, .1), .5, 0)), vol=.6)
# -------------------------------------------------------------------- paper, buttons, the street
add('paper', mix((F(N(.35), 1100, 7500) * np.hanning(int(.35 * SR)) * (.5 + .5 * np.abs(N(.35))), 1, 0), (thud(.2, 150, 80, 20, 18), .8, .3)), vol=.5); add('goal', mix((chalk(.14, 1900), .7, 0), (thud(.14, 220, 160, 20, 25), .6, .13)), vol=.4)
add('uiTick', bead(900, .06), vol=.12); add('uiOk', mix((thud(.12, 240, 150, 30, 30), 1, 0), (F(N(.05), 1200, 6000) * env(.05, .001, 70), .5, 0)), vol=.4)
add('tap', mix((thud(.12, 620, 480, 30, 40), 1, 0), (F(N(.03), 900, 4000) * env(.03, .0005, 120), .6, 0)), vol=.8); add('quiet', sweep(N(1.4), 3000, 90) * np.linspace(1, 0, int(1.4 * SR)) ** 2, vol=.6)
add('siren', *[F(sat(tone(2.4, 1, 1) * 0 + np.sin(2 * np.pi * np.cumsum(720 + 240 * np.sin(2 * np.pi * .42 * T(2.4))) / SR), 2), 300, 3000) * np.hanning(int(2.4 * SR)) ** .5], vol=.22); add('horn', F(sat(tone(.8, 311) + tone(.8, 392), 2), 200, 3500) * np.hanning(int(.8 * SR)) ** .25, vol=.4)
def loop(x, a=.4):  # the end runs into the beginning
    n = int(a * SR); y = x[:-n].copy(); k = np.linspace(0, 1, n); y[:n] = y[:n] * np.sqrt(k) + x[-n:] * np.sqrt(1 - k); return y
def add_loop(n, x, vol): x = loop(x); x = x * .7 / np.max(np.abs(x)); p = int(.06 * SR); S[n] = (np.concatenate([x[-p:], x, x[:p]]), vol, (.06, .06 + len(x) / SR))
sl = lambda s, f: F(np.interp(np.arange(int(s * SR)), np.linspace(0, s * SR, int(s * f) + 2), R.uniform(.45, 1, int(s * f) + 2)), None, 4)
add_loop('wind', (F(N(5.4), 90, 700) + .35 * F(N(5.4), 900, 3800)) * sl(5.4, 2), .9); add_loop('fire', (F(N(4.4), 60, 520) * sl(4.4, 7) + .7 * debris(4.4, 120, 900, 5000, 1)), .8); add_loop('sea', (F(N(8.4), 80, 620) * (.45 + .55 * np.sin(np.pi * T(8.4) / 8) ** 2) + .25 * F(N(8.4), 1500, 6000) * np.sin(np.pi * T(8.4) / 8) ** 4), .5); add_loop('city', F(N(7.4), 60, 420) * sl(7.4, 1) + .02 * F(N(7.4), 1200, 3000), .3); add_loop('hum', F(sat(tone(4.4, 55) + .7 * tone(4.4, 82.5) + .4 * tone(4.4, 110.25), 1.4), 40, 900) * sl(4.4, 1), .6)
if __name__ == '__main__': pack.bank('sfx', [(n, pack.mp3(x, SR, 64, CACHE), [len(x) / SR, l[0] if l else 0, l[1] if l else 0, v]) for n, (x, v, l) in S.items()])
