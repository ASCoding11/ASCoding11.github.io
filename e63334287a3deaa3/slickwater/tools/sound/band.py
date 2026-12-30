"""band.py: the band that plays on the game's radio and in its score. Sampled instruments (tools/sound/iowa.py), synthesisers and
drum machines made here, a sequencer, and a mixing desk. The pieces themselves are in songs.py.

  s = Song(bpm, swing=.12, seed=1); s.note('piano', 'keys', beat, 60, 1.5, .8); s.hit('kick', 'drums', beat, .9); y = s.mix({...})
Notes are MIDI numbers, times are beats, levels 0 to 1. Every note is a little early or late, a little louder or softer.
"""
import os, re, glob, hashlib, numpy as np
from scipy import signal as S
from cut import SR, load, filt, shelf, loud, average, kweight
INST = os.environ.get('INST', '/tmp/inst'); CACHE = os.environ.get('BANDCACHE', INST + '/cache'); _c = {}
NAME = {n: i for i, n in enumerate('C Db D Eb E F Gb G Ab A Bb B'.split())}; NAME.update({'C#': 1, 'D#': 3, 'F#': 6, 'G#': 8, 'A#': 10})
def midi(n): m = re.match(r'([A-G][b#]?)(-?\d)$', n); return NAME[m[1]] + 12 * (int(m[2]) + 1)
def hz(m): return 440 * 2 ** ((m - 69) / 12)

# ------------------------------------------------------------------ chords
QUAL = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), 'm9': (0, 3, 7, 10, 14), 'maj9': (0, 4, 7, 11, 14), '9': (0, 4, 7, 10, 14), '13': (0, 4, 10, 14, 21), 'm6': (0, 3, 7, 9), '6': (0, 4, 7, 9), 'dim7': (0, 3, 6, 9), 'm7b5': (0, 3, 6, 10), '7b9': (0, 4, 7, 10, 13), 'sus2': (0, 2, 7), 'sus4': (0, 5, 7), '7sus4': (0, 5, 7, 10), 'add9': (0, 4, 7, 14), 'madd9': (0, 3, 7, 14), '5': (0, 7), 'm11': (0, 3, 7, 10, 17), '7#9': (0, 4, 10, 15)}
def chord(n): m = re.match(r'([A-G][b#]?)([^/]*)(?:/([A-G][b#]?))?$', n); r = NAME[m[1]]; return r, [(r + i) % 12 for i in QUAL[m[2]]], NAME[m[3]] if m[3] else r, m[2]
def voice(name, mid=62, n=4, prev=None, root=False):
    """a chord near `mid`, moving as little as it can from the one before (prev)"""
    r, pc, b, q = chord(name); pc = list(dict.fromkeys(pc)); pc = pc if root or len(pc) <= 3 else pc[1:]; best = None
    for lo in range(mid - 9, mid + 3):
        v = []; m = lo
        while len(v) < n and m < lo + 26:
            if m % 12 in pc: v.append(m)
            m += 1
        c = sum(abs(x - y) for x, y in zip(v, prev)) if prev else abs(np.mean(v) - mid) * n; c += abs(np.mean(v) - mid) * .8 + (3 if v[1] - v[0] < 2 else 0)
        if best is None or c < best[0]: best = (c, v)
    return best[1]
def scale(name):
    r, pc, b, q = chord(name); s = (0, 2, 3, 5, 7, 9, 10) if q[:1] == 'm' and q[:3] != 'maj' and 'b5' not in q else (0, 1, 3, 5, 6, 8, 10) if 'b5' in q else (0, 2, 4, 5, 7, 9, 10) if q[:1] in '79' and q or q == '13' else (0, 2, 4, 6, 7, 9, 11) if 'maj' in q else (0, 2, 4, 5, 7, 9, 11)
    return [(r + i) % 12 for i in s]

