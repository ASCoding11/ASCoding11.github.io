"""Makes every sound effect in Threeline out of numbers: python sfx.py <cache folder> [names...]     (needs numpy, scipy, ffmpeg)
   With names, only those are worked out, into <cache folder>/sfx.npy to be looked at, and nothing is packed; with none, all of them go
   into assets/audio/sfx.bin. The kit and the general sounds began in this site's other action games; the lines, the city and the heroes are ours.

   How a hit is built: a low thump whose pitch falls (bent, so small speakers still show it), a body of filtered noise, a crack a few
   thousandths long, whatever rings (banks of damped tones that are not in tune with each other, which is what metal is), then what falls
   off. Steam is noise whose colour moves. Thunder is a crooked line in the sky, every metre of it cracking at once, heard bit by bit.
   Loops are made on a circle, so there is no seam to hide. Sounds are worked out at 64 kHz
   and kept at 32; the ones with nothing much on top are packed at 24 or 16 to keep the download small."""
import sys, os, zlib, numpy as np
from scipy import signal as sg
from scipy.fft import rfft, irfft, rfftfreq, next_fast_len
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pack
SR, OUT = 64000, 32000
r = np.random.default_rng(1)

# ---------------------------------------------------------------- the kit
def T(d): return np.arange(int(round(d * SR))) / SR
def dec(d, tau, a=.0004): t = T(d); return np.exp(-t / tau) * (1 - np.exp(-t / a))                    # up in a, away in tau
def bump(d, at, w): t = T(d); return np.exp(-.5 * ((t - at) / w) ** 2)
def ease(d, a, b): return np.clip((T(d) - a) / max(1e-6, b - a), 0, 1) ** 2 * (3 - 2 * np.clip((T(d) - a) / max(1e-6, b - a), 0, 1))
def seg(d, *pts):
    """A line through (seconds, value) points, for pitches and levels."""
    p = np.array(pts, float); return np.interp(T(d), p[:, 0], p[:, 1])
def segx(d, *pts): p = np.array(pts, float); return np.exp(np.interp(T(d), p[:, 0], np.log(p[:, 1])))    # the same, by ratio
def band(f, lo, hi, sk=.4):
    l = np.log2(np.maximum(f, 1e-3)); u = np.clip((l - np.log2(lo)) / sk + .5, 0, 1); v = np.clip((np.log2(hi) - l) / sk + .5, 0, 1); return u * u * (3 - 2 * u) * v * v * (3 - 2 * v)
def noise(d, lo=20, hi=15000, tilt=0., sk=.4, g=None):
    """Noise between two pitches, tilted by so many dB an octave; evened out to a level of 1."""
    n = int(round(d * SR)); m = next_fast_len(n + 64, real=True); f = rfftfreq(m, 1 / SR); X = r.standard_normal(len(f)) + 1j * r.standard_normal(len(f)); w = band(f, lo, hi, sk) * (np.maximum(f, 20) / 1000) ** (tilt / 6.02)
    if g is not None: w = w * g(f)
    x = irfft(X * w, m)[:n]; return x / (np.sqrt(np.mean(x * x)) + 1e-12)
def slow(d, hz, lo=0.):
    """A slow wander between about -1 and 1."""
    n = int(round(d * SR)); k = max(4, int(d * hz * 4) + 4); y = r.standard_normal(k + 6); y = np.convolve(y, [.25, .5, .25], 'same')[1:-1]; y /= np.std(y) + 1e-9; x = np.interp(np.arange(n), np.linspace(0, n, len(y)), y); m = max(3, int(SR / hz / 4)) | 1; m = min(m, max(3, (n // 2) | 1)); return np.clip(sg.fftconvolve(np.pad(x, m, 'edge'), np.hanning(m + 2)[1:-1] / np.sum(np.hanning(m + 2)), 'same')[m:-m] * .8, -1.6, 1.6)
def hiss(d, G, win=1024):
    """Noise whose colour moves: G(t, f) is how loud each pitch is at each moment."""
    n = int(round(d * SR)); hop = win // 4; k = n // hop + 5; w = np.hanning(win + 1)[:-1]; f = rfftfreq(win, 1 / SR); t = np.maximum(0, (np.arange(k) - 2) * hop / SR); g = np.broadcast_to(G(t[:, None], f[None, :]), (k, len(f)))
    X = (r.standard_normal((k, len(f))) + 1j * r.standard_normal((k, len(f)))) * g; y = irfft(X, win, axis=1) * w; o = np.zeros((k + 5) * hop)
    for i in range(4): z = y[:, i * hop:(i + 1) * hop]; o[i * hop:(i + k) * hop] += z.ravel()
    return o[2 * hop:2 * hop + n] * 11.3
def lpg(fc, o=2): return lambda t, f: 1 / np.sqrt(1 + (f / fc(t)) ** (2 * o))                                # a low-pass that moves
def bpg(fc, q=1.2, lo=0): return lambda t, f: 1 / np.sqrt(1 + (q * (f / fc(t) - fc(t) / np.maximum(f, 1))) ** 2) + lo
def osc(f, d=None, h=None, ph=0.):
    """A tone that follows the pitch f (a number or a line), with overtones h = [(times, level), ...]."""
    if np.isscalar(f): f = np.full(int(round(d * SR)), float(f))
    p = 2 * np.pi * np.cumsum(f) / SR + ph
    if h is None: return np.sin(p)
    o = np.zeros(len(p))
    for k, a in h:
        ok = np.clip((15500 - f * k) / 1500, 0, 1); o += a * ok * np.sin(p * k + k * k * .7)
    return o
def saw(f, d=None, n=40, tilt=1., odd=False): return osc(f, d, [(k, 1 / k ** tilt) for k in range(1, n + 1, 2 if odd else 1)], ph=r.random() * 6.28)
def thump(d, f0, f1, tp, ta, k=2., a=.0012):
    """The weight of a blow: a low tone that falls from f0 to f1 and is bent hard enough to be heard on a laptop."""
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t / tp); x = np.sin(2 * np.pi * np.cumsum(f) / SR + .3) * np.exp(-t / ta) * (1 - np.exp(-t / a)); return np.tanh(x * k + .12 * k * np.exp(-t / ta)) / np.tanh(k) - .12 * np.exp(-t / ta) * .8
def tones(d, fr, am, tau, hit=.0004):
    """Many damped tones at once."""
    t = T(d); o = np.zeros(len(t)); fr = np.atleast_1d(fr); am = np.broadcast_to(am, fr.shape); tau = np.broadcast_to(tau, fr.shape); ph = r.random(len(fr)) * 2 * np.pi
    for f, a, q, p in zip(fr, am, tau, ph):
        if f > 15000 or a < 1e-4: continue
        m = min(len(t), int(q * 9 * SR) + 64); u = t[:m]; o[:m] += a * np.exp(-u / q) * np.sin(2 * np.pi * f * u + p)
    return o * (1 - np.exp(-t / hit))
def ratios(kind, n):
    if kind == 'bar': k = np.arange(1, n + 1); q = ((2 * k + 1) / 3) ** 2 * np.where(k == 1, 1, 1.0)
    elif kind == 'bell': q = np.array([.5, 1, 1.19, 1.5, 2, 2.51, 2.66, 3.01, 3.37, 4.16, 5.06, 5.43, 6.6, 7.9, 9.3])[:n]
    elif kind == 'tank': a = r.uniform(.55, .95); q = np.sort(np.array([np.sqrt((i * a) ** 2 + j * j) ** 1.35 for i in range(0, 9) for j in range(1, 7)]))[:n]; q = q / q[0]
    else: a = r.uniform(.6, .92); q = np.sort(np.array([(i * i * a + j * j) for i in range(1, 9) for j in range(1, 9)]))[:n]; q = q / q[0]                    # a plate
    return q * (1 + r.normal(0, .012, len(q)))
def metal(d, base, n=24, kind='plate', t60=.8, tilt=3., damp=2500., hit=.0004, split=.0016):
    """Something iron, struck. base: its lowest note. t60: how long that rings. tilt: dB an octave lost upward. damp: above this, tones die sooner."""
    q = ratios(kind, n); f = base * q; a = r.uniform(.35, 1, len(q)) * (q ** (-tilt / 6.02)); tau = t60 / 6.9 / (1 + (f / damp) ** 1.3) * r.uniform(.7, 1.3, len(q)); f2 = f * (1 + r.normal(0, split, len(q))); return tones(d, np.r_[f, f2], np.r_[a, a * r.uniform(.3, .9, len(q))], np.r_[tau, tau * r.uniform(.6, 1.1, len(q))], hit) / np.sqrt(np.sum(a * a) + 1e-9)
def bq(kind, f, q=.8, db=0.):
    A = 10 ** (db / 40); w = 2 * np.pi * min(f, SR * .49) / SR; c, s = np.cos(w), np.sin(w); al = s / (2 * q)
    if kind == 'lp': b, a = [(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]
    elif kind == 'hp': b, a = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]
    elif kind == 'bp': b, a = [al, 0, -al], [1 + al, -2 * c, 1 - al]
    elif kind == 'pk': b, a = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
    elif kind == 'hs': z = 2 * np.sqrt(A) * al; b, a = [A * ((A + 1) + (A - 1) * c + z), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - z)], [(A + 1) - (A - 1) * c + z, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - z]
    else: z = 2 * np.sqrt(A) * al; b, a = [A * ((A + 1) - (A - 1) * c + z), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - z)], [(A + 1) + (A - 1) * c + z, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - z]
    return np.array(b) / a[0], np.array(a) / a[0]
