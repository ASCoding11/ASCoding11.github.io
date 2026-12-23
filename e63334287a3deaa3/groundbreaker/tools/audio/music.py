"""Writes and plays the music: plucked strings, hand drums, upright bass, a small brass section and a choir of one, all made of numbers.
   python music.py <cache folder>  -> assets/audio/m_*.mp3. Each track is a loop, with a second loop laid over it while there is fighting (A.heat)."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pack
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
SR = 32000; R = np.random.default_rng(5); CACHE = sys.argv[1] if len(sys.argv) > 1 else '.cache'
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def F(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x)
    return x
MEMO = {}
def memo(f):
    def g(*a):
        k = (f.__name__,) + a
        if k not in MEMO: MEMO[k] = f(*a)
        return MEMO[k]
    return g
@memo
def pluck(m, s, br):  # a string: a burst of noise going round
    f = hz(m); n = int(SR / f); x = np.zeros(int(s * SR)); b = F(R.uniform(-1, 1, n + 60), None, 1200 + 5200 * br)[60:]; x[:n] = b; a = np.zeros(n + 2); a[0] = 1; g = .5 ** (1 / (f * .32 * s + 1)); a[n] = -.5 * g; a[n + 1] = -.5 * g; y = lfilter([1], a, x); return F(y, 70) * np.minimum(1, np.linspace(s * 14, 0, len(y)))
@memo
def bass(m, s): t = np.arange(int(s * SR)) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) + .45 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6) + .2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 12)) * np.minimum(1, t / .006) * np.exp(-t * 2.2) * np.minimum(1, (s - t) * 30)
@memo
def brass(m, s, k):
    t = np.arange(int(s * SR)) / SR; f = hz(m); o = 0
    for d in (-.004, 0, .005): p = np.cumsum(f * (1 + d) * (1 + .004 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t * 2))) / SR; o = o + 2 * (p % 1) - 1
    e = np.minimum(1, t / .05) * np.minimum(1, (s - t) / .09); lo = F(o, 90, 500 + 500 * k); hi = F(o, 90, 900 + 2600 * k); return (lo + (hi - lo) * np.minimum(1, t / .09) * np.exp(-t * .8)) * e * .5
@memo
def pad(m, s):
    t = np.arange(int(s * SR)) / SR; o = 0
    for d in (-.006, -.002, .003, .007): p = np.cumsum(hz(m) * (1 + d + .002 * np.sin(2 * np.pi * (.3 + d * 40) * t))) / SR; o = o + 2 * (p % 1) - 1
    return F(o, 120, 1250) * np.minimum(1, t / .7) * np.minimum(1, (s - t) / .8) * .22
@memo
def bell(m, s): t = np.arange(int(s * SR)) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.4) + .5 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 7) + .25 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 16)) * np.minimum(1, t * 900)
@memo
def drum(k):
    n = lambda s: R.standard_normal(int(s * SR)); t = lambda s: np.arange(int(s * SR)) / SR
    if k == 'k': return np.sin(2 * np.pi * np.cumsum(46 + 110 * np.exp(-t(.4) * 34)) / SR) * np.exp(-t(.4) * 9)
    if k == 'K': return np.tanh(2 * np.sin(2 * np.pi * np.cumsum(38 + 120 * np.exp(-t(.9) * 26)) / SR) * np.exp(-t(.9) * 4.6)) + .5 * F(n(.9), 60, 700) * np.exp(-t(.9) * 9)
    if k == 'c': return sum(np.pad(F(n(.12), 900, 5200) * np.exp(-t(.12) * 42), (int(d * SR), 960 - int(d * SR))) for d in (0, .011, .021)) * .8
    if k == 's': return F(n(.09), 4200) * np.sin(np.pi * t(.09) / .09) ** 2 * .7
    if k == 'h': return (np.sin(2 * np.pi * np.cumsum(190 + 60 * np.exp(-t(.22) * 40)) / SR) + .4 * F(n(.22), 700, 3000)) * np.exp(-t(.22) * 22)
    if k == 'H': return (np.sin(2 * np.pi * np.cumsum(300 + 60 * np.exp(-t(.14) * 40)) / SR) + .5 * F(n(.14), 900, 4000)) * np.exp(-t(.14) * 36)
    if k == 't': return np.sin(2 * np.pi * np.cumsum(82 + 70 * np.exp(-t(.6) * 18)) / SR) * np.exp(-t(.6) * 6) + .25 * F(n(.6), 200, 1400) * np.exp(-t(.6) * 16)
ROOM = [F(R.standard_normal(int(1.5 * SR)), 200, 4200) * np.exp(-np.arange(int(1.5 * SR)) / SR * 3.6) * .02 for _ in 'LR']
class Track:
    def __init__(s, bpm, bars, beats=4): s.b = 60 / bpm; s.len = bars * beats * s.b; s.beats = beats; s.x = np.zeros((2, int(s.len * SR) + 6 * SR)); s.w = np.zeros(s.x.shape)
    def put(s, x, beat, g=1, pan=0, wet=.2, hum=.006):
        i = int((beat * s.b + max(0, R.normal(0, hum))) * SR); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); g *= R.uniform(.88, 1.05); m = min(len(x), s.x.shape[1] - i)
        s.x[0, i:i + m] += x[:m] * g * l; s.x[1, i:i + m] += x[:m] * g * r; s.w[0, i:i + m] += x[:m] * g * wet; s.w[1, i:i + m] += x[:m] * g * wet
    def out(s): # the tail folds back over the start, so that it loops
        y = np.array([s.x[c] + fftconvolve(s.w[c], ROOM[c])[:s.x.shape[1]] for c in (0, 1)]); n = int(s.len * SR); o = y[:, :n].copy(); t = y[:, n:]; o[:, :t.shape[1]] += t; return o
MAJ, MIN, SUS = (0, 4, 7), (0, 3, 7), (0, 5, 7)
J = {}
def save(name, base, hot, vol, k=1.):
    a, h = base.out(), hot.out() if hot else None; p = max(np.max(np.abs(a + (h if h is not None else 0))), 1e-6); g = 1.25 / p; pre = int(.05 * SR); fs = []
    for i, x in enumerate((a, h)):
        if x is None: continue
        x = np.tanh(x * g) * .92; x = np.concatenate([x[:, -pre:], x, x[:, :pre]], 1); f = 'm_%s%s.mp3' % (name, '' if i == 0 else '_hot'); open(os.path.join(pack.OUT, f), 'wb').write(pack.mp3(x.T, SR, 80, CACHE, True)); fs.append(f)
    J[name] = {'files': fs, 'a': .05, 'b': .05 + base.len, 'from': .05, 'vol': vol}; print(name, round(base.len, 1), 's')
def strum(t, chord, beat, g, up=False, pan=-.25, br=.6, s=1.1):
    n = [chord[0][0] + 12 * o + i for o in (0, 1) for i in chord[1]]; n = n[1:]; n = n[::-1] if up else n
    for i, m in enumerate(n): t.put(pluck(m + 12, s, br), beat + i * .02, g, pan)
# --------------------------------------------------------------- the city: sunny, quick, off the beat
def city():
    t = Track(112, 16); h = Track(112, 16); pr = [((50,), MAJ), ((57,), MAJ), ((59,), MIN), ((55,), MAJ)] * 2 + [((55,), MAJ), ((57,), MAJ), ((54,), MIN), ((59,), MIN), ((55,), MAJ), ((55,), MAJ), ((57,), SUS), ((57,), MAJ)]; tune = {0: 78, 1.5: 81, 2.5: 78, 3: 76, 4: 74, 6: 73, 6.5: 74, 8: 74, 9.5: 78, 10.5: 81, 11: 83, 12: 81, 14: 78, 15: 76}
    for b, c in enumerate(pr):
        B = b * 4; r = c[0][0]
        for i, d in enumerate((.5, 1.5, 2.5, 3.5)): strum(t, c, B + d, .20, i % 2 == 1, -.3, .7, .5)
        for d, n in ((0, 0), (1.5, 7), (2, 12), (3, 7), (3.5, 4 if c[1] == MAJ else 3)): t.put(bass(r - 12 + n, .7), B + d, .5, 0, .05)
        for d in range(8): t.put(drum('s'), B + d * .5, .14 if d % 2 else .08, .4)
        for d in (0, 2.5): t.put(drum('k'), B + d, .5, 0, .05)
        for d in (1, 3): t.put(drum('c'), B + d, .16, .1)
        for d in (.75, 1.75, 2.25, 3.25, 3.75): t.put(drum('H' if d % 1 == .75 else 'h'), B + d, .11, -.5)
        for d in (0, .75, 1.5, 2, 2.75, 3.5): h.put(drum('t'), B + d, .32, .2)
        if b % 2 == 0: h.put(brass(r + 12, 1.1, .8), B, .15, .3); h.put(brass(r + 19, 1.1, .8), B, .12, .4)
    for k in (0, 16):
        for d, m in tune.items(): t.put(pluck(m, 1.4, .9), k + d, .30, .3, .4)
    for d, m in ((32, 79), (35, 78), (36, 76), (39, 74), (40, 78), (43, 76), (44, 74), (48, 79), (51, 81), (52, 83), (56, 81), (60, 85)): t.put(pluck(m, 2.2, .8), d, .32, .3, .5)
    save('city', t, h, .8)
# --------------------------------------------------------------- the terrace: soup, evening, one string at a time
def home():
    t = Track(74, 16, 3); pr = [((50,), MAJ), ((55,), MAJ), ((54,), MIN), ((55,), MAJ), ((52,), MIN), ((57,), SUS), ((50,), MAJ), ((57,), MAJ)] * 2; mel = [78, 0, 81, 79, 78, 76, 73, 0, 76, 74, 0, 71, 71, 74, 79, 76, 0, 74, 74, 0, 69, 73, 0, 0]
    for b, c in enumerate(pr):
        n = [c[0][0] + i for i in (0, c[1][1], c[1][2], 12, 12 + c[1][1], 12 + c[1][2])]; [t.put(pluck(m, 2.6, .35), b * 3 + i * .5, .3, -.2, .5) for i, m in enumerate((n[0], n[2], n[3], n[4], n[3], n[2]))]
        for m in c[1]: t.put(pad(c[0][0] + 12 + m, 3.4 * t.b), b * 3, .09, .2, .5)
    for i, m in enumerate(mel * 2):
        if m: t.put(pluck(m + (12 if i > 35 and i < 40 else 0), 3, .6), i, .32, .25, .7)
    save('home', t, None, .75)
# --------------------------------------------------------------- a rescue: a clock in the strings, low drums, no tune to hide in
def rescue():
    t = Track(126, 16); h = Track(126, 16); pr = [((50,), MIN), ((50,), MIN), ((46,), MAJ), ((48,), MAJ), ((50,), MIN), ((50,), MIN), ((43,), MIN), ((45,), MAJ)] * 2
    for b, c in enumerate(pr):
        B = b * 4; r = c[0][0]
        for i in range(8): t.put(pluck(r + 12 + (0, 7, c[1][1] + 12, 7, 12, 7, c[1][1] + 12, 7)[i], .5, .5), B + i * .5, .3, -.3 if i % 2 else .3, .25)
        t.put(bass(r - 12, 1.7), B, .6, 0, .05); t.put(bass(r - 12, .6), B + 2.5, .5, 0, .05)
        for d in (0, 1.5, 3): t.put(drum('t'), B + d, .38, .1)
        for i in range(8): t.put(drum('s'), B + i * .5, .13, .5)
        for m in c[1]: t.put(pad(r + 12 + m, 4.4 * t.b), B, .10, 0, .5)
        for d in (0, 1.5, 2, 3, 3.5): h.put(drum('K' if d in (0, 2) else 't'), B + d, .42, 0)
        for d in (0, 1.5, 3): h.put(brass(r + (0 if b % 2 else 12), .5, .9), B + d, .22, .3); h.put(brass(r + 7, .5, .9), B + d, .20, -.3)
    save('rescue', t, h, .85)
# --------------------------------------------------------------- the Tally: seven beats that never come out even
def tally():
    t = Track(132, 16, 7); h = Track(132, 16, 7); rs = [40, 40, 41, 40, 43, 41, 40, 38] * 2
    for b, r in enumerate(rs):
        B = b * 7
        for d in (0, 2, 4, 5.5): t.put(bass(r, .8), B + d, .6, 0, .05)
        for i, m in enumerate((0, 1, 7, 0, 8, 7, 1)): t.put(bell(r + 36 + m, .7), B + i, .10, (-.5, .5)[i % 2], .6, 0)
        for i in range(14): t.put(drum('H' if i % 5 == 4 else 's'), B + i * .5, .16 if i % 5 == 4 else .08, .4, .3, 0)
        for d in (0, 4): t.put(drum('K'), B + d, .45, 0, .3)
        for m in (0, 7, 13): t.put(pad(r + 24 + m, 7.4 * t.b), B, .08, 0, .6)
        for d in (0, 1.5, 3, 4, 5.5, 6): h.put(drum('t'), B + d, .42, .1); h.put(brass(r + 12, .45, 1), B + d, .24, -.3); h.put(brass(r + 19 if b % 2 else r + 13, .45, 1), B + d, .2, .3)
        for d in (2, 5): h.put(drum('c'), B + d, .3)
        if b % 4 == 3: [h.put(brass(r + 24 + m, 3 * t.b, 1), B + 4, .2, 0) for m in (0, 1)]
    save('tally', t, h, .85)
# --------------------------------------------------------------- terms: the home tune, in the minor, with a drum like a heart
def terms():
    t = Track(88, 16, 3); h = Track(88, 16, 3); pr = [((47,), MIN), ((43,), MAJ), ((50,), MAJ), ((45,), MAJ), ((52,), MIN), ((43,), MAJ), ((47,), MIN), ((42,), MAJ)] * 2; mel = [78, 0, 81, 79, 78, 76, 74, 0, 76, 73, 0, 71, 71, 74, 79, 78, 0, 74, 74, 0, 71, 70, 0, 0]
    for b, c in enumerate(pr):
        B = b * 3; r = c[0][0]; t.put(bass(r - 12, 2.4), B, .55, 0, .1); t.put(drum('K'), B, .4, 0, .4); t.put(drum('t'), B + .55, .25, 0, .4)
        for m in c[1]: t.put(pad(r + 12 + m, 3.6 * t.b), B, .13, -.1, .6); h.put(brass(r + 12 + m, 2.7 * t.b, .7), B, .17, .1, .5)
        for i in range(6): h.put(drum('t'), B + i * .5, .42 if i % 3 == 0 else .22, .2); h.put(pluck(r + 12 + (0, 7, 12, c[1][1] + 12, 12, 7)[i], .8, .8), B + i * .5, .3, -.3)
        h.put(drum('c'), B + 2, .3)
    for i, m in enumerate(mel * 2):
        if m: t.put(pluck(m, 3, .45), i, .34, .25, .8); h.put(brass(m, 1.0 * t.b, 1), i, .20, .2, .5)
    save('terms', t, h, .9)
# --------------------------------------------------------------- no deal: the city's tune, and everyone is playing it
def nodeal():
    t = Track(138, 16); h = Track(138, 16); pr = [((50,), MAJ), ((57,), MAJ), ((59,), MIN), ((55,), MAJ), ((50,), MAJ), ((57,), MAJ), ((52,), MIN), ((55,), MAJ), ((47,), MIN), ((55,), MAJ), ((50,), MAJ), ((57,), MAJ), ((55,), MAJ), ((55,), MAJ), ((57,), SUS), ((57,), MAJ)]
    tune = {0: 78, 1.5: 81, 2.5: 78, 3: 76, 4: 74, 6: 73, 6.5: 74, 8: 74, 9.5: 78, 10.5: 81, 11: 83, 12: 81, 14: 78, 15: 76}
    for b, c in enumerate(pr):
        B = b * 4; r = c[0][0]
        for i in range(8): t.put(pluck(r + (12, 19, 24, 19, 12, 19, 24, 12 + c[1][1])[i], .6, .8), B + i * .5, .3, -.35)
        for d, n in ((0, 0), (1, 0), (1.5, 7), (2.5, 12), (3, 7)): t.put(bass(r - 12 + n if r > 48 else r + n, .6), B + d, .55, 0, .05)
        for d in (0, 1.5, 2.5): t.put(drum('K' if d == 0 else 'k'), B + d, .5)
        for d in (1, 3): t.put(drum('c'), B + d, .38)
        for i in range(8): t.put(drum('s'), B + i * .5, .16, .4)
        for i in range(8): h.put(drum('t'), B + i * .5, .42 if i in (0, 3, 6) else .16, .2)
        for m in c[1]: h.put(brass(r + 12 + m, 3.6 * t.b, .8), B, .15, 0, .4)
    for k in (0, 16, 32):
        for d, m in tune.items():
            if k < 32 or d < 12: h.put(brass(m, .9 * t.b + (.6 if d % 4 == 0 else 0), 1), k + d, .30, .15, .4); t.put(pluck(m, 1.2, 1), k + d, .26, .3, .4)
    for d, m, s in ((48, 79, 3), (51, 81, 1), (52, 83, 4), (56, 81, 3), (59, 83, 1), (60, 85, 4)): h.put(brass(m, s * t.b, 1), d, .32, .15, .4); h.put(brass(m - 5, s * t.b, 1), d, .2, -.2, .4)
    save('nodeal', t, h, .95)
if __name__ == '__main__':
    for f in (city, home, rescue, tally, terms, nodeal): f()
    j = pack.index(); j['music'] = J; pack.save(j)