# ------------------------------------------------------------------ sampled instruments
def pitch(x):
    n = min(len(x), int(.35 * SR)); w = x[:n] * np.hanning(n); f = np.fft.rfft(w, 4 * n); a = np.fft.irfft(np.abs(f) ** 2)[:SR // 20]; a = a / (a[0] + 1e-12); lo = int(SR / 2200); i = lo
    while i < len(a) - 1 and a[i] > 0: i += 1
    k = i + int(np.argmax(a[i:])); lim = a[k] * .9
    for j in range(max(i, 2), k + 1):
        if a[j] > lim and a[j] >= a[j - 1] and a[j] >= a[min(j + 1, len(a) - 1)]: k = j; break
    return SR / k
def split(f, lo, hi):
    """a file with every note from lo to hi played one after another: cut where the silences are"""
    x = load(f, 2); m = x.mean(1); e = np.sqrt(np.maximum(0, S.sosfiltfilt(S.butter(2, 25 / (SR / 2), output='sos'), m * m))); on = e > max(e.max() * .03, min(e.max() * .2, 6 * np.percentile(e, 5))); out = []; i = 0; idx = np.flatnonzero(np.diff(on.astype(int)))
    seg = []; st = 0 if on[0] else None
    for k in idx:
        if on[k + 1]: st = k
        elif st is not None:
            if seg and st - seg[-1][1] < .12 * SR: seg[-1][1] = k
            elif k - st > .1 * SR: seg.append([st, k])
            st = None
    seg = [q for q in seg if q[1] - q[0] > .15 * SR]
    if lo == hi and seg: seg = [max(seg, key=lambda q: e[q[0]:q[1]].max() * 1.)]
    for q, (a, b) in enumerate(seg):                      # (a note rings until the next one begins)
        a = max(0, a - int(.012 * SR)); b = seg[q + 1][0] - int(.03 * SR) if q + 1 < len(seg) else len(x); y = x[a:b].copy(); p = 69 + 12 * np.log2(pitch(m[a + int(.06 * SR):b]) / 440); guess = lo + q if len(seg) == hi - lo + 1 else None; n = int(round(p))
        if guess is not None: 
            if abs(((p - guess) + 6) % 12 - 6) > 1: continue
            n = guess
        elif not lo - 1 <= n <= hi + 1: continue
        fine = ((p - n) + 6) % 12 - 6; j = np.argmax(np.abs(y).max(1) > np.abs(y).max() * .12); y = y[max(0, j - int(.006 * SR)):][:int(5 * SR)]; z = int(min(.4 * SR, len(y) // 3)); y[-z:] *= np.linspace(1, 0, z)[:, None]; k = int(.003 * SR); y[:k] *= np.linspace(0, 1, k)[:, None]; out.append((n - 0 + (fine if abs(fine) < .6 else 0), y / (np.abs(y).max() + 1e-9)))
    return out
WHAT = {'piano': 'Piano.mf.*', 'pianoF': 'Piano.ff.*', 'guitar': 'Guitar.mf.*', 'guitarF': 'Guitar.ff.*', 'upright': 'Bass.pizz.*', 'vibes': 'Vibraphone.*', 'trumpet': 'Trumpet.vib.mf*', 'trumpetF': 'Trumpet.novib.ff*', 'bone': 'TenorTrombone*', 'sax': 'AltoSax.Vib.mf*', 'saxF': 'AltoSax.Vib.ff*', 'violin': 'Violin*', 'cello': 'Cello*'}
def sampled(name):
    if name in _c: return _c[name]
    os.makedirs(CACHE, exist_ok=True); p = '%s/%s.npz' % (CACHE, name)
    if not os.path.exists(p):
        L = []
        for f in sorted(glob.glob(INST + '/' + WHAT[name])):
            q = os.path.basename(f).split('.')[-2 if '.stereo.' not in f else -3]; r = re.findall(r'[A-G]b?\d', q); L += split(f, midi(r[0]), midi(r[-1]))
        L.sort(key=lambda a: a[0]); np.savez(p, n=[a[0] for a in L], **{'x%d' % i: a[1].astype(np.float32) for i, a in enumerate(L)})
    z = np.load(p); _c[name] = (z['n'], [z['x%d' % i] for i in range(len(z['n']))]); return _c[name]
def play_sample(name, m, dur, vel, rel=.12):
    N, X = sampled(name); i = int(np.argmin(np.abs(N - m))); r = 2 ** ((m - N[i]) / 12); x = X[i]; n = min(int((dur + rel * 3) * SR), int(len(x) / r) - 2); t = np.arange(n) * r; k = t.astype(int); f = (t - k)[:, None]; y = x[k] * (1 - f) + x[k + 1] * f
    a = int(dur * SR)
    if a < n: y[a:] *= np.exp(-np.arange(n - a) / (rel * SR))[:, None]
    z = min(n, int(.01 * SR)); y[-z:] *= np.linspace(1, 0, z)[:, None]; return y * vel

# ------------------------------------------------------------------ synthesisers
def adsr(n, a, d, s, r, dur):
    t = np.arange(n) / SR; e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-3))); k = int(dur * SR); return e * np.where(np.arange(n) < k, 1, np.exp(-(np.arange(n) - k) / (r * SR)))