CIRC = [False]                                                                                                 # while a loop is being made, everything wraps round
def filt(x, kind, f, q=.8, db=0.):
    b, a = bq(kind, f, q, db)
    if CIRC[0]: X = rfft(x); w = np.exp(-2j * np.pi * rfftfreq(len(x), 1 / SR) / SR); return irfft(X * (b[0] + b[1] * w + b[2] * w * w) / (a[0] + a[1] * w + a[2] * w * w), len(x))
    return sg.lfilter(b, a, x)
def lp(x, f, q=.71): return filt(x, 'lp', f, q)
def hp(x, f, q=.71): return filt(x, 'hp', f, q)
def pk(x, f, q, db): return filt(x, 'pk', f, q, db)
def bp(x, f, q): return filt(x, 'bp', f, q)
def drive(x, k=2., bias=0.):
    m = np.max(np.abs(x)) + 1e-9; y = np.tanh(x / m * k + bias) - np.tanh(bias); return y / (np.max(np.abs(y)) + 1e-9)
def one(x): return x / (np.max(np.abs(x)) + 1e-9)
def mix(*parts, d=None):
    """(sound, level, seconds in) laid over each other. Levels are peaks: every part is brought to 1 first."""
    n = int(d * SR) if d else 0
    for p in parts: n = max(n, (int(p[2] * SR) if len(p) > 2 else 0) + len(p[0])) if not d else n
    o = np.zeros(n)
    for p in parts:
        i = int(p[2] * SR) if len(p) > 2 else 0; x = one(p[0]) * p[1]; m = min(len(x), n - i)
        if m > 0: o[i:i + m] += x[:m]
    return o
def put(o, x, i):
    """Adds x at sample i; round the circle when making a loop."""
    n = len(o)
    if CIRC[0]:
        i %= n
        while len(x): m = min(len(x), n - i); o[i:i + m] += x[:m]; x = x[m:]; i = 0
    elif i < n: m = min(len(x), n - i); o[i:i + m] += x[:m]
def chips(d, n, t0=.01, sp=.18, lo=900, hi=6500, ring=.006, run=1.):
    """What falls off: grit and splinters, thick at first and then the last few."""
    o = np.zeros(int(d * SR)); pool = []
    for _ in range(14): f = np.exp(r.uniform(np.log(lo), np.log(hi))); q = ring * r.uniform(.4, 1.8) * (2000 / f) ** .3; pool.append(tones(q * 7, [f, f * r.uniform(1.3, 1.9), f * r.uniform(2.1, 2.9)], [1, .6, .35], [q, q * .7, q * .5], .0002) + noise(q * 7, f * .6, min(15000, f * 3)) * np.exp(-T(q * 7) / (q * .35)) * .5)
    t = t0 + r.exponential(sp, n) * run; a = r.exponential(.4, n) * np.exp(-(t - t0) / (sp * 2.2)) + .02
    for ti, ai in zip(t, a): put(o, pool[r.integers(14)] * ai, int(ti * SR)) if ti < d - .02 else None
    return o
def tail(x, t60, mixk, lo=60, hi=5000, pre=.004, d=None, seed=7):
    """The room it happened in, for sounds the game plays without one."""
    global r; keep, r = r, np.random.default_rng(seed); n = d or t60; ir = hiss(n, lambda t, f: band(f, lo, hi) * np.exp(-6.9 * t / (t60 * (1 / (1 + (f / 2600) ** 1.1) * .85 + .15)))) ; r = keep; ir[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR)); ir /= np.sqrt(np.sum(ir * ir)); p = int(pre * SR); w = sg.fftconvolve(x, ir); o = np.zeros(max(len(x), p + len(w))); o[:len(x)] += x; k = np.sqrt(np.sum(x * x) / (np.sum(w * w) + 1e-12)); o[p:p + len(w)] += w * k * mixk; return o
def creak(d, rate, fr, tau, amp=None, jit=.25, hit=.0004, am=None):
    """Stick and slip: something heavy dragging against itself. rate(t): slips a second; fr, tau: what they set ringing."""
    t = T(d); n = len(t); rt = rate if isinstance(rate, np.ndarray) else np.full(n, float(rate)); ph = np.cumsum(rt) / SR; k = np.floor(ph).astype(int); at = np.nonzero(np.diff(k))[0]; e = np.zeros(n)
    for i in at: j = int(i + r.normal(0, jit) * SR / rt[i] * .5); e[min(n - 1, max(0, j))] += r.uniform(.4, 1)
    if amp is not None: e *= amp
    ir = tones(min(d, float(np.max(tau)) * 7), np.atleast_1d(fr), am if am is not None else 1., tau, hit); return sg.fftconvolve(e, ir)[:n]
def bubbles(d, n, dens, lo=400, hi=3800, q=.018):
    """Water: every plop is a bubble ringing, its note rising as it nears the air."""
    o = np.zeros(int(d * SR)); u = np.sort(r.random(n)); dmax = np.max(dens); c = np.cumsum(dens) / np.sum(dens); at = np.searchsorted(c, u); D = q * 6; t = T(D)
    for i in at: f = np.exp(r.uniform(np.log(lo), np.log(hi))); z = q * r.uniform(.4, 1.6) * (900 / f) ** .35; put(o, r.exponential(.5) * (700 / f) ** .4 * np.exp(-t / z) * (1 - np.exp(-t / .0006)) * np.sin(2 * np.pi * (f * t + f * r.uniform(.4, 2.4) * t * t) + r.random() * 6) * (.25 + dens[min(i, len(dens) - 1)] / dmax), i)
    return o
