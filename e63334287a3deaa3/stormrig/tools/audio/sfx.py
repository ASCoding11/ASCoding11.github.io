"""Makes every sound effect in Stormrig out of numbers: python sfx.py <cache folder> [names...]     (needs numpy, scipy, ffmpeg)
   With names, only those are worked out, into <cache folder>/sfx.npy to be looked at, and nothing is packed; with none, all of them go
   into assets/audio/sfx.bin. The five grunts start from the speech model voices.py uses: the first time, set TTS=<its folder>.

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

# ---------------------------------------------------------------- the Kettle
@sound(-13, 4, 32, over=3, bal=(36, 45, 16, 3))
def stomp(k):
    v = [1, .93, 1.06, .97][k]; d = .7
    return drive(mix((thump(d, 100 * v, 37, .03, .10, 2.8), 1), (body(d, 70, 480, .05), .85), (crack(d, .007, 500, 5000, -4), .55), (metal(d, 185 * v, 26, 'tank', .4, 3.5, 1700), .45), (chips(d, 16, .02, .05, 1500, 7000, .004), .11), *[(metal(.2, r.uniform(700, 1700), 8, 'plate', .16, 3), r.uniform(.07, .17), r.uniform(.03, .17)) for _ in range(5)]), 1.8)
@sound(-19, 1, 40, bal=(6, 30, 44, 20))
def ramWind(k):
    d = .36; x = hiss(d, lambda t, f: bpg(lambda t: 700 * (6 ** (t / .3)), 1.3)(t, f)) * seg(d, (0, 0), (.02, .35), (.27, 1), (.31, .5), (.36, 0)); return mix((x, .8), (body(d, 80, 330, .2, -2, .12), .6), *[(clack(.06, 1500 + 160 * i, .8, .05), .22 + .05 * i, t) for i, t in enumerate((.02, .09, .15, .2, .24, .27))], d=d)
@sound(-9.5, 3, 40, over=6, bal=(38, 40, 17, 5))
def ramHit(k):
    v = [1, .92, 1.07][k]; d = 1.15
    return drive(mix((thump(d, 135 * v, 36, .032, .17, 3.2), 1.15), (crack(d, .0026, 700, 13000), 1), (body(d, 90, 760, .075), .95), (body(d, 300, 1600, .03), .55), (metal(d, 150 * v, 30, 'tank', .95, 2.6, 1900), .6), (metal(d, 610 * v, 14, 'plate', .2, 3), .3), (steam(d, 7000, 2300, .2, .02), .32, .045), (rumble(d, .3), .35)), 2.1)
@sound(-9.5, 2, 32, over=6, bal=(38, 38, 18, 6))
def ramWall(k):
    v = [1, .93][k]; d = 1.35
    return drive(mix((thump(d, 120 * v, 33, .04, .2, 3), 1.1), (crack(d, .004, 500, 12000), 1), (body(d, 80, 900, .1), 1), (metal(d, 140 * v, 26, 'tank', .7, 3.2, 1500), .42), (chips(d, 90, .02, .2, 700, 6000, .006), .42), (body(d, 1200, 7000, .16, -2, .03), .16, .02), (rumble(d, .4), .45), (steam(d, 6000, 2200, .2, .02), .2, .05)), 2)
@sound(-15, 1, 40, bal=(8, 22, 30, 40))
def vent(k): d = 1.15; return mix((steam(d, 7600, 2600, .33, .004, .7, .5, .35), 1), (thump(.3, 150, 60, .02, .05, 2), .5), (body(d, 60, 260, .22, -2, .01), .45), (buzz(d, 31, .5, 1500, 7000, .2), .12, .25))
@sound(-14.5, 4, 48, over=3, bal=(28, 40, 22, 10))
def rivet(k):
    v = [1, 1.05, .95, 1.02][k]; d = .3; return drive(mix((crack(d, .0016, 1200, 14000), 1), (thump(d, 170 * v, 62, .014, .04, 2.8), .95), (body(d, 250, 1900, .018), .75), (metal(d, 330 * v, 16, 'bar', .13, 2.4, 3200), .42), (steam(d, 8500, 4200, .05, .004), .34, .012), (clack(.08, 2100, 1, .05), .3, .055)), 1.8)
@sound(-14, 1, 32, bal=(15, 30, 35, 20))
def hookOut(k): d = .85; return drive(mix((thump(.3, 170, 58, .02, .06, 2.6), 1), (crack(.1, .002), .7), (steam(d, 7000, 2500, .12, .004), .55), (links(d, 34, .03, .72, 1700, 1, .85), .55), (swish(d, 500, 1700, 900, .3, .22), .3), (metal(.5, 420, 12, 'plate', .3), .3)), 1.5)
@sound(-12.5, 2, 32, bal=(15, 38, 35, 12))
def hookHit(k): d = .75; return drive(mix((crack(d, .0016), 1), (thump(d, 210, 80, .012, .04, 2.6), .8), (metal(d, [330, 285][k], 20, 'plate', .6, 2, 3600), .75), (metal(d, [905, 1010][k], 10, 'bar', .35, 2), .35), (links(d, 7, .05, .34, 1500), .3), (chips(d, 14, .01, .08, 1500, 7000), .14)), 1.7)
@sound(-13, 1, 40, bal=(8, 35, 37, 20))
def boilUp(k):
    d = .55; e = seg(d, (0, .1), (.4, 1), (.5, .9), (.55, 0)); return mix((hiss(d, lambda t, f: bpg(lambda t: 500 * 9 ** (t / .45), 1.1)(t, f) + band(f, 50, 220)) * e, .9), (creak(d, seg(d, (0, 30), (d, 85)), [190, 333, 512, 870, 1310], np.array([.03, .025, .02, .014, .01]), e), .4), (saw(segx(d, (0, 240), (.5, 560)), n=7, tilt=1.2) * e * e, .22), d=d)
@sound(-8, 1, 40, over=8, bal=(30, 32, 24, 14))
def boilOver(k):
    d = 2.1; e = dec(d, .62, .012) * (1 + .22 * slow(d, 17)); roar = hiss(d, lambda t, f: bpg(lambda t: 1500 + 5200 * np.exp(-t / .5), .55)(t, f) * band(f, 200, 14500) + .8 * band(f, 60, 420)) * e; w = sum(saw(segx(d, (0, f * .9), (.12, f), (1.2, f * .97), (d, f * .55)) * (1 + .004 * slow(d, 9)), n=5, tilt=1.3) * a for f, a in ((587, 1), (740, .8), (881, .7))) * dec(d, .5, .05)
    return drive(mix((thump(d, 100, 27, .07, .34, 3), 1.1), (crack(d, .006, 400, 13000), .95), (blast(d, .3, 9000, 200, .1), .95), (roar, .95), (w, .22), (metal(d, 118, 30, 'tank', 1.5, 2.6, 1300), .34), (chips(d, 60, .02, .35, 900, 4500, .012), .16), (rumble(d, .8), .5)), 2.2)
@sound(-8, 1, 40, over=7, bal=(40, 38, 16, 6))
def slamK(k): d = 1.5; return drive(mix((thump(d, 105, 27, .06, .3, 3.2), 1.2), (crack(d, .0045, 400, 13000), 1), (body(d, 70, 800, .12), 1), (metal(d, 128, 30, 'tank', 1.1, 2.8, 1500), .42), (metal(d, 97, 20, 'plate', .9, 3, 1500), .25, .012), (chips(d, 130, .03, .28, 600, 6000, .007), .44), (blast(d, .3, 5000, 160, .06), .5), (rumble(d, .6), .6), (steam(d, 6500, 2400, .3, .03), .2, .06)), 2.2)
@sound(-12.5, 1, 40, bal=(22, 30, 25, 23))
def jetSteam(k): d = .85; return drive(mix((thump(d, 125, 44, .04, .12, 2.6), .95), (steam(d, 8000, 1900, .22, .004, .6, .8, .35), 1), (body(d, 60, 420, .16, -2, .006), .7), (metal(d, 210, 16, 'tank', .4), .2)), 1.6)
@sound(-11, 1, 40, over=2, bal=(2, 60, 30, 8))
def whistle(k):
    d = 1.55; t = T(d); e = seg(d, (0, 0), (.03, .55), (.12, 1), (1.05, .92), (1.3, .5), (1.55, 0)); o = np.zeros(len(t))
    for f, a in ((293.7, .8), (370, 1), (440, .95), (493.9, .8), (587.3, .35)): g = f * (1 - .16 * np.exp(-t / .055) - .09 * ease(d, 1.05, 1.55)) * (1 + .0035 * slow(d, 8)); m = 1 + .16 * slow(d, 19); o += a * m * (osc(g, h=((1, 1), (2, .5), (3, .3), (4, .12), (5, .07))) + .5 * osc(g * (1 + .012 * slow(d, 160))))
    air = hiss(d, lambda t, f: bpg(lambda t: 2600 + 3800 * np.exp(-t / .1), .7)(t, f) * band(f, 600, 14000)); return drive(mix((o * e, 1), (air * e * (1 + 1.6 * np.exp(-t / .04)), .34), (body(d, 60, 240, .3, -2, .02), .16)), 1.7)
@sound(-14, 1, 32, 3.072, bal=(22, 58, 15, 5))
def boiler(n):
    o = cnoise(n, 42, 210, -2) * (1 + .3 * cslow(n, 3, 14)); g = np.zeros(n)
    for _ in range(120): f = np.exp(r.uniform(np.log(110), np.log(480))); q = r.uniform(.012, .04); t = T(q * 6); put(g, r.exponential(.5) * np.exp(-t / q) * (1 - np.exp(-t / .003)) * np.sin(2 * np.pi * (f * t + f * 2.2 * t * t)), r.integers(n))
    c = np.zeros(n)
    for i in range(8): put(c, (steam(.3, 2600, 1200, .07, .02) + body(.3, 70, 300, .06) * 1.2) * r.uniform(.8, 1.1), int((i + r.uniform(-.02, .02)) * n / 8))
    return o / 3.2 + g * .55 + c / np.max(np.abs(c)) * .42 + chiss(n, lambda u, f: band(f, 2500, 11000) * (np.maximum(f, 1) / 4000) ** -.6) * (1 + .3 * cslow(n, 12, 70)) * .012
@sound(-15, 1, 32, 1.28, bal=(10, 52, 28, 10))
def reel(n):
    o = np.zeros(n); N = 26
    for i in range(N): put(o, clack(.07, 1250 * (1.12 if i % 2 else 1) * r.uniform(.97, 1.03), .9, .05) * (1 if i % 2 else .75), int(i * n / N))
    for i in range(15): put(o, metal(.1, r.uniform(1500, 2900), 6, 'bar', .08, 1.5) * r.uniform(.1, .4), r.integers(n))
    return o * .8 + cosc(n, hz(n, 78), [(k, 1 / k ** .8) for k in range(1, 26)]) * .16 * (1 + .2 * cslow(n, 4, 26)) + cosc(n, hz(n, 655), ((1, 1), (2, .4), (3, .25))) * .09 * (1 + .3 * cslow(n, 6, 40)) + cnoise(n, 90, 900, -2) * .07

# ---------------------------------------------------------------- Kittiwake: jets, fists of lightning, and the Big Light
@sound(-13, 1, 40, over=3, bal=(26, 38, 24, 12))
def jetKick(k):
    d = .75; return drive(mix((thump(d, 150, 46, .035, .13, 2.8), 1), (hiss(d, lambda t, f: lpg(lambda t: 350 + 7000 * np.exp(-((t - .035) / .06) ** 2) + 1500 * np.exp(-t / .2), 1.3)(t, f) * band(f, 60, 14000)) * dec(d, .17, .006), 1), (osc(segx(d, (0, 700), (.12, 1750), (d, 1300)), h=((1, 1), (2, .4), (3.02, .3))) * dec(d, .16, .03), .16), (crack(d, .003), .5)), 1.8)
@sound(-9.5, 1, 40, over=5, bal=(30, 34, 24, 12))
def launch(k):
    d = 1.5; e = seg(d, (0, 1), (.12, .55), (.45, .95), (.9, .8), (d, 0)); roar = hiss(d, lambda t, f: lpg(lambda t: 500 + 6500 * np.exp(-((t - .5) / .38) ** 2), 1.2)(t, f) * band(f, 55, 14500)) * e * (1 + .25 * slow(d, 34)); w = osc(segx(d, (0, 420), (.55, 2100), (d, 2500)), h=((1, 1), (1.5, .35), (2, .45), (3.01, .25))) * seg(d, (0, 0), (.4, .8), (.9, 1), (d, 0))
    return drive(mix((thump(d, 130, 34, .06, .3, 3), 1.05), (crack(d, .005, 500, 13000), .9), (roar, 1), (w, .13), (rumble(d, .6, 28, 180), .5), (chips(d, 40, .03, .2, 800, 5000), .13)), 1.9)
@sound(-14, 1, 40, over=3, bal=(16, 36, 32, 16))
def dash(k): d = .55; return drive(mix((thump(.35, 170, 60, .02, .07, 2.5), .8), (swish(d, 5200, 1500, 420, .14, .16, .8), 1), (hiss(d, lambda t, f: lpg(lambda t: 500 + 7000 * np.exp(-t / .06), 1.3)(t, f) * band(f, 90, 14000)) * dec(d, .1, .003), .8), (crack(d, .002), .5)), 1.7)
@sound(-15.5, 2, 32, bal=(28, 45, 21, 6))
def landS(k): d = .42; return drive(mix((thump(d, [125, 116][k], 52, .02, .05, 2.4), 1), (body(d, 120, 900, .03), .8), (crack(d, .004, 700, 6000, -4), .5), (chips(d, 18, .01, .06, 1500, 7000, .003), .13), (metal(.2, [860, 790][k], 8, 'plate', .1, 3), .09, .03), (body(d, 200, 1500, .02), .35, .055)), 1.5)
@sound(-10.5, 1, 32, over=5, bal=(36, 38, 19, 7))
def landH(k): d = 1.1; return drive(mix((thump(d, 125, 36, .04, .17, 3), 1.1), (crack(d, .004, 500, 12000), 1), (body(d, 90, 900, .08), 1), (metal(d, 230, 22, 'plate', .5, 3, 2200), .4), (metal(d, 720, 10, 'plate', .22, 3), .2, .015), (chips(d, 70, .02, .17, 700, 6500), .38), (servo(.35, 620, 330), .1, .13), (rumble(d, .3), .35)), 1.9)
@sound(-7.5, 1, 40, over=8, bal=(38, 34, 19, 9))
def slam(k):
    d = 1.8; return drive(mix((thump(d, 125, 26, .07, .34, 3.4), 1.2), (crack(d, .007, 350, 14000), 1), (blast(d, .3, 11000, 170, .08), 1), (body(d, 80, 900, .13), .9), (metal(d, 160, 26, 'plate', 1, 3, 1500), .3), (chips(d, 170, .04, .36, 600, 6000, .007), .42), (sizzle(d, 90, .3), .2), (buzz(d, 62, .16, 600, 5000), .22), (rumble(d, .5), .6)), 2.3)
@sound(-12, 3, 48, over=4, bal=(26, 42, 25, 7))
def punch(k):
    v = [1, .93, 1.07][k]; d = .5; return drive(mix((crack(d, .0022, 900, 13000), 1), (thump(d, 210 * v, 62, .018, .055, 3), 1), (body(d, 260, 2000, .02), .95), (body(d, 90, 500, .05), .7), (metal(d, 540 * v, 14, 'plate', .16, 2.6, 3200), .42), (sizzle(d, 16, .07), .2, .01), (buzz(d, 88, .05), .16)), 2)
@sound(-19, 3, 32, bal=(6, 44, 38, 12))
def whoosh(k): d = [.42, .38, .46][k]; return swish(d, 260, [1300, 1500, 1150][k], 320, .42, .17, 1.0) + .5 * swish(d, 180, 620, 200, .46, .2, 1.4)
@sound(-23, 3, 40, bal=(3, 32, 48, 17))
def whooshS(k): d = [.26, .23, .29][k]; return swish(d, 500, [2100, 2500, 1800][k], 700, .4, .16, 1.0) + .4 * noise(d, 2500, 9000) * bump(d, d * .35, d * .1) * (.6 + .4 * slow(d, 70))
@sound(-13, 1, 40, over=2, bal=(8, 30, 48, 14))
def diveCry(k):
    d = 1.05; f = segx(d, (0, 520), (.16, 980), (.3, 1650), (.5, 1820), (d, 900)); e = seg(d, (0, 0), (.1, .7), (.35, 1), (.8, .6), (d, 0)); cry = (osc(f * (1 + .011 * np.sin(2 * np.pi * 31 * T(d))), h=((1, 1), (2, .7), (3, .5), (4, .3), (5, .2))) + .6 * osc(f * 1.503 * (1 + .01 * slow(d, 30)), h=((1, 1), (2, .4)))) * (1 + .3 * slow(d, 45))
    return drive(mix((bp(cry, 1900, .7) * e, .8), (hiss(d, lambda t, g: bpg(lambda t: 600 * 6 ** (t / .8), .8)(t, g) * band(g, 90, 13000)) * seg(d, (0, .1), (.7, 1), (d, 0)), .9), (saw(segx(d, (0, 90), (d, 170)), n=30, tilt=.9) * e, .3)), 1.8)
@sound(-15, 2, 40, bal=(8, 30, 42, 20))
def scrape(k): d = .5; e = seg(d, (0, 0), (.02, 1), (.2, .8), (d, 0)) * (1 + .4 * slow(d, 40)); return drive(mix((creak(d, seg(d, (0, 210), (d, 120)), [640, 1130, 1790, 2650, 3900], np.array([.012, .01, .008, .006, .004]), e), 1), (noise(d, 900, 11000, -1) * e, .8), (body(d, 80, 420, .13, -2, .01), .7), (sizzle(d, 24, .14), .2)), 1.6)
@sound(-9, 1, 40, over=4, bal=(34, 36, 21, 9))
def sonic(k):
    d = 1.45; o = np.zeros(int(d * SR)); nw = lambda w: np.linspace(1, -1, int(w * SR)); put(o, nw(.011), 0); put(o, nw(.013) * .85, int(.052 * SR)); o = o + mix((crack(d, .0035, 600, 14000), .8), (crack(d, .0035, 500, 12000), .65, .052), d=d); return drive(mix((o, 1.3), (thump(d, 92, 30, .06, .16, 3), .6), (blast(d, .28, 5000, 140, .12, a=.03), .42, .06), (rumble(d, .6, 28, 210, .12), .36)), 2.2)
@sound(-17, 1, 48, bal=(8, 40, 36, 16))
def coil(k): d = .7; e = seg(d, (0, .2), (.5, 1), (d, .0)); return drive(mix((servo(.16, 900, 1500), .35), (clack(.1, 1900, 1.1, .07), .7, .1), (saw(segx(d, (0, 88), (d, 220)), n=40, tilt=.7) * (.7 + .3 * noise(d, 200, 6000)) * e, .8), (osc(segx(d, (0, 440), (d, 1180)), h=((1, 1), (2, .5), (3, .3))) * e * e, .3), (sizzle(d, 26, .5), .3, .12)), 1.6)
@sound(-14, 4, 56, over=4, bal=(20, 38, 28, 14))
def bolt(k):
    v = [1, 1.06, .94, 1.02][k]; d = .4; return drive(mix((crack(d, .0018, 1300, 15000), 1), (zap(d, 5200 * v, 330, .026, .045), .95), (thump(d, 215 * v, 64, .018, .055, 2.8), 1), (body(d, 220, 1500, .022), .6), (buzz(d, 118, .05, 900, 7000), .42), (sizzle(d, 26, .09), .34, .01)), 1.9)
@sound(-10, 1, 40, over=5, bal=(30, 36, 23, 11))
def heavy(k):
    d = 1.25; c = sum(lp(saw(np.full(int(d * SR), f), n=60, tilt=.6), 2600, .9) * a for f, a in ((73.4, 1), (110, .7), (55.2, .6))); return drive(mix((crack(d, .004, 700, 15000), 1), (thump(d, 150, 32, .045, .24, 3.2), 1.1), (zap(d, 4200, 120, .07, .16, 3), .85), (c * dec(d, .2, .003), .55), (blast(d, .22, 9000, 220, .08), .8), (sizzle(d, 80, .28), .32, .02), (rumble(d, .35), .35)), 2.1)
@sound(-21, 1, 56, bal=(0, 6, 62, 32))
def lock(k): d = .11; return mix((tones(d, [1480, 2230, 2975, 4460, 6700], [1, .3, .7, .35, .15], [.022, .014, .016, .01, .006], .0008), 1), (crack(d, .0007, 3000, 14000), .5), (tones(d, [1480 * 1.5, 1480 * 3], [.5, .2], [.02, .012], .001), .5, .03))
@sound(-20, 1, 48, bal=(4, 26, 48, 22))
def paintOn(k): d = .32; return mix((clack(.08, 1700, .9, .05), .8), (servo(.14, 700, 1700), .5, .02), (tones(.2, [740, 1482, 2224, 3705], [1, .6, .3, .15], [.05, .035, .02, .012], .002), .6, .07), (tones(.2, [1109, 2220, 3330, 5550], [1, .6, .3, .15], [.06, .04, .02, .012], .002), .7, .135))
@sound(-18, 1, 48, bal=(10, 34, 38, 18))
def hatch(k): d = .36; return mix((servo(.2, 520, 1050), .6), (clack(.1, 1250, 1, .08), .8, .06), (clack(.1, 1420, 1, .08), .7, .12), (clunk(.2, 380, 150, .14), 1, .19), (steam(.18, 8000, 4000, .05), .35, .19))
@sound(-15.5, 3, 48, over=2, bal=(12, 32, 34, 22))
def sprat(k):
    d = [.58, .52, .62][k]; v = [1, 1.08, .93][k]; return drive(mix((crack(d, .002, 800, 14000), .9), (thump(d, 190 * v, 70, .016, .045, 2.5), .8), (hiss(d, lambda t, f: lpg(lambda t: 700 + 9500 * np.exp(-t / .16), 1.5)(t, f) * band(f, 220, 14500)) * dec(d, .17, .012) * (1 + .3 * slow(d, 60)), 1), (osc(segx(d, (0, 2500 * v), (d, 760 * v)) * (1 + .012 * slow(d, 50)), h=((1, 1), (2, .3))) * dec(d, .16, .02), .22)), 1.7)
@sound(-13, 1, 40, over=2, bal=(18, 40, 30, 12))
def beamWind(k):
    d = .8; t = T(d); e = seg(d, (0, .06), (.5, .5), (.7, 1), (.722, 0), (d, 0)); o = sum(saw(segx(d, (0, f * .5), (.72, f * 2)) * (1 + .004 * slow(d, 12)), n=36, tilt=1.0) * a for f, a in ((73.4, 1), (110, .8), (185, .5), (293.7, .4))); x = hiss(d, lambda t, f: bpg(lambda t: 400 * 14 ** (t / .72), 1)(t, f) * band(f, 150, 14500)) * e; ch = [(clack(.07, 1900 + 220 * i, .8, .05), .32, .03 + .055 * i) for i in range(5)]
    return drive(mix((o * e, 1), (x, .7), (glass(d, 1174, .8, .3) * e, .25), *ch, d=d), 1.7)
@sound(-8, 1, 40, over=7, bal=(30, 34, 24, 12))
def beamFire(k):
    d = 1.5; c = sum(saw(np.full(int(d * SR), f) * (1 + .003 * slow(d, 8)), n=70, tilt=.55) * a for f, a in ((73.4, 1), (73.9, .8), (110.2, .8), (146.8, .7), (185, .45), (293.7, .4))); return drive(mix((crack(d, .006, 400, 15000), 1), (thump(d, 140, 30, .06, .32, 3.2), 1.15), (blast(d, .36, 12000, 300, .12), 1), (hiss(d, lambda t, f: lpg(lambda t: 900 + 6000 * np.exp(-t / .3), 1.5)(t, f)) * 0 + lp(c, 4200) * dec(d, .42, .002), .75), (sizzle(d, 110, .4), .3), (rumble(d, .5), .4)), 2.2)
@sound(-13, 1, 40, bal=(12, 40, 32, 16))
def beamEnd(k): d = 1.0; e = dec(d, .26, .002); return drive(mix((sum(saw(segx(d, (0, f), (d, f * .22)), n=40, tilt=.8) * a for f, a in ((146.8, 1), (220, .7), (293.7, .5))) * e, 1), (hiss(d, lambda t, f: lpg(lambda t: 260 + 8500 * np.exp(-t / .12))(t, f) * band(f, 120, 14000)) * e, .8), (sizzle(d, 70, .3), .5), (thump(.4, 95, 40, .05, .09), .6), *[(glass(.3, r.uniform(2200, 4200), .2, .001), .10, x) for x in (.35, .49, .62, .8)], d=d), 1.5)
@sound(-19, 1, 48, bal=(12, 42, 32, 14))
def empty(k): d = .3; return mix((clunk(.2, 420, 130, .1), 1), (buzz(d, 58, .05, 500, 3500), .6, .03), (sizzle(d, 7, .06), .3, .05), (clack(.1, 1100, .9, .05), .4, .15))
@sound(-14, 1, 32, over=2, bal=(26, 36, 24, 14))
def stormCall(k):
    d = 1.6; e = seg(d, (0, 0), (.9, .8), (1.3, 1), (d, 0)); return drive(mix((hiss(d, lambda t, f: bpg(lambda t: 260 * 5 ** (t / 1.3), 1.6)(t, f) * band(f, 60, 9000)) * e * (1 + .3 * slow(d, 9)), 1), (rumble(d, 3, 26, 130, .5), .7), (sizzle(d, 90, .9, 3500) * np.linspace(.3, 1, int(d * SR)), .4), (osc(segx(d, (0, 1900), (d, 3900)) * (1 + .004 * slow(d, 20)), h=((1, 1), (1.501, .6), (2.01, .3))) * e ** 2, .11), (saw(segx(d, (0, 55), (d, 110)), n=40, tilt=.8) * e, .35)), 1.6)
@sound(-8.5, 1, 40, over=9, bal=(30, 36, 23, 11), floor=-38)
def thunder(k):
    d = 2.8; x = sky(34, d, seed=5); t = T(d); x = x / np.max(np.abs(x)); x = np.sign(x) * np.abs(x) ** .55; tear = noise(d, 1500, 15000, 0) * dec(d, .012, .0001) * (1 + slow(d, 160)); return drive(mix((x * np.exp(-t / 1.6), 1.2), (tear, .9), (crack(d, .004, 300, 15000), 1), (thump(d, 110, 30, .06, .28, 3), .9), (buzz(d, 100, .14, 700, 8000), .5), (sizzle(d, 120, .35), .35), (rumble(d, .8, 24, 140, .08, 4), .7)), 2)
@sound(-13, 1, 40, over=2, bal=(12, 38, 34, 16))
def charge(k):
    d = 1.35; e = seg(d, (0, .7), (.08, 1), (.5, .8), (d, 0)); up = sum(osc(segx(d, (0, f * .5), (.42, f), (d, f)) * (1 + .003 * slow(d, 10)), h=((1, 1), (2, .5), (3, .3), (4, .18), (6, .1))) * a for f, a in ((293.7, 1), (440, .8), (587.3, .7), (659.3, .45), (880, .4))); return drive(mix((up * e, .9), (lp(saw(segx(d, (0, 60), (.4, 146.8), (d, 146.8)), n=60, tilt=.6), 3000) * e, .5), (buzz(d, 73.4, .22, 700, 7000), .7), (sizzle(d, 110, .28), .5), (hiss(d, lambda t, f: bpg(lambda t: 500 * 10 ** np.minimum(1, t / .45), 1)(t, f)) * dec(d, .3, .05), .5), (glass(d, 1174.7, 1.2, .01), .3, .3)), 1.6)
@sound(-14, 2, 32, over=2, bal=(26, 44, 24, 6))
def hurt(k): d = .5; return drive(mix((thump(d, [165, 150][k], 55, .02, .07, 3), 1), (crack(d, .0024, 600, 9000, -3), .8), (metal(d, [280, 312][k], 18, 'tank', .28, 3, 2000), .65), (body(d, 150, 1200, .035), .8), (buzz(d, 47, .07, 400, 3000), .3, .02)), 2.2)
@sound(-13, 1, 32, over=2, bal=(26, 42, 24, 8))
def down_(k):
    d = 1.9; e = seg(d, (0, 1), (1.1, .5), (1.5, 0), (d, 0)); return drive(mix((thump(.6, 120, 34, .05, .15, 3), 1), (sum(saw(segx(d, (0, f), (1.4, f * .16), (d, f * .16)), n=40, tilt=.8) for f in (146.8, 219, 311)) * e, .7), (hiss(d, lambda t, f: lpg(lambda t: 180 + 4500 * np.exp(-t / .35))(t, f) * band(f, 60, 12000)) * e, .55), (clunk(.5, 170, 85, .4), .8, .95), (metal(.6, 420, 14, 'plate', .3), .35, 1.12), (body(.6, 80, 500, .08), .7, 1.12), (sizzle(d, 40, .5), .3)), 1.7)
@sound(-16.5, 1, 32, 4.096, bal=(16, 48, 28, 8))
def wind(n):
    a = .5 + .5 * np.sin(2 * np.pi * np.arange(n) / n + 1); m = 1 + .22 * cslow(n, 2, 9) + .10 * cslow(n, 40, 120); c = cslow(256, 1, 5); return chiss(n, lambda u, f: bpg(lambda u: 520 * 2 ** (.45 * np.interp(u, np.arange(256) / 256, c, period=1)), .75)(u, f) * band(f, 45, 12000) + .25 * band(f, 1500, 9000) * (f / 3000 + .01) ** -.8) * np.clip(m, .3, 2)
@sound(-15, 1, 40, 3.072, bal=(18, 42, 28, 12))
def jet(n):
    x = chiss(n, lambda u, f: band(f, 45, 14000) * (np.maximum(f, 60) / 300) ** -.62) * (1 + .14 * cslow(n, 20, 90) + .1 * cslow(n, 100, 300)); w = sum(cosc(n, hz(n, f), ((1, 1), (2, .4), (3, .2)), .35 * cslow(n, 5, 30)) * a for f, a in ((1310, 1), (1322, .8), (1964, .5), (2630, .35))); return x / 5 + w * .035 * (1 + .25 * cslow(n, 3, 12)) + cosc(n, hz(n, 87), [(k, 1 / k) for k in range(1, 14)]) * .12
@sound(-16, 1, 24, 1.536, bal=(20, 48, 24, 8))
def coilHum(n):
    o = cosc(n, hz(n, 100), [(k, (1 if k % 2 == 0 else .55) / k ** .75) for k in range(1, 40)]) * (1 + .12 * cslow(n, 6, 30)) + .5 * cosc(n, hz(n, 100.65), [(k, 1 / k) for k in range(1, 16)]); s = np.zeros(n)
    for _ in range(46): put(s, noise(.003, 2500, 13000) * np.exp(-T(.003) / .0005) * r.exponential(.4), r.integers(n))
    return o + s * .28 + cosc(n, hz(n, 1207), ((1, 1), (2, .5)), .4 * cslow(n, 8, 50)) * .06
@sound(-10, 1, 48, 2.048, over=5, bal=(22, 40, 26, 12))
def beamLoop(n):
    am = 1 + .3 * np.sin(2 * np.pi * round(hz(n, 37)) * np.arange(n) / n); o = sum(cosc(n, hz(n, f), [(k, 1 / k ** .55) for k in range(1, 70)]) * a for f, a in ((73.4, 1), (74.1, .8), (110.2, .7), (146.8, .6))) * am; h = sum(cosc(n, hz(n, f), ((1, 1), (2, .5), (3, .3)), .3 * cslow(n, 4, 20)) * a for f, a in ((293.7, 1), (440.3, .7), (587.8, .6), (740, .4))); s = np.zeros(n)
    for _ in range(150): put(s, noise(.004, 2000, 14000) * np.exp(-T(.004) / .0007) * r.exponential(.4), r.integers(n))
    return np.tanh((o / 6 + h * .22 + chiss(n, lambda u, f: band(f, 120, 14000) * (np.maximum(f, 60) / 500) ** -.5) * .10 * (1 + .3 * cslow(n, 30, 120)) + s * .16) * 1.4)

# ---------------------------------------------------------------- hits, shots and blasts
@sound(-11, 1, 32, over=5, bal=(30, 38, 22, 10))
def heavyHit(k): d = .95; return drive(mix((crack(d, .004, 500, 14000), 1), (thump(d, 135, 34, .04, .18, 3), 1.1), (blast(d, .16, 9000, 220, .06), 1), (buzz(d, 73, .12, 700, 7000), .5), (sizzle(d, 90, .2), .4), (chips(d, 40, .02, .16, 800, 6000), .25)), 2.1)
@sound(-15.5, 3, 48, over=3, bal=(18, 42, 28, 12))
def zapFoe(k):
    v = [1, 1.1, .92][k]; d = .36; return drive(mix((crack(d, .0018, 900, 13000), .9), (thump(d, 185 * v, 66, .016, .045, 2.8), 1), (body(d, 200, 1300, .025), .85), (zap(d, 2600 * v, 240, .02, .035, 2), .6), (buzz(d, 105 * v, .06, 900, 7000), .55), (sizzle(d, 26, .08), .35)), 1.9)
@sound(-18, 3, 48, over=2, bal=(8, 30, 40, 22))
def zapWall(k): v = [1, 1.1, .92][k]; d = .42; return drive(mix((crack(d, .002, 1000, 15000), 1), (thump(d, 200 * v, 80, .012, .03, 2.4), .6), (zap(d, 3300 * v, 420, .018, .03, 2), .55), (chips(d, 34, .005, .08, 1300, 8000, .004), .5), (sizzle(d, 44, .12), .5), (body(d, 300, 2400, .018), .6)), 1.7)
@sound(-17, 4, 56, over=1, bal=(5, 32, 45, 18))
def clank(k): f = [410, 468, 365, 520][k]; d = .5; return drive(mix((crack(d, .0013, 1500, 14000), .9), (metal(d, f, 22, 'plate', .38, 1.6, 3800), 1), (thump(d, 250, 110, .01, .025, 2.4), .6), (body(d, 300, 2500, .01), .5)), 1.5)
@sound(-19, 3, 48, bal=(2, 22, 58, 18))
def ricochet(k):
    d = [.55, .48, .62][k]; f0 = [3300, 3900, 2750][k]; f = segx(d, (0, f0), (d, f0 * .42)) * (1 + .02 * np.sin(2 * np.pi * np.cumsum(seg(d, (0, 95), (d, 34))) / SR)); e = dec(d, .15, .002); return mix((crack(d, .0013, 1500, 14000), 1), (osc(f, h=((1, 1), (2, .45), (3, .2))) * e, .55), (hiss(d, lambda t, g: bpg(lambda t: f0 * .42 ** (t / d), 4)(t, g)) * e, .5), (chips(d, 12, .003, .04, 1500, 8000, .004), .35), (thump(.1, 240, 110, .008, .02, 2), .45))
@sound(-8.5, 3, 40, over=6, bal=(34, 36, 21, 9))
def boom(k):
    v = [1, .92, 1.08][k]; d = 1.25; return drive(mix((crack(d, .0045, 400, 14000), 1), (thump(d, 118 * v, 29, .055, .28, 3.2), 1.15), (blast(d, .3, 10000, 190, .075), 1), (body(d, 90, 900, .11), .7), (chips(d, 60, .06, .3, 500, 4500, .008), .28), (sizzle(d, 40, .35, 1200, 6000), .16), (rumble(d, .34, 28, 180), .6)), 2.3)
@sound(-11.5, 2, 32, over=5, bal=(26, 40, 24, 10))
def boomS(k): v = [1, 1.12][k]; d = .85; return drive(mix((crack(d, .003, 600, 14000), 1), (thump(d, 150 * v, 42, .035, .13, 3), 1.1), (blast(d, .14, 9500, 260, .05), 1), (metal(d, 380 * v, 14, 'plate', .3, 2.4), .25), (chips(d, 34, .04, .16, 800, 6000), .3), (rumble(d, .25), .35)), 2.1)
@sound(-7, 1, 24, over=8, bal=(38, 35, 19, 8))
def boomL(k):
    d = 2.4; return drive(mix((crack(d, .008, 300, 14000), 1), (thump(d, 105, 24, .08, .42, 3.4), 1.2), (blast(d, .5, 10000, 150, .11), 1), (blast(d, .3, 6000, 160, .1), .6, .22), (thump(1, 85, 27, .06, .3, 3), .6, .24), (body(d, 70, 800, .2), .8), (metal(d, 96, 28, 'tank', 1.4, 2.8, 1000), .22, .02), (chips(d, 120, .12, .6, 400, 4000, .010), .28), (rumble(d, 1.0, 25, 160), .8)), 2.3)
@sound(-24, 2, 40, bal=(3, 34, 42, 21))
def splashS(k): d = .45; t = T(d); return mix((hiss(d, lambda t, f: bpg(lambda t: 1500 + 2600 * np.exp(-t / .05), .7)(t, f)) * dec(d, .07, .003), 1), (bubbles(d, 40, np.exp(-t / .12), 500, 3600), .7, .02), (thump(.2, 190, 90, .02, .03, 2), .5))
@sound(-15, 1, 32, over=2, bal=(14, 36, 32, 18))
def splashM(k): d = 1.0; t = T(d); return drive(mix((thump(.4, 120, 48, .03, .09, 2.6), .8), (hiss(d, lambda t, f: bpg(lambda t: 750 + 3400 * np.exp(-t / .12), .55)(t, f) * band(f, 120, 13000)) * dec(d, .2, .012), 1), (bubbles(d, 150, np.exp(-t / .3), 300, 3000), .6, .05), (hiss(d, lambda t, f: band(f, 2500, 12000)) * bump(d, .34, .14), .22)), 1.4)
@sound(-9.5, 1, 32, over=5, bal=(26, 34, 26, 14))
def splashL(k): d = 1.6; t = T(d); return drive(mix((thump(d, 105, 32, .05, .22, 3), 1), (crack(d, .006, 400, 9000), .7), (hiss(d, lambda t, f: bpg(lambda t: 520 + 4200 * np.exp(-t / .2), .45)(t, f) * band(f, 60, 13500)) * dec(d, .36, .01) * (1 + .2 * slow(d, 20)), 1), (bubbles(d, 320, np.exp(-t / .5), 200, 2600, .024), .5, .08), (hiss(d, lambda t, f: band(f, 2000, 12000)) * bump(d, .75, .3), .26), (rumble(d, .4), .4)), 1.8)

# ---------------------------------------------------------------- people, and what they carry
def say(ph, blend, speed=1.1):
    """A bare sound from the little speech model the voices were made with (TTS=<its folder>), kept in the cache once made."""
    f = os.path.join(sys.argv[1] if len(sys.argv) > 1 else '.', 'say-%08x.npy' % zlib.crc32(repr((ph, blend, speed)).encode()))
    if not os.path.exists(f):
        from kokoro_onnx import Kokoro
        q = os.environ['TTS']; m = Kokoro(os.path.join(q, 'kokoro.onnx'), os.path.join(q, 'voices.bin')); x, _ = m.create(ph, voice=sum(m.get_voice_style(n) * w for n, w in blend), speed=speed, lang='en-gb', is_phonemes=True); np.save(f, np.asarray(x, np.float32))
    x = np.load(f).astype(float); on = np.nonzero(np.abs(x) > .03 * np.max(np.abs(x)))[0]; return sg.resample_poly(x[max(0, on[0] - 60):on[-1] + 200], 8, 3)
@sound(-17, 5, 32, over=2, bal=(3, 50, 38, 9))
def grunt(k):
    x = say(*[('ʌh!', [('bm_lewis', .6), ('am_fenrir', .4)]), ('ˈuːf!', [('bm_lewis', .6), ('am_fenrir', .4)]), ('hˈʌ!', [('bm_daniel', 1.)]), ('ˈʌɡ!', [('bm_daniel', 1.)]), ('hˈʌ!', [('bm_fable', .5), ('am_puck', .5)])][k], 1.35); n = min(len(x), int(.36 * SR)); d = n / SR; x = x[:n] * seg(d, (0, .4), (.012, 1), (d * .55, .8), (d, 0)); return drive(filt(x, 'hs', 1000, .7, 8) + .05 * hiss(d, lambda t, f: band(f, 900, 7000)) * dec(d, .06, .004) * np.max(np.abs(x)), 2.2)
@sound(-17.5, 3, 24, over=1, bal=(28, 48, 19, 5))
def bodyfall(k): v = [1, .9, 1.1][k]; d = .6; return drive(mix((thump(d, 135 * v, 52, .025, .07, 2.6), 1), (body(d, 90, 700, .05), 1), (body(d, 300, 3000, .03), .4), (thump(.3, 120 * v, 55, .02, .05, 2.4), .6, .11 + .03 * k), (body(.3, 120, 900, .04), .5, .11 + .03 * k), (noise(d, 900, 7000, -2) * dec(d, .1, .02), .22, .03), (clack(.1, 1500, .8, .06), .12, .15)), 1.6)
@sound(-15, 2, 24, bal=(22, 54, 20, 4), over=2)
def thud(k): v = [1, .9][k]; d = .32; return drive(mix((thump(d, 190 * v, 68, .018, .05, 2.8), 1), (body(d, 150, 900, .025), 1), (crack(d, .004, 500, 4000, -4), .6), (noise(d, 800, 5000) * dec(d, .03, .004), .2)), 1.9)
@sound(-12, 3, 48, over=5, bal=(20, 38, 28, 14))
def carbine(k):
    v = [1, 1.08, .94][k]; d = .7; return drive(mix((crack(d, .0035, 500, 15000, -1.5), 1.1), (thump(d, 175 * v, 52, .02, .06, 3), .9), (body(d, 180, 1700, .035), 1), (blast(d, .12, 7000, 320, .06), .6), (metal(d, 700 * v, 10, 'bar', .18, 2), .22), (clack(.1, 1900, .9, .05), .13, .16), (clack(.1, 1600, .9, .05), .11, .23)), 2.1)
@sound(-13.5, 1, 48, over=3, bal=(18, 38, 26, 18))
def flare(k): d = .95; return drive(mix((thump(d, 190, 60, .025, .07, 2.8), 1), (crack(d, .003, 500, 9000), .8), (body(d, 150, 1100, .04), .8), (hiss(d, lambda t, f: bpg(lambda t: 1400 + 5200 * np.exp(-t / .22), .6)(t, f) * band(f, 300, 14500)) * dec(d, .24, .02) * (1 + .5 * slow(d, 48)), .8), (sizzle(d, 110, .28), .35)), 1.7)
@sound(-13.5, 1, 32, over=2, bal=(20, 40, 25, 15))
def lance(k): d = 1.95; e = seg(d, (0, 0), (.03, 1), (.2, .8), (1.55, .75), (d, 0)); f = hiss(d, lambda t, f: lpg(lambda t: 1500 + 5500 * np.exp(-((t - .06) / .1) ** 2) + 500 * np.sin(t * 9), 1)(t, f) * (np.maximum(f, 50) / 300) ** -.35 * band(f, 60, 14000)) * e * (1 + .38 * slow(d, 21) + .18 * slow(d, 60)); return drive(mix((thump(.5, 120, 48, .04, .12, 2.6), .7, .01), (f, 1), (hiss(d, lambda t, f: band(f, 5000, 14000)) * e, .16), (sizzle(d, 60, 1.1, 1200, 7000), .16)), 1.6)
@sound(-19, 1, 40, bal=(3, 34, 47, 16))
def wispWarm(k): d = .66; e = seg(d, (0, .1), (.55, 1), (d, 0)); return drive(mix((bp(sum(saw(segx(d, (0, f), (.6, f * 3.2)) * (1 + .02 * np.sin(2 * np.pi * 23 * T(d))), n=30, tilt=.7) for f in (165, 167.5, 248)), 1300, .8) * e, 1), (sizzle(d, 50, .5) * np.linspace(.3, 1, int(d * SR)), .4), (glass(d, 1760, .5, .1) * e, .2)), 1.6)
@sound(-17, 3, 48, over=2, bal=(6, 36, 42, 16))
def wispShot(k): v = [1, 1.12, .9][k]; d = .3; return drive(mix((crack(d, .0016, 1500, 14000), .8), (zap(d, 3100 * v, 420, .03, .045, 1.8, 1.5), 1), (thump(d, 220 * v, 95, .014, .03, 2.4), .6), (buzz(d, 160, .05, 1200, 7000), .4), (sizzle(d, 14, .07), .3)), 1.7)
@sound(-13, 1, 24, over=2, bal=(12, 56, 26, 6))
def boatTell(k): d = .75; return drive(mix((horn(d, [155.6, 196, 207], .05, .16, 1900, .12), 1), (body(d, 90, 400, .05), .3)), 1.8)
@sound(-9.5, 2, 32, over=6, bal=(32, 38, 21, 9))
def boatGun(k): v = [1, .92][k]; d = 1.05; return drive(mix((crack(d, .0045, 400, 14000), 1.1), (thump(d, 135 * v, 34, .045, .2, 3.2), 1.1), (blast(d, .2, 9000, 220, .06), 1), (body(d, 120, 1200, .06), .8), (metal(d, 265 * v, 18, 'bar', .6, 2.4), .3), (clunk(.3, 300, 130, .2), .22, .3), (rumble(d, .45), .45)), 2.2)
@sound(-19, 3, 48, bal=(3, 25, 50, 22))
def boltDrop(k): f = [1650, 1850, 1480][k]; d = .42; tick = lambda a: mix((crack(.2, .0009, 1500, 14000), .8), (metal(.2, f * r.uniform(.98, 1.02), 7, 'bar', .15, 1, 6000), 1), (thump(.1, 260, 130, .006, .012, 2), .5)) * a; return mix((tick(1), 1), (tick(1), .5, .085 + .02 * k), (tick(1), .28, .15 + .03 * k), (tick(1), .16, .195 + .035 * k), (chips(d, 8, .004, .03, 1800, 7000, .003), .25))

# ---------------------------------------------------------------- boots
def boot(k, d, heel, sole, gap, a=.45): return mix((heel, 1), (sole, a, gap * [1, 1.15, .88, 1.05][k % 4]), d=d)
@sound(-15, 4, 40, over=1, bal=(12, 42, 32, 14))
def stepStone(k): v = [1, .94, 1.07, .98][k]; g = lambda a: mix((thump(.2, 165 * v, 78, .012, .024, 2.2), .9 * a), (body(.2, 180, 1500, .012), .8), (crack(.2, .0026, 900, 8000, -3), .55), (chips(.2, 13, .003, .03, 1800, 8500, .0025), .34)); return drive(boot(k, .3, g(1), g(.6), .07), 1.3)
@sound(-15, 3, 24, over=1, bal=(14, 58, 22, 6))
def stepWood(k): v = [1, .93, 1.08][k]; g = lambda a: mix((thump(.25, 150 * v, 88, .012, .03, 2.2), .8 * a), (tones(.25, np.array([118, 205, 318, 470, 690, 980]) * v * r.uniform(.96, 1.04, 6), [.9, 1, .8, .55, .35, .2], [.035, .03, .024, .018, .012, .009], .0008), 1), (crack(.25, .0022, 700, 6000, -3), .5), (noise(.25, 1500, 7000) * dec(.25, .016, .002), .1)); return drive(boot(k, .32, g(1), g(.6), .075), 1.3)
@sound(-15, 3, 40, over=1, bal=(9, 44, 34, 13))
def stepMetal(k): v = [1, .94, 1.06][k]; g = lambda a: mix((thump(.3, 170 * v, 90, .01, .022, 2.2), .8 * a), (metal(.3, 208 * v, 20, 'plate', .26, 2.2, 2600), .9), (crack(.3, .0016, 1200, 11000), .6)); return drive(boot(k, .4, g(1), g(.6), .072), 1.3)
@sound(-17, 3, 40, bal=(10, 34, 34, 22))
def stepGrass(k): g = lambda a: mix((body(.25, 90, 500, .03, -2, .004), .7 * a), (noise(.25, 700, 9000, -1) * dec(.25, .035, .008) * (1 + .6 * slow(.25, 120)), .9), (chips(.25, 24, .004, .05, 2200, 9000, .002), .3)); return boot(k, .36, g(1), g(.7), .08, .7)
@sound(-15, 3, 40, bal=(8, 34, 38, 20))
def stepWater(k): d = .42; t = T(d); return drive(mix((thump(.2, 150, 72, .015, .03, 2), .7), (hiss(d, lambda t, f: bpg(lambda t: 1100 + 2600 * np.exp(-t / .06), .6)(t, f)) * (dec(d, .055, .004) + .5 * bump(d, .13, .04)), 1), (bubbles(d, 46, np.exp(-t / .12), 450, 3200), .7, .03)), 1.3)

# ---------------------------------------------------------------- the bench
def pluck(d, f, t60=1.2, bright=1., hit=.0008): k = np.arange(1, 22); q = f * k * np.sqrt(1 + .00035 * k * k); a = np.abs(np.sin(np.pi * k * .19)) / k ** (1.35 - .35 * bright) + .02; return tones(d, q, a, t60 / 6.9 / (1 + .22 * (k - 1)), hit) + .12 * crack(d, .0015, 800, 6000)
@sound(-13.5, 3, 48, over=3, bal=(8, 32, 44, 16), floor=-40, fout=.16)
def anvil(k): v = [1, 1.012, .99][k]; d = 1.15; return drive(mix((crack(d, .0015, 1500, 14000), .9), (thump(d, 200, 84, .012, .035, 2.6), .8), (tones(d, np.array([1184, 1189, 3266, 3281, 5020, 6410, 8890]) * v, [1, .7, .7, .5, .22, .3, .15], [.17, .15, .10, .09, .05, .05, .03]), .85), (metal(d, 604 * v, 16, 'plate', .35, 2.2, 3000), .6), (body(d, 250, 2200, .012), .55), (chips(d, 10, .01, .1, 2500, 9000, .004), .1)), 1.6)
@sound(-20, 3, 48, bal=(2, 26, 50, 22))
def ratchet(k): v = [1, 1.05, .95][k]; d = .12; return mix((crack(d, .0009, 1800, 14000), .9), (metal(d, 1420 * v, 8, 'plate', .07, 1, 6000), 1), (thump(d, 330 * v, 190, .005, .008, 1.6), .5), (clack(.06, 2300 * v, .8, .04), .35, .022))
@sound(-19, 1, 48, bal=(4, 34, 46, 16), floor=-40, fout=.16)
def jobTick(k): d = .5; return mix((clunk(.15, 520, 170, .1), .8), (pluck(d, 880, .5), .7, .015), (pluck(d, 1174.7, .5), .55, .075))
@sound(-14.5, 1, 32, over=2, bal=(12, 44, 34, 10), floor=-40, fout=.16)
def jobDone(k): d = 1.7; return drive(mix((clunk(.5, 230, 105, .3), 1), (clack(.12, 1500), .4, .03), *[(pluck(d - x, f, 1.7, 1), a, x) for f, a, x in ((146.8, .7, .06), (293.7, .65, .06), (440, .55, .13), (587.3, .6, .20), (740, .55, .27))], (bells(d - .27, 1174.7, 1.2), .16, .27), d=d), 1.3)
@sound(-11.5, 1, 32, over=5, bal=(32, 42, 19, 7))
def pressHit(k): d = 1.15; return drive(mix((thump(d, 105, 38, .04, .16, 3), 1.1), (body(d, 90, 700, .06), .9), (crack(d, .003, 600, 9000), .6), (metal(d, 112, 26, 'tank', .8, 3, 1300), .55), (creak(.5, seg(.5, (0, 70), (.5, 34)), [170, 260, 405, 660], np.array([.05, .04, .03, .02]), dec(.5, .16, .01)), .25, .03), (steam(.7, 6500, 2600, .16, .02), .3, .12)), 1.9)

# ---------------------------------------------------------------- the mine
@sound(-14, 1, 40, over=2, bal=(3, 34, 46, 17), floor=-40, fout=.16)
def bell(k):
    d = 1.65; o = np.zeros(int(d * SR)); one_ = bells(1.0, 652, 1.0, 14, 2.5, .0005, 3200)
    for i in range(7): put(o, one_ * r.uniform(.8, 1) + mix((clack(.1, 1700, .9, .06), .5), d=1.) * .8, int((i * .158 + (.012 if i % 2 else 0)) * SR))
    return drive(o, 1.6)
@sound(-14.5, 1, 32, over=2, bal=(16, 42, 30, 12))
def gateRun(k): d = 1.3; e = seg(d, (0, .2), (.12, 1), (1.12, .9), (d, 0)); return drive(mix((links(d, 34, .02, 1.16, 1150), .9), (rumble(d, 9, 45, 210, .06, 14) * e, .8), (creak(d, seg(d, (0, 24), (.6, 40), (d, 22)), [236, 412, 690, 1120, 1880], np.array([.035, .03, .02, .014, .01]), e), .5), (noise(d, 300, 5000, -2) * e, .2)), 1.6)
@sound(-10.5, 1, 32, over=5, bal=(28, 42, 22, 8))
def gateShut(k): d = 1.4; return drive(mix((thump(d, 120, 36, .04, .17, 3), 1.1), (crack(d, .003, 600, 12000), 1), (body(d, 90, 900, .06), .9), *[(metal(d, f, 14, 'bar', .9, 2.4, 2200), .3, x) for f, x in ((148, 0), (206, .004), (262, .011), (341, .02))], (clunk(.3, 330, 140, .2), .3, .13), (links(.6, 6, .05, .5, 1300), .2, .1), (rumble(d, .4), .35)), 2)
@sound(-12, 2, 32, over=4, bal=(26, 46, 21, 7))
def gateBang(k): v = [1, .92][k]; d = 1.15; return drive(mix((thump(d, 135 * v, 46, .028, .11, 2.8), 1), (body(d, 110, 900, .045), 1), (metal(d, 92 * v, 28, 'tank', 1.0, 2.6, 1400), .7), *[(clack(.12, r.uniform(700, 1500), .8, .1), r.uniform(.12, .28), x + r.uniform(0, .02)) for x in (.03, .07, .11, .17, .25)], (chips(d, 20, .05, .2, 1200, 6000), .12)), 1.8)
@sound(-19, 3, 24, bal=(4, 50, 38, 8))
def woodCreak(k): d = [.6, .5, .7][k]; v = [1, 1.18, .88][k]; e = seg(d, (0, 0), (.05, .7), (d * .6, 1), (d, 0)) * (1 + .5 * slow(d, 7)); return drive(mix((creak(d, segx(d, (0, 62 * v), (d * .5, 118 * v), (d, 74 * v)) * (1 + .12 * slow(d, 9)), np.array([265, 408, 655, 1010, 1660, 2480]) * v, np.array([.016, .013, .010, .008, .006, .004]), e, .35, .0002, np.array([.8, 1, .9, .7, .5, .3])), 1), (noise(d, 400, 4000, -3) * e, .06)), 1.4)
@sound(-19, 1, 32, bal=(8, 40, 36, 16))
def partLift(k): d = .6; e = seg(d, (0, 0), (.04, 1), (.3, .5), (d, 0)); return mix((creak(d, 150, [420, 760, 1290, 2100, 3300], np.array([.014, .012, .01, .007, .005]), e), .8), (noise(d, 500, 7000, -1) * e * (1 + .5 * slow(d, 30)), .6), (clack(.1, 980, .8, .1), .5, .02), (body(d, 90, 500, .06, -2, .02), .5), (clack(.1, 1240, .8, .08), .3, .33))
@sound(-13.5, 1, 32, over=3, bal=(22, 46, 24, 8))
def partDrop(k): d = .85; return drive(mix((thump(d, 150, 52, .022, .07, 2.8), 1), (tones(d, np.array([104, 171, 262, 398, 610]), [1, .9, .7, .45, .3], [.06, .05, .035, .025, .015], .0008), .7), (metal(d, 310, 20, 'plate', .5, 2.4, 2600), .65), (crack(d, .002, 900, 11000), .6), (clack(.15, 860, .9, .14), .4, .09), (clack(.15, 960, .9, .12), .25, .16), (clack(.15, 900, .9, .1), .14, .205)), 1.7)
@sound(-19, 1, 32, bal=(10, 44, 34, 12))
def lockerIn(k): d = .85; e = seg(d, (0, 0), (.05, 1), (.26, .6), (.32, 0), (d, 0)); return drive(mix((creak(d, segx(d, (0, 160), (.3, 330), (d, 330)), [610, 980, 1540, 2380], np.array([.02, .016, .012, .008]), e), .4), (metal(.5, 205, 18, 'tank', .3, 3), .8, .42), (clack(.12, 1250, 1, .09), .8, .42), (thump(.3, 150, 72, .02, .04, 2.4), .8, .42), (noise(d, 300, 4000, -2) * bump(d, .2, .1), .25)), 1.5)
@sound(-19, 1, 32, bal=(10, 42, 36, 12))
def lockerOut(k): d = .65; e = seg(d, (0, 0), (.06, 0), (.12, 1), (.4, .5), (.5, 0), (d, 0)); return drive(mix((clack(.12, 1300, 1, .09), .9), (metal(.4, 215, 16, 'tank', .22, 3), .6), (creak(d, segx(d, (0, 320), (.5, 170), (d, 170)), [600, 960, 1500, 2350], np.array([.02, .016, .012, .008]), e), .45), (noise(d, 300, 4000, -2) * bump(d, .25, .1), .25)), 1.5)
@sound(-14, 1, 24, over=3, bal=(16, 50, 26, 8))
def grab(k): d = .55; x = say('hˈʌ!', [('bm_fable', .55), ('am_michael', .45)], 1.4)[:int(.3 * SR)]; x = x * seg(len(x) / SR, (0, .5), (.01, 1), (.18, .7), (.3, 0)) if len(x) >= int(.3 * SR) - 2 else x; return drive(mix((thump(d, 170, 62, .022, .06, 2.6), 1), (body(d, 140, 900, .035), .9), (noise(d, 700, 7000, -1) * dec(d, .07, .006) * (1 + .6 * slow(d, 50)), .5), (noise(d, 700, 7000, -1) * bump(d, .2, .05), .35), (x, .6, .05)), 1.7)
@sound(-20, 1, 24, bal=(5, 50, 35, 10))
def snore(k):
    d = 2.0; f = seg(d, (0, 34), (.5, 27), (.95, 38), (d, 30)) * (1 + .06 * slow(d, 12)); ph = np.cumsum(f) / SR % 1; fl = np.exp(-ph * 5.5) + .12; inn = seg(d, (0, 0), (.15, .7), (.75, 1), (.98, 0), (d, 0)); out = seg(d, (0, 0), (1.15, 0), (1.4, .45), (d, 0)); s = noise(d, 90, 5000, -4) * fl; a = pk(pk(bp(s, 480, 1.1), 260, 3, 9), 1250, 4, 8) * inn; b = bp(noise(d, 300, 5000), 1500, .9) * out * (.7 + .3 * fl); return drive(a / np.std(a) + .35 * b / np.std(b), 1.3)
@sound(-24, 3, 32, bal=(0, 22, 62, 16))
def drip(k): f = [1050, 1420, 820][k]; d = .4; t = T(d); b = lambda f, q, up: np.sin(2 * np.pi * (f * t + f * up * t * t)) * np.exp(-t / q) * (1 - np.exp(-t / .0008)); return tail(mix((crack(d, .0008, 2500, 14000), .5), (b(f, .022, 4), 1, .004), (b(f * 1.62, .011, 6), .4, .035), (b(f * .74, .02, 3), .35, .06), d=d), .4, .4, 400, 6000, .012, .3)
def stack(d, notes, n=3, tilt=.75, det=.004): return sum(sum(saw(np.full(int(round(d * SR)), f * (1 + r.normal(0, det))) * (1 + .0015 * slow(d, 4)), n=int(min(70, 11000 / f)), tilt=tilt) for _ in range(n)) * a for f, a in notes)
def close(x, d, f0, f1, tau, q=.8):
    """A low-pass shutting on a tone, done in slices."""
    h = 1024; w = np.hanning(2 * h + 1)[:-1]; o = np.zeros(len(x)); t = np.arange(len(x) // h + 2) * h / SR; F = f1 + (f0 - f1) * np.exp(-t / tau)
    for i in range(-1, len(x) // h + 1): a = i * h; s0, s1 = max(0, a), min(len(x), a + 2 * h); b0 = max(0, s0 - 1024); y = lp(x[b0:s1], F[max(0, i)], q)[s0 - b0:] if s1 > s0 else x[:0]; o[s0:s1] += y * w[s0 - a:s1 - a]
    return o
@sound(-12, 1, 32, over=4, bal=(22, 40, 28, 10))
def stingSeen(k):
    d = 2.0; low = close(stack(d, ((73.4, 1), (103.8, .9), (146.8, .8), (155.6, .7), (220, .5))), d, 6500, 380, .28) * dec(d, .5, .004); hi = stack(d, ((622.3, 1), (659.3, 1), (830.6, .7), (1244.5, .5)), 3, .9) * (.62 + .38 * np.sin(2 * np.pi * 15.5 * T(d))) * seg(d, (0, .7), (.08, 1), (.9, .45), (d, 0)); return drive(mix((low, 1), (thump(d, 105, 36, .04, .22, 3), .9), (lp(hi, 5200), .34), (metal(d, 830, 14, 'plate', 1.2, 1.2, 4000), .16), (crack(d, .003, 500, 9000), .5)), 1.8)
@sound(-19, 1, 24, over=1, bal=(16, 48, 28, 8), floor=-40, fout=.16)
def stingHm(k): d = 1.5; return mix((pluck(d, 73.4, 1.4, .8), 1), (pluck(d, 77.8, 1.2, .8), .5, .012), (lp(stack(d, ((466.2, 1), (622.3, .8), (659.3, .7)), 3, 1), 2600) * seg(d, (0, 0), (.5, 1), (d, 0)), .28), (body(d, 60, 260, .12), .4))
@sound(-14, 1, 32, over=2, bal=(18, 46, 26, 10))
def lampsOut(k):
    d = 1.45; e = seg(d, (0, 1), (.9, .35), (1.15, 0), (d, 0)); h = saw(segx(d, (0, 100), (.25, 96), (1.1, 31), (d, 30)), n=60, tilt=.7) * e; return drive(mix((h, .8), (clunk(.4, 260, 110, .3), 1), (clunk(.4, 235, 100, .3), .75, .21), (clunk(.4, 215, 92, .3), .6, .47), (sizzle(d, 40, .4), .3), (glass(d - .5, 2100, .7, .002), .14, .5), (rumble(d, .5, 40, 170), .3)), 1.6)
@sound(-13, 1, 32, over=3, bal=(20, 44, 26, 10), floor=-40, fout=.16)
def lampOn(k):
    d = 1.5; e = seg(d, (0, 0), (.06, 0), (.1, 1), (.35, .55), (d, 0)); return drive(mix((clunk(.5, 215, 105, .4), 1), (buzz(d, 100, .16, 700, 7000), .7, .06), (sizzle(.5, 50, .1), .5, .06), (stack(d, ((100, 1), (200.4, .7), (301, .4)), 1, .8) * e, .5), (glass(d - .08, 1174.7, 1.3, .02), .3, .08), (glass(d - .08, 1760, 1.1, .02), .15, .08), (metal(d, 480, 12, 'plate', .6), .2)), 1.7)
@sound(-13, 1, 32, over=3, bal=(16, 48, 28, 8))
def helmDown(k): d = 1.4; return drive(mix((metal(d, 176, 26, 'tank', 1.1, 2.4, 1900), .9), (thump(d, 135, 58, .02, .07, 2.6), .9), (crack(d, .002, 800, 10000), .6), (noise(.3, 900, 8000, -1) * bump(.3, .15, .07) * (1 + .5 * slow(.3, 60)), .3, .1), (clunk(.4, 330, 135, .3), .9, .34), (clack(.12, 1300, 1, .1), .5, .345), (metal(d, 352, 14, 'bell', .8, 3), .25, .34)), 1.6)
@sound(-16, 1, 32, over=1, bal=(9, 42, 37, 12))
def portShut(k): d = .75; return drive(mix((creak(.2, seg(.2, (0, 210), (.2, 380)), [800, 1310, 2050, 3100], np.array([.014, .011, .008, .006]), seg(.2, (0, 0), (.1, 1), (.2, 0))), .3), (clunk(.35, 430, 150, .25), 1, .15), (metal(.6, 620, 12, 'bell', .6, 3), .4, .15), (clack(.1, 1500, 1, .07), .6, .27), (clack(.1, 1680, 1, .07), .45, .325), (noise(.12, 1500, 8000) * bump(.12, .06, .03), .15, .2)), 1.5)

# ---------------------------------------------------------------- the display: brass and a ship's bell, nothing that beeps
@sound(-23, 1, 56, bal=(0, 14, 58, 28))
def uiTick(k): d = .07; return mix((crack(d, .0006, 2500, 14000), .6), (tones(d, [1890, 2960, 4710, 6900], [1, .7, .4, .2], [.008, .006, .004, .003], .0002), 1), (thump(d, 420, 260, .004, .007, 1.6), .4))
@sound(-19, 1, 48, bal=(4, 34, 46, 16), floor=-40, fout=.16)
def uiOk(k): d = .45; return mix((clunk(.12, 610, 190, .07), .8), (pluck(d, 587.3, .5), .55, .01), (pluck(d, 880, .5), .5, .055), (crack(d, .0007, 2500, 14000), .3))
@sound(-21, 1, 32, bal=(1, 24, 58, 17), floor=-40, fout=.16)
def goal(k): d = 1.35; return mix((bells(d, 880, 1.1, 12, 4, .0015), 1), (bells(d - .19, 880, 1.2, 12, 4, .0015), .8, .19), (crack(.05, .0008, 2500, 12000), .12), (crack(.05, .0008, 2500, 12000), .1, .19))

# ---------------------------------------------------------------- what goes on and on in the mine
def cgr(n, m, make, lo=.05):
    """m small sounds scattered round the loop."""
    o = np.zeros(n); pool = [make() for _ in range(12)]
    for _ in range(m): put(o, pool[r.integers(12)] * max(lo, r.exponential(.4)), r.integers(n))
    return o
def cbub(n, m, lo, hi, q=.018):
    o = np.zeros(n); t = T(q * 6)
    for _ in range(m): f = np.exp(r.uniform(np.log(lo), np.log(hi))); z = q * r.uniform(.4, 1.6) * (900 / f) ** .35; put(o, r.exponential(.4) * (700 / f) ** .4 * np.exp(-t / z) * (1 - np.exp(-t / .0006)) * np.sin(2 * np.pi * (f * t + f * r.uniform(.3, 2) * t * t) + r.random() * 6), r.integers(n))
    return o
def crk(): d = r.uniform(.006, .02); f = np.exp(r.uniform(np.log(700), np.log(4500))); return tones(d, [f, f * 1.7], [1, .5], [d / 6, d / 9], .0001) + noise(d, 900, 13000) * np.exp(-T(d) / .0012) * .8
@sound(-16, 1, 32, 3.072, over=10, bal=(24, 50, 18, 8))
def forge(n): u = np.arange(n) / n; br = .55 + .45 * np.sin(2 * np.pi * 2 * u - 1.2); return (cnoise(n, 48, 260, -2) * (1 + .3 * cslow(n, 18, 60)) + chiss(n, lambda u, f: band(f, 260, 9000) * (np.maximum(f, 100) / 600) ** -.9) * .5 * (1 + .35 * cslow(n, 30, 90))) * (.45 + .55 * br) / 3 + cgr(n, 90, crk) * .11
@sound(-17, 1, 40, 2.048, bal=(6, 28, 38, 28))
def weld(n): g = np.clip(1 + .5 * cslow(n, 14, 60), .15, 2); return (chiss(n, lambda u, f: band(f, 500, 14500) * (.5 + (f / 6000) ** .3)) * .28 + cosc(n, hz(n, 100), [(k, 1 / k ** .45) for k in range(1, 70)]) / 6 * (.7 + .3 * cnoise(n, 300, 6000) / 3)) * g + cgr(n, 150, lambda: noise(.004, 1500, 14000) * np.exp(-T(.004) / .0008)) * .4 + cnoise(n, 60, 260, -2) * .08
@sound(-17, 1, 24, 2.048, bal=(24, 50, 20, 6))
def press(n): return cosc(n, hz(n, 49), [(k, 1 / k ** .7) for k in range(1, 40)], .3 * cslow(n, 3, 12)) * .3 + cosc(n, hz(n, 588), ((1, 1), (2, .5), (3, .3)), .4 * cslow(n, 4, 18)) * .11 + cnoise(n, 100, 1500, -3) * .10 * (1 + .3 * np.sin(2 * np.pi * round(hz(n, 24.4)) * np.arange(n) / n)) + chiss(n, lambda u, f: band(f, 2500, 9000)) * .02
@sound(-15, 1, 32, 3.072, over=9, bal=(22, 48, 20, 10))
def fire(n): return (cnoise(n, 40, 240, -2) * (1 + .4 * cslow(n, 20, 70)) + chiss(n, lambda u, f: band(f, 200, 8000) * (np.maximum(f, 100) / 500) ** -1) * .4 * (1 + .4 * cslow(n, 40, 120))) / 3 + cgr(n, 130, crk) * .15
@sound(-16, 1, 24, 3.072, bal=(26, 46, 20, 8))
def pump(n):
    o = np.zeros(n)
    for i in (0, .5): a = int(i * n); put(o, mix((thump(.7, 92, 34, .05, .16, 2.6), 1), (body(.7, 60, 400, .09), .8), (metal(.7, 150, 18, 'tank', .5, 3, 1200), .3)), a); put(o, clunk(.3, 290, 120, .2) * .28, a + int(.42 * SR)); put(o, steam(.8, 3800, 1300, .22, .06) / 6 * .5, a + int(.95 * SR)); put(o, mix((hiss(1.1, lambda t, f: bpg(lambda t: 700 + 500 * np.sin(t * 6), .7)(t, f)) * bump(1.1, .5, .2), 1), (bubbles(1.1, 60, bump(1.1, .5, .2), 250, 1600), .6)) * .34, a + int(.55 * SR))
    return o + cnoise(n, 45, 180, -2) * .04
@sound(-20, 1, 24, 6.144, bal=(34, 52, 11, 3))
def mineAir(n):
    o = cnoise(n, 34, 150, -3) * (1 + .3 * cslow(n, 1, 5)) * .4
    for f, a in ((131, 1), (196, .8), (262, .5), (311, .45), (466, .3)): o += irfft(rfft(cnoise(n, f * .6, f * 1.7)) * (1 / np.sqrt(1 + (16 * (rfftfreq(n, 1 / SR) / f - f / np.maximum(rfftfreq(n, 1 / SR), 1))) ** 2)), n) * a * (1 + .5 * cslow(n, 1, 4))
    return o + chiss(n, lambda u, f: band(f, 500, 6000) * (np.maximum(f, 100) / 700) ** -1.1) * .10 * (1 + .25 * cslow(n, 1, 4)) + cbub(n, 420, 600, 2800, .012) * .035
@sound(-15, 1, 24, 6.144, bal=(16, 42, 28, 14))
def sea(n):
    u = np.arange(n) / n; s = lambda p: np.clip(.5 + .5 * np.sin(2 * np.pi * (2 * u + p)), 0, 1) ** 2.2; k = .33 + .67 * s(0); w = lambda q, p: .5 + .5 * np.sin(2 * np.pi * (2 * q + p)); return cnoise(n, 34, 190, -2) * .22 * (.5 + .5 * s(.1)) + chiss(n, lambda q, f: bpg(lambda q: 330 * 3.4 ** w(q, 0), .55)(q, f) * band(f, 80, 9000)) * .5 * k + chiss(n, lambda q, f: band(f, 1800, 12000) * (f / 3000 + .01) ** -.5) * .16 * (.25 + .75 * s(-.14)) + cbub(n, 500, 300, 2200, .016) * .06
@sound(-18, 1, 40, 3.072, bal=(3, 22, 42, 33))
def rain(n): return chiss(n, lambda u, f: band(f, 700, 14500) * (np.maximum(f, 200) / 3000) ** -.25) * .35 * (1 + .08 * cslow(n, 3, 12)) + cgr(n, 1300, lambda: noise(.005, r.uniform(900, 3000), 13000) * np.exp(-T(.005) / r.uniform(.0004, .0014))) * .34 + cbub(n, 500, 900, 4200, .008) * .2 + cnoise(n, 90, 600, -2) * .05
@sound(-15, 1, 24, 6.144, bal=(26, 52, 18, 4))
def storm(n):
    q = np.arange(512) / 512; a = [cslow(512, 1, 5) for _ in range(3)]; I = lambda u, k: np.interp(u, q, a[k], period=1); o = chiss(n, lambda u, f: band(f, 60, 7000) * (np.maximum(f, 60) / 300) ** -.8 * (1 + .3 * I(u, 0))) * .45 + cnoise(n, 28, 110, -3) * .09 * (1 + .35 * cslow(n, 1, 6))
    for k, f0 in ((1, 300), (2, 470)): o += chiss(n, lambda u, f: bpg(lambda u: f0 * 2 ** (.42 * I(u, k)), 13)(u, f) * (np.clip(.55 + .45 * I(u, k), .06, 2)), 2048) * [0, .9, .6][k]
    return o

# ---------------------------------------------------------------- the Hermit: a crane-crab with a furnace for a heart
def iron(d, rate, fr, tau, e, jit=.3): return creak(d, rate, fr, np.array(tau), e, jit, .0003, np.linspace(1, .45, len(fr)))    # big iron under strain
@sound(-12, 3, 32, over=5, bal=(28, 42, 22, 8))
def hermitStep(k):
    v = [1, .93, 1.07][k]; d = .7; return drive(mix((thump(d, 142 * v, 44, .026, .085, 3), 1), (body(d, 110, 950, .04), .85), (crack(d, .0022, 900, 12000), .75), (metal(d, 236 * v, 20, 'bar', .42, 2.4, 2600), .55), (metal(d, 610 * v, 12, 'plate', .2, 2, 4000), .3, .012), (chips(d, 30, .015, .09, 900, 6500, .004), .3), (steam(.4, 5200, 2200, .07, .02), .2, .07)), 1.9)
@sound(-9, 1, 32, over=5, bal=(18, 44, 28, 10))
def hermitRoar(k):
    d = 2.3; e = seg(d, (0, 0), (.05, .8), (.3, 1), (1.3, .9), (1.75, .5), (d, 0)); g = growl(d, segx(d, (0, 48), (.22, 88), (.9, 78), (1.5, 60), (d, 38)), [(seg(d, (0, 260), (.35, 760), (1.2, 600), (d, 260)), 5, 1), (seg(d, (0, 700), (.4, 1500), (1.2, 1150), (d, 620)), 6, .9), (seg(d, (0, 2300), (.4, 2800), (d, 2100)), 6, .5), (np.full(int(round(d * SR)), 165.), 1.5, .7)], e, .22, .35)
    h = horn(d, [87.3, 92.5, 130.8, 185], .12, .7, 1900, .2); s = iron(d, segx(d, (0, 120), (.4, 260), (1.2, 190), (d, 90)), [870, 1390, 2130, 3040, 4400], [.012, .010, .008, .006, .004], seg(d, (0, 0), (.25, .4), (.6, 1), (1.4, .5), (d, 0)))
    return drive(mix((g, 1), (h, .55), (s, .34), (thump(.8, 100, 34, .06, .2, 3), .8), (steam(d, 5200, 1500, .7, .06, .7), .22), (rumble(d, .9, 28, 140), .35)), 1.8)
@sound(-13, 2, 32, over=3, bal=(12, 42, 34, 12))
def hermitJaw(k):
    v = [1, .9][k]; d = .85; w = [(mix((clack(.12, 700 * v, 1, .08), 1), (thump(.12, 170, 80, .01, .03, 2.4), .6)), .35 + .08 * i, .02 + .068 * i) for i in range(4)]
    return drive(mix(*w, (iron(.5, segx(.5, (0, 60), (.36, 210), (.5, 200)), [310, 520, 860, 1420, 2300], [.03, .024, .018, .012, .008], seg(.5, (0, .2), (.3, 1), (.36, 0), (.5, 0))), .5), (metal(d - .33, 188 * v, 22, 'bar', .55, 2.4, 3000), .7, .33), (crack(.3, .0024, 700, 12000), .9, .33), (thump(.4, 150, 50, .025, .08, 3), .9, .33), (steam(.4, 6000, 2500, .08, .01), .3, .35), d=d), 1.9)
@sound(-12, 2, 32, over=3, bal=(6, 34, 44, 16))
def hermitScreech(k):
    v = [1, .88][k]; d = 1.25; e = seg(d, (0, 0), (.06, .8), (.3, 1), (.7, .8), (d, 0)); f = segx(d, (0, 150 * v), (.2, 360 * v), (.5, 400 * v), (d, 170 * v)) * (1 + .03 * slow(d, 24))
    return drive(mix((iron(d, f, [760 * v, 1240 * v, 1890 * v, 2740 * v, 3950 * v, 5600 * v], [.010, .009, .007, .005, .004, .003], e, .16), 1), (growl(d, f * .25, [(np.full(int(round(d * SR)), 520.), 3, 1), (np.full(int(round(d * SR)), 1500.), 4, .8)], e, .6, .3), .55), (steam(d, 7000, 3200, .4, .03, 1), .35), (thump(.4, 150, 55, .03, .09, 2.8), .5), (metal(d, 410, 16, 'plate', .7, 2, 3000), .25)), 2)
@sound(-9, 1, 32, over=6, bal=(30, 42, 21, 7))
def hermitStun(k):
    d = 1.9; f = segx(d, (0, 78), (.5, 60), (d, 27)); e = seg(d, (0, .3), (.12, 1), (.8, .6), (d, 0)); return drive(mix((thump(d, 120, 32, .05, .24, 3.2), 1.1), (crack(d, .004, 500, 12000), .9), (body(d, 90, 900, .09), .8), (metal(d, 88, 32, 'tank', 1.5, 2.6, 1200), .7), (metal(d, 330, 18, 'plate', .7, 2.2, 2600), .3, .02), (growl(d, f, [(seg(d, (0, 480), (d, 260)), 3, 1), (seg(d, (0, 1050), (d, 560)), 4, .6)], e, .6, .3), .75, .06), (steam(1.4, 5000, 1300, .35, .03, .8), .35, .12), *[(clack(.15, r.uniform(500, 1100), .8, .12), r.uniform(.12, .3), x) for x in (.22, .37, .55, .83)], (chips(d, 60, .04, .3, 600, 5000, .007), .25)), 2)
@sound(-10, 1, 32, over=4, bal=(24, 44, 24, 8))
def hermitDoor(k):
    d = 1.6; return drive(mix((clunk(.4, 210, 90, .3), .8), (iron(.62, segx(.62, (0, 34), (.5, 130), (.62, 140)), [148, 236, 372, 610, 1010, 1660], [.05, .042, .032, .022, .014, .009], seg(.62, (0, .3), (.4, 1), (.5, .2), (.62, 0))), .7, .04), (thump(d - .5, 118, 38, .04, .17, 3), 1, .5), (metal(d - .5, 96, 30, 'tank', 1.2, 2.5, 1500), .85, .5), (crack(.4, .003, 600, 12000), .7, .5), (clack(.2, 640, .8, .14), .4, .585), (hiss(d, lambda t, f: lpg(lambda t: 240 + 2600 * np.exp(-((t - .62) / .3) ** 2), 1.2)(t, f) * (np.maximum(f, 50) / 300) ** -.5 * band(f, 50, 9000)) * seg(d, (0, 0), (.3, .4), (.6, 1), (d, 0)) * (1 + .35 * slow(d, 16)), .6)), 1.9)
@sound(-7, 1, 32, over=8, bal=(34, 40, 19, 7), floor=-38)
def hermitDie(k):
    d = 3.4; g = growl(2.8, segx(2.8, (0, 86), (.4, 74), (1.4, 46), (2.8, 22)), [(seg(2.8, (0, 640), (1.2, 420), (2.8, 210)), 3, 1), (seg(2.8, (0, 1350), (1.2, 850), (2.8, 420)), 4, .7)], seg(2.8, (0, .8), (.2, 1), (1.6, .6), (2.8, 0)), .6, .4); cr = iron(2.4, segx(2.4, (0, 150), (1.2, 46), (2.4, 12)), [96, 154, 241, 398, 660, 1120, 1870], [.07, .06, .045, .03, .02, .013, .008], seg(2.4, (0, .2), (.5, 1), (1.9, .5), (2.4, 0)))
    P = [(blast(1.6, .3, 9000, 170, .08), .9, 0), (thump(1.4, 118, 28, .06, .34, 3.3), 1.1, 0), (crack(.5, .005, 400, 14000), 1, 0), (blast(1, .2, 6500, 180, .07), .5, .42), (thump(.9, 100, 32, .05, .2, 3), .55, .42), (blast(1, .22, 7000, 170, .07), .62, .95), (thump(.9, 92, 28, .05, .22, 3), .7, .95), (g, .55, .12), (cr, .4, .55), (steam(2.4, 5200, 900, .8, .05, .9), .26, .2), (thump(1.6, 88, 25, .07, .38, 3.3), 1, 2.05), (metal(1.8, 74, 34, 'tank', 1.6, 2.5, 1100), .8, 2.05), (body(1, 80, 900, .11), .8, 2.05), (crack(.4, .005, 400, 9000), .6, 2.05), (chips(1.6, 90, .03, .34, 500, 4500, .008), .32, 2.05), (clack(.3, 520, .7, .2), .25, 2.62), (clack(.3, 610, .7, .2), .16, 2.93), (rumble(d, 1.4, 26, 130), .5)]
    return drive(mix(*P, d=d), 2.2)
@sound(-12, 3, 32, over=5, bal=(24, 42, 25, 9))
def crate(k):
    v = [1, .91, 1.1][k]; d = .75; wood = lambda a: tones(d, np.array([142, 231, 352, 540, 820, 1290]) * v * r.uniform(.95, 1.05, 6), [1, 1, .85, .6, .4, .25], [.05, .042, .032, .022, .014, .009], .0006) * a
    return drive(mix((thump(d, 140 * v, 48, .025, .08, 2.9), 1), (crack(d, .0032, 600, 11000, -2), 1), (wood(1), .8), (tones(d, np.array([188, 305, 466, 720, 1090]) * v, 1., [.04, .03, .02, .014, .01], .0006), .5, .035), (noise(d, 700, 9000, -1) * dec(d, .07, .001) * (1 + .7 * slow(d, 90)), .5), (chips(d, 60, .015, .13, 450, 4200, .007), .55), (body(d, 120, 900, .06), .6), *[(tones(.12, np.array([260, 430, 700]) * r.uniform(.8, 1.4), 1., [.025, .018, .012], .0006), r.uniform(.12, .3), x) for x in (.16, .23, .33, .47)]), 2)

# ---------------------------------------------------------------- doors, the lift, the sea coming in, the way up
@sound(-9, 1, 32, over=6, bal=(28, 46, 20, 6), floor=-40, fout=.16)
def doorDent(k): d = 1.9; return drive(mix((thump(d, 112, 36, .045, .2, 3.1), 1.1), (crack(d, .0035, 500, 13000), .9), (body(d, 90, 900, .06), .9), (metal(d, 58, 40, 'plate', 2.2, 2.2, 950), 1), (metal(d, 141, 18, 'bell', 1.6, 3, 1200), .4), (metal(d, 420, 16, 'plate', .5, 2, 3000), .3), (chips(d, 60, .03, .25, 700, 6000, .006), .25), (rumble(d, .5), .35)), 2.1)
@sound(-7.5, 1, 32, over=8, bal=(30, 42, 21, 7))
def doorBurst(k):
    d = 3.0; P = [(thump(d, 122, 28, .06, .34, 3.3), 1.2), (crack(d, .006, 400, 14000), 1), (blast(d, .26, 9000, 200, .07), .9), (body(d, 90, 1000, .12), .9), (metal(d, 64, 38, 'plate', 1.9, 2.2, 1100), .85), (iron(.6, segx(.6, (0, 330), (.6, 60)), [210, 340, 560, 930, 1520, 2500], [.03, .026, .02, .014, .009, .006], dec(.6, .2, .004)), .55), (chips(d, 170, .03, .36, 500, 6000, .007), .42), (steam(1.6, 6000, 1500, .36, .02, .8), .3, .05)]
    for x, a in ((.62, .75), (.98, .5), (1.24, .3), (1.42, .18)): P += [(thump(.7, 104, 38, .04, .13, 3), a * .8, x), (metal(1.4, 92 * r.uniform(.95, 1.1), 28, 'plate', 1.1, 2.3, 1500), a, x), (crack(.3, .003, 600, 10000), a * .6, x)]
    return drive(mix(*P, (rumble(d, .9), .5), d=d), 2.3)
@sound(-9.5, 1, 32, over=6, bal=(20, 42, 28, 10))
def cellBurst(k):
    d = 1.9; bar = lambda f, a, x: (metal(1.3, f, 14, 'bar', .9, 1.8, 3000), a, x); return drive(mix((thump(d, 128, 38, .04, .16, 3), 1.05), (crack(d, .004, 500, 14000), 1), (body(d, 100, 1100, .06), .85), *[bar(f, .42, x) for f, x in ((171, 0), (214, .003), (243, .008), (301, .012), (352, .02))], (chips(d, 70, .02, .2, 700, 6500, .006), .4), *[bar(f, a, x) for f, a, x in ((186, .5, .52), (262, .4, .53), (229, .3, .74), (318, .22, .9), (205, .14, 1.02))], (thump(.5, 115, 45, .03, .09, 2.8), .6, .52), (crack(.2, .002, 900, 10000), .4, .52), (crack(.2, .002, 900, 10000), .25, .74), d=d), 2.1)
@sound(-14, 1, 32, over=3, bal=(18, 44, 28, 10))
def liftClank(k): d = 1.1; return drive(mix((clunk(.6, 175, 88, .45), 1), (links(d, 11, .1, .62, 760, 1, 1.3), .6), (iron(.5, 42, [132, 214, 350, 590, 980], [.05, .04, .03, .02, .012], bump(.5, .25, .12)), .5, .2), (clunk(.5, 205, 95, .4), .75, .68), (body(d, 80, 400, .08), .4)), 1.8)
@sound(-13, 1, 24, over=2, bal=(26, 44, 22, 8))
def liftGo(k):
    d = 2.1; f = segx(d, (0, 22), (.9, 54), (d, 57)); e = seg(d, (0, .4), (.7, 1), (1.6, .8), (d, 0)); return drive(mix((clunk(.6, 165, 82, .45), 1), (saw(f * (1 + .01 * slow(d, 12)), n=40, tilt=.85) * e, .8), (bp(saw(f * 7.02, n=12, tilt=1), 900, .8) * e, .35), (links(d, 20, .12, 1.7, 820, 1, .8) * e, .5), (iron(d, segx(d, (0, 18), (.6, 40), (d, 30)), [118, 187, 296, 500, 850], [.07, .055, .04, .026, .016], bump(d, .55, .3)), .45), (clunk(.4, 230, 110, .3), .5, .16)), 1.7)
@sound(-16, 1, 24, 2.048, bal=(26, 44, 22, 8))
def liftLoop(n):
    o = cosc(n, hz(n, 57), [(k, 1 / k ** .8) for k in range(1, 40)], .25 * cslow(n, 3, 14)) * .4 + cosc(n, hz(n, 400), ((1, 1), (2, .4)), .4 * cslow(n, 4, 20)) * .10 + cnoise(n, 50, 400, -2) * .10
    for i in range(12): j = int((i + r.uniform(-.06, .06)) / 12 * n); put(o, metal(.16, 780 * r.uniform(.85, 1.2), 8, 'bar', .09, 1.6, 4500) * r.uniform(.2, .34) + thump(.16, 160, 85, .01, .025, 2) * .10, j)
    for i in range(3): put(o, iron(.5, r.uniform(24, 40), [128, 204, 331, 560], [.05, .04, .03, .02], bump(.5, .25, .1)) * r.uniform(.05, .12), r.integers(n))
    return o
@sound(-8, 1, 32, over=7, bal=(28, 38, 23, 11))
def floodBurst(k):
    d = 2.7; w = hiss(d, lambda t, f: lpg(lambda t: 700 + 6500 * np.clip((t - .12) / .25, 0, 1) * np.exp(-t / 1.6), 1)(t, f) * (np.maximum(f, 50) / 350) ** -.55 * band(f, 40, 14000)) * seg(d, (0, 0), (.12, .06), (.6, 1), (1.5, .7), (d, 0)) * (1 + .22 * slow(d, 14)); return drive(mix((crack(d, .006, 300, 12000), 1), (thump(d, 108, 27, .07, .36, 3.3), 1.1), (body(d, 70, 700, .16), .9), (chips(d, 190, .05, .4, 300, 3600, .010), .55), (w, .72), (rumble(d, 1.2, 26, 150), .6), (bubbles(d, 300, bump(d, 1.3, .6), 180, 1800, .024), .3), (iron(.7, segx(.7, (0, 120), (.7, 30)), [160, 270, 440, 760], [.04, .03, .022, .014], dec(.7, .2, .01)), .3)), 2)
@sound(-13, 1, 32, 3.072, bal=(24, 40, 24, 12))
def flood(n): return chiss(n, lambda u, f: band(f, 40, 13000) * (np.maximum(f, 50) / 350) ** -.55) * .4 * (1 + .16 * cslow(n, 5, 30) + .12 * cslow(n, 30, 90)) + cnoise(n, 32, 160, -2) * .14 * (1 + .3 * cslow(n, 4, 20)) + cbub(n, 700, 180, 2000, .022) * .16
@sound(-8, 1, 24, over=6, bal=(26, 34, 26, 14))
def shaftGo(k):
    d = 2.2; e = seg(d, (0, 1), (.15, .8), (.7, 1), (1.4, .7), (d, 0)); return drive(mix((crack(d, .006, 400, 14000), 1), (thump(d, 118, 30, .06, .34, 3.3), 1.1), (hiss(d, lambda t, f: lpg(lambda t: 1400 + 7500 * np.exp(-((t - .5) / .5) ** 2), 1)(t, f) * (np.maximum(f, 60) / 500) ** -.35 * band(f, 60, 14500)) * e * (1 + .2 * slow(d, 34)), 1), (horn(d, [146.8, 220, 293.7, 370], .3, .9, 2600, .15), .3), (metal(d, 120, 26, 'tank', 1.1, 2.4, 1600), .4), (rumble(d, 1.1, 28, 170), .6), (chips(d, 70, .05, .3, 600, 5000), .2)), 2.1)
@sound(-12, 1, 24, 2.56, bal=(22, 38, 26, 14))
def shaftLoop(n):
    o = chiss(n, lambda u, f: band(f, 45, 14000) * (np.maximum(f, 60) / 450) ** -.45) * .4 * (1 + .18 * cslow(n, 20, 90)) + cnoise(n, 34, 150, -2) * .10 + cosc(n, hz(n, 73.4), [(k, 1 / k) for k in range(1, 30)], .3 * cslow(n, 4, 20)) * .10
    for i in range(34): put(o, metal(.14, r.uniform(420, 900), 8, 'plate', .08, 2, 4000) * r.uniform(.03, .09), int((i + r.uniform(-.2, .2)) / 34 * n))
    return o
@sound(-8.5, 1, 32, over=10, bal=(28, 38, 24, 10), floor=-38)
def lightningBig(k):
    d = 3.1; t = T(d); x = sky(58, d, 3200, 2.4, .7, .0036, 4, 11); x = one(x); x = np.sign(x) * np.abs(x) ** .58; return drive(mix((x * np.exp(-t / 1.8), 1.2), (crack(d, .005, 300, 15000), 1), (noise(d, 1200, 15000) * dec(d, .02, .0001) * (1 + slow(d, 140)), .8), (thump(d, 104, 27, .07, .36, 3.2), .9), (rumble(d, 1.6, 30, 170, .15, 4), .5)), 2)
@sound(-9.5, 1, 32, over=9.5, bal=(26, 38, 25, 11), floor=-38)
def lightningNear(k):
    d = 1.9; t = T(d); x = one(sky(22, d, 1500, 1.6, .7, .0026, 3, 23)); x = np.sign(x) * np.abs(x) ** .55; return drive(mix((x * np.exp(-t / 1.0), 1.1), (crack(d, .0035, 500, 15500), 1.1), (noise(d, 1800, 15500) * dec(d, .014, .0001) * (1 + slow(d, 170)), .9), (thump(d, 128, 34, .045, .2, 3), .85), (sizzle(d, 90, .25), .35), (rumble(d, .8, 26, 150, .1, 4), .6)), 2)

# ---------------------------------------------------------------- the Breakwater: thirty-five metres of harbour crane, walking
def pour(d, a0, a1, lo=250, hi=7000): return hiss(d, lambda t, f: band(f, lo, hi) * (np.maximum(f, 100) / 900) ** -.5) * seg(d, (0, 0), (a0, 0), (a0 + .12, 1), (a1, .5), (d, 0)) * (1 + .25 * slow(d, 18))
@sound(-9, 3, 24, over=6, bal=(34, 38, 21, 7))
def bwStep(k):
    v = [1, .93, 1.07][k]; d = 1.4; return drive(mix((thump(d, 96 * v, 25, .06, .28, 3.4), 1.2), (crack(d, .006, 300, 9000, -2), .8), (body(d, 60, 700, .13), .9), (metal(d, 71 * v, 34, 'tank', 1.3, 2.3, 1300), .65), (metal(d, 310 * v, 16, 'bar', .6, 2.2, 2800), .22, .02), (pour(d, .03, .6), .42), (iron(d, segx(d, (0, 16), (.7, 34), (d, 20)), [104, 168, 262, 430, 720], [.07, .055, .04, .028, .018], bump(d, .62, .22)), .4), (links(d, 7, .12, .8, 620), .2), (rumble(d, .4, 24, 120), .45)), 2.1)
@sound(-10, 1, 24, over=4, bal=(28, 42, 21, 9))
def bwRise(k):
    d = 4.4; up = seg(d, (0, .1), (1.4, .7), (3.2, 1), (d, 0)); return drive(mix((noise(d, 24, 120, -2) * up * (1 + .4 * slow(d, 5)), .8), (hiss(d, lambda t, f: lpg(lambda t: 600 + 4600 * np.clip(t / 2.2, 0, 1), 1)(t, f) * (np.maximum(f, 60) / 500) ** -.45 * band(f, 90, 12000)) * seg(d, (0, .1), (1.9, 1), (3.4, .6), (d, 0)) * (1 + .22 * slow(d, 12)), .7), (iron(d, segx(d, (0, 11), (2.2, 30), (3.8, 52), (d, 26)), [78, 126, 199, 318, 520, 860, 1420], [.09, .07, .055, .04, .028, .018, .012], seg(d, (0, .2), (1.2, .7), (3.6, 1), (d, 0)), .4), .85), (sum(saw(segx(d, (0, f * .55), (3.7, f), (d, f * .97)) * (1 + .004 * slow(d, 4)), n=30, tilt=1) for f in (55, 65.4, 82.4)) * seg(d, (0, 0), (2.4, .5), (3.9, 1), (d, 0)), .5), (links(d, 44, .5, 4.2, 560), .3), *[(thump(1.2, 90, 28, .06, .26, 3.2), a, x) for x, a in ((.25, .6), (1.5, .75), (2.9, .9))], *[(metal(1.4, f, 28, 'tank', 1.2, 2.4, 1200), a, x) for f, x, a in ((83, .25, .3), (76, 1.5, .4), (91, 2.9, .5))]), 2)
@sound(-8, 1, 24, over=4, bal=(18, 48, 27, 7))
def bwHorn(k): d = 2.6; h = horn(d, [65.4, 77.8, 92.5, 130.8, 155.6], .22, .9, 1500, .12, [1, .9, .8, .55, .4], .05, .1); return tail(drive(mix((h, 1), (lp(noise(d, 30, 200, -1), 130) * seg(d, (0, 0), (.3, 1), (2.0, .8), (d, 0)), .2), (metal(d, 65.4, 20, 'tank', 2, 3, 700), .15)), 1.9), 2.2, .34, 60, 3000, .05, 1.0)
@sound(-13, 2, 24, over=3, bal=(20, 50, 24, 6))
def bwGroan(k):
    v = [1, .84][k]; d = [1.6, 1.8][k]; R_ = segx(d, (0, 14), (d * .35, 31), (d * .7, 19), (d, 10)) * v; return drive(mix((iron(d, R_, np.array([88, 143, 227, 361, 590, 980, 1600]) * v, [.10, .08, .06, .045, .03, .02, .013], seg(d, (0, 0), (.3, .7), (d * .45, 1), (d, 0)) * (1 + .3 * slow(d, 6)), .5), 1), (saw(segx(d, (0, 62), (d * .4, 84), (d, 55)) * v * (1 + .012 * slow(d, 7)), n=24, tilt=1.1) * bump(d, d * .45, d * .2), .35), (links(d, 6, .3, d * .8, 560), .16)), 1.7)
@sound(-12.5, 2, 32, over=3, bal=(12, 44, 33, 11))
def bwChain(k): d = [1.2, 1.05][k]; return drive(mix((links(d, 26, .0, d * .8, [540, 610][k], 1, [1.25, .85][k]), 1), (links(d, 14, .02, d * .8, 330, 1), .6), (rumble(d, .5, 60, 260, .05, 14), .5), (clunk(.5, 190, 85, .4), .8, d * .74)), 1.9)
@sound(-8, 1, 32, over=7, bal=(34, 40, 19, 7))
def bwSlam(k): d = 1.9; return drive(mix((thump(d, 112, 26, .065, .36, 3.4), 1.2), (crack(d, .006, 350, 12000, -2), 1), (blast(d, .22, 6000, 170, .06), .7), (body(d, 70, 800, .15), 1), (metal(d, 84, 30, 'tank', 1.1, 2.6, 1200), .5), (chips(d, 170, .05, .36, 350, 4600, .009), .55), (rumble(d, .5, 24, 140), .6)), 2.3)
@sound(-12, 2, 32, over=3, bal=(20, 50, 23, 7))
def bwSwipe(k): d = [1.2, 1.05][k]; at = [.5, .46][k]; return drive(mix((swish(d, 90, [560, 660][k], 110, at, .17, .9), 1), (swish(d, 260, 1700, 300, at + .02, .14, 1), .4), (noise(d, 30, 110, -1) * bump(d, d * at, d * .18), .7), (links(d, 12, .1, d * .85, 640) * bump(d, d * at, d * .3), .3), (iron(d, segx(d, (0, 22), (d * at, 60), (d, 24)), [150, 243, 390, 640], [.05, .04, .03, .02], bump(d, d * at, d * .2)), .3)), 1.7)
@sound(-10, 2, 32, over=5, bal=(24, 44, 25, 7))
def bwBucket(k): v = [1, .92][k]; d = 1.4; return drive(mix((iron(.4, segx(.4, (0, 40), (.3, 130), (.4, 130)), [170, 280, 460, 760, 1250], [.04, .03, .022, .015, .01], seg(.4, (0, .2), (.28, 1), (.32, 0), (.4, 0))), .5), (thump(d - .27, 128 * v, 38, .04, .17, 3.1), 1, .27), (crack(.4, .004, 500, 13000), 1, .27), (metal(d - .27, 118 * v, 34, 'bell', 1.5, 2.6, 2000), .8, .27), (metal(d - .27, 203 * v, 24, 'tank', 1, 2.2, 2400), .5, .275), (body(.6, 100, 1000, .06), .7, .27), (clack(.3, 560, .8, .2), .35, .36), (links(.8, 9, .1, .7, 700), .25, .4), d=d), 2)
@sound(-17, 1, 24, 2.048, bal=(16, 48, 28, 8))
def bwLamp(n): return cosc(n, hz(n, 100), [(k, 1 / k ** .6) for k in range(1, 50)], .06 * cslow(n, 3, 12)) * .22 * (1 + .12 * cslow(n, 6, 40)) + sum(cosc(n, hz(n, f), ((1, 1), (2, .3)), .3 * cslow(n, 3, 14)) * a for f, a in ((622, .10), (659, .09), (1244, .05))) + cnoise(n, 900, 7000, -2) * .05 * (1 + .4 * cslow(n, 30, 120)) + cgr(n, 60, lambda: noise(.004, 1800, 13000) * np.exp(-T(.004) / .0007)) * .22
@sound(-12, 1, 32, over=3, bal=(18, 42, 30, 10))
def bwLampOn(k): d = 2.0; e = seg(d, (0, 0), (.16, 0), (.2, 1), (.5, .5), (1.2, .8), (d, 0)); return drive(mix((clunk(.7, 150, 75, .55), 1), (clunk(.5, 210, 100, .35), .7, .13), (buzz(d, 100, .5, 600, 8000), .75, .17), (sizzle(d, 90, .22), .55, .17), (stack(d, ((100, 1), (200.3, .8), (300, .5), (622, .35)), 1, .7) * e, .55), (glass(d - .2, 622, 1.6, .04), .22, .2), (glass(d - .2, 932, 1.4, .06), .14, .2)), 1.8)
def tear(d, t0, a=1.): return iron(d, segx(d, (0, 260), (t0, 46), (d, 16)), [140, 226, 362, 590, 960, 1560, 2500], [.045, .036, .028, .02, .014, .01, .007], dec(d, t0 * .9, .004) * a, .5)                    # a beam pulled in two
@sound(-7.5, 1, 32, over=7, bal=(28, 42, 22, 8))
def bwShoulderBreak(k):
    d = 3.0; return drive(mix((thump(d, 120, 28, .06, .32, 3.3), 1.15), (crack(d, .006, 400, 14000), 1), (blast(d, .24, 9000, 190, .07), .9), (tear(1.4, .5), .85, .02), (metal(d, 77, 36, 'tank', 1.8, 2.3, 1300), .7), (steam(2, 6200, 1400, .5, .03, .9), .42, .08), *[(metal(1.6, f, 26, 'plate', 1, 2.2, 1700), a, x) for f, x, a in ((104, .72, .6), (131, 1.12, .4), (92, 1.5, .5))], *[(thump(.8, 98, 33, .05, .15, 3), a, x) for x, a in ((.72, .5), (1.5, .55))], (links(1.6, 18, 0, 1.3, 640), .25, .4), (chips(d, 90, .05, .4, 500, 5500, .007), .3), (rumble(d, .9), .5), d=d), 2.2)
def twang(d, f, t60=.9): t = T(d); k = np.arange(1, 26); q = f * k * np.sqrt(1 + .0009 * k * k); bend = 1 + .5 * np.exp(-t / .03); ph = 2 * np.pi * np.cumsum(bend) / SR; o = sum(np.sin(ph * fq) * np.exp(-t * 6.9 / t60 * (1 + .12 * i)) / (i + 1) ** .8 for i, fq in enumerate(q) if fq < 9000); return o + crack(d, .002, 1500, 14000) * 2                    # a wire rope letting go
@sound(-8, 1, 32, over=7, bal=(28, 42, 22, 8))
def bwMastBreak(k):
    d = 3.4; return drive(mix((tear(1.6, .55), .7), (twang(1.4, 74, 1.1), .6, .22), (twang(1.2, 98, .9), .5, .47), (twang(1.2, 62, 1), .55, .74), (crack(.6, .006, 400, 14000), .9, .95), (thump(1.6, 116, 28, .06, .32, 3.3), 1.05, .95), (metal(2.2, 88, 34, 'bar', 1.6, 1.8, 2200), .55, .95), (iron(1.4, segx(1.4, (0, 60), (.7, 24), (1.4, 14)), [92, 150, 240, 392, 650, 1080], [.08, .06, .045, .032, .022, .014], seg(1.4, (0, 1), (.9, .7), (1.4, 0))), .6, 1.0), (thump(1.2, 92, 26, .07, .34, 3.3), 1.05, 2.1), (metal(1.3, 70, 32, 'tank', 1.3, 2.4, 1200), .7, 2.1), (body(1, 70, 800, .12), .8, 2.1), (chips(1.2, 60, .03, .3, 400, 4500, .008), .3, 2.1), (rumble(d, 1.2, 25, 130), .4), d=d), 2.1)
@sound(-7, 1, 32, over=8, bal=(30, 42, 20, 8), floor=-38)
def bwFall(k):
    d = 5.2; sea_ = hiss(3.1, lambda t, f: bpg(lambda t: 380 + 3600 * np.exp(-t / .5), .4)(t, f) * band(f, 45, 13000)) * dec(3.1, .85, .05) * np.linspace(1, 0, int(round(3.1 * SR))) ** .5 * (1 + .2 * slow(3.1, 14)); return drive(mix((iron(2.4, segx(2.4, (0, 14), (1.2, 40), (2.4, 90)), [74, 119, 188, 300, 492, 810, 1340], [.10, .08, .06, .045, .03, .02, .013], seg(2.4, (0, .3), (1.6, 1), (2.4, 0)), .5), .5), (horn(2.3, [61.7, 73.4, 87.3, 123.5], .15, 1.1, 1200, .3, None, .25), .24, .1), *[(thump(1, 96, 30, .05, .2, 3.1), a, x) for x, a in ((.3, .4), (.9, .5), (1.45, .55))], *[(metal(1.4, f, 28, 'tank', 1.1, 2.4, 1300), a, x) for f, x, a in ((92, .3, .35), (81, .9, .45), (99, 1.45, .45))], (thump(2.6, 98, 23, .09, .55, 3.5), 1.35, 2.05), (crack(.6, .009, 250, 11000, -2), .9, 2.05), (blast(2, .4, 7000, 150, .12), .8, 2.05), (metal(2.6, 58, 38, 'tank', 2.2, 2.4, 900), .6, 2.05), (sea_, .95, 2.08), (bubbles(2.7, 340, np.exp(-T(2.7) / .9), 140, 1600, .028), .34, 2.4), (links(2, 26, 0, 1.7, 560), .2, 2.3), (rumble(d - 2.05, .9, 22, 120), .7, 2.05), (thump(1.5, 74, 24, .07, .4, 3.2), .55, 3.3), d=d), 2.2)

# ---------------------------------------------------------------- putting Kittiwake on
@sound(-14, 3, 48, over=3, bal=(12, 42, 32, 14))
def suitClamp(k):
    v = [1, 1.09, .92][k]; d = .62; return drive(mix((servo(.11, 760 * v, 1500 * v), .32), (clack(.12, 1150 * v, 1, .1), .75, .072), (thump(.35, 170 * v, 66, .018, .055, 2.8), 1, .128), (metal(.45, 395 * v, 20, 'plate', .4, 2.1, 3400), .75, .128), (crack(.2, .0018, 1000, 14000), .85, .128), (body(.2, 160, 1400, .02), .6, .128), (clack(.08, 2050 * v, .9, .05), .3, .19), (glass(.45, 1174.7 * v, .5, .003), .08, .13), d=d), 1.8)
@sound(-17, 2, 40, over=1, bal=(6, 38, 38, 18))
def suitSlide(k): v = [1, 1.12][k]; d = .56; e = seg(d, (0, 0), (.05, 1), (.36, .9), (.42, 0), (d, 0)); return drive(mix((servo(.42, 420 * v, 980 * v), .7), (iron(d, seg(d, (0, 150), (d, 330)), [900 * v, 1480 * v, 2300 * v, 3500 * v], [.010, .008, .006, .004], e), .35), (hiss(d, lambda t, f: bpg(lambda t: 1200 + 3600 * t / d, .8)(t, f)) * e, .5), (clack(.12, 1300 * v, 1, .1), .9, .40), (thump(.15, 160, 80, .012, .03, 2.4), .6, .40)), 1.6)
@sound(-13, 1, 48, over=3, bal=(16, 42, 28, 14))
def suitLock(k): d = .95; return drive(mix(*[(clack(.07, 1500 + 90 * i, .9, .05), .42, .02 + .047 * i) for i in range(4)], (servo(.2, 520, 1200), .35), (clunk(.5, 255, 100, .35), 1, .235), (crack(.2, .002, 900, 14000), .7, .235), (metal(.6, 330, 20, 'plate', .5, 2.2, 3200), .5, .235), (steam(.5, 8200, 3400, .11, .006, .9, .15), .5, .30)), 1.8)
@sound(-14, 1, 48, over=3, bal=(12, 42, 32, 14), floor=-40, fout=.16)
def suitVisor(k): d = 1.05; return drive(mix((servo(.24, 620, 1700), .45), (hiss(.3, lambda t, f: bpg(lambda t: 900 + 6000 * t, .9)(t, f)) * bump(.3, .17, .06), .5), (clunk(.35, 360, 130, .22), 1, .232), (crack(.2, .0018, 1000, 14000), .7, .232), (metal(.6, 700, 14, 'bell', .6, 3, 3600), .3, .232), (steam(.3, 7600, 4200, .05, .004, .9, .1), .3, .27), (glass(d - .33, 587.3, 1, .03), .17, .33), (glass(d - .33, 880, 1, .05), .15, .37), (glass(d - .33, 1174.7, .9, .07), .11, .41)), 1.6)
@sound(-11.5, 1, 32, over=3, bal=(22, 42, 25, 11), floor=-40, fout=.16)
def suitPower(k):
    d = 2.4; e = seg(d, (0, .0), (.1, .35), (1.15, 1), (1.5, .8), (d, 0)); f = [73.4, 110, 146.8, 220, 293.7, 370]; up = sum(lp(saw(segx(d, (0, q * .5), (1.1, q), (d, q)) * (1 + .003 * slow(d, 6)), n=int(min(40, 9000 / q)), tilt=.85), 4200) * a for q, a in zip(f, (1, .8, .7, .55, .45, .3)))
    return drive(mix((up * e, .9), (clunk(.6, 175, 80, .45), .7), (osc(segx(d, (0, 210), (1.2, 2350), (d, 2600)), h=((1, 1), (1.5, .4), (2, .4))) * seg(d, (0, 0), (.6, .5), (1.2, 1), (d, 0)), .14), (hiss(d, lambda t, f: bpg(lambda t: 260 * 16 ** np.minimum(1, t / 1.15), .8)(t, f)) * e, .4), (thump(1.5, 125, 36, .05, .3, 3), 1.05, 1.13), (crack(.4, .004, 600, 14000), .7, 1.13), (glass(d - 1.13, 1174.7, 2, .01), .26, 1.13), (glass(d - 1.13, 1760, 1.8, .01), .16, 1.13), (sizzle(1.4, 70, .3), .3, 1.13)), 1.8)
@sound(-14, 1, 32, over=2, bal=(18, 44, 27, 11))
def suitGantry(k): d = 2.0; e = seg(d, (0, 0), (.12, 1), (1.45, .9), (1.6, 0), (d, 0)); return drive(mix((clunk(.5, 240, 105, .35), .8), (saw(segx(d, (0, 48), (.4, 96), (1.4, 92), (d, 60)), n=36, tilt=.85) * e, .6), (bp(saw(segx(d, (0, 330), (.4, 690), (1.4, 665), (d, 420)), n=12, tilt=1), 1500, .8) * e, .4), (rumble(d, 5, 60, 320, .1, 16) * e, .5), (links(d, 18, .1, 1.5, 980), .25), (clunk(.5, 215, 95, .4), 1, 1.55), (steam(.45, 6800, 3000, .1, .01), .35, 1.6)), 1.7)

# ---------------------------------------------------------------- out over the water, the shoal, the ferry, the storm
@sound(-13.5, 1, 48, over=2, bal=(10, 40, 34, 16), floor=-40, fout=.16)
def gatePass(k): d = 1.35; return drive(mix((swish(d, 2600, 1500, 380, .16, .12, .8), .8), (thump(.4, 140, 60, .03, .08, 2.4), .6, .04), (glass(d, 880, 1.2, .004), .55, .05), (bells(d, 880, 1.1, 10, 4), .3, .05), (glass(d - .12, 1318.5, 1.2, .004), .5, .12), (bells(d - .12, 1318.5, 1, 10, 4), .26, .12)), 1.5)
@sound(-11.5, 1, 40, over=2, bal=(14, 44, 31, 11), floor=-40, fout=.16)
def gateLast(k): d = 2.4; N = ((587.3, .04), (740, .13), (880, .22), (1174.7, .33)); return drive(mix((swish(d, 2800, 1700, 380, .1, .07, .8), .6), (thump(1, 125, 42, .05, .2, 3), .85, .33), (lp(stack(d - .3, ((146.8, 1), (220, .8), (293.7, .8), (370, .6), (440, .5)), 3, .8), 3600) * seg(d - .3, (0, 0), (.04, 1), (.6, .6), (d - .3, 0)), .55, .3), *[(glass(d - x, f, 1.8, .003), .4, x) for f, x in N], *[(bells(d - x, f, 1.5, 10, 4), .24, x) for f, x in N]), 1.6)
@sound(-24, 1, 56, bal=(0, 8, 60, 32))
def paintTick(k): d = .08; return mix((tones(d, [1760, 2640, 3520, 5290], [1, .4, .6, .3], [.013, .010, .009, .006], .0008), 1), (crack(d, .0006, 3000, 14000), .4))
@sound(-11, 1, 40, over=4, bal=(16, 34, 32, 18))
def shoalOut(k):
    d = 1.55; P = []
    for i in range(9): v = r.uniform(.85, 1.2); x = .012 + .052 * i + r.uniform(-.008, .008); P += [(crack(.2, .002, 800, 14000), .55, x), (thump(.25, 185 * v, 68, .016, .045, 2.5), .55, x), (osc(segx(.8, (0, 2400 * v), (.8, 700 * v)) * (1 + .02 * slow(.8, 40)), h=((1, 1), (2, .3))) * dec(.8, .2, .03), .16, x)]
    return drive(mix(*P, (hiss(d, lambda t, f: lpg(lambda t: 800 + 8500 * np.exp(-np.maximum(0, t - .42) / .22), 1.3)(t, f) * band(f, 160, 14500)) * seg(d, (0, 0), (.06, .7), (.45, 1), (.8, .45), (d, 0)) * (1 + .4 * slow(d, 34)), .85), (body(d, 60, 260, .4, -2, .05), .5), d=d), 1.8)
@sound(-16, 1, 24, 2.048, bal=(26, 46, 20, 8))
def mastHum(n): u = np.arange(n) / n; th = .6 + .4 * np.sin(2 * np.pi * 3 * u); return cosc(n, hz(n, 50), [(k, 1 / k ** .65) for k in range(1, 70)], .1 * cslow(n, 3, 10)) * .24 * th + cosc(n, hz(n, 50.65), [(k, 1 / k) for k in range(1, 20)]) * .10 + cgr(n, 110, lambda: noise(.005, 1500, 13000) * np.exp(-T(.005) / .0008)) * .28 * (.5 + .5 * th) + chiss(n, lambda u, f: band(f, 1800, 10000)) * .035 * th
@sound(-8, 1, 32, over=7, bal=(28, 40, 23, 9))
def mastBreak(k): d = 3.0; return drive(mix((crack(d, .005, 400, 15000), 1), (thump(d, 128, 30, .05, .28, 3.2), 1.1), (blast(d, .22, 10000, 220, .06), .85), (sizzle(d, 130, .4), .45), (buzz(d, 50, .3, 600, 7000), .5), (sum(saw(segx(d, (0, f), (.9, f * .2), (d, f * .15)), n=36, tilt=.75) for f in (150, 201)) * dec(d, .4, .003), .5), (twang(1, 110, .8), .35, .18), (iron(1.3, segx(1.3, (0, 40), (1.3, 95)), [118, 190, 305, 498, 820], [.06, .045, .034, .024, .015], seg(1.3, (0, .2), (1, 1), (1.3, 0))), .5, .4), (thump(1.1, 98, 30, .05, .2, 3.1), .85, 1.62), (metal(1.3, 97, 30, 'bar', 1.2, 2, 2000), .7, 1.62), (body(.8, 80, 900, .08), .6, 1.62), (chips(1.2, 50, .02, .25, 600, 5000), .25, 1.62), (rumble(d, .8), .45), d=d), 2.1)
@sound(-13, 1, 24, over=2, bal=(20, 52, 22, 6))
def ferryGroan(k): v = 1; d = 2.2; e = seg(d, (0, 0), (.35, 1), (d * .6, .8), (d, 0)) * (1 + .25 * slow(d, 5)); return drive(mix((iron(d, segx(d, (0, 20), (d * .4, 44), (d * .7, 30), (d, 13)) * v, np.array([97, 155, 246, 394, 640, 1050]) * v, [.09, .07, .055, .04, .026, .017], e, .5), 1), (saw(segx(d, (0, 74), (d * .4, 104), (d, 62)) * v * (1 + .015 * slow(d, 8)), n=30, tilt=1) * e, .4), (pour(d, .1, d * .7, 200, 3000), .22), (thump(1, 82, 34, .06, .2, 2.8), .4, d * .5)), 1.6)
@sound(-11, 1, 24, over=3, bal=(12, 58, 24, 6))
def ferryHorn(k): return tail(drive(horn(2.1, [146.8, 185, 293.7], .1, .5, 1900, .04, [1, .8, .35], .03, .1), 1.6), 1.6, .3, 90, 3500, .09, .8)
@sound(-14, 1, 40, over=2, bal=(10, 40, 34, 16), floor=-40, fout=.16)
def shutterOpen(k): d = 1.15; return drive(mix(*[(mix((clack(.1, 980 + 120 * i, 1, .09), 1), (thump(.1, 190, 95, .01, .022, 2.2), .6)), .5 + .06 * i, .03 + .062 * i) for i in range(6)], (servo(.42, 480, 1250), .4), (glass(d - .38, 1174.7, 1.3, .02), .32, .38), (glass(d - .38, 587.3, 1.3, .02), .3, .38), (hiss(d, lambda t, f: bpg(lambda t: 700 + 5000 * np.minimum(1, t / .4), 1)(t, f)) * bump(d, .36, .1), .3)), 1.5)
@sound(-15, 1, 32, over=1, bal=(4, 46, 40, 10), floor=-40, fout=.16)
def lensRing(k): d = 3.0; w = 1 + .16 * np.sin(2 * np.pi * 4.6 * T(d)); return mix((glass(d, 587.3, 3.4, .05) * w, 1), (glass(d, 880, 3, .09), .6), (glass(d, 1174.7, 2.8, .12) * w, .45), (glass(d, 293.7, 2.6, .04), .35), (crack(.1, .001, 2500, 13000), .12), (hiss(d, lambda t, f: bpg(lambda t: 2400, 3)(t, f)) * dec(d, .7, .1), .05))
@sound(-14, 1, 32, over=2, bal=(20, 46, 25, 9))
def pressDown(k): d = 1.35; e = seg(d, (0, 0), (.1, 1), (.72, 1), (.8, 0), (d, 0)); return drive(mix((saw(segx(d, (0, 58), (.75, 38), (d, 38)), n=36, tilt=.8) * e, .7), (bp(saw(segx(d, (0, 520), (.75, 300), (d, 300)), n=10, tilt=1), 900, .8) * e, .4), (hiss(d, lambda t, f: band(f, 900, 9000)) * e * (1 + .3 * slow(d, 30)), .3), (thump(.6, 112, 42, .035, .12, 3), 1, .76), (metal(.6, 140, 26, 'tank', .5, 2.6, 1500), .6, .76), (body(.4, 100, 900, .05), .6, .76), (steam(.5, 6000, 2600, .11, .01), .4, .82)), 1.7)
@sound(-14, 1, 40, over=2, bal=(14, 38, 32, 16))
def spool(k): d = 1.3; f = segx(d, (0, 260), (d * .8, 2450), (d, 2600)); e = seg(d, (0, .1), (d * .75, 1), (d, 0)); return drive(mix((osc(f * (1 + .004 * slow(d, 14)), h=((1, 1), (1.503, .5), (2, .5), (3.01, .3))) * e, .6), (saw(f * .125, n=30, tilt=.8) * e, .55), (hiss(d, lambda t, f: lpg(lambda t: 400 * 18 ** (t / d), 1.2)(t, f) * band(f, 80, 14000)) * e, .8), (clunk(.3, 320, 130, .2), .5), (sizzle(d, 24, .3), .2)), 1.6)
@sound(-12, 1, 32, over=3, bal=(26, 44, 22, 8))
def doorsOpen(k): d = 3.05; e = seg(d, (0, 0), (.35, 0), (.55, 1), (2.5, .8), (2.7, 0), (d, 0)); return drive(mix((clunk(.8, 150, 78, .55), 1), (clunk(.4, 230, 105, .3), .5, .2), (rumble(d, 9, 34, 230, .1, 11) * e, .9), (saw(segx(d, (0, 30), (.7, 52), (2.5, 50), (d, 30)), n=40, tilt=.8) * e, .5), (iron(d, segx(d, (0, 14), (1, 30), (2, 24), (d, 14)), [112, 180, 288, 468, 780, 1290], [.07, .055, .04, .028, .018, .012], e, .45), .6), (links(d, 30, .4, 2.6, 860), .25), (hiss(d, lambda t, f: lpg(lambda t: 300 + 1900 * np.clip((t - .5) / 1.8, 0, 1), 1)(t, f) * band(f, 80, 8000)) * seg(d, (0, 0), (.5, 0), (2, 1), (d, 0)), .4), (thump(1, 104, 34, .05, .2, 3), 1.05, 2.62), (metal(.75, 98, 28, 'tank', .7, 2.5, 1300), .7, 2.62), (body(.6, 80, 800, .07), .6, 2.62)), 1.9)
@sound(-13, 1, 24, 4.096, bal=(30, 46, 18, 6))
def stormWall(n):
    q = np.arange(512) / 512; a = [cslow(512, 1, 4) for _ in range(3)]; I = lambda u, k: np.interp(u, q, a[k], period=1); o = cnoise(n, 26, 140, -2) * .10 * (1 + .3 * cslow(n, 2, 9)) + chiss(n, lambda u, f: band(f, 50, 9000) * (np.maximum(f, 50) / 300) ** -.7 * (1 + .25 * I(u, 0))) * .5 * (1 + .14 * cslow(n, 8, 40))
    for k, f0 in ((1, 210), (2, 385)): o += chiss(n, lambda u, f: bpg(lambda u: f0 * 2 ** (.3 * I(u, k)), 9)(u, f) * np.clip(.6 + .4 * I(u, k), .1, 2)) * [0, .9, .6][k]
    return o
@sound(-20, 1, 24, 6.144, bal=(24, 50, 20, 6))
def eyeCalm(n):
    o = chiss(n, lambda u, f: bpg(lambda u: 420 * 2 ** (.35 * np.sin(2 * np.pi * u)), .9)(u, f) * band(f, 60, 5000)) * .5 * (1 + .25 * cslow(n, 1, 4)) + cnoise(n, 26, 110, -3) * .07 * (1 + .4 * cslow(n, 1, 6)) + cbub(n, 160, 260, 1500, .02) * .10 + chiss(n, lambda u, f: band(f, 2500, 9000)) * .03
    for f, a in ((293.7, .5), (440, .35), (587.3, .22)): o += irfft(rfft(cnoise(n, f * .7, f * 1.4)) / np.sqrt(1 + (60 * (rfftfreq(n, 1 / SR) / f - f / np.maximum(rfftfreq(n, 1 / SR), 1))) ** 2), n) * a * .22 * (1 + .5 * cslow(n, 1, 3))
    return o
@sound(-15, 1, 32, 2.048, bal=(24, 46, 21, 9))
def vaneLaunch(n):
    o = chiss(n, lambda u, f: band(f, 90, 9000) * (np.maximum(f, 90) / 600) ** -.6) * .16 * (1 + .2 * cslow(n, 4, 20)) + cosc(n, hz(n, 46.9), [(k, 1 / k ** .9) for k in range(1, 30)], .2 * cslow(n, 3, 10)) * .10
    for i in range(12): a = 1 if i % 4 == 0 else .72; j = int(i / 12 * n); put(o, mix((blast(.17, .045, 3800, 300, .03), 1), (thump(.17, 120, 58, .02, .04, 2.6), .8), (clack(.1, 900, .8, .05), .12, .07)) * .5 * a, j)
    return o
@sound(-8.5, 1, 32, over=6, bal=(30, 38, 22, 10))
def emp(k):
    d = 2.2; suck = hiss(.3, lambda t, f: bpg(lambda t: 300 + 5200 * (t / .3) ** 2, .9)(t, f)) * np.linspace(0, 1, int(round(.3 * SR))) ** 2; g = seg(d, (0, 0), (.3, 1), (1.6, .3), (1.9, 0), (d, 0)) * np.where(np.sin(2 * np.pi * np.cumsum(segx(d, (0, 30), (d, 5))) / SR) > -.35, 1, .12); g = sg.fftconvolve(g, np.hanning(401) / 200, 'same')
    return drive(mix((suck, .8), (crack(d - .3, .006, 300, 13000), .9, .3), (thump(d - .3, 105, 27, .07, .36, 3.3), 1.2, .3), (blast(d - .3, .3, 5000, 160, .1), .8, .3), (sum(saw(segx(d, (0, f), (.3, f), (1.8, f * .16), (d, f * .14)), n=40, tilt=.7) for f in (196, 277, 392)) * g, .6), (sizzle(d - .3, 120, .45), .45, .3), (buzz(d - .3, 55, .3, 600, 7000), .4, .3), (rumble(d, .9), .4, .3), d=d), 2)
@sound(-10, 1, 40, over=4, bal=(20, 40, 27, 13))
def stormCatch(k):
    d = 3.0; n = int(round(d * SR)); e = seg(d, (0, .85), (.1, .5), (2.74, 1), (2.84, .4), (d, 0)); live = np.clip(.8 + .5 * slow(d, 8) + .4 * slow(d, 42), .1, 1.7); chord = sum(osc(segx(d, (0, f * .5), (2.8, f), (d, f)) * (1 + .003 * slow(d, 9)), h=((1, 1), (2, .5), (3, .35), (4, .2), (6, .1))) * a for f, a in ((293.7, 1), (440, .8), (587.3, .6), (880, .4)))
    arc = bp(np.clip(saw(np.full(n, 100.) * (1 + .02 * slow(d, 30)), n=70, tilt=.35), -1.5, 3) * (.5 + .5 * np.abs(noise(d, 300, 8000))), 1900, .7); x = mix((arc * e * live, 1.1), (hiss(d, lambda t, f: bpg(lambda t: 800 * 4 ** (t / 2.8), .8)(t, f) * band(f, 200, 14000)) * e * live, .6), (chord * e ** 1.5, .42), (saw(segx(d, (0, 49), (2.8, 98), (d, 98)), n=40, tilt=.8) * e, .5), (sizzle(d, 260, 1.4) , .4), (rumble(d, 4, 26, 130, .05), .5), (crack(d, .004, 400, 15000), 1.1), (thump(d, 130, 36, .045, .2, 3), 1), d=d)
    for q in (.31, .58, 1.02, 1.21, 1.66, 2.03, 2.3, 2.52, 2.66): x = mix((x, 1), (crack(.2, .003, 600, 14000), .3 + .22 * q / 2.7, q), (thump(.3, 150, 60, .02, .05, 3), .35, q), d=d)
    return drive(x, 1.9)

# ---------------------------------------------------------------- making them
def turn(db): return min(1.8, 10 ** (db / 20))                                                                # the game plays them louder than full scale and holds them with a compressor: up to a point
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