def saw(f, n, ph=0, cut=8000, square=False):
    """a band-limited saw or square: the sum of its harmonics below `cut`, softly rolled off, from a table"""
    K = max(1, min(400, int(min(18000, cut * 2.5) / f))); key = (K, int(cut / f * 4), square)
    if key not in _c:
        h = np.arange(1, K + 1); a = 1 / h * (1 / (1 + (h * f / cut) ** 4)); a = a * (h % 2) * 1.3 if square else a; q = np.zeros(4097, complex); L = 8192; q[1:K + 1] = a * -1j; T = np.fft.irfft(q, L) * L / 2 * .64; _c[key] = np.append(T, T[0])
    T = _c[key]; p = ((ph + np.cumsum(np.broadcast_to(f, n) if np.ndim(f) == 0 else f) / SR) % 1) * 8192; i = p.astype(int); return T[i] + (T[i + 1] - T[i]) * (p - i)
def synth(kind, m, dur, vel, rng):
    f = hz(m); rel = dict(pad=.5, keys=.25, organ=.05, lead=.12, pluck=.1, stab=.1).get(kind, .06); n = int((dur + rel * 4) * SR); t = np.arange(n) / SR
    if kind == 'pad':
        y = np.stack([sum(saw(f * 2 ** (c / 1200), n, rng.random(), 1500 + 1500 * vel) for c in q) for q in ((-9, -2, 6), (-6, 3, 10))], 1) / 3; return y * adsr(n, min(.35, dur * .4), 1.5, .8, rel, dur)[:, None] * vel
    if kind == 'keys':                                    # an electric piano: a tine and a bar
        i = (1.1 + 1.4 * vel) * np.exp(-t / .55) * min(1, 500 / f); y = np.sin(2 * np.pi * f * t + i * np.sin(2 * np.pi * f * t)) + .16 * vel * np.exp(-t / .05) * np.sin(2 * np.pi * f * 14 * t if f * 14 < 12000 else 2 * np.pi * f * 7 * t); y *= np.exp(-t / (1.9 * (220 / f) ** .4)) * adsr(n, .002, 9, 1, .1, dur); tr = .16 * np.sin(2 * np.pi * 5.1 * t); return np.stack([y * (1 - tr), y * (1 + tr)], 1) * vel * .7
    if kind == 'organ':
        y = sum(a * np.sin(2 * np.pi * f * h * t) for h, a in ((.5, .8), (1, 1), (1.5, .5), (2, .7), (3, .25), (4, .3), (8, .12)) if f * h < 9000) / 3; w = np.sin(2 * np.pi * 6.4 * t); y = np.tanh(y * 1.6) * .6 * adsr(n, .006, 1, 1, .04, dur); return np.stack([y * (1 + .16 * w), y * (1 - .16 * w)], 1) * vel
    if kind == 'lead':
        v = f * 2 ** (np.sin(2 * np.pi * 5.6 * t) * .11 * np.minimum(1, t / .5) / 12); y = saw(f, n, 0, 3800); ph = np.cumsum(v) / SR; L = 8192; T = _c[[k for k in _c if isinstance(k, tuple) and len(k) == 3][-1]]; a = [T[((ph * 2 ** (c / 1200) + z) % 1 * L).astype(int)] for c, z in ((-7, 0), (0, .3), (7, .6))]; e = adsr(n, .012, .6, .75, rel, dur); return np.stack([a[0] * .5 + a[1] * .5, a[1] * .5 + a[2] * .5], 1) * e[:, None] * vel * .8
    if kind in ('pluck', 'stab'):
        d = .16 if kind == 'pluck' else .2; A = [sum(saw(f * 2 ** (c / 1200), n, rng.random(), q) for c in (-6, 6)) / 2 for q in (5200 * (.5 + vel * .6), 900)]; w = np.exp(-t / d); y = A[0] * w + A[1] * (1 - w); y *= np.exp(-t / (d * 2.6)) * adsr(n, .002, 9, 1, rel, dur); return np.stack([y, np.roll(y, 90)], 1) * vel
    if kind == 'sub':
        y = np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t); y = np.tanh(y * 1.3) * adsr(n, .006, .8, .8, .05, dur); return np.stack([y, y], 1) * vel * .8
    if kind == 'sbass':                                   # a filtered synth bass
        A = [saw(f, n, 0, q) + .6 * saw(f * .5, n, .25, q, True) * 0 + .5 * np.sin(2 * np.pi * f * t) for q in (2600 * (.4 + vel * .7), 420)]; w = np.exp(-t / .14); y = (A[0] * w + A[1] * (1 - w)) * adsr(n, .003, .5, .75, .04, dur); return np.stack([y, y], 1) * vel * .7
    if kind == 'ebass':                                   # a finger-played electric bass: a plucked string
        y = string(f, n, .5 + .25 * vel, rng, 1400 + 1600 * vel); y = np.tanh(y * 1.7) * adsr(n, .002, 9, 1, .05, dur); return np.stack([y, y], 1) * vel
    if kind == 'nylon': y = string(f, n, .5, rng, 5200) * adsr(n, .001, 9, 1, .06, dur); return np.stack([y, np.roll(y, 40)], 1) * vel
    raise KeyError(kind)