def sky(dist, d, top=2600, step=2.2, wide=.62, nw=.0032, br=3, seed=None):
    """Lightning: a crooked channel from the ground to the cloud, every bit of it cracking at once and heard when it gets here."""
    q = np.random.default_rng(seed) if seed is not None else r; parts = []; starts = [(np.array([dist, 0., 0.]), np.array([0, 0, 1.]), top, 1.)]; main = None
    for b in range(br + 1):
        p0, d0, L, k = starts[b] if b == 0 else (main[q.integers(len(main) // 8, len(main) // 2)], np.r_[q.normal(0, 1, 2), q.uniform(-.2, .5)], top * q.uniform(.2, .5), q.uniform(.3, .7)); d0 = d0 / np.linalg.norm(d0); n = int(L / step); v = q.normal(0, 1, (n, 3)); u = np.zeros((n, 3)); c = d0.copy()
        for i in range(n): c = c * .86 + v[i] * wide * .42 + d0 * .14; u[i] = c / np.linalg.norm(c)
        P = p0 + np.cumsum(u * step, 0); R = np.linalg.norm(P, axis=1); s = np.abs(np.sum(P / R[:, None] * u, 1)); parts.append((R, (1 - s * .75) * k))
        if b == 0: main = P
    R = np.concatenate([p[0] for p in parts]); A = np.concatenate([p[1] for p in parts]) / R ** 1.0 * dist; tm = (R - R.min()) / 340; o = np.zeros(int(d * SR)); ed = np.quantile(R, np.linspace(0, 1, 11)); ed[-1] += 1
    for i in range(10):
        m = (R >= ed[i]) & (R < ed[i + 1]) & (tm < d - .02)
        if not m.any(): continue
        e = np.bincount((tm[m] * SR).astype(int), A[m], len(o)); w = nw * (1 + ed[i] / 420); k = int(w * SR); s = np.linspace(1, -1, k) * np.minimum(1, np.arange(k) / 8.) * np.minimum(1, np.arange(k)[::-1] / 8.); fc = 15000 / (1 + ed[i] / 170); y = sg.fftconvolve(e, s)[:len(o)]; o += lp(y, max(130, fc), .6)
    return o

# ---------------------------------------------------------------- the same, on a circle: for loops
def ring(d): return int(round(d * SR / 128)) * 128
def cnoise(n, lo=20, hi=15000, tilt=0., sk=.4, g=None): f = rfftfreq(n, 1 / SR); w = band(f, lo, hi, sk) * (np.maximum(f, 20) / 1000) ** (tilt / 6.02) * (g(f) if g else 1); x = irfft((r.standard_normal(len(f)) + 1j * r.standard_normal(len(f))) * w, n); return x / np.std(x)
def cslow(n, a, b):
    """A wander that comes back to where it began: a..b turns each time round."""
    k = np.arange(max(1, a), b + 1); t = np.arange(n) / n * 2 * np.pi; x = np.zeros(n)
    for i in k: x += r.normal(0, 1) * np.sin(i * t + r.random() * 6.28) / np.sqrt(i)
    return x / (np.std(x) + 1e-9)
def chiss(n, G, win=1024):
    """hiss() round a circle. G(u, f): u goes 0..1 once round."""
    hop = win // 4; k = n // hop; assert k * hop == n, n; w = np.hanning(win + 1)[:-1]; f = rfftfreq(win, 1 / SR); u = (np.arange(k) / k)[:, None]; X = (r.standard_normal((k, len(f))) + 1j * r.standard_normal((k, len(f)))) * np.broadcast_to(G(u, f[None, :]), (k, len(f))); y = irfft(X, win, axis=1) * w; o = np.zeros(n + win)
    for i in range(4): o[i * hop:i * hop + n] += y[:, i * hop:(i + 1) * hop].ravel()
    o[:win] += o[n:]; return o[:n] * 11.3
def cosc(n, turns, h=((1, 1),), wob=None):
    """A tone that fits a whole number of turns into the loop."""
    p = 2 * np.pi * round(turns) * np.arange(n) / n + (wob if wob is not None else 0); o = np.zeros(n)
    for k, a in h:
        if turns * k / n * SR < 15000: o += a * np.sin(p * k + k * k * .7)
    return o
def hz(n, f): return f * n / SR                                                                              # turns for a pitch

# ---------------------------------------------------------------- finishing
def down(x): return sg.resample_poly(x, 1, SR // OUT, window=('kaiser', 9.))
def cdown(x): X = rfft(x); n = len(x) * OUT // SR; Y = X[:n // 2 + 1].copy(); f = rfftfreq(n, 1 / OUT); Y *= np.clip((15800 - f) / 600, 0, 1); return irfft(Y, n) * OUT / SR
def kw(x, sr=OUT):
    """How it weighs on the ear (the K curve of ITU-R BS.1770)."""
    def bi(b, a, x): return sg.lfilter(b, a, x)
    K = np.tan(np.pi * 1681.9744509555319 / sr); Q = .7071752369554193; Vh = 10 ** (3.99984385397 / 20); Vb = Vh ** .499666774155; a0 = 1 + K / Q + K * K; x = bi(np.array([Vh + Vb * K / Q + K * K, 2 * (K * K - Vh), Vh - Vb * K / Q + K * K]) / a0, np.array([1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]), x)
    K = np.tan(np.pi * 38.13547087613982 / sr); Q = .5003270373253953; a0 = 1 + K / Q + K * K; return bi(np.array([1., -2., 1.]), np.array([1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]), x)
def loud(x, win=.2, sr=OUT):
    """The loudest fifth of a second, in LUFS: about how loud a short sound seems."""
    w = int(win * sr); y = kw(np.concatenate([np.zeros(w // 2), x, np.zeros(w)]), sr) ** 2; c = np.cumsum(np.r_[0, y]); m = (c[w:] - c[:-w]) / w; return -.691 + 10 * np.log10(np.max(m) + 1e-12)
def limit(x, ceil=.89, look=.0015, rel=.05):
    """Holds the peaks down without blunting them all: gain comes down just before a peak and lets go over rel seconds."""
    n = max(1, int(look * SR)); a = np.abs(x); g = np.minimum(1, ceil / np.maximum(a, 1e-9)); from_ = sg.lfilter; m = -np.array([0.]); G = np.minimum.reduceat(g, np.arange(0, len(g), n)); k = np.exp(-look / rel); H = np.empty(len(G)); y = 1.
    for i in range(len(G)): nx = min(G[i], G[min(i + 1, len(G) - 1)]); y = nx if nx < y else 1 - (1 - y) * k; y = min(y, nx); H[i] = y
    s = np.interp(np.arange(len(x)), np.arange(len(H)) * n + n / 2, H); return np.clip(x * s, -ceil * 1.02, ceil * 1.02)
def squash(x, over):
    """Pushes a sound over dB into the limiter: louder without a higher peak."""
    return limit(one(x) * 10 ** (over / 20))
BANDS = ((20, 120), (120, 700), (700, 4000), (4000, 16000))
def balance(x, want, most=13):
    """Evens a sound out so each part of the ear gets its share: want = percent of the energy under 120 Hz, to 700, to 4000, above. A
    boom that is all bottom is silent on a laptop; this is what makes it a boom there too. The filter only ever rings after a blow."""
    n = len(x); m = n if CIRC[0] else next_fast_len(n + 16384, real=True); X = rfft(x, m); f = np.maximum(rfftfreq(m, 1 / SR), 10); P = np.abs(X) ** 2; b = [(f >= lo) & (f < hi) for lo, hi in BANDS]; w = np.array(want, float) / 100; g = np.zeros(4); c = np.log2([62, 290, 1650, 7500]); u = np.log2(f); H = np.ones(len(f))
    for _ in range(9): e = np.array([(P * H * H)[q].sum() for q in b]) + 1e-12; g = np.clip(g + 10 * np.log10(np.maximum(w, .001) / (e / e.sum())) * .75, -most, most); g -= np.mean(g); H = 10 ** (np.interp(u, c, g) / 20)
    q = irfft(np.log(H), m); h = np.zeros(m); h[0] = q[0]; h[1:m // 2] = 2 * q[1:m // 2]; h[m // 2] = q[m // 2]; return irfft(X * np.exp(rfft(h)), m)[:n]
def finish(x, floor=-46, fin=.0003, fout=.02):
    """Down to 32 kHz, nothing under the ear's reach, the end cut where nobody would hear it, soft edges."""
    x = down(np.concatenate([x, np.zeros(256)])); b, a = sg.butter(2, 24 / (OUT / 2), 'hp'); x = sg.lfilter(b, a, x); m = np.max(np.abs(x)); x = x / m * .89; e = np.sqrt(sg.fftconvolve(x * x, np.ones(480) / 480, 'same').clip(0)); on = np.nonzero(e > .89 * 10 ** (floor / 20) * .5)[0]; n = min(len(x), on[-1] + 200) if len(on) else len(x); x = x[:n].copy(); k = max(2, int(fin * OUT)); x[:k] *= np.linspace(0, 1, k); k = min(len(x) // 3, max(16, int(fout * OUT))); x[-k:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, k)); return x
S = {}                                                                                                         # name -> (maker, loudness wanted, takes, kbps, loop?, options)
def sound(lv, takes=1, kbps=48, loop=0, **o):
    def g(f): S[f.__name__.rstrip('_')] = (f, lv, takes, kbps, loop, o); return f
    return g

# ---------------------------------------------------------------- pieces used all over
def crack(d, tau=.0024, lo=900, hi=14000, tilt=-1.): return noise(d, lo, hi, tilt) * dec(d, tau, .00008)
def body(d, lo, hi, tau, tilt=-2., a=.0008): return noise(d, lo, hi, tilt) * dec(d, tau, a)
def steam(d, f0=6500, f1=2400, tau=.25, a=.01, q=.8, low=.3, flut=.3):
    """A valve letting go: its colour falls as the pressure does, and it flutters."""
    x = hiss(d, lambda t, f: bpg(lambda t: f1 + (f0 - f1) * np.exp(-t / (tau * 1.1)), q)(t, f) * band(f, 300, 14500) + low * band(f, 90, 800) * np.exp(-t / (tau * .5))); return x * dec(d, tau, a) * (1 + flut * slow(d, 26))
def blast(d, tau, fc0=9000, fc1=170, tf=.07, tilt=-2.5, a=.0012, o=1.4):
    """Fire and air: wide open for an instant, then only the low end is left."""
    return hiss(d, lambda t, f: lpg(lambda t: fc1 + (fc0 - fc1) * np.exp(-t / tf), o)(t, f) * (np.maximum(f, 40) / 400) ** (tilt / 6.02) * band(f, 28, 15000)) * dec(d, tau, a)
def rumble(d, tau, lo=26, hi=150, a=.05, hz=7): return noise(d, lo, hi, -3) * dec(d, tau, a) * (1 + .45 * slow(d, hz))
def sizzle(d, n, tau, lo=2500, hi=11000):
    """Sparks and small arcs: hard little ticks, close together and then not."""
    o = np.zeros(int(d * SR)); pool = [noise(.004, r.uniform(lo, hi * .6), hi, 0) * np.exp(-T(.004) / r.uniform(.0002, .0009)) for _ in range(12)]; t = r.exponential(tau, n)
    for x in t:
        if x < d - .01: put(o, pool[r.integers(12)] * r.exponential(.5) * np.exp(-x / tau * .3), int(x * SR))
    return o
def buzz(d, f, tau, lo=700, hi=6000, a=.001): e = np.clip(saw(np.full(int(round(d * SR)), float(f)) * (1 + .03 * slow(d, 40)), n=60, tilt=.35), -2, 4); return bp(e * (.6 + .4 * noise(d, 400, 9000)), np.sqrt(lo * hi), .8) * dec(d, tau, a)
def zap(d, f0, f1, tp, tau, beta=2.4, ratio=1.41):
    """An electric shot: a tone that falls down a well, roughened by another."""
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t / tp); p = 2 * np.pi * np.cumsum(f) / SR; return np.sin(p + beta * np.exp(-t / (tau * .8)) * np.sin(p * ratio)) * dec(d, tau, .0003)
def servo(d, f0, f1, q=.5):
    """A small geared motor."""
    f = seg(d, (0, f0 * .7), (d * .25, f0), (d * .8, f1), (d, f1 * .8)) * (1 + .006 * slow(d, 60)); x = saw(f, n=12, tilt=1.1) * .5 + saw(f * 2.76, n=5, tilt=1.4) * .35 + bp(noise(d, 800, 9000), 2600, 1.5) * .25; e = seg(d, (0, 0), (d * .12, 1), (d * .85, .8), (d, 0)); return hp(x * e, 280)
def clack(d=.12, f=1300, k=1., t60=.09): return mix((crack(d, .0011, 1500, 14000), .9), (metal(d, f, 10, 'plate', t60, 2.5, 5000), .8), (thump(d, 260 * k, 120, .006, .016, 2), .7), d=d)
def clunk(d=.3, f=240, sub=120, t60=.22): return mix((thump(d, sub * 1.6, sub * .55, .014, .045, 2.6), 1), (metal(d, f, 20, 'tank', t60, 3, 2600), .65), (crack(d, .0016, 1200, 12000), .55), (body(d, 200, 1500, .014), .6), d=d)
def swish(d, f0, f1, f2, at=.45, w=.2, q=1.1):
    """Something going past quickly."""
    return hiss(d, lambda t, f: bpg(lambda t: np.interp(t, [0, d * at, d], [f0, f1, f2]), q)(t, f) * band(f, 80, 13000)) * bump(d, d * at, d * w)
def links(d, n, t0=0., t1=None, f=1500, k=1., acc=1.):
    """A chain running: link after link."""
    o = np.zeros(int(d * SR)); t1 = t1 or d * .95; u = (np.arange(n) + r.uniform(-.3, .3, n)) / n; pool = [metal(.12, f * r.uniform(.7, 1.6), 7, 'bar', r.uniform(.05, .14), 1.5, 5200) + crack(.12, .0008, 1500, 12000) * .4 for _ in range(9)]
    for i in range(n): put(o, pool[r.integers(9)] * r.uniform(.35, 1) * k, int((t0 + (t1 - t0) * np.clip(u[i], 0, 1) ** acc) * SR))
    return o
def bells(d, f, t60=1.2, n=12, tilt=4., hit=.0012, damp=2600): q = ratios('bell', n); a = np.array([.35, 1, .55, .3, .8, .3, .25, .4, .15, .3, .1, .15, .1, .08, .06])[:n] * q ** (-tilt / 12.); return tones(d, np.r_[f * q, f * q * 1.0024], np.r_[a, a * .6], np.r_[1, 1] .repeat(n) * t60 / 6.9 / np.r_[1 + (f * q / damp) ** 1.1, 1 + (f * q / damp) ** 1.1], hit)
def glass(d, f, t60=1.6, a=.02): q = np.array([1, 2.32, 4.25, 6.63, 9.38]); m = np.array([1, .5, .3, .16, .08]); return tones(d, np.r_[f * q, f * q * 1.0031], np.r_[m, m * .8], np.r_[t60 / 6.9 / q ** .5, t60 / 7.5 / q ** .5], a)
def horn(d, fs, att=.12, rel=.35, cut=1500, rough=.0, lev=None, sag=.04, breath=.12):
    """Steam or air through a horn, or several at once."""
    e = np.clip(np.minimum(T(d) / att, (d - T(d)) / rel), 0, 1) ** .8; o = 0
    for i, f in enumerate(fs): g = f * (1 - sag * (1 - np.clip(T(d) / att, 0, 1)) - sag * 1.4 * (1 - np.clip((d - T(d)) / rel, 0, 1))) * (1 + .0022 * slow(d, 5)); x = saw(g, n=int(min(48, 9000 / f)), tilt=.75); o = o + x * (lev[i] if lev else 1) * (1 + rough * slow(d, 30))
    c = cut * (.35 + .65 * e); x = o * e; y = lp(lp(x, cut), cut * 1.6); return y / np.std(y) + breath * hiss(d, lambda t, f: band(f, 400, 7000)) * e / 1.
def growl(d, f, form, amp, rough=.35, am=0.):
    """A throat that is not alive: low, uneven pulses through a mouth that opens and shuts. form: [(line of Hz, q, level)...]"""
    f = f * (1 + rough * .22 * slow(d, 38) + .04 * slow(d, 6)); src = saw(f, n=70, tilt=.8) + .5 * saw(f * .5, n=70, tilt=.7) + .35 * noise(d, 200, 7000, -3); src *= (1 + (am * np.sin(2 * np.pi * np.cumsum(np.full(len(f), 27.) * (1 + .2 * slow(d, 5))) / SR) if am else 0)); o = np.zeros(len(src)); hop = 512; w = np.hanning(2 * hop + 1)[:-1]
    for i in range(-1, len(src) // hop + 1):
        a = i * hop; s0, s1 = max(0, a), min(len(src), a + 2 * hop)
        if s1 - s0 < 32: continue
        pad = 1024; b0 = max(0, s0 - pad); z = src[b0:s1]; y = 0; c = min(len(src) - 1, max(0, a + hop))
        for fr, q, l in form: B, A = bq('bp', max(60., fr[c]), q); y = y + sg.lfilter(B, A, z) * l
        o[s0:s1] += y[s0 - b0:] * w[s0 - a:s1 - a]
    return o * amp

# ---------------------------------------------------------------- general sounds
def turn(db): return min(1.8, 10 ** (db / 20))                                                                # the game plays them louder than full scale and holds them with a compressor: up to a point
def boot(k, d, heel, sole, gap, a=.45): return mix((heel, 1), (sole, a, gap * [1, 1.15, .88, 1.05][k % 4]), d=d)
def pluck(d, f, t60=1.2, bright=1., hit=.0008): k = np.arange(1, 22); q = f * k * np.sqrt(1 + .00035 * k * k); a = np.abs(np.sin(np.pi * k * .19)) / k ** (1.35 - .35 * bright) + .02; return tones(d, q, a, t60 / 6.9 / (1 + .22 * (k - 1)), hit) + .12 * crack(d, .0015, 800, 6000)
def cgr(n, m, make, lo=.05):
    """m small sounds scattered round the loop."""
    o = np.zeros(n); pool = [make() for _ in range(12)]
    for _ in range(m): put(o, pool[r.integers(12)] * max(lo, r.exponential(.4)), r.integers(n))
    return o
def cbub(n, m, lo, hi, q=.018):
    o = np.zeros(n); t = T(q * 6)
    for _ in range(m): f = np.exp(r.uniform(np.log(lo), np.log(hi))); z = q * r.uniform(.4, 1.6) * (900 / f) ** .35; put(o, r.exponential(.4) * (700 / f) ** .4 * np.exp(-t / z) * (1 - np.exp(-t / .0006)) * np.sin(2 * np.pi * (f * t + f * r.uniform(.3, 2) * t * t) + r.random() * 6), r.integers(n))
    return o
@sound(-13.5, 3, 48, over=3, bal=(8, 32, 44, 16), floor=-40, fout=.16)
def anvil(k): v = [1, 1.012, .99][k]; d = 1.15; return drive(mix((crack(d, .0015, 1500, 14000), .9), (thump(d, 200, 84, .012, .035, 2.6), .8), (tones(d, np.array([1184, 1189, 3266, 3281, 5020, 6410, 8890]) * v, [1, .7, .7, .5, .22, .3, .15], [.17, .15, .10, .09, .05, .05, .03]), .85), (metal(d, 604 * v, 16, 'plate', .35, 2.2, 3000), .6), (body(d, 250, 2200, .012), .55), (chips(d, 10, .01, .1, 2500, 9000, .004), .1)), 1.6)
@sound(-15.5, 2, 32, bal=(28, 45, 21, 6))
def landSoft(k): d = .42; return drive(mix((thump(d, [125, 116][k], 52, .02, .05, 2.4), 1), (body(d, 120, 900, .03), .8), (crack(d, .004, 700, 6000, -4), .5), (chips(d, 18, .01, .06, 1500, 7000, .003), .13), (metal(.2, [860, 790][k], 8, 'plate', .1, 3), .09, .03), (body(d, 200, 1500, .02), .35, .055)), 1.5)
@sound(-10.5, 1, 32, over=5, bal=(36, 38, 19, 7))
def landHard(k): d = 1.1; return drive(mix((thump(d, 125, 36, .04, .17, 3), 1.1), (crack(d, .004, 500, 12000), 1), (body(d, 90, 900, .08), 1), (metal(d, 230, 22, 'plate', .5, 3, 2200), .4), (metal(d, 720, 10, 'plate', .22, 3), .2, .015), (chips(d, 70, .02, .17, 700, 6500), .38), (servo(.35, 620, 330), .1, .13), (rumble(d, .3), .35)), 1.9)
@sound(-12, 3, 48, over=4, bal=(26, 42, 25, 7))
def hit(k):
    v = [1, .93, 1.07][k]; d = .5; return drive(mix((crack(d, .0022, 900, 13000), 1), (thump(d, 210 * v, 62, .018, .055, 3), 1), (body(d, 260, 2000, .02), .95), (body(d, 90, 500, .05), .7), (metal(d, 540 * v, 14, 'plate', .16, 2.6, 3200), .42), (sizzle(d, 16, .07), .2, .01), (buzz(d, 88, .05), .16)), 2)
@sound(-19, 3, 32, bal=(6, 44, 38, 12))
def whoosh(k): d = [.42, .38, .46][k]; return swish(d, 260, [1300, 1500, 1150][k], 320, .42, .17, 1.0) + .5 * swish(d, 180, 620, 200, .46, .2, 1.4)
@sound(-23, 3, 40, bal=(3, 32, 48, 17))
def whooshS(k): d = [.26, .23, .29][k]; return swish(d, 500, [2100, 2500, 1800][k], 700, .4, .16, 1.0) + .4 * noise(d, 2500, 9000) * bump(d, d * .35, d * .1) * (.6 + .4 * slow(d, 70))
@sound(-14, 2, 32, over=2, bal=(26, 44, 24, 6))
def hurt(k): d = .5; return drive(mix((thump(d, [165, 150][k], 55, .02, .07, 3), 1), (crack(d, .0024, 600, 9000, -3), .8), (metal(d, [280, 312][k], 18, 'tank', .28, 3, 2000), .65), (body(d, 150, 1200, .035), .8), (buzz(d, 47, .07, 400, 3000), .3, .02)), 2.2)
def down(x): return sg.resample_poly(x, 1, SR // OUT, window=('kaiser', 9.))
@sound(-16.5, 1, 32, 4.096, bal=(16, 48, 28, 8))
def wind(n):
    a = .5 + .5 * np.sin(2 * np.pi * np.arange(n) / n + 1); m = 1 + .22 * cslow(n, 2, 9) + .10 * cslow(n, 40, 120); c = cslow(256, 1, 5); return chiss(n, lambda u, f: bpg(lambda u: 520 * 2 ** (.45 * np.interp(u, np.arange(256) / 256, c, period=1)), .75)(u, f) * band(f, 45, 12000) + .25 * band(f, 1500, 9000) * (f / 3000 + .01) ** -.8) * np.clip(m, .3, 2)
@sound(-15.5, 3, 48, over=3, bal=(18, 42, 28, 12))
def zap_(k):
    v = [1, 1.1, .92][k]; d = .36; return drive(mix((crack(d, .0018, 900, 13000), .9), (thump(d, 185 * v, 66, .016, .045, 2.8), 1), (body(d, 200, 1300, .025), .85), (zap(d, 2600 * v, 240, .02, .035, 2), .6), (buzz(d, 105 * v, .06, 900, 7000), .55), (sizzle(d, 26, .08), .35)), 1.9)
@sound(-17, 4, 56, over=1, bal=(5, 32, 45, 18))
def clank(k): f = [410, 468, 365, 520][k]; d = .5; return drive(mix((crack(d, .0013, 1500, 14000), .9), (metal(d, f, 22, 'plate', .38, 1.6, 3800), 1), (thump(d, 250, 110, .01, .025, 2.4), .6), (body(d, 300, 2500, .01), .5)), 1.5)
@sound(-8.5, 3, 40, over=6, bal=(34, 36, 21, 9))
def boom(k):
    v = [1, .92, 1.08][k]; d = 1.25; return drive(mix((crack(d, .0045, 400, 14000), 1), (thump(d, 118 * v, 29, .055, .28, 3.2), 1.15), (blast(d, .3, 10000, 190, .075), 1), (body(d, 90, 900, .11), .7), (chips(d, 60, .06, .3, 500, 4500, .008), .28), (sizzle(d, 40, .35, 1200, 6000), .16), (rumble(d, .34, 28, 180), .6)), 2.3)
@sound(-17.5, 3, 24, over=1, bal=(28, 48, 19, 5))
def bodyfall(k): v = [1, .9, 1.1][k]; d = .6; return drive(mix((thump(d, 135 * v, 52, .025, .07, 2.6), 1), (body(d, 90, 700, .05), 1), (body(d, 300, 3000, .03), .4), (thump(.3, 120 * v, 55, .02, .05, 2.4), .6, .11 + .03 * k), (body(.3, 120, 900, .04), .5, .11 + .03 * k), (noise(d, 900, 7000, -2) * dec(d, .1, .02), .22, .03), (clack(.1, 1500, .8, .06), .12, .15)), 1.6)
@sound(-15, 2, 24, bal=(22, 54, 20, 4), over=2)
def thud(k): v = [1, .9][k]; d = .32; return drive(mix((thump(d, 190 * v, 68, .018, .05, 2.8), 1), (body(d, 150, 900, .025), 1), (crack(d, .004, 500, 4000, -4), .6), (noise(d, 800, 5000) * dec(d, .03, .004), .2)), 1.9)
@sound(-15, 4, 40, over=1, bal=(12, 42, 32, 14))
def step(k): v = [1, .94, 1.07, .98][k]; g = lambda a: mix((thump(.2, 165 * v, 78, .012, .024, 2.2), .9 * a), (body(.2, 180, 1500, .012), .8), (crack(.2, .0026, 900, 8000, -3), .55), (chips(.2, 13, .003, .03, 1800, 8500, .0025), .34)); return drive(boot(k, .3, g(1), g(.6), .07), 1.3)
@sound(-23, 1, 56, bal=(0, 14, 58, 28))
def uiTick(k): d = .07; return mix((crack(d, .0006, 2500, 14000), .6), (tones(d, [1890, 2960, 4710, 6900], [1, .7, .4, .2], [.008, .006, .004, .003], .0002), 1), (thump(d, 420, 260, .004, .007, 1.6), .4))
@sound(-19, 1, 48, bal=(4, 34, 46, 16), floor=-40, fout=.16)
def uiOk(k): d = .45; return mix((clunk(.12, 610, 190, .07), .8), (pluck(d, 587.3, .5), .55, .01), (pluck(d, 880, .5), .5, .055), (crack(d, .0007, 2500, 14000), .3))
@sound(-21, 1, 32, bal=(1, 24, 58, 17), floor=-40, fout=.16)
def goal(k): d = 1.35; return mix((bells(d, 880, 1.1, 12, 4, .0015), 1), (bells(d - .19, 880, 1.2, 12, 4, .0015), .8, .19), (crack(.05, .0008, 2500, 12000), .12), (crack(.05, .0008, 2500, 12000), .1, .19))
@sound(-18, 1, 40, 3.072, bal=(3, 22, 42, 33))
def rain(n): return chiss(n, lambda u, f: band(f, 700, 14500) * (np.maximum(f, 200) / 3000) ** -.25) * .35 * (1 + .08 * cslow(n, 3, 12)) + cgr(n, 1300, lambda: noise(.005, r.uniform(900, 3000), 13000) * np.exp(-T(.005) / r.uniform(.0004, .0014))) * .34 + cbub(n, 500, 900, 4200, .008) * .2 + cnoise(n, 90, 600, -2) * .05
# ---------------------------------------------------------------- the lines: a flick of the wrist, the cord paying out, then it bites and hums
def cord(d, f, t60=.5, n=14, bright=.7, wob=0.):
    """A thick cord plucked: a string that is a little stiff and a lot damped, so it is more wood than wire."""
    k = np.arange(1, n + 1); return tones(d, f * k * np.sqrt(1 + .0011 * k * k), bright ** (k - 1) * np.abs(np.sin(np.pi * k * .22)), t60 / 6.9 / (1 + .32 * (k - 1)), .0009) * (1 + wob * np.sin(2 * np.pi * 23 * T(d)))
def cordy(f, v): return mix((cord(1.3, f, .9, 16, .55 + .25 * v), 1), (body(1.3, 200, 2500, .006), .25))
def throwL(k, f, lo, hi, d, bite):
    a = [0, .02, -.015][k]; v = 1 + a; return drive(mix((swish(d * .62, lo, hi * v, lo * 1.6, .55, .2, .9), 1), (noise(d * .5, 1800, 9000, -1) * seg(d * .5, (0, 0), (d * .3, .5), (d * .5, 0)) * (.6 + .4 * slow(d * .5, 90)), .35), (cord(d, f * v, .5), .9, bite), (thump(.2, f * 1.6, f * .8, .01, .035, 2), .7, bite), (crack(.1, .0018, 900, 7000, -2), .35, bite)), 1.4)
@sound(-16, 3, 48, bal=(14, 44, 32, 10))
def throw_marlow(k): return throwL(k, 98, 180, 1100, .62, .17)
@sound(-17.5, 3, 48, bal=(6, 34, 44, 16))
def throw_dez(k): return throwL(k, 196, 420, 2600, .42, .10)
@sound(-18, 3, 48, bal=(4, 30, 48, 18))
def throw_pip(k): x = throwL(k, 262, 380, 2100, .46, .12); return mix((x, 1), (tones(.2, [1570, 2360], [1, .5], [.03, .02], .0006), .10, .12))
@sound(-14.5, 3, 40, over=2, bal=(16, 42, 32, 10))
def pull(k): d = .5; v = [1, 1.09, .93][k]; return drive(mix((cord(d, 130 * v, .4, wob=.3), 1), (creakR(d, .16, 210 * v), .5), (swish(d, 240, 1500 * v, 300, .3, .18), .9), (thump(d, 160, 60, .02, .05, 2.4), .7)), 1.6)
def creakR(d, tau, f):
    """Fibre taking weight: slips that follow each other faster than you can count."""
    o = np.zeros(int(d * SR)); t = .0
    while t < d - .02: put(o, tones(.018, f * r.uniform(.8, 1.3) * np.array([1, 2.3, 3.9, 6.1]), [1, .7, .5, .3], [.004, .003, .002, .0015], .0003) * np.exp(-t / tau) * r.uniform(.4, 1), int(t * SR)); t += r.uniform(.006, .016)
    return o
@sound(-15, 2, 40, bal=(12, 40, 36, 12))
def wrap(k): d = .7; x = np.zeros(int(d * SR)); [put(x, swish(.13, 500, 2300, 600, .5, .2) * (.6 + .1 * i), int((.0 + .09 * i) * SR)) for i in range(4)]; return drive(mix((x, 1), (cord(d, 147, .4), .9, .38), (thump(.2, 150, 70, .012, .04, 2.2), .8, .38), (creakR(.3, .1, 260), .5, .4)), 1.4)
@sound(-14.5, 2, 40, bal=(16, 44, 30, 10))
def tie(k): d = 1.0; return drive(mix((creakR(.5, .3, 170), .7), (cord(d, 110, .8, 16), 1, .05), (thump(.3, 140, 62, .015, .05, 2.4), .8, .05), (clunk(.25, 300, 120, .15), .4, .05), (cord(d, 165, .7), .4, .16)), 1.4)
@sound(-19, 1, 48, 1.024, bal=(18, 50, 26, 6))
def strain(n): u = np.arange(n) / SR; o = np.zeros(n); q = [tones(.03, r.uniform(150, 420) * np.array([1, 2.2, 3.7]), [1, .6, .3], [.006, .004, .002], .0004) for _ in range(12)]; [cput(o, q[r.integers(12)] * r.uniform(.2, 1), int(r.random() * n)) for _ in range(60)]; return o + .35 * cosc(n, hz(n, 98), ((1, 1), (2, .5), (3, .25))) * (1 + .3 * cslow(n, 3, 9)) + .15 * cnoise(n, 200, 1200, -3)
def cput(o, x, i): j = (i + np.arange(len(x))) % len(o); np.add.at(o, j, x)
@sound(-15, 1, 48, bal=(18, 46, 28, 8))
def tremble(k): d = .9; e = seg(d, (0, 0), (.05, 1), (.35, .8), (d, 0)); return drive(mix((osc(seg(d, (0, 208), (d, 196)), h=((1, 1), (2, .8), (3, .5), (4.02, .4), (5, .25))) * e * (.5 + .5 * np.sin(2 * np.pi * 19 * T(d))), 1), (osc(104, d, ((1, 1), (2, .4))) * e, .6), (noise(d, 900, 5000, -2) * e * (.5 + .5 * np.sin(2 * np.pi * 19 * T(d) + 1)), .25)), 1.3)
@sound(-16, 2, 40, bal=(4, 36, 42, 18))
def zip_(k): d = .55; return mix((hiss(d, lambda t, f: bpg(lambda t: 500 * 7 ** np.clip(t / .32, 0, 1), 1.6)(t, f)) * seg(d, (0, 0), (.03, 1), (.3, .8), (d, 0)), 1), (osc(segx(d, (0, 180), (.32, 900), (d, 700)), h=((1, 1), (2, .5), (3, .3))) * seg(d, (0, 0), (.05, .8), (.3, .5), (.4, 0)), .3), (cord(d, 165, .3), .7))
@sound(-19, 3, 40, bal=(3, 34, 45, 18))
def cloth(k): d = .4; return hiss(d, lambda t, f: bpg(lambda t: [900, 1200, 750][k] * (1 + .5 * np.sin(t * 50)), .5)(t, f)) * bump(d, .12, .06) * (1 + .5 * slow(d, 60))
@sound(-20, 2, 40, bal=(8, 42, 36, 14))
def jump(k): d = .3; return mix((swish(d, 300, [1100, 1300][k], 400, .35, .2), 1), (thump(.15, 150, 80, .01, .025, 1.8), .7), (crack(.1, .003, 700, 5000, -3), .3))

# ---------------------------------------------------------------- hits, and the good moments
@sound(-11.5, 2, 48, over=5, bal=(30, 40, 23, 7))
def hitBig(k): d = .75; v = [1, .92][k]; return drive(mix((thump(d, 165 * v, 46, .028, .12, 3), 1.1), (body(d, 160, 1400, .03), 1), (crack(d, .003, 700, 11000, -2), .9), (cord(d, 82 * v, .5), .5, .01), (body(d, 70, 400, .1), .5)), 2)
@sound(-15, 1, 48, bal=(4, 34, 44, 18))
def perfect(k): d = 1.1; return mix((swish(.3, 400, 3000, 900, .5, .22), .8), (bells(d, 784, .9, 10, 5), .7, .06), (bells(d, 1175, .8, 10, 5), .5, .11), (cord(.6, 196, .5), .7, .04))
@sound(-11, 1, 48, over=3, bal=(24, 38, 28, 10))
def special(k): d = 1.3; return drive(mix((osc(segx(d, (0, 98), (.35, 392), (d, 392)), h=[(i, 1 / i) for i in range(1, 9)]) * seg(d, (0, 0), (.3, .9), (.36, 0), (d, 0)), .5), (hiss(d, lambda t, f: bpg(lambda t: 300 * 9 ** np.clip(t / .35, 0, 1), 1)(t, f)) * seg(d, (0, 0), (.33, 1), (.38, 0), (d, 0)), .7), (thump(d - .34, 150, 38, .04, .2, 3), 1.2, .34), (body(.7, 90, 1200, .08), .8, .34), (cord(.9, 98, .9, 18, .8), .8, .34), (cord(.9, 147, .8, 16, .8), .5, .35)), 1.7)
@sound(-9.5, 1, 48, over=5, bal=(30, 38, 24, 8))
def slam(k): d = 1.2; return drive(mix((thump(d, 120, 32, .05, .22, 3), 1.2), (crack(d, .004, 500, 11000), .9), (body(d, 80, 900, .1), 1), (chips(d, 80, .02, .2, 600, 6500), .4), (rumble(d, .3), .4)), 1.9)
@sound(-10, 1, 48, over=4, bal=(26, 36, 28, 10))
def together(k):
    d = 2.2; o = [(cord(1.6, f, 1.4, 18, .82), .7, .10 * i) for i, f in enumerate((98, 147, 196))]; up = hiss(d, lambda t, f: bpg(lambda t: 250 * 12 ** np.clip(t / .8, 0, 1), .9)(t, f)) * seg(d, (0, 0), (.75, 1), (.8, 0), (d, 0)); return drive(mix(*o, (up, .8), (thump(d - .8, 140, 30, .05, .3, 3), 1.3, .8), (body(1., 80, 1500, .12), 1, .8), (bells(1.3, 392, 1.4, 12, 4), .5, .8), (bells(1.3, 588, 1.4, 12, 4), .35, .8)), 1.6)
@sound(-17, 1, 48, bal=(8, 42, 36, 14))
def mend(k): d = 1.1; return mix((creakR(.35, .3, 300), .3), *[(cord(.8, f, .7, 10, .6), .7, .09 * i) for i, f in enumerate((196, 247, 294))], (bells(.7, 1175, .6, 8, 6), .2, .2))
def voicey(k, f, F1, F2, d=.32): e = bump(d, .07, .05) + .5 * bump(d, .14, .06); src = saw(segx(d, (0, f * 1.25), (.08, f), (d, f * .72)) * (1 + .03 * slow(d, 40)), n=50, tilt=.9) + .8 * noise(d, 300, 6000, -3); return lp(bp(src, F1, 2.2) + .6 * bp(src, F2, 3) + .15 * bp(src, 2700, 4), 5000) * e
@sound(-17, 2, 40, bal=(6, 58, 30, 6))
def oof_marlow(k): return voicey(k, [105, 96][k], 520, 1050, .36)
@sound(-17, 2, 40, bal=(3, 56, 34, 7))
def oof_dez(k): return voicey(k, [148, 162][k], 640, 1250, .28)
@sound(-17, 2, 40, bal=(1, 50, 41, 8))
def oof_pip(k): return voicey(k, [255, 285][k], 720, 1600, .26)
@sound(-16, 1, 48, bal=(8, 38, 38, 16))
def trap(k): d = .8; return mix((clack(.12, 1500, .9, .08), .8), (cord(d, 220, .5, wob=.5), .8, .05), (swish(.3, 500, 2600, 800, .4, .2), .5, .03), (tones(.4, [1318, 1976], [1, .5], [.09, .05], .001), .3, .1))
@sound(-13.5, 2, 48, bal=(18, 46, 28, 8))
def bounce(k): d = .55; f = segx(d, (0, [150, 165][k]), (.12, 420), (d, 380)); return drive(mix((osc(f, h=((1, 1), (2, .5), (3, .25))) * dec(d, .13, .004), 1), (thump(d, 170, 70, .02, .05, 2.2), .9), (swish(d, 300, 1700, 500, .3, .2), .5)), 1.3)
@sound(-17, 1, 48, bal=(4, 36, 44, 16))
def swap(k): d = .6; return mix((swish(.35, 500, 2800, 700, .45, .2), 1), (cord(.5, 294, .4, 8, .6), .6, .1), (cord(.5, 392, .35, 8, .6), .5, .16))
@sound(-18, 1, 48, bal=(4, 40, 42, 14))
def hoop(k): d = .8; return mix((bells(d, 880, .6, 9, 6), .7), (bells(d - .06, 1319, .6, 9, 6), .6, .06), (swish(.3, 700, 3000, 900, .3, .2), .35))
@sound(-15.5, 1, 48, bal=(6, 42, 38, 14))
def reach(k): d = 1.5; return mix(*[(bells(1.3, f, 1., 10, 5), .6, .1 * i) for i, f in enumerate((587, 784, 1175))], (cord(1., 147, .9), .5))
@sound(-18, 1, 40, bal=(6, 56, 32, 6))
def no(k): d = .35; return mix((cord(.3, 131, .2, 8, .6), 1), (cord(.25, 110, .2, 8, .6), 1, .1))
@sound(-24, 1, 40, bal=(3, 34, 42, 21))
def uiMove(k): return uiTick(0)

# ---------------------------------------------------------------- the other side
@sound(-16, 2, 40, bal=(3, 26, 48, 23))
def snip(k): d = .3; return mix((clack(.1, 2300, .6, .08), .8), (clack(.1, 2700, .6, .1), 1, .075), (noise(.08, 3000, 13000) * bump(.08, .04, .02), .6, .02))
@sound(-9.5, 2, 40, over=5, bal=(26, 38, 26, 10))
def crash(k): d = 1.4; return drive(mix((thump(d, 130, 38, .04, .16, 3), 1), (crack(d, .004, 500, 12000), 1), (metal(d, [190, 236][k], 24, 'tank', 1., 2.4, 2000), .7), (chips(d, 90, .02, .3, 500, 7000), .6), (links(d, 14, .05, .8, 900), .25)), 1.9)
@sound(-16, 2, 40, bal=(6, 34, 42, 18))
def chain(k): return links(1.0, 26, 0, .85, [1200, 1400][k])
@sound(-12, 1, 40, over=3, bal=(22, 40, 28, 10))
def hookStick(k): d = 1.0; return drive(mix((thump(d, 150, 45, .03, .1, 3), 1), (metal(d, 260, 20, 'bar', .9, 2, 2400), .8), (crack(d, .003, 700, 12000), .9), (chips(d, 40, .01, .12, 700, 6000), .4)), 1.8)
@sound(-16, 2, 40, bal=(4, 28, 46, 22))
def throwIt(k): return swish(.4, 400, [1900, 2300][k], 500, .4, .18)
@sound(-14, 1, 40, bal=(6, 30, 42, 22))
def flash(k): d = .9; return mix((osc(segx(d, (0, 900), (.3, 3600), (d, 3800)), h=((1, 1), (1.5, .4))) * seg(d, (0, 0), (.28, .7), (.33, 0), (d, 0)), .4), (crack(.3, .006, 1500, 14000), 1, .3), (hiss(.6, lambda t, f: lpg(lambda t: 300 + 12000 * np.exp(-t / .1))(t, f)) * dec(.6, .14), .7, .3), (buzz(.5, 100, .12), .4, .3))
@sound(-13.5, 1, 40, bal=(14, 38, 34, 14))
def beam(k): d = 1.2; e = seg(d, (0, 0), (.06, 1), (.8, .7), (d, 0)); return drive(mix((buzz(d, 100, 9) * e, .8), (osc(seg(d, (0, 300), (d, 180)), h=[(i, 1 / i) for i in range(1, 9)]) * e, .5), (noise(d, 1500, 12000, -2) * e, .3)), 1.6)
@sound(-13, 1, 40, bal=(20, 42, 28, 10))
def lightsOut(k): d = 1.2; return drive(mix((clunk(.4, 170, 100, .3), 1), (osc(segx(d, (0, 240), (d, 34)), h=[(i, 1 / i) for i in range(1, 12)]) * dec(d, .35, .003), .8), (sizzle(d, 26, .2), .2)), 1.6)
@sound(-14, 1, 40, bal=(10, 40, 34, 16))
def lightsUp(k): d = 1.3; o = np.zeros(int(d * SR)); [put(o, clunk(.2, 260 + 60 * i, 120, .14) * .7, int(i * .13 * SR)) for i in range(4)]; return mix((o, 1), (buzz(d, 100, 9) * seg(d, (0, 0), (.4, .3), (.9, .6), (d, 0)), .4), (osc(segx(d, (0, 90), (.8, 480), (d, 500)), h=((1, 1), (2, .5), (3, .3))) * seg(d, (0, 0), (.7, .6), (d, 0)), .4))
@sound(-8.5, 1, 48, over=6, bal=(30, 36, 24, 10))
def tear(k):
    """The sky coming open along a seam: cloth the size of a street, stitch by stitch, and what was behind it."""
    d = 3.6; o = np.zeros(int(d * SR)); t = 0.; i = 0
    while t < 2.2: put(o, (noise(.09, 300, 9000, -2) * dec(.09, .018, .001) + .6 * cord(.09, 90 + 40 * r.random(), .1)) * (.4 + .6 * t / 2.2), int(t * SR)); t += .16 * .93 ** i + .012; i += 1
    return drive(mix((o, 1), (rumble(d, 1.6, 24, 140, .6), 1.1), (hiss(d, lambda t, f: bpg(lambda t: 250 * 10 ** (np.clip(t, 0, 2.2) / 2.2), .7)(t, f)) * seg(d, (0, 0), (2.1, .9), (2.4, .4), (d, 0)), .7), (thump(1.3, 90, 26, .08, .4, 3), 1.3, 2.2), (body(1.2, 60, 900, .2), .9, 2.2)), 1.8)

# ---------------------------------------------------------------- the three cities, going about their business
@sound(-24, 1, 32, 6.144, bal=(22, 46, 24, 8))
def bedBrick(n): o = cnoise(n, 60, 500, -4) * .5 * (1 + .3 * cslow(n, .3, 2)) + cnoise(n, 500, 4000, -4) * .14; [cput(o, clack(.12, 420, 1, .1) * .35 * (1 if i % 2 else .6), int((.6 + .16 * (i % 2) + .62 * (i // 2)) * SR)) for i in range(12)]; cput(o, bells(1.6, 988, 1.2) * .16, int(4.6 * SR)); cput(o, bells(1.6, 988, 1.2) * .12, int(5.0 * SR)); return o
@sound(-23, 1, 32, 6.144, bal=(22, 44, 24, 10))
def bedNeon(n): return cnoise(n, 50, 420, -4) * .5 + .16 * cosc(n, hz(n, 100), [(i, 1 / i ** .7) for i in range(1, 14)]) * (1 + .3 * cslow(n, 1, 6)) + .1 * cosc(n, hz(n, 150), ((1, 1), (3, .5), (5, .4))) + rain(n) * .35
@sound(-25, 1, 32, 6.144, bal=(8, 40, 36, 16))
def bedGlass(n):
    o = cnoise(n, 120, 900, -3) * .3 * (1 + .4 * cslow(n, .3, 2)) + cnoise(n, 2000, 9000, -3) * .12 * (1 + .6 * cslow(n, .4, 3))
    for i in range(9): f0 = r.uniform(2300, 4200); m = r.integers(2, 6); p = r.random() * n; [cput(o, osc(segx(.07, (0, f0), (.035, f0 * 1.25), (.07, f0 * .9))) * bump(.07, .035, .015) * .22, int(p + j * .11 * SR)) for j in range(m)]
    return o
@sound(-22, 1, 32, 6.144, bal=(34, 44, 17, 5))
def bedSeam(n): return cnoise(n, 40, 300, -4) * .5 * (1 + .5 * cslow(n, .3, 1.5)) + .2 * cosc(n, hz(n, 73.4), ((1, 1), (2, .5), (3.0, .3))) * (1 + .5 * cslow(n, .4, 2)) + .12 * cosc(n, hz(n, 110.4), ((1, 1), (2, .5))) * (1 + .6 * cslow(n, .3, 2)) + cnoise(n, 900, 5000, -4) * .1 * (1 + .8 * cslow(n, .5, 3))

# ---------------------------------------------------------------- making them
def make(name, k=0):
    """One take, finished: (samples at 32 kHz, seconds, loop start, loop end, how much to turn it up)."""
    global r; f, lv, takes, kbps, loop, o = S[name]; r = np.random.default_rng(zlib.crc32((name + str(k)).encode())); CIRC[0] = bool(loop)
    if loop:
        n = ring(loop); x = f(n); x = x - x.mean(); b = rfft(x); q = rfftfreq(n, 1 / SR); x = irfft(b * band(q, 28, 16000, .3), n); x = one(balance(x, o['bal'])) if 'bal' in o else one(x); over = o.get('over', 3); y = np.concatenate([x, x, x]) * 10 ** (over / 20); y = limit(y)[n:2 * n]; y = cdown(y); y = y - y.mean(); y = y / np.max(np.abs(y)) * .89; L = loud(np.r_[y, y], .4); m = int(.08 * OUT); CIRC[0] = False
        return np.concatenate([y[-m:], y, y[:m]]), (len(y) + 2 * m) / OUT, m / OUT, (m + len(y)) / OUT, turn(lv - L)
    x = f(k); x = balance(x, o['bal']) if 'bal' in o else x; over = o.get('over', 1.5)
    for _ in range(3):
        y = finish(squash(x, over), o.get('floor', -36), o.get('fin', .0003), o.get('fout', .07)); L = loud(y)
        if lv - L < 2.5 or over > 9: break
        over = min(9.5, over + (lv - L) - 1.5)
    return y, len(y) / OUT, 0, 0, turn(lv - L)
def main():
    cache = sys.argv[1]; only = sys.argv[2:]; items = []; from concurrent.futures import ProcessPoolExecutor
    todo = [(n, k) for n in S for k in range(1 if S[n][4] else S[n][2]) if not only or n in only]
    with ProcessPoolExecutor(2) as ex:
        for (n, k), (y, sec, a, b, g) in zip(todo, ex.map(make, *zip(*todo))): items.append((n + ('_%d' % (k + 1) if k else ''), y, sec, a, b, g, S[n][3]))
    if only: return np.save(os.path.join(cache, 'sfx.npy'), np.array([(i[0], i[1], i[2:]) for i in items], object), allow_pickle=True)
    out = []
    for n, y, sec, a, b, g, kbps in items:
        f = pack.mp3(y, OUT, kbps, cache, rate=OUT if kbps > 32 else 24000 if kbps > 24 else 16000, bare=True); s = pack.seam([f], a, b) if b else 0; out.append((n, f, [sec, a + s, b + s, g] if b else [sec, 0, 0, g]))
    pack.bank('sfx', out)
if __name__ == '__main__': main()