def string(f, n, pos, rng, bright):
    """a plucked string: noise going round a loop as long as one wave, losing its top each time"""
    d = SR / f; k = int(d - .5); fr = d - .5 - k; b = rng.uniform(-1, 1, k); b = S.lfilter(*S.butter(1, min(.9, bright / (SR / 2))), b); b -= b.mean(); b -= np.roll(b, int(k * .22)) * .8; x = np.zeros(n); x[:min(k, n)] = b[:n]; g = .5 ** (1 / (f * (2.4 if f < 150 else 1.3))); a = np.zeros(k + 3); a[0] = 1; a[k] = -g * .5 * (1 - fr); a[k + 1] = -g * .5; a[k + 2] = -g * .5 * fr; y = S.lfilter([1], a, x); return y / (np.abs(y).max() + 1e-9)

# ------------------------------------------------------------------ drums
def noise(n, rng): return rng.standard_normal(n)
def drum(k, rng):
    def body(dur, f0, f1, sw, dec): t = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / sw)) / SR) * np.exp(-t / dec), t
    def bp(x, lo, hi): return filt(x[:, None], 'bandpass', (lo, hi), 2)[:, 0]
    if k == 'kick': y, t = body(.42, 160, 50, .028, .12); y = np.tanh(y * 2) + bp(noise(len(t), rng), 1500, 5000) * np.exp(-t / .004) * .3
    elif k == 'kick4': y, t = body(.36, 260, 49, .022, .13); y = np.tanh(y * 2.6) + np.exp(-t / .002) * noise(len(t), rng) * .25
    elif k == 'kickR': y, t = body(.4, 130, 62, .02, .1); y = np.tanh(y * 1.8) + bp(noise(len(t), rng), 2200, 6000) * np.exp(-t / .006) * .45
    elif k == '808': y, t = body(1.3, 150, 41, .03, .5); y = np.tanh(y * 1.7)
    elif k == 'snare': y, t = body(.3, 260, 185, .02, .07); w = noise(len(t), rng); y = y * .7 + bp(w, 900, 8500) * np.exp(-t / .085) * .9 + bp(w, 3000, 12000) * np.exp(-t / .025) * .5
    elif k == 'snareR': y, t = body(.45, 240, 175, .02, .12); w = noise(len(t), rng); y = np.tanh(y * 1.2 + bp(w, 700, 9000) * np.exp(-t / .13) * 1.4)
    elif k == 'snareG': y, t = body(.6, 230, 170, .02, .12); w = noise(len(t), rng); y = y * .6 + bp(w, 500, 7000) * (np.exp(-t / .06) + .55 * (t < .26)) * np.minimum(1, (.3 - t).clip(0) / .03) * 1.1       # a gated echo
    elif k == 'rim': y, t = body(.08, 1750, 1650, .01, .012); y = y + .4 * np.sin(2 * np.pi * 480 * t) * np.exp(-t / .02)
    elif k == 'clap': t = np.arange(int(.35 * SR)) / SR; w = bp(noise(len(t), rng), 750, 5200); y = w * (sum(np.exp(-(t - d).clip(0) / .006) * (t >= d) for d in (0, .011, .023)) * .8 + np.exp(-(t - .032).clip(0) / .085) * (t >= .032)) 
    elif k in ('hat', 'hatO'): t = np.arange(int((.09 if k == 'hat' else .42) * SR)) / SR; q = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (2060, 3070, 3720, 5400, 8010, 9300)); y = filt((q * .5 + noise(len(t), rng))[:, None], 'highpass', 7000, 3)[:, 0] * np.exp(-t / (.018 if k == 'hat' else .13))
    elif k == 'shaker': t = np.arange(int(.12 * SR)) / SR; y = bp(noise(len(t), rng), 4500, 12000) * np.minimum(1, t / .025) * np.exp(-(t - .025).clip(0) / .022)
    elif k in ('conga', 'congaS', 'tumba', 'bongo', 'bongoH', 'tomL', 'tomH'):
        f, d, s = dict(conga=(205, .13, .15), congaS=(320, .035, .9), tumba=(150, .19, .12), bongo=(330, .06, .3), bongoH=(470, .045, .3), tomL=(95, .22, .3), tomH=(150, .18, .3))[k]; y, t = body(.7, f * 1.25, f, .015, d); y = y + .35 * np.sin(2 * np.pi * f * 1.52 * t) * np.exp(-t / (d * .5)) + bp(noise(len(t), rng), 1200, 5500) * np.exp(-t / .01) * s * 1.6
    elif k == 'bell': t = np.arange(int(.35 * SR)) / SR; y = (np.sign(np.sin(2 * np.pi * 562 * t)) + np.sign(np.sin(2 * np.pi * 845 * t))) * (np.exp(-t / .015) + .35 * np.exp(-t / .09)); y = bp(y, 500, 5000)
    elif k == 'timbale': y, t = body(.4, 420, 400, .01, .08); y = y + .5 * np.sin(2 * np.pi * 640 * t) * np.exp(-t / .05) + bp(noise(len(t), rng), 2500, 9000) * np.exp(-t / .02) * .5
    else: raise KeyError(k)
    return y / np.abs(y).max()
def bell_eq(x, f, db, q=1.): A = 10 ** (db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); return S.lfilter(np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]) / (1 + al / A), np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]) / (1 + al / A), x, axis=0)
def amp(x, gain):
    """a guitar amplifier: tightened, pushed through two stages that clip unevenly, then a loudspeaker in a box, which is most of the sound"""
    m = x.mean(1, keepdims=True); m = bell_eq(filt(m, 'highpass', 120), 850, 7, .7); e = np.abs(m); m = m / (np.percentile(e[e > e.max() * .02], 90) + 1e-9)
    y = np.tanh(m * gain * .5 + .15) - np.tanh(.15); y = filt(y, 'highpass', 60, 1); y = np.where(y > 0, np.tanh(y * 1.7), np.tanh(y * 1.25) * .95)
    for f, db, q in ((115, 4, 1.2), (420, -5, .9), (1700, 2, 1), (2900, 6, 1.1), (4100, -3, 2)): y = bell_eq(y, f, db, q)
    y = filt(filt(y, 'highpass', 80), 'lowpass', 5200, 4); d = int(.0011 * SR); return np.concatenate([y, np.concatenate([np.zeros((d, 1)), y[:-d]]) * .25 + y * .85], 1)
CALLAN = {'kickR': [('kick_1', 1), ('kick_2', 1)], 'snareR': [('snare_1', 1), ('snare_2_1', 1)], 'tomL': [('low_tom', 1)], 'tomR': [('hi_tom', 1)], 'shaker': [('shaker_3', 1), ('shaker_5', 1)], 'stick': [('stick_1', 1)], 'cajon': [('cajon_kick_1', 1), ('cajon_kick_3', 1)]}      # real drums, by Patrick Callan
REAL = {'rHat': 'hihat.normal.mf', 'rHatF': 'hihat.normal.ff', 'rHatO': 'hihat.footsplash.ff', 'rFoot': 'hihat.footclose.ff', 'ride': '21ride.stick.normal.mf', 'rideB': '21ride.stick.bell.mf', 'crash': '18crash.stick.shoulder.ff', 'crashS': '18crash.stick.shoulder.mf', 'clave': 'clave1.mf', 'guiro': 'guiro.away.mf', 'guiroS': 'guiro.toward.mf', 'tamb': 'tambourine1.normal.mf'}
def struck(k, i):
    key = (k, i % 4)
    if key not in _c:
        if k in REAL:
            x = load(INST + '/' + REAL[k] + '.aif', 2); y = x[max(0, np.argmax(np.abs(x).max(1) > np.abs(x).max() * .08) - 60):][:int((3.2 if 'crash' in k or 'ride' in k else .9) * SR)]; y = filt(y, 'highpass', 250 if k != 'tamb' else 900); y[-2000:] *= np.linspace(1, 0, 2000)[:, None]; y = y[60:] / np.abs(y).max(); y = y * np.exp(-np.arange(len(y)) / SR / .05)[:, None] if k in ('rHat', 'rHatF') else y
        elif k in CALLAN and os.path.isdir(INST + '/callan'):
            q = CALLAN[k]; y = load('%s/callan/%s.wav' % (INST, q[i % len(q)][0]), 2); a = np.argmax(np.abs(y).max(1) > np.abs(y).max() * .1); y = y[max(0, a - 40):]; y = y / np.abs(y).max(); z = min(len(y), 900); y[-z:] *= np.linspace(1, 0, z)[:, None]
            if k == 'snareR': w = drum('snare', np.random.default_rng(i % 4 + 3)); n = max(len(y), len(w)); y = np.pad(y, ((0, n - len(y)), (0, 0))); y += .6 * np.pad(filt(w[:, None], 'highpass', 1400)[:, 0], (0, n - len(w)))[:, None] / 1.
            if k == 'kickR': y = bell_eq(bell_eq(y, 65, 5, 1), 3200, 6, .9)
            y = y / np.abs(y).max()
        else: y = drum(k, np.random.default_rng(i % 4 + 7)); y = np.stack([y, y], 1)
        _c[key] = y
    return _c[key]

# ------------------------------------------------------------------ the sequencer and the desk
def echo(sec, bright, seed=5, pre=.012):
    n = int(sec * 1.3 * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; y = np.zeros((n, 2))
    for lo, hi, k in ((90, 500, 1.15), (500, 2200, 1), (2200, 9000, bright)): y += filt(r.standard_normal((n, 2)), 'bandpass', (lo, hi)) * np.exp(-6.9 * t / (sec * k))[:, None]
    y = np.concatenate([np.zeros((int(pre * SR), 2)), y]); return y / np.sqrt((y ** 2).sum(0).mean())
def limiter(y, top=.84):
    n = int(.004 * SR); p = np.abs(y).max(1); g = np.minimum(1, top / np.maximum(p, 1e-9)); from_ = np.lib.stride_tricks.sliding_window_view(np.pad(g, (n, n), constant_values=1), 2 * n + 1).min(1); w = np.hanning(2 * n + 1); g = np.convolve(np.pad(from_, (n, n), 'edge'), w / w.sum(), 'valid'); return y * g[:, None]
class Song:
    def __init__(s, bpm, swing=0, seed=1, human=.006, grid=.25): s.bpm, s.swing, s.human, s.grid, s.rng, s.T, s.end, s.k, s.ev = bpm, swing, human, grid, np.random.default_rng(seed), {}, 0, 0, []
    def at(s, b):
        g = s.grid; q = round(b / g, 4); i = int(np.floor(q)); return (b + (g * s.swing if i % 2 and abs(q - i) < .02 else 0)) * 60 / s.bpm
    def put(s, tr, sec, y, g=1, pan=0):
        if tr not in s.T: s.T[tr] = np.zeros((SR * 30, 2), np.float32)
        a = max(0, int(sec * SR)); T = s.T[tr]
        if a + len(y) > len(T): T = s.T[tr] = np.concatenate([T, np.zeros((max(SR * 20, a + len(y) - len(T)), 2), np.float32)])
        T[a:a + len(y), 0] += y[:, 0] * g * min(1, 1 - pan); T[a:a + len(y), 1] += y[:, 1] * g * min(1, 1 + pan); s.end = max(s.end, a + len(y))
    def note(s, inst, tr, beat, m, dur, vel=.8, pan=0, slide=0):
        vel = float(np.clip(vel * (1 + s.rng.normal(0, .06)), .05, 1)); t = s.at(beat) + s.rng.normal(0, s.human); d = dur * 60 / s.bpm
        y = play_sample(inst, m, d, vel, dict(piano=.18, pianoF=.18, vibes=.35, upright=.1).get(inst, .07)) if inst in WHAT else synth(inst, m, d, vel, s.rng); s.put(tr, t, y, 1, pan); s.ev.append((tr, beat, m, dur))
    def chord(s, inst, tr, beat, notes, dur, vel=.7, strum=0, spread=.3): [s.note(inst, tr, beat + i * strum, m, dur, vel, (i / max(1, len(notes) - 1) * 2 - 1) * spread) for i, m in enumerate(notes)]
    def hit(s, k, tr, beat, vel=.8, pan=0): s.k += 1; s.put(tr, s.at(beat) + s.rng.normal(0, s.human * .5), struck(k, s.k), float(np.clip(vel * (1 + s.rng.normal(0, .07)), 0, 1.1)), pan)
    def beat(s, tr, bar, k, pat, vel=.8, pan=0, bpb=4):
        """pat: one letter for each step of the bar: . nothing, x a stroke, X a hard one, o a soft one"""
        pat = pat.replace(' ', ''); [s.hit(k, tr, bar * bpb + i * bpb / len(pat), vel * dict(x=1, X=1.25, o=.45)[c], pan) for i, c in enumerate(pat) if c != '.']
    def line(s, inst, tr, beat, text, vel=.8, up=0, **o):
        """a tune: 'E4:1 -:.5 G4:.5' names and lengths in beats, - a rest"""
        for w in text.split():
            n, d = w.split(':'); d = float(d)
            if n != '-': s.note(inst, tr, beat, midi(n) + up, d * .94, vel, **o)
            beat += d
        return beat
    def mix(s, desk, lufs=-16, fade=0, tail=1.5, room=(1.6, .5), wide=1, length=None):
        n = int(length * SR) if length else min(s.end, int((max(e[1] + e[3] for e in s.ev) * 60 / s.bpm + tail) * SR)); out = np.zeros((n, 2)); send = np.zeros((n, 2)); key = None
        def pad(x): return x[:n] if len(x) >= n else np.concatenate([x, np.zeros((n - len(x), 2))])
        if any(d.get('duck') for d in desk.values()):
            k = pad(s.T[desk.get('_key', {}).get('track', 'kick')].astype(float)); e = np.abs(k).max(1); a = np.exp(-1 / (.12 * SR)); e = S.lfilter([1], [1, -a], (e > .3) * 1.); key = np.minimum(1, e / (e.max() + 1e-9) * 2.2)
        for tr, x in s.T.items():
            d = desk.get(tr, {}); x = pad(x.astype(float))
            if d.get('amp'): x = amp(x, d['amp'])
            if d.get('drive'): p = np.abs(x).max() + 1e-9; x = np.tanh(x / p * d['drive']) / np.tanh(d['drive']) * p
            if d.get('hp'): x = filt(x, 'highpass', d['hp'])
            if d.get('lp'): x = filt(x, 'lowpass', d['lp'])
            if d.get('chorus'): t = np.arange(n); m = (.012 + .0035 * np.sin(2 * np.pi * .7 * t / SR)) * SR; i = np.clip(t - m, 0, n - 2); k = i.astype(int); f = (i - k); x = x + .6 * np.stack([x[k, 0] * (1 - f) + x[k + 1, 0] * f, -(x[k, 1] * (1 - f) + x[k + 1, 1] * f)], 1)
            if d.get('delay'): q, fb = d['delay']; q = int(q * 60 / s.bpm * SR); w = np.zeros_like(x); g = fb; y = x
            if d.get('delay'):
                for r in range(4): y = filt(np.concatenate([np.zeros((q, 2)), y])[:n], 'lowpass', 4200)[:, ::-1]; w += y * g; g *= fb
                x = x + w
            if d.get('duck') and key is not None: x = x * (1 - d['duck'] * key)[:, None]
            if d.get('comp'): e = np.sqrt(S.sosfiltfilt(S.butter(1, 8 / (SR / 2), output='sos'), (x ** 2).mean(1)).clip(1e-10)); r = np.sqrt((e ** 2).mean()) + 1e-9; x = x * np.minimum(3, (np.maximum(e, r * .1) / r) ** -d['comp'])[:, None]
            r = np.sqrt((x ** 2).mean()) + 1e-9; x = x * 10 ** (d.get('db', -18) / 20) / r * .5         # (db: how loud this track is, all alike to begin with)
            if d.get('pan'): x = x * [min(1, 1 - d['pan']), min(1, 1 + d['pan'])]
            out += x; send += x * d.get('rev', .12)
        out += S.fftconvolve(send, echo(*room), axes=0)[:n]; m = out.mean(1, keepdims=True); sd = out - m; out = m + filt(sd, 'highpass', 130) * wide
        out = filt(out, 'highpass', 28); y = out
        for _ in range(3): y = limiter(y * 10 ** ((lufs - average(y)) / 20))      # (to the average asked for: the limiter takes a little off, so three goes)
        if fade: k = int(fade * SR); y[-k:] *= (np.cos(np.linspace(0, np.pi, k)) * .5 + .5)[:, None]
        else: k = int(.05 * SR); y[-k:] *= np.linspace(1, 0, k)[:, None]
        return y
def crackle(sec, seed=3): r = np.random.default_rng(seed); n = int(sec * SR); y = np.zeros(n); i = r.integers(0, n, int(sec * 9)); y[i] = r.normal(0, 1, len(i)) * r.random(len(i)) ** 3; y = filt(y[:, None], 'bandpass', (900, 7000)) * 3 + filt(r.standard_normal((n, 1)), 'bandpass', (300, 5000)) * .02; return np.repeat(y, 2, 1)
