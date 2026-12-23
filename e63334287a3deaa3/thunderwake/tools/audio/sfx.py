"""Makes every sound effect in Thunderwake out of numbers: python sfx.py <cache folder> [names...]     (needs numpy, scipy, ffmpeg)
   With names, only those are worked out, into <cache folder>/sfx.npy to be looked at, and nothing is packed; with none, all of them go
   into assets/audio/sfx.bin.

   The kit began in Stormrig. There it was steam and rivets; here it is wood, wool, water, ice, stone, one hammer and the weather.
   How a hit is built: a low thump whose pitch falls (bent, so small speakers still show it), a body of filtered noise, a crack a few
   thousandths long, whatever rings, then what falls off. The hammer in flight is a bull-roarer: a slat on a cord, a low rough tone that
   comes and goes as the slat spins, and swings up and down as it goes round. Thunder is a crooked line in the sky, every metre of it
   cracking at once, heard bit by bit. Ice sings downward, because high notes cross it faster than low ones. Beasts, giants and crowds are
   a rough saw through a mouth that moves; nobody was recorded. Loops are made on a circle, so there is no seam to hide.
   Sounds are worked out at 64 kHz and kept at 32; the ones with nothing much on top are packed at 24 or 16 to keep the download small."""
import sys, os, zlib, numpy as np
from scipy import signal as sg
from scipy.fft import rfft, irfft, rfftfreq, next_fast_len
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pack
SR, OUT = 64000, 32000
r = np.random.default_rng(1)

def T(d): return np.arange(int(round(d * SR))) / SR
def dec(d, tau, a=.0004): t = T(d); return np.exp(-t / tau) * (1 - np.exp(-t / a))                    # up in a, away in tau
def bump(d, at, w): t = T(d); return np.exp(-.5 * ((t - at) / w) ** 2)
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
    n = int(round(d * SR)) if d else 0
    for p in parts: n = max(n, (int(p[2] * SR) if len(p) > 2 else 0) + len(p[0])) if not d else n
    o = np.zeros(n)
    for p in parts:
        i = int(p[2] * SR) if len(p) > 2 else 0; x = one(p[0]) * p[1]; m = min(len(x), n - i); k = min(len(x) // 5, 960); x[len(x) - k:] *= np.linspace(1, 0, k)                    # no part ends with a tick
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
    o = np.zeros(int(round(d * SR))); pool = []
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
    o = np.zeros(int(round(d * SR))); u = np.sort(r.random(n)); dmax = np.max(dens); c = np.cumsum(dens) / np.sum(dens); at = np.searchsorted(c, u); D = q * 6; t = T(D)
    for i in at: f = np.exp(r.uniform(np.log(lo), np.log(hi))); z = q * r.uniform(.4, 1.6) * (900 / f) ** .35; put(o, r.exponential(.5) * (700 / f) ** .4 * np.exp(-t / z) * (1 - np.exp(-t / .0006)) * np.sin(2 * np.pi * (f * t + f * r.uniform(.4, 2.4) * t * t) + r.random() * 6) * (.25 + dens[min(i, len(dens) - 1)] / dmax), i)
    return o
def sky(dist, d, top=2600, step=2.2, wide=.62, nw=.0032, br=3, seed=None):
    """Lightning: a crooked channel from the ground to the cloud, every bit of it cracking at once and heard when it gets here."""
    q = np.random.default_rng(seed) if seed is not None else r; parts = []; starts = [(np.array([dist, 0., 0.]), np.array([0, 0, 1.]), top, 1.)]; main = None
    for b in range(br + 1):
        p0, d0, L, k = starts[b] if b == 0 else (main[q.integers(len(main) // 8, len(main) // 2)], np.r_[q.normal(0, 1, 2), q.uniform(-.2, .5)], top * q.uniform(.2, .5), q.uniform(.3, .7)); d0 = d0 / np.linalg.norm(d0); n = int(L / step); v = q.normal(0, 1, (n, 3)); u = np.zeros((n, 3)); c = d0.copy()
        for i in range(n): c = c * .86 + v[i] * wide * .42 + d0 * .14; u[i] = c / np.linalg.norm(c)
        P = p0 + np.cumsum(u * step * q.uniform(.25, 1.75, (n, 1)), 0); R = np.linalg.norm(P, axis=1); s = np.abs(np.sum(P / R[:, None] * u, 1)); parts.append((R, (1 - s * .75) * k))
        if b == 0: main = P
    R = np.concatenate([p[0] for p in parts]); A = np.concatenate([p[1] for p in parts]) / R ** 1.0 * dist; tm = (R - R.min()) / 340; o = np.zeros(int(round(d * SR))); ed = np.quantile(R, np.linspace(0, 1, 11)); ed[-1] += 1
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
    o = np.zeros(int(round(d * SR))); pool = [noise(.004, r.uniform(lo, hi * .6), hi, 0) * np.exp(-T(.004) / r.uniform(.0002, .0009)) for _ in range(12)]; t = r.exponential(tau, n)
    for x in t:
        if x < d - .01: put(o, pool[r.integers(12)] * r.exponential(.5) * np.exp(-x / tau * .3), int(x * SR))
    return o
def buzz(d, f, tau, lo=700, hi=6000, a=.001): e = np.clip(saw(np.full(int(round(d * SR)), float(f)) * (1 + .03 * slow(d, 40)), n=60, tilt=.35), -2, 4); return bp(e * (.6 + .4 * noise(d, 400, 9000)), np.sqrt(lo * hi), .8) * dec(d, tau, a)
def zap(d, f0, f1, tp, tau, beta=2.4, ratio=1.41):
    """An electric shot: a tone that falls down a well, roughened by another."""
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t / tp); p = 2 * np.pi * np.cumsum(f) / SR; return np.sin(p + beta * np.exp(-t / (tau * .8)) * np.sin(p * ratio)) * dec(d, tau, .0003)
def swish(d, f0, f1, f2, at=.45, w=.2, q=1.1):
    """Something going past quickly."""
    return hiss(d, lambda t, f: bpg(lambda t: np.interp(t, [0, d * at, d], [f0, f1, f2]), q)(t, f) * band(f, 80, 13000)) * bump(d, d * at, d * w)
def glass(d, f, t60=1.6, a=.02): q = np.array([1, 2.32, 4.25, 6.63, 9.38]); m = np.array([1, .5, .3, .16, .08]); return tones(d, np.r_[f * q, f * q * 1.0031], np.r_[m, m * .8], np.r_[t60 / 6.9 / q ** .5, t60 / 7.5 / q ** .5], a)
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


# ---------------------------------------------------------------- what this world is made of
def wood(d, f, t=.05, k=6, sp=.05): q = np.array([1, 1.62, 2.48, 3.75, 5.6, 8.3, 11.9])[:k]; return tones(d, f * q * r.uniform(1 - sp, 1 + sp, k), np.array([1, .95, .8, .55, .36, .22, .13])[:k], t / q ** .6, .0006)      # a beam or a board, struck: it knocks and is gone
def rock(d, f, t=.014, a=.8): return mix((tones(d, f * np.array([1, 1.57, 2.31, 3.4, 4.9]) * r.uniform(.95, 1.05, 5), [1, .8, .6, .4, .25], t / np.array([1, 1.2, 1.5, 2, 2.6]), .0003), 1), (crack(d, .002, 700, 9000, -3), a), (thump(d, f * .55, f * .26, .012, .03, 2.4), .8), d=d)
def rocks(d, n, t0, sp, f0=260, f1=900, big=.03):
    """Stones coming down on stones: big ones first."""
    o = np.zeros(int(round(d * SR))); pool = [rock(.16, np.exp(r.uniform(np.log(f0), np.log(f1))), r.uniform(.006, .016)) for _ in range(12)]
    for t in t0 + r.exponential(sp, n): put(o, pool[r.integers(12)] * r.uniform(.25, 1) * np.exp(-(t - t0) / (sp * 2.5)), int(t * SR)) if t < d - .05 else None
    return o
def leather(d, k=1.): return mix((noise(d, 350 * k, 3200 * k, -3) * dec(d, .009, .0006), 1), (body(d, 160 * k, 900 * k, .016), .8), (crack(d, .0016, 1200, 8000, -3), .5), d=d)
def wool(d, at=.1, w=.06): return noise(d, 500, 5200, -4) * bump(d, at, w) * (1 + .5 * slow(d, 45))
def chirp(d, f0=5200, f1=240, tp=.035, tau=.12, k=2.2):
    """A crack running through lake ice, heard from along the sheet: the high notes get here first."""
    t = T(d); f = f1 + (f0 - f1) / (1 + t / tp) ** k; return np.sin(2 * np.pi * np.cumsum(f) / SR) * dec(d, tau, .0006) + .35 * np.sin(2 * np.pi * np.cumsum(f * 1.51) / SR + 1) * dec(d, tau * .6, .0006)
def shards(d, n, t0=.0, sp=.12, lo=1700, hi=7000):
    o = np.zeros(int(round(d * SR))); pool = [glass(.22, np.exp(r.uniform(np.log(lo), np.log(hi))), r.uniform(.05, .2), .0004) + .3 * crack(.22, .0008, 3000, 14000) for _ in range(12)]
    for t in t0 + r.exponential(sp, n): put(o, pool[r.integers(12)] * r.exponential(.45) * np.exp(-(t - t0) / (sp * 3)), int(t * SR)) if t < d - .05 else None
    return o
def ironring(d, f, t60=.6): return tones(d, f * np.r_[1, 1.004, 2.41, 2.43, 4.02, 5.76, 7.3], [1, .7, .55, .4, .3, .2, .1], t60 / 6.9 / np.array([1, 1.1, 1.5, 1.6, 2.4, 3.5, 5]), .0005)
def stick(d, r0, r1, f, e, t=.02, jit=.35): f = np.array(f, float); return creak(d, segx(d, (0, r0), (d, r1)) * (1 + .15 * slow(d, 9)), f, t * (f[0] / f) ** .55, e, jit, .0003, np.linspace(1, .4, len(f)))      # wood, rope or leather under load
def rope_(d, r0, r1, e, k=1.): return mix((stick(d, r0, r1, np.array([410, 690, 1130, 1880, 3000]) * k, e, .009, .5), 1), (noise(d, 700, 7000, -3) * e * (1 + .6 * slow(d, 40)), .4), d=d)
def roar_(d, f, slat, orbit, e, wide=.13, air=.55, n=26):
    """The bull-roarer. f: its note (a line). slat: how many times a second it spins; orbit: times a second it goes round."""
    t = T(d); o = 2 * np.pi * np.cumsum(np.broadcast_to(orbit, t.shape)) / SR; s = 2 * np.pi * np.cumsum(np.broadcast_to(slat, t.shape) * (1 + .1 * slow(d, 5))) / SR; g = f * (1 + wide * .5 * np.sin(o)) * (1 + .02 * np.sin(s * 2) + .006 * slow(d, 60)); am = (.55 + .45 * np.sin(s)) * (.7 + .3 * np.sin(o + .8))
    x = saw(g, n=n, tilt=.75) + .5 * saw(g * 1.503, n=n // 2, tilt=.9); x = np.tanh(x * 1.3); w = hiss(d, lambda u, q: bpg(lambda u: np.interp(u, t, g) * 5.5, .8)(u, q) * band(q, 90, 9000)); return (x / np.std(x) * am + w / np.std(w) * air * (.35 + .65 * am)) * e
VOW = dict(a=(720, 1180, 2600), e=(560, 1750, 2500), o=(460, 820, 2450), u=(330, 720, 2300), i=(300, 2150, 2900), m=(260, 1000, 2200), n=(430, 1500, 2700))
def mouth(d, *pts, k=1., q=(4, 6, 7), l=(1, .7, .4)): return [(segx(d, *[(t, VOW[v][i] * k) for t, v in pts]), q[i], l[i]) for i in range(3)]       # a mouth moving through vowels; k smaller, head bigger
def pip(d, a, z, up=.03, dn=.06): t = T(d); return np.clip((t - a) / up, 0, 1) ** .7 * np.clip((z - t) / dn, 0, 1)
def folk(d, n, line, *pts, spread=.12, f=(105, 235), late=.12, rough=.12, k=(.95, 1.18)):
    """A few people at once: line(voice number) gives (pitch line as ratios, loudness line)."""
    o = np.zeros(int(round(d * SR)))
    for i in range(n): f0 = np.exp(r.uniform(np.log(f[0]), np.log(f[1]))); p, e = line(i); x = growl(d, f0 * p, mouth(d, *pts, k=r.uniform(*k)), e, rough); put(o, one(x) * r.uniform(.4, 1), int(r.uniform(0, late) * SR))
    return o

# ---------------------------------------------------------------- the hammer, and the arm behind it
@sound(-12.5, 2, 40, over=4, bal=(16, 44, 29, 11))
def throw(k):
    v = [1, .93][k]; d = .72; return drive(mix((wool(d, .035, .025), .4), (leather(.1), .55), (thump(.4, 150 * v, 44, .03, .085, 2.9), .95, .028), (swish(d, 240, 1500 * v, 260, .17, .13, .9), 1), (swish(d, 80, 420 * v, 70, .2, .16, .8), .9), (roar_(d, segx(d, (0, 88), (.14, 150 * v), (d, 96)), 15, 3.2, seg(d, (0, 0), (.05, .15), (.16, 1), (.4, .4), (d, 0)), air=.4), .6), (crack(.1, .0018, 1500, 10000, -2), .4, .1), d=d), 1.8)
@sound(-12.5, 1, 40, over=4, bal=(13, 54, 26, 7), fin=.0002)
def call(k):
    d = 1.0; f = segx(d, (0, 62), (.12, 74), (.6, 128), (d, 150)); e = seg(d, (0, .75), (.02, 1), (.2, .72), (.62, 1), (d, 0)); s = seg(d, (0, 9), (.7, 21), (d, 24))
    return drive(mix((roar_(d, f, s, seg(d, (0, 2.2), (d, 4.5)), e, .18, .5, 30), 1), (leather(.12, 1.1), .55), (thump(.35, 135, 48, .02, .07, 2.8), .8), (rumble(d, .5, 40, 170, .01), .35)), 1.8)
@sound(-15.5, 1, 32, 2.048, over=4, bal=(12, 52, 28, 8))
def hum(n):
    u = np.arange(n) / n; o = 2 * np.pi * 7 * u; s = 2 * np.pi * 33 * u + .35 * cslow(n, 1, 6); am = (.52 + .48 * np.sin(s)) * (.74 + .26 * np.sin(o + .8)); wob = -np.cos(o) * .13 * .5 * 98 / 3.42 + .05 * np.sin(s * 2); x = cosc(n, hz(n, 98), [(k, 1 / k ** .75) for k in range(1, 28)], 0)
    p = 2 * np.pi * round(hz(n, 98)) * u + wob; x = sum(np.sin(p * k + k * k * .7) / k ** .75 for k in range(1, 28)); p5 = 2 * np.pi * round(hz(n, 147.4)) * u + wob * 1.5; x = x + .5 * sum(np.sin(p5 * k + k) / k ** .9 for k in range(1, 14)); x = np.tanh(x * 1.1)
    w = chiss(n, lambda q, f: bpg(lambda q: 560 * (1 + .16 * np.sin(2 * np.pi * 7 * q)), .8)(q, f) * band(f, 90, 10000)); return x / np.std(x) * am + w / np.std(w) * .5 * (.35 + .65 * am)
@sound(-10.5, 3, 48, over=4, bal=(26, 42, 25, 7), fin=.0001)
def catch(k):
    v = [1, .95, 1.05][k]; d = .62; return drive(mix((leather(.12, v), 1), (crack(.05, .0012, 900, 9000, -2), .7), (tones(.1, np.array([880, 1460, 2310, 3500]) * v, [1, .8, .5, .3], [.007, .006, .004, .003], .0002), .75, .0165), (body(.1, 300, 1800, .008), .5, .0165), (thump(.5, 135 * v, 42, .026, .10, 3.1), 1.15, .033), (body(.3, 80, 520, .045), .7, .033), (ironring(d - .035, 1170 * v, .5), .13, .035), (wool(.3, .1, .05), .16, .05), (rumble(.4, .1, 40, 150, .01), .3, .035)), 1.9)
@sound(-8.5, 2, 40, over=6, bal=(32, 41, 21, 6), fin=.0001)
def heavyCatch(k):
    v = [1, .94][k]; d = 1.15; return drive(mix((leather(.14, .9 * v), 1), (crack(.05, .0018, 700, 11000, -2), .9), (tones(.1, np.array([760, 1280, 2050, 3200]) * v, [1, .8, .5, .3], [.009, .007, .005, .003], .0002), .7, .0165), (thump(1, 128 * v, 34, .036, .19, 3.3), 1.25, .033), (body(.5, 70, 700, .07), .9, .033), (ironring(1, 1040 * v, .9), .17, .035), (chips(.9, 34, .02, .14, 700, 4500, .005), .24, .06), (wool(.4, .1, .06), .2, .05), (rumble(1, .3, 28, 150, .01), .45, .035)), 2.1)
@sound(-11.5, 4, 40, over=5, bal=(28, 47, 20, 5), fin=.0001)
def hamHit(k):
    v = [1, .92, 1.07, .97][k]; d = .6; return drive(mix((thump(d, 158 * v, 45, .022, .085, 3.2), 1.15), (body(d, 90, 620, .05), 1), (leather(.12, .8 * v), .7), (crack(d, .003, 500, 6000, -3), .75), (tones(.1, np.array([410, 690, 1120]) * v, [1, .7, .4], [.014, .010, .007], .0004), .45, .002), (wool(.35, .06, .035), .22, .01), (thump(.3, 88 * v, 40, .02, .06, 2.4), .5, .055 + .008 * k), (ironring(.3, 1230 * v, .16), .05)), 2.1)
@sound(-11.5, 3, 40, over=5, bal=(24, 40, 27, 9), fin=.0001)
def hamStone(k):
    v = [1, .92, 1.08][k]; d = .85; return drive(mix((crack(d, .0028, 700, 13000, -1.5), 1), (rock(.3, 420 * v, .02), .95), (rock(.3, 265 * v, .024), .7, .003), (thump(d, 150 * v, 42, .025, .09, 3), 1.05), (body(d, 110, 1000, .04), .7), (chips(d, 64, .012, .13, 800, 6500, .005), .5), (rocks(d, 7, .1, .13, 500, 1300), .28), (ironring(.5, 1190 * v, .35), .11)), 2)
@sound(-11.5, 3, 40, over=5, bal=(22, 48, 23, 7), fin=.0001)
def hamWood(k):
    v = [1, .91, 1.1][k]; d = .7; return drive(mix((thump(d, 145 * v, 50, .022, .075, 2.9), 1), (wood(d, 148 * v, .06), 1), (wood(d, 231 * v, .035), .6, .004), (crack(d, .0028, 700, 9000, -2), .85), (noise(d, 700, 7000, -2) * dec(d, .03, .001) * (1 + .7 * slow(d, 110)), .35), (chips(d, 26, .015, .09, 600, 4200, .006), .4), (stick(.3, 90, 30, [310, 520, 880, 1500], dec(.3, .09, .01), .016), .22, .05)), 1.9)
@sound(-11.5, 3, 40, over=4, bal=(16, 38, 34, 12), fin=.0001, floor=-40, fout=.12)
def hamIron(k):
    v = [1, .93, 1.07][k]; d = 1.25; return drive(mix((crack(d, .002, 900, 13000), .95), (thump(d, 165 * v, 52, .02, .075, 2.9), 1), (ironring(d, 512 * v, 1.2), .8), (metal(d, 236 * v, 20, 'bar', .8, 2.4, 2600), .6), (body(d, 180, 1500, .02), .6), (sizzle(d, 22, .07, 2500, 9000), .18), (thump(.4, 80, 40, .03, .09, 2.4), .4, .03)), 1.9)
@sound(-10.5, 2, 40, over=5, bal=(24, 45, 24, 7), fin=.0001)
def pin(k):
    v = [1, .93][k]; d = 1.05; t = T(d); q = 1 + .8 * np.sin(2 * np.pi * np.cumsum(segx(d, (0, 21), (d, 27))) / SR); return drive(mix((thump(d, 150 * v, 42, .024, .10, 3.1), 1.1), (crack(d, .003, 600, 11000, -2), .9), (wood(d, 170 * v, .05), .8), (rock(.3, 330 * v, .02), .6), (chips(d, 34, .012, .11, 700, 5000, .005), .35), (tones(d, np.array([98, 197, 301, 512]) * v, [1, .8, .5, .3], [.2, .17, .13, .08], .002) * q, .55, .01)), 2)
@sound(-14.5, 2, 40, over=3, bal=(14, 46, 31, 9))
def pull(k):
    v = [1, .92][k]; d = .5; return drive(mix((stick(.16, 60, 210, [330 * v, 560 * v, 930 * v, 1600 * v], seg(.16, (0, .4), (.1, 1), (.16, 0)), .014), .7), (crack(.2, .003, 500, 7000, -3), .8, .1), (thump(.35, 170 * v, 60, .02, .06, 2.7), 1, .1), (wood(.3, 190 * v, .03), .6, .1), (chips(.38, 26, .01, .08, 700, 5000, .005), .5, .1), (swish(.35, 200, 900, 300, .4, .2), .35, .13), d=d), 1.7)
@sound(-17.5, 1, 40, over=2, bal=(14, 46, 31, 9))
def drawn(k): d = .42; return drive(mix((rope_(.2, 90, 240, seg(.2, (0, .3), (.16, 1), (.2, 0)), .8), .7), (leather(.1, .9), .6, .17), (thump(.25, 118, 62, .016, .05, 2.4), 1, .175), (ironring(.24, 880, .22), .22, .175), (wood(.15, 260, .02), .4, .175), d=d), 1.5)
@sound(-13.5, 1, 32, 1.024, over=5, bal=(12, 48, 30, 10))
def whirl(n):
    u = np.arange(n) / n; o = 2 * np.pi * 5 * u; am = (.45 + .55 * (.5 + .5 * np.sin(o)) ** 1.6) * (.75 + .25 * np.sin(2 * np.pi * 25 * u)); p = 2 * np.pi * round(hz(n, 126)) * u - np.cos(o) * 1.9; x = np.tanh(sum(np.sin(p * k + k * k * .7) / k ** .8 for k in range(1, 26)) * 1.2); w = chiss(n, lambda q, f: bpg(lambda q: 760 * (1 + .55 * np.sin(2 * np.pi * 5 * q)), .8)(q, f) * band(f, 110, 11000))
    return x / np.std(x) * am * .8 + w / np.std(w) * am + cnoise(n, 40, 160, -2) * .16 * am
@sound(-18.5, 3, 32, bal=(8, 48, 34, 10))
def whoosh(k): d = [.42, .37, .47][k]; return swish(d, 220, [1150, 1350, 980][k], 260, .42, .17, 1.0) + .7 * swish(d, 110, 420, 120, .46, .2, 1.2) + .12 * wool(d, d * .3, .05)
@sound(-14.5, 2, 32, over=2, bal=(20, 50, 24, 6))
def whooshB(k): d = [.72, .64][k]; return drive(swish(d, 80, [470, 540][k], 90, .45, .19, .9) + .5 * swish(d, 200, 1250, 220, .47, .15, 1) + 1.2 * noise(d, 34, 130, -1) * bump(d, d * .46, d * .17) * .5, 1.5)
@sound(-14.5, 1, 32, over=2, bal=(20, 44, 27, 9))
def slamUp(k): d = .62; return drive(mix((leather(.12, .8), .5), (thump(.3, 120, 55, .02, .06, 2.6), .7), (chips(.3, 14, .01, .06, 900, 5000), .2), (swish(d, 120, 1300, 700, .55, .22, .9), 1), (roar_(d, segx(d, (0, 70), (d, 165)), 16, 3, seg(d, (0, .1), (.45, 1), (d, 0)), air=.3), .5), (rope_(.3, 60, 170, bump(.3, .15, .07)), .22, .05), d=d), 1.6)
@sound(-7, 2, 40, over=8, bal=(36, 38, 19, 7), fin=.0001)
def slam(k):
    v = [1, .93][k]; d = 1.95; return drive(mix((thump(d, 122 * v, 25, .07, .36, 3.4), 1.25), (crack(d, .006, 350, 13000, -1.5), 1), (body(d, 70, 850, .14), 1), (rock(.4, 240 * v, .03), .7), (rock(.4, 155 * v, .034), .6, .005), (blast(d, .24, 7000, 150, .07), .7), (rocks(d, 26, .16, .3, 240, 1000), .45), (chips(d, 150, .04, .36, 500, 5500, .008), .42), (ironring(d, 760 * v, 1.1), .10), (thump(1, 70, 27, .06, .25, 3), .5, .13), (rumble(d, .55, 25, 150), .6)), 2.3)
@sound(-9, 2, 32, over=6, bal=(35, 42, 18, 5), fin=.0001)
def slamG(k): v = [1, .9][k]; d = 1.5; return drive(mix((thump(d, 108 * v, 27, .06, .28, 3.3), 1.25), (crack(d, .006, 350, 8000, -3), .8), (body(d, 65, 700, .12), 1), (rock(.4, 200 * v, .03), .6), (shards(d, 22, .02, .16, 1800, 6000), .16), (rocks(d, 16, .1, .22, 260, 900), .42), (chips(d, 80, .03, .24, 500, 4500, .007), .35), (rumble(d, .45, 25, 140), .6)), 2.2)
@sound(-12.5, 1, 32, over=3, bal=(26, 42, 23, 9))
def raise_(k):
    d = 1.35; e = seg(d, (0, .1), (.75, .8), (1.1, 1), (d, 0)); return drive(mix((leather(.12), .4), (hiss(d, lambda t, f: bpg(lambda t: 220 * 4.5 ** (t / 1.1), 1.3)(t, f) * band(f, 60, 8000)) * e * (1 + .3 * slow(d, 9)), .9), (rumble(d, 3, 28, 150, .4) , .9), (one(sky(700, d, seed=9)) * seg(d, (0, .2), (d, 1)), .55), (sizzle(d, 60, .9, 3500) * np.linspace(.2, 1, int(round(d * SR))), .28), (ironring(d - .02, 640, 1.2) * seg(d - .02, (0, .3), (.8, 1), (d - .02, 0)), .16, .02), (roar_(d, segx(d, (0, 58), (d, 104)), 12, 2, e, air=.3), .4)), 1.7)
@sound(-7.5, 3, 40, over=9.5, bal=(28, 38, 24, 10), floor=-38, fin=.0001)
def bolt(k):
    d = 1.75; t = T(d); x = one(sky([26, 34, 22][k], d, 1700, 1.6, .7, .0027, 3, [31, 47, 58][k])); x = np.sign(x) * np.abs(x) ** .55; return drive(mix((x * np.exp(-t / .95), 1.15), (crack(d, .0035, 400, 15500), 1.15), (noise(d, 1600, 15500) * dec(d, .014, .0001) * (1 + slow(d, 170)), .9), (thump(d, [124, 116, 132][k], 31, .05, .24, 3.1), 1), (sizzle(d, 80, .22), .3), (rocks(d, 8, .15, .2, 500, 1400), .16), (rumble(d, .8, 25, 150, .08, 4), .65)), 2.05)
@sound(-13, 3, 40, over=4, bal=(16, 36, 32, 16), fin=.0001)
def zap(k): v = [1, 1.1, .92][k]; d = .55; return drive(mix((crack(d, .0022, 900, 15000), 1), (tear_(d, .05), .8), (thump(d, 175 * v, 58, .018, .06, 2.8), .8), (ironring(d, 700 * v, .45), .4), (buzz(d, 96 * v, .05, 800, 7000), .35), (sizzle(d, 40, .12), .45, .01), (body(d, 200, 1500, .025), .5)), 1.9)
def tear_(d, tau): return noise(d, 900, 14000, 0) * dec(d, tau, .0002) * np.clip(1 + 1.1 * slow(d, 150), .05, 3)                # air pulled apart
@sound(-14, 1, 40, over=2, bal=(18, 44, 26, 12), floor=-40, fout=.14)
def charged(k): d = 1.3; return drive(mix((crack(.2, .003, 500, 13000), .7), (thump(.6, 140, 46, .03, .12, 2.9), .9), (ironring(d, 587, 1.5), .5, .01), (ironring(d, 293.7, 1.3), .4, .01), (one(sky(420, d, seed=3)), .7, .02), (sizzle(d, 70, .25), .35), (roar_(.7, segx(.7, (0, 73), (.25, 147), (.7, 147)), 18, 4, seg(.7, (0, 0), (.15, 1), (.7, 0)), air=.3), .5), d=d), 1.6)
@sound(-18, 1, 40, over=1, bal=(12, 46, 32, 10))
def empty(k): d = .34; return mix((wood(.2, 250, .022), .8), (thump(.2, 130, 72, .014, .035, 2.2), 1), (sizzle(d, 6, .06, 2500, 8000), .3, .03), (leather(.1), .4), (tones(.2, [512, 1240], [1, .4], [.018, .010], .0006), .35, .004))
@sound(-11, 1, 32, over=4, bal=(26, 44, 23, 7), floor=-40, fout=.14)
def belt(k):
    d = 1.7; e = seg(d, (0, 0), (.3, .5), (.45, 1), (1.0, .6), (d, 0)); lur = lp(sum(saw(np.full(int(round(d * SR)), f) * (1 + .004 * slow(d, 6)), n=30, tilt=.9) * a for f, a in ((73.4, 1), (110, .8), (146.8, .5))), 1500); return drive(mix((rope_(.36, 45, 150, seg(.36, (0, .3), (.3, 1), (.36, 0)), .7), .6), (leather(.12, .8), .8, .34), (metal(.5, 520, 14, 'bar', .35, 2, 3600), .5, .35), (crack(.2, .003, 600, 10000, -2), .7, .35), (thump(1.2, 118, 32, .05, .26, 3.2), 1.2, .35), (lur * e, .5), (thump(.6, 82, 36, .03, .12, 2.6), .55, .78), (rumble(d, .8, 28, 150, .3), .45)), 1.8)
@sound(-14.5, 1, 32, over=2, bal=(20, 46, 26, 8), floor=-40, fout=.14)
def beltFull(k): d = 1.35; return drive(mix((thump(.5, 98, 40, .03, .10, 2.7), 1), (thump(.5, 98, 40, .03, .10, 2.7), .75, .2), (metal(.6, 610, 12, 'bar', .5, 2, 4000), .28, .2), (leather(.1), .4), (lp(saw(np.full(int(round(d * SR)), 146.8), n=26, tilt=1) + .8 * saw(np.full(int(round(d * SR)), 220.2), n=20, tilt=1.1), 1300) * seg(d, (0, 0), (.25, .8), (.6, 1), (d, 0)), .55)), 1.5)
@sound(-16, 1, 32, over=1, bal=(20, 46, 26, 8))
def beltOff(k): d = .95; return drive(mix((rope_(.4, 130, 36, seg(.4, (0, 1), (.4, 0)), .7), .6), (leather(.12, .8), .7, .1), (metal(.3, 480, 10, 'bar', .16, 2, 3000), .3, .1), (noise(d, 200, 2600, -4) * seg(d, (0, 0), (.25, 1), (d, 0)) , .4), (thump(.5, 84, 38, .04, .11, 2.4), 1, .3), (lp(saw(segx(d, (0, 147), (.7, 66), (d, 62)), n=20, tilt=1), 900) * seg(d, (0, .8), (.6, .3), (d, 0)), .4), d=d), 1.4)
@sound(-8.5, 3, 32, over=7, bal=(34, 38, 21, 7), fin=.0001)
def boom(k): v = [1, .92, 1.08][k]; d = 1.45; return drive(mix((crack(d, .0045, 400, 14000), 1), (thump(d, 116 * v, 28, .058, .29, 3.2), 1.2), (one(sky(60, d, 900, seed=70 + k)), .6), (blast(d, .26, 8500, 180, .075), .85), (body(d, 80, 900, .11), .8), (rocks(d, 14, .1, .24, 300, 1100), .38), (chips(d, 60, .05, .3, 500, 4500, .008), .28), (rumble(d, .45, 26, 160), .6)), 2.2)
@sound(-13, 4, 40, over=4, bal=(24, 48, 22, 6), fin=.0001)
def hit(k): v = [1, .92, 1.08, .97][k]; d = .36; return drive(mix((thump(d, 185 * v, 60, .018, .05, 3), 1.05), (leather(.12, v), .85), (body(d, 160, 1100, .024), .9), (crack(d, .0024, 700, 7000, -3), .7), (tones(.1, np.array([520, 860, 1420]) * v, [1, .7, .4], [.009, .007, .005], .0003), .35, .002), (wool(.25, .05, .03), .2)), 2)
@sound(-15, 3, 32, over=2, bal=(24, 52, 19, 5))
def thud(k): v = [1, .9, 1.1][k]; d = .42; return drive(mix((thump(d, 150 * v, 56, .02, .055, 2.7), 1), (body(d, 110, 800, .032), 1), (wool(.3, .03, .025), .3), (crack(d, .004, 400, 3500, -4), .45), (body(.25, 120, 700, .025), .45, .09), (thump(.25, 120 * v, 60, .015, .035, 2.2), .45, .09)), 1.7)
@sound(-19, 2, 32, bal=(12, 48, 31, 9))
def jump(k): v = [1, 1.08][k]; d = .34; return mix((thump(.2, 125 * v, 70, .015, .035, 2.2), .8), (leather(.1, .8), .5), (wool(d, .08, .05), .9), (chips(.2, 8, .005, .03, 1500, 6000, .003), .2))
@sound(-14.5, 2, 32, over=2, bal=(24, 48, 22, 6))
def land(k): v = [1, .92][k]; d = .46; return drive(mix((thump(d, 130 * v, 48, .022, .065, 2.7), 1), (body(d, 110, 850, .032), .9), (leather(.1, .8), .5), (chips(d, 22, .01, .07, 1100, 6000, .003), .22), (wool(.35, .08, .04), .35), (thump(.25, 135 * v, 66, .014, .032, 2.2), .5, .055)), 1.6)
@sound(-17, 2, 32, over=1, bal=(14, 50, 28, 8))
def roll(k): d = [.6, .54][k]; return drive(mix((wool(d, .14, .09), 1), (wool(d, .33, .08), .7), (body(.3, 100, 700, .05, -2, .01), .8, .06), (thump(.3, 112, 58, .02, .05, 2.3), .8, .08), (thump(.3, 104, 56, .02, .05, 2.3), .6, .26), (leather(.1, .7), .3, .4), (chips(d, 20, .08, .14, 1200, 6000, .003), .25)), 1.4)
def boot(k, d, heel, sole, gap, a=.45): return mix((heel, 1), (sole, a, gap * [1, 1.15, .88, 1.05][k % 4]), d=d)
@sound(-17, 3, 32, bal=(10, 38, 35, 17))
def stepG(k): g = lambda a: mix((body(.25, 90, 520, .03, -2, .004), .8 * a), (noise(.25, 700, 9000, -1.5) * dec(.25, .034, .008) * (1 + .6 * slow(.25, 120)), .8), (chips(.25, 20, .004, .05, 2200, 9000, .002), .25)); return boot(k, .36, g(1), g(.7), .08, .7)
@sound(-15, 4, 24, over=1, bal=(15, 58, 21, 6))
def stepW(k): v = [1, .93, 1.08, 1.02][k]; g = lambda a: mix((thump(.25, 145 * v, 82, .012, .032, 2.2), .85 * a), (wood(.25, 122 * v, .036), 1), (body(.2, 200, 1400, .010), .5)); return drive(boot(k, .32, g(1), g(.6), .075), 1.3)
@sound(-16, 4, 32, over=1, bal=(12, 45, 32, 11))
def stepS(k): v = [1, .94, 1.07, .98][k]; g = lambda a: mix((thump(.2, 155 * v, 74, .012, .026, 2.2), .95 * a), (body(.2, 180, 1300, .013), .9), (tones(.2, np.array([640, 1010, 1730]) * v, [1, .7, .4], [.006, .005, .003], .0003), .3), (chips(.2, 12, .003, .03, 1500, 7500, .0025), .32)); return drive(boot(k, .3, g(1), g(.6), .07), 1.3)
@sound(-17, 3, 32, bal=(8, 40, 37, 15))
def stepN(k):
    d = [.34, .38, .32, .36][k]; e = seg(d, (0, 0), (.02, 1), (.16, .7), (d, 0)); g = np.zeros(int(round(d * SR))); pool = [noise(.006, r.uniform(700, 2200), 9000, -2) * np.exp(-T(.006) / .0012) for _ in range(12)]
    for t in r.beta(1.4, 2.6, 130) * d: put(g, pool[r.integers(12)] * r.uniform(.2, 1), int(t * SR))
    return mix((g * e, 1), (stick(d, 260, 150, [620, 980, 1510, 2300], e, .005, .8), .45), (body(d, 90, 480, .06, -2, .008), .7), (thump(.2, 105, 60, .02, .035, 2), .4))
@sound(-16, 3, 32, bal=(8, 34, 42, 16))
def stepH(k):
    d = [.4, .36, .43, .38][k]; o = np.zeros(int(round(d * SR))); pool = [tones(.03, np.array([1, 1.7, 2.6]) * r.uniform(900, 2700), [1, .6, .3], [.0035, .003, .002], .0002) + .3 * crack(.03, .0006, 2000, 12000) for _ in range(14)]
    for t in np.r_[r.exponential(.035, 26), .1 + r.exponential(.04, 18)]: put(o, pool[r.integers(14)] * r.exponential(.45), int(min(t, d - .04) * SR))
    return mix((o, 1), (body(d, 140, 900, .03), .6), (noise(d, 900, 6000, -2) * dec(d, .06, .01), .35), (thump(.2, 125, 66, .015, .03, 2), .45))
@sound(-16, 3, 32, bal=(8, 38, 37, 17))
def stepA(k): d = [.46, .42, .5, .44][k]; t = T(d); return drive(mix((thump(.2, 135, 66, .015, .03, 2), .7), (hiss(d, lambda t, f: bpg(lambda t: 900 + 2300 * np.exp(-t / .06), .6)(t, f)) * (dec(d, .055, .004) + .5 * bump(d, .14, .04)), 1), (bubbles(d, 44, np.exp(-t / .13), 380, 2900), .8, .03)), 1.3)
@sound(-13, 3, 32, over=3, bal=(26, 48, 21, 5), fin=.0001)
def hurt(k): v = [1, .92, 1.06][k]; d = .5; return drive(mix((thump(d, 150 * v, 50, .022, .075, 3), 1.1), (body(d, 110, 800, .045), 1), (leather(.12, .8 * v), .8), (crack(d, .003, 500, 5000, -4), .7), (wool(.35, .1, .05), .3), (tones(.3, np.array([233, 247]) * v, 1, .05, .004), .18, .02)), 2)
@sound(-13, 1, 24, over=2, bal=(28, 48, 19, 5))
def down_(k): d = 1.7; return drive(mix((thump(.6, 125, 42, .03, .12, 3), 1), (body(.5, 90, 700, .06), .9), (leather(.12, .7), .5), (wool(.5, .15, .09), .5, .1), (thump(.6, 104, 38, .035, .13, 2.8), .95, .42), (body(.5, 80, 600, .07), .8, .42), (chips(.8, 24, .02, .1, 900, 5000), .2, .42), (thump(.3, 100, 50, .02, .05, 2.2), .4, .62), (lp(saw(segx(1.2, (0, 98), (1.2, 55)), n=20, tilt=1.1), 600) * seg(1.2, (0, 0), (.2, 1), (1.2, 0)), .35, .4), d=d), 1.6)
@sound(-18, 3, 40, bal=(3, 34, 45, 18), fin=.0001)
def silver(k): d = .55; return mix(*[(tones(.4, np.array([2350, 3720, 5410, 7200]) * r.uniform(.9, 1.14), [1, .7, .45, .2], np.array([.07, .05, .035, .02]) * r.uniform(.8, 1.3), .0003), r.uniform(.5, 1), .01 + i * r.uniform(.035, .06)) for i in range([3, 4, 2][k])], (chips(.2, 5, .0, .08, 2200, 8000), .15), d=d)     # cut silver, dropped in a purse
@sound(-19.5, 2, 40, bal=(8, 32, 37, 23))
def sip(k): d = .75; e = seg(d, (0, .3), (.45, 1), (d, 0)); return mix((sizzle(d, 46, .3, 2000, 10000) * e, .8), (tear_(d, .2) * e, .35), (ironring(d, [820, 960][k], .8) * seg(d, (0, .3), (.4, 1), (d, .6)), .4), (hiss(d, lambda t, f: bpg(lambda t: 420 * 4 ** (t / d), 1.4)(t, f)) * e, .5), (one(sky(350, d, seed=80 + k)), .35))
@sound(-16.5, 3, 32, over=1, bal=(6, 44, 38, 12))
def rope(k): v = [1, 1.12, .9][k]; d = [.42, .36, .48][k]; return drive(mix((rope_(d, 70, 190 * v, seg(d, (0, .2), (d * .6, 1), (d, 0)), v), 1), (leather(.1, .9), .4, .02), (body(d, 120, 700, .05, -2, .01), .3)), 1.3)
@sound(-16.5, 4, 24, over=1, bal=(6, 54, 33, 7))
def creak_(k): d = [.8, .65, 1.0, .72][k]; v = [1, 1.2, .82, 1.08][k]; e = seg(d, (0, 0), (.06, .7), (d * .6, 1), (d, 0)) * (1 + .5 * slow(d, 7)); return drive(mix((creak(d, segx(d, (0, 34 * v), (d * .5, 78 * v), (d, 40 * v)) * (1 + .16 * slow(d, 9)), np.array([176, 288, 445, 705, 1120, 1790]) * v, np.array([.026, .021, .016, .012, .008, .006]), e, .4, .0002, np.array([.8, 1, .95, .7, .5, .3])), 1), (noise(d, 300, 3000, -3) * e, .05)), 1.4)
@sound(-14.5, 2, 32, over=2, bal=(12, 50, 29, 9))
def haul(k): v = [1, .9][k]; d = [1.0, 1.1][k]; e = seg(d, (0, 0), (.1, .6), (.55, 1), (.72, .2), (d, 0)); return drive(mix((rope_(d, 50, 150 * v, e, .85 * v), 1), (stick(d, 24, 64 * v, [150, 246, 390, 640, 1040], e, .03), .8), (wool(d, .3, .12), .4), (leather(.12, .7), .5, .04), (thump(.4, 105, 50, .03, .07, 2.4), .7, .68), (wood(.3, 130 * v, .04), .5, .68)), 1.5)

@sound(-13, 3, 40, over=4, bal=(18, 45, 28, 9), fin=.0001)
def block(k): v = [1, .92, 1.08][k]; d = .5; return drive(mix((thump(d, 160 * v, 56, .018, .06, 2.9), 1), (wood(d, 196 * v, .05), 1), (wood(d, 303 * v, .03), .5, .003), (crack(d, .002, 800, 10000, -1), .8), (ironring(.4, 980 * v, .3), .2, .002), (leather(.1), .3, .01)), 1.8)                    # a round shield taking it
@sound(-11.5, 3, 40, over=5, bal=(28, 46, 21, 5), fin=.0001)
def hitB(k): v = [1, .92, 1.06][k]; d = .55; return drive(mix((thump(d, 165 * v, 46, .022, .08, 3.2), 1.15), (leather(.14, .85 * v), .9), (body(d, 110, 850, .04), 1), (crack(d, .003, 600, 7000, -3), .8), (tones(.1, np.array([460, 760, 1240]) * v, [1, .7, .4], [.012, .009, .006], .0003), .4, .002), (wool(.3, .06, .035), .25), (thump(.3, 92 * v, 44, .02, .06, 2.4), .5, .06)), 2.1)
@sound(-16, 3, 40, over=2, bal=(3, 32, 47, 18), fin=.0001)
def deflect(k): v = [1, 1.12, .9][k]; d = .5; return drive(mix((crack(d, .0014, 1500, 13000), .9), (ironring(d, 1090 * v, .4), .9), (wood(.2, 420 * v, .016), .6), (swish(d, 2600 * v, 1500, 500, .2, .14, 1.4) * (1 + .6 * np.sin(2 * np.pi * 31 * T(d))), .5)), 1.4)

# ---------------------------------------------------------------- giants and the drowned
@sound(-14.5, 4, 32, over=2, bal=(4, 54, 34, 8))
def grunt(k): d = [.3, .36, .27, .33][k]; f = [138, 121, 152, 129][k]; V = [('a', 'o'), ('u', 'a'), ('e', 'a'), ('o', 'u')][k]; return drive(big(d, segx(d, (0, f * .9), (d * .25, f * 1.25), (d, f * .75)), ((0, V[0]), (d, V[1])), pip(d, 0, d, .015, d * .6), .4, .92, .16, .1), 1.7)
@sound(-15.5, 3, 32, over=2, bal=(26, 50, 19, 5))
def bodyfall(k): v = [1, .9, 1.1][k]; d = .62; return drive(mix((thump(d, 132 * v, 50, .025, .07, 2.6), 1), (body(d, 90, 700, .05), 1), (wool(.4, .05, .04), .5), (thump(.3, 118 * v, 55, .02, .05, 2.4), .65, .12 + .03 * k), (body(.3, 120, 900, .04), .5, .12 + .03 * k), (leather(.1, .7), .3, .13 + .03 * k), (chips(d, 14, .02, .08, 1200, 5000, .003), .15)), 1.6)
def big(d, f, pts, e, rough=.45, k=.66, air=.0, am=.25): x = growl(d, f, mouth(d, *pts, k=k, q=(3.2, 4.5, 5), l=(1, .75, .35)), e, rough, am); return one(x) + air * one(noise(d, 250, 5000, -3) * e)
@sound(-13.5, 5, 32, over=2, bal=(14, 58, 23, 5))
def gruntG(k): d = [.42, .5, .36, .55, .44][k]; f = [82, 70, 92, 64, 76][k]; V = [('a', 'o'), ('u', 'a'), ('a', 'e'), ('o', 'u'), ('e', 'a')][k]; return drive(big(d, segx(d, (0, f * .85), (d * .3, f * 1.2), (d, f * .7)), ((0, V[0]), (d, V[1])), pip(d, 0, d, .03, d * .55), air=.12), 1.7)
@sound(-10, 3, 32, over=4, bal=(16, 54, 24, 6))
def roarG(k): d = [1.5, 1.7, 1.3][k]; f = [78, 66, 90][k]; e = seg(d, (0, 0), (.08, .8), (.35, 1), (d * .65, .8), (d, 0)); return drive(mix((big(d, segx(d, (0, f * .7), (.3, f * 1.45), (d * .6, f * 1.25), (d, f * .6)), ((0, 'u'), (.3, 'a'), (d * .6, 'a'), (d, 'o')), e, .7, .62, .15, .4), 1), (big(d, segx(d, (0, f * .5), (.3, f * .98), (d, f * .45)), ((0, 'o'), (.4, 'a'), (d, 'u')), e, .6, .5), .6), (rumble(d, .5, 35, 160, .08), .35)), 1.9)
@sound(-12.5, 2, 32, over=2, bal=(14, 58, 23, 5))
def laughG(k):
    d = [1.5, 1.7][k]; f = [80, 68][k]; n = [6, 6][k]; e = np.zeros(int(round(d * SR))); p = np.ones_like(e)
    for i in range(n): a = .04 + i * d * .148; e = np.maximum(e, pip(d, a, a + d * .115, .025, .1) * (1 - .1 * i)); p += .3 * (1 - i * .09) * bump(d, a + .04, .05)
    return drive(big(d, f * p * segx(d, (0, 1.15), (d, .85)), ((0, 'o'), (d * .4, 'a'), (d, 'o')), e, .4, .66, .2), 1.6)
@sound(-12.5, 3, 32, over=3, bal=(12, 56, 26, 6))
def painG(k): d = [.6, .7, .52][k]; f = [98, 84, 110][k]; return drive(big(d, segx(d, (0, f * 1.1), (.08, f * 1.55), (d, f * .72)), ((0, 'a'), (d * .5, 'e' if k % 2 else 'a'), (d, 'u')), pip(d, 0, d, .015, d * .6), .6, .68, .12, .35), 1.8)
@sound(-16, 3, 24, over=2, bal=(6, 58, 30, 6), floor=-40, fout=.2)
def groan(k):
    d = [2.1, 1.8, 2.4][k]; f = [118, 139, 104][k]; w = 1 + .02 * np.sin(2 * np.pi * 3.7 * T(d)) + .02 * slow(d, 3); e = seg(d, (0, 0), (.5, .8), (d * .55, 1), (d, 0)); x = one(growl(d, segx(d, (0, f * .8), (d * .4, f * 1.12), (d, f * .63)) * w, mouth(d, (0, 'u'), (d * .45, 'o'), (d, 'm'), k=.88, q=(6, 8, 8)), e, .2)); t = T(d)
    g = one(bubbles(d, 34, np.clip(e, .02, 1) * (.5 + .5 * np.sin(2 * np.pi * 2.3 * t)) ** 2 + .01, 180, 900, .03)); return tail(mix((x, 1), (np.roll(x, int(.031 * SR)) * .6 + np.roll(x, int(.047 * SR)) * .4, .6), (g, .28), (noise(d, 300, 2600, -3) * e, .14)), 1.8, .5, 90, 2200, .03, .9)
@sound(-12.5, 4, 24, over=4, bal=(34, 46, 16, 4))
def stompG(k): v = [1, .92, 1.07, .97][k]; d = .72; return drive(mix((thump(d, 100 * v, 34, .034, .12, 3), 1.15), (body(d, 65, 520, .055), .9), (crack(d, .005, 400, 4000, -4), .5), (rock(.3, 210 * v, .016), .3), (chips(d, 20, .02, .08, 900, 4800, .004), .2), (rumble(d, .16, 28, 130), .35)), 1.9)
@sound(-10.5, 3, 24, over=5, bal=(24, 45, 24, 7), floor=-40)
def crumble(k):
    v = [1, .9, 1.1][k]; d = [2.1, 2.3, 1.9][k]; return drive(mix((stick(.6, 40, 170, np.array([240, 390, 640, 1050, 1700]) * v, seg(.6, (0, .3), (.4, 1), (.6, 0)), .012), .5), (shards(d, 60, .1, .28, 1500, 6500), .3), (rocks(d, 60, .12, .38, 210 * v, 1000 * v), 1), (thump(1, 105 * v, 34, .05, .18, 3), 1, .3), (body(1, 80, 800, .11), .8, .3), (thump(.8, 95 * v, 36, .04, .13, 2.8), .6, .62), (chips(d, 170, .15, .42, 600, 5000, .007), .5), (noise(d, 250, 5000, -3) * seg(d, (0, 0), (.4, 1), (d, 0)) * (1 + .3 * slow(d, 24)), .28), (rumble(d, .6, 28, 150, .1), .4)), 1.9)
@sound(-12.5, 3, 24, over=3, bal=(14, 42, 32, 12), floor=-40)
def melt(k):
    d = [1.7, 1.9, 1.55][k]; t = T(d); return drive(mix((hiss(d, lambda t, f: bpg(lambda t: 520 + 2100 * np.exp(-((t - .16) / .16) ** 2), .5)(t, f) * band(f, 90, 11000)) * seg(d, (0, 0), (.14, 1), (.5, .45), (d, 0)) * (1 + .3 * slow(d, 18)), 1), (bubbles(d, 260, seg(d, (0, .1), (.2, 1), (.8, .4), (d, .05)), 220, 2300, .024), .85, .04), (thump(.5, 115, 46, .03, .10, 2.6), .8, .1), (body(.4, 90, 600, .06), .6, .1), (mix(*[(leather(.1, r.uniform(.6, 1)), r.uniform(.3, 1), x) for x in r.uniform(.1, .9, 7)], d=d), .5), (growl(d, segx(d, (0, 128), (d, 62)), mouth(d, (0, 'o'), (d, 'u'), k=.9), pip(d, 0, .9, .1, .7), .2), .22)), 1.6)
@sound(-12, 3, 40, over=4, bal=(16, 36, 33, 15), fin=.0001)
def iceBreak(k): v = [1, .92, 1.1][k]; d = .95; return drive(mix((crack(d, .003, 800, 15000), 1), (chirp(d, 6200 * v, 330 * v, .012, .06), .55), (thump(d, 155 * v, 48, .024, .08, 2.9), .85), (body(d, 160, 1600, .03), .8), (shards(d, 70, .005, .15, 1500 * v, 7000), .75), (glass(.5, 740 * v, .2, .0006), .35), (chips(d, 60, .02, .16, 1500, 8000, .004), .4)), 1.9)
@sound(-10.5, 3, 32, over=4, bal=(18, 40, 30, 12), floor=-40, fout=.15)
def iceCrack(k):
    d = [2.6, 2.3, 2.8][k]; P = [(chirp(d, 7000, 150, .03, .32), .9, .0), (crack(d, .004, 500, 14000), .8), (thump(d, 95, 32, .06, .22, 3), 1)]
    for i in range(9): x = .05 + r.exponential(.42); a = np.exp(-x / 1.1) * r.uniform(.3, .9); P += [(chirp(.9, r.uniform(3500, 7500), r.uniform(150, 420), r.uniform(.014, .04), r.uniform(.07, .2)), a * .8, x), (crack(.1, .003, 700, 12000), a * .7, x)]
    return tail(drive(mix(*P, (creak(1.6, segx(1.6, (0, 260), (1.6, 24)), [210, 360, 610, 1040, 1800, 3000], [.03, .024, .018, .012, .008, .005], dec(1.6, .5, .01), .6), .55), (rumble(d, .8, 28, 140, .05), .4), d=d), 1.7), 1.6, .3, 90, 5000, .02, 1.0)
@sound(-13, 3, 40, over=3, bal=(14, 50, 28, 8), fin=.0001)
def axeWood(k): v = [1, .92, 1.08][k]; d = .42; return drive(mix((crack(d, .002, 900, 11000, -1), 1), (wood(d, 215 * v, .045), 1), (thump(d, 175 * v, 74, .015, .045, 2.7), .8), (stick(.12, 170, 60, [520, 860, 1430], dec(.12, .04, .004), .01), .25, .015), (tones(.3, np.array([1900, 3120]) * v, [1, .5], [.02, .014], .0005), .15)), 1.7)
@sound(-18.5, 2, 40, bal=(3, 34, 45, 18))
def arrow(k): v = [1, 1.1][k]; d = .42; t = T(d); return mix((tones(.2, np.array([155, 311, 470, 790]) * v, [1, .8, .6, .4], [.022, .018, .013, .008], .0006), .8), (swish(d, 900, 3000 * v, 1200, .35, .22, 1.2) * (1 + .5 * np.sin(2 * np.pi * 47 * t)), 1), (crack(.1, .001, 1500, 9000), .3))
@sound(-15.5, 3, 40, over=2, bal=(8, 48, 33, 11), fin=.0001)
def arrowIn(k): v = [1, .9, 1.12][k]; d = .42; q = 1 + .8 * np.sin(2 * np.pi * 34 * v * T(d)); return drive(mix((crack(d, .0014, 1000, 11000), .8), (wood(d, 330 * v, .028), 1), (thump(.2, 200 * v, 95, .01, .025, 2.4), .7), (tones(d, np.array([208, 420, 655]) * v, [1, .7, .4], [.075, .06, .04], .002) * q, .6, .004)), 1.4)
@sound(-15, 4, 40, over=2, bal=(5, 34, 44, 17), fin=.0001)
def clank(k): f = [660, 742, 588, 810][k]; d = .55; return drive(mix((crack(d, .0013, 1500, 14000), .8), (ironring(d, f, .5), 1), (metal(d, f * .52, 14, 'plate', .22, 2, 3600), .5), (thump(d, 230, 105, .01, .025, 2.4), .6), (body(d, 300, 2500, .009), .4)), 1.5)
@sound(-14.5, 3, 40, over=2, bal=(8, 40, 38, 14))
def chain(k):
    d = [.9, .75, 1.05][k]; o = np.zeros(int(round(d * SR))); pool = [ironring(.16, r.uniform(620, 1250), r.uniform(.08, .2)) + .4 * crack(.16, .0009, 1200, 11000) for _ in range(10)]; n = [15, 12, 18][k]
    for i in range(n): put(o, pool[r.integers(10)] * r.uniform(.35, 1), int((i + r.uniform(0, .7)) / n * d * .82 * SR))
    return drive(mix((o, 1), (rumble(d, .3, 90, 420, .03, 14), .5), (thump(.3, 125, 60, .02, .05, 2.4), .5, d * .3)), 1.5)
@sound(-11.5, 3, 32, over=5, bal=(20, 48, 24, 8), fin=.0001)
def woodBreak(k):
    v = [1, .9, 1.1][k]; d = .9; return drive(mix((crack(d, .0034, 600, 11000, -2), 1), (wood(d, 140 * v, .055), .9), (wood(d, 205 * v, .04), .6, .03), (thump(d, 140 * v, 48, .025, .08, 2.9), .95), (stick(.35, 330, 40, np.array([260, 430, 720, 1240, 2100]) * v, dec(.35, .1, .003), .012, .7), .75), (chips(d, 60, .015, .14, 450, 4200, .007), .5), *[(wood(.15, r.uniform(260, 460), .022), r.uniform(.15, .35), x) for x in (.16, .24, .35, .5)]), 1.9)
@sound(-8.5, 2, 24, over=7, bal=(28, 46, 20, 6), floor=-40)
def woodCrash(k):
    v = [1, .92][k]; d = 2.8; P = [(stick(.8, 24, 120, np.array([120, 196, 310, 520, 860, 1450]) * v, seg(.8, (0, .3), (.6, 1), (.8, 0)), .035), .6)]
    for x, a in ((.42, 1), (.6, .7), (.86, .85), (1.15, .5), (1.5, .4), (1.86, .22)): P += [(thump(.9, r.uniform(95, 135), 36, .04, .14, 3), a, x), (wood(.5, r.uniform(95, 170) * v, .08), a * .9, x), (crack(.2, .004, 500, 9000, -2), a * .8, x), (stick(.4, 240, 40, [230, 390, 650, 1100], dec(.4, .1, .003), .013, .7), a * .5, x + .02)]
    return drive(mix(*P, (chips(d - .4, 170, .03, .5, 400, 4000, .008), .5, .4), (noise(d, 200, 5000, -3) * seg(d, (0, 0), (.42, 0), (.6, 1), (1.4, .4), (d, 0)), .3), (rumble(d - .4, .7, 28, 150), .5, .4), d=d), 2.1)
@sound(-18, 3, 40, bal=(5, 36, 40, 19))
def splashS(k): d = [.5, .44, .55][k]; t = T(d); return mix((hiss(d, lambda t, f: bpg(lambda t: 1200 + 2400 * np.exp(-t / .05), .7)(t, f)) * dec(d, .07, .003), 1), (bubbles(d, 44, np.exp(-t / .13), 420, 3200), .8, .02), (thump(.2, 180, 85, .02, .03, 2), .5))
@sound(-14, 2, 32, over=2, bal=(16, 38, 31, 15))
def splashM(k): d = [1.05, .95][k]; t = T(d); return drive(mix((thump(.4, 120, 46, .03, .09, 2.6), .9), (hiss(d, lambda t, f: bpg(lambda t: 700 + 3200 * np.exp(-t / .12), .55)(t, f) * band(f, 110, 12000)) * dec(d, .2, .012), 1), (bubbles(d, 160, np.exp(-t / .3), 260, 2700), .7, .05), (hiss(d, lambda t, f: band(f, 2500, 12000)) * bump(d, .36, .14), .22)), 1.4)
@sound(-9.5, 2, 32, over=5, bal=(28, 36, 24, 12), floor=-40)
def splashL(k): d = [1.9, 1.7][k]; t = T(d); return drive(mix((thump(d, 102, 30, .05, .24, 3), 1.05), (crack(d, .006, 400, 8000), .6), (hiss(d, lambda t, f: bpg(lambda t: 480 + 3900 * np.exp(-t / .22), .45)(t, f) * band(f, 60, 13000)) * dec(d, .4, .01) * (1 + .2 * slow(d, 20)), 1), (bubbles(d, 340, np.exp(-t / .55), 170, 2400, .026), .55, .08), (hiss(d, lambda t, f: band(f, 1800, 11000)) * bump(d, .85, .32), .28), (rumble(d, .45), .4)), 1.8)
@sound(-9, 1, 24, over=6, bal=(28, 40, 22, 10), floor=-40, fout=.4)
def wave(k):
    d = 4.6; t = T(d); e = seg(d, (0, .03), (1.0, .25), (1.75, 1), (2.4, .75), (3.3, .35), (d, 0)); return drive(mix((hiss(d, lambda t, f: bpg(lambda t: 160 + 2700 * np.exp(-((t - 1.85) / .55) ** 2) + 420 * np.clip(t - 2, 0, 1), .4)(t, f) * band(f, 40, 12500)) * e * (1 + .2 * slow(d, 12)), 1), (noise(d, 26, 130, -2) * seg(d, (0, .1), (1.6, 1), (2.4, .6), (d, 0)) * (1 + .3 * slow(d, 6)), .8), (thump(1.8, 92, 26, .08, .35, 3.2), 1, 1.72), (bubbles(d, 420, np.clip(e - .3, .001, 1), 150, 2000, .028), .4), (hiss(d, lambda t, f: band(f, 2200, 11000)) * bump(d, 2.9, .7), .22)), 1.9)
@sound(-10.5, 3, 32, over=4, bal=(38, 46, 14, 2), floor=-40, fin=.0002, post=4)
def drum(k): v = [1, .95, 1.04][k]; d = 1.0; return drive(skin(d, 74 * v, .2), 3)
def skin(d, f, tau=.16, hard=1.): return mix((thump(d, f * 1.7, f, .02, tau, 2.4), 1), (tones(d, f * np.array([1.59, 2.14, 2.3, 2.65, 2.92, 3.6, 4.3, 5.4]), [.8, .8, .5, .7, .5, .45, .35, .25], tau * np.array([.8, .7, .6, .55, .45, .36, .3, .22]), .001), .8), (body(d, 120, 900, .03), .55 * hard), (crack(d, .005, 400, 4200, -3), .45 * hard), d=d)      # a hide on a wooden hoop

# ---------------------------------------------------------------- animals, and one that is mostly clay
def goat(d, f, rate, deep, pts, k=1., rough=.3):
    t = T(d); fl = np.clip((t - .08) / .1, 0, 1); w = 2 * np.pi * np.cumsum(rate * (1 + .1 * slow(d, 6))) / SR; e = pip(d, 0, d, .03, .14) * (1 - fl * deep * (.5 + .5 * np.sin(w))); return growl(d, f * (1 + .055 * fl * np.sin(w + .6)), mouth(d, *pts, k=k, q=(3.5, 6, 6), l=(.8, 1, .55)), e, rough)
@sound(-14, 3, 40, over=2, bal=(0, 30, 57, 13))
def bleat1(k): d = [.78, .6, .95][k]; f = [365, 392, 345][k]; return drive(mix((goat(d, segx(d, (0, f * .9), (.08, f * 1.1), (d, f * .86)), 9.5, .93, ((0, 'm'), (.07, 'e'), (d, 'a')), 1.12), 1), (noise(d, 900, 7000, -1) * pip(d, 0, d), .06)), 1.6)
@sound(-13, 3, 32, over=2, bal=(1, 46, 43, 10))
def bleat2(k): d = [.85, .62, 1.05][k]; f = [214, 236, 198][k]; return drive(mix((goat(d, segx(d, (0, f * .85), (.1, f * 1.15), (d, f * .78)), 7.6, .9, ((0, 'm'), (.09, 'a'), (d, 'e')), .92, .55), 1), (noise(d, 600, 5000, -2) * pip(d, 0, d), .1)), 1.7)
@sound(-16, 3, 32, over=1, bal=(8, 46, 35, 11))
def snort(k): d = [.42, .5, .36][k]; t = T(d); fl = np.exp(-(np.cumsum(segx(d, (0, 34), (d, 20))) / SR % 1) * 3.2); x = noise(d, 130, 6500, -4) * (fl + .15) * pip(d, 0, d, .02, d * .6); return drive(mix((pk(pk(x, 420, 2, 8), 1350, 3, 7), 1), (body(d, 90, 420, .06, -2, .01), .3)), 1.4)
@sound(-15, 4, 40, over=2, bal=(12, 48, 31, 9), fin=.0001)
def hoof(k): v = [1, .9, 1.1, .96][k]; d = .22; return drive(mix((thump(d, 165 * v, 82, .012, .03, 2.5), .9), (tones(d, np.array([430, 690, 1130, 1850]) * v, [1, .8, .5, .3], [.013, .010, .007, .004], .0004), 1), (crack(d, .0016, 900, 9000, -2), .5), (thump(.12, 190 * v, 100, .01, .018, 2.2), .45, .028), (chips(d, 8, .006, .03, 1500, 7000, .003), .2)), 1.4)
@sound(-13, 4, 40, over=2, bal=(1, 48, 41, 10))
def bark(k): f = [255, 228, 280, 240][k]; d = [.26, .3, .22, .28][k]; return drive(growl(d, segx(d, (0, f * .9), (.03, f * 1.5), (d, f * .6)), mouth(d, (0, 'u'), (.04, 'a'), (d, 'o'), k=1.1, q=(3, 4, 5)), pip(d, 0, d, .008, d * .7), .7, .3) + .02 * noise(d, 500, 6000, -2) * dec(d, .04, .003), 2)
@sound(-16.5, 2, 24, over=1, bal=(8, 58, 29, 5))
def growl_(k): d = [1.2, 1.4][k]; f = [92, 80][k]; return drive(growl(d, segx(d, (0, f * .9), (d * .5, f * 1.15), (d, f * .9)), mouth(d, (0, 'm'), (d * .5, 'e'), (d, 'n'), k=1), pip(d, 0, d, .2, .35), 1.0, .7), 1.6)
@sound(-13, 2, 32, over=2, bal=(12, 62, 22, 4), floor=-40)
def ox(k): d = [1.7, 1.4][k]; f = [96, 108][k]; return drive(growl(d, segx(d, (0, f * .8), (.3, f * 1.1), (d * .65, f * 1.28), (d, f * .75)), mouth(d, (0, 'm'), (.35, 'u'), (d * .6, 'o'), (d, 'u'), k=.8), pip(d, 0, d, .16, .45), .3, .12) , 1.5)
def kyow(d, f, e=None): t = T(d); g = segx(d, (0, f * .78), (d * .18, f * 1.16), (d * .45, f), (d, f * .62)) * (1 + .012 * slow(d, 40)); return (osc(g, h=((1, .7), (2, 1), (3, .75), (4, .4), (5, .25), (6, .12))) + .10 * noise(d, 1500, 8000)) * (1 + .45 * slow(d, 85)) * (pip(d, 0, d, .02, d * .5) if e is None else e)
@sound(-16.5, 3, 32, over=1, bal=(0, 14, 72, 14))
def gull(k): d = [.7, .55, 1.0][k]; f = [980, 1080, 900][k]; return tail(mix((kyow(d * .92, f), 1), (kyow(.3, f * 1.05), .5, d * .62) if k == 2 else (kyow(.1, f), .01), d=d), .9, .2, 500, 7000, .03, .4)
@sound(-15.5, 2, 32, over=1, bal=(0, 14, 72, 14))
def gullLaugh(k): d = [1.9, 1.7][k]; f = [1010, 930][k]; P = [(kyow(.46, f * .92), .8, 0)]; [P.append((kyow(.17, f * (1.12 - .022 * i)), 1 - .07 * i, .5 + .165 * i - .004 * i * i)) for i in range([8, 7][k])]; return drive(mix(*P, d=d), 1.3)
@sound(-13.5, 3, 32, over=2, bal=(16, 62, 18, 4), floor=-40)
def whimper(k):
    d = [1.5, 1.9, 1.2][k]; f = [122, 104, 138][k]; t = T(d); sob = 1 + .10 * np.sin(2 * np.pi * np.cumsum(seg(d, (0, 4), (d, 7.5))) / SR) * np.clip(t / .3, 0, 1); p = segx(d, (0, f), (d * .22, f * 1.62), (d * .5, f * 1.3), (d * .66, f * 1.48), (d, f * .8)) * sob; e = pip(d, 0, d, .1, .4) * (.72 + .28 * np.sin(2 * np.pi * 5.6 * t))
    return tail(drive(mix((growl(d, p, mouth(d, (0, 'm'), (d * .25, 'u'), (d * .7, 'o'), (d, 'm'), k=.62, q=(6, 7, 7)), e, .16), 1), (osc(p * .5, h=((1, 1), (2, .6), (3, .3))) * e, .4), (noise(d, 200, 2200, -3) * e, .08), (chips(d, 26, .1, .6, 700, 3000, .006), .08)), 1.4), 1.2, .3, 80, 2500, .02, .6)
@sound(-9.5, 3, 24, over=6, bal=(36, 46, 15, 3))
def clayStep(k): v = [1, .92, 1.07][k]; d = 1.15; return drive(mix((thump(d, 88 * v, 26, .055, .24, 3.3), 1.25), (body(d, 55, 480, .11), 1), (noise(d, 140, 1500, -3) * dec(d, .12, .02) * (1 + .5 * slow(d, 30)), .5), (stick(.5, 34, 14, [130, 210, 340, 560], bump(.5, .2, .1), .02, .8), .25, .1), (chips(d, 40, .05, .2, 400, 2600, .006), .3), (rumble(d, .3, 24, 120), .5)), 2)
@sound(-10, 2, 32, over=5, bal=(26, 48, 21, 5))
def clayBreak(k): v = [1, .92][k]; d = 1.35; return drive(mix((crack(d, .005, 300, 7000, -3), .9), (thump(d, 120 * v, 34, .04, .17, 3.1), 1.1), (body(d, 90, 900, .08), 1), (tones(.4, np.array([212, 347, 540, 890]) * v, [1, .8, .6, .3], [.03, .024, .016, .01], .0005), .6), (rocks(d, 34, .06, .24, 170, 620), .8), (chips(d, 110, .03, .26, 400, 3200, .007), .5), (noise(d, 200, 3000, -3) * dec(d, .3, .06), .25)), 2)
@sound(-10, 1, 24, over=3, bal=(34, 52, 12, 2), floor=-42, fout=.5)
def serpentLow(k):
    d = [4.2, 3.6][k]; f = [36, 41][k]; e = pip(d, 0, d, .9, 1.7); g = segx(d, (0, f * .85), (d * .4, f * 1.2), (d, f * .72)) * (1 + .01 * slow(d, 4)); x = saw(g, n=26, tilt=.75) + .7 * saw(g * 1.008, n=26, tilt=.75) + .5 * saw(g * 1.5, n=14, tilt=1); x = lp(np.tanh(x * 1.2), 420) * (1 + .3 * slow(d, 7)); return tail(drive(mix((x * e, 1), (noise(d, 26, 160, -2) * e * (1 + .4 * slow(d, 5)), .55), (bubbles(d, 60, np.clip(e, .01, 1), 90, 420, .05), .25)), 1.7), 2.6, .5, 40, 900, .05, 1.0)
@sound(-7.5, 2, 24, over=6, bal=(26, 48, 20, 6), floor=-40, fout=.4)
def serpentRoar(k):
    d = [3.8, 3.2][k]; f = [52, 58][k]; e = seg(d, (0, 0), (.25, .5), (.8, 1), (d * .6, .85), (d, 0)); L = segx(d, (0, f * .6), (.8, f * 1.5), (d * .6, f * 1.25), (d, f * .5)); return tail(drive(mix((big(d, L, ((0, 'u'), (.8, 'a'), (d * .6, 'a'), (d, 'u')), e, .8, .42, .1, .5), 1), (big(d, L * 1.51, ((0, 'o'), (.9, 'e'), (d, 'o')), e, .7, .5, 0, .4), .55), (big(d, L * .5, ((0, 'u'), (.9, 'o'), (d, 'u')), e, .6, .4), .7), (hiss(d, lambda t, g: bpg(lambda t: 300 + 1900 * np.exp(-((t - 1.1) / .8) ** 2), .5)(t, g) * band(g, 80, 10000)) * e * (1 + .3 * slow(d, 14)), .55), (noise(d, 24, 120, -2) * e, .5)), 2), 2.2, .4, 50, 2600, .04, 1.0)
@sound(-13, 2, 40, over=2, bal=(4, 28, 48, 20))
def serpentHiss(k): d = [1.8, 1.4][k]; e = seg(d, (0, 0), (.25, 1), (d * .6, .8), (d, 0)); return drive(mix((hiss(d, lambda t, f: bpg(lambda t: 1500 + 2400 * np.sin(np.pi * t / d), .7)(t, f) * band(f, 300, 13000)) * e * (1 + .35 * slow(d, 38)), 1), (growl(d, segx(d, (0, 60), (d, 44)), mouth(d, (0, 'e'), (d, 'o'), k=.5), e, .8, .5), .4), (bubbles(d, 80, np.clip(e, .01, 1), 300, 1800, .02), .25)), 1.4)
@sound(-11, 2, 24, over=4, bal=(24, 46, 24, 6), floor=-40, fout=.3)
def coil(k):
    d = [3.0, 2.5][k]; e = pip(d, 0, d, .5, .9); n = int(round(d * SR)); o = np.zeros(n); pool = [mix((leather(.1, r.uniform(.4, .8)), 1), (tones(.1, r.uniform(200, 520) * np.array([1, 1.6, 2.7]), [1, .6, .3], [.014, .010, .006], .0008), .7), (thump(.1, 130, 70, .01, .03, 2.2), .5)) for _ in range(12)]; m = [54, 46][k]
    for i in range(m): j = int((i + r.uniform(0, .6)) / m * n); put(o, pool[r.integers(12)] * e[min(n - 1, j)] * r.uniform(.4, 1), j)
    return drive(mix((o, 1), (noise(d, 30, 210, -2) * e * (1 + .4 * slow(d, 8)), .9), (hiss(d, lambda t, f: band(f, 350, 7000) * (f / 800 + .1) ** -.7) * e * (1 + .3 * slow(d, 16)), .7), (stick(d, 16, 30, [90, 146, 236, 390], e, .06, .6), .5), (bubbles(d, 120, np.clip(e, .01, 1), 250, 1700, .02), .25)), 1.7)

# the one who makes the wind: a scream with a chest behind it, a creak of a growl, and four boats' worth of wing
@sound(-9.5, 2, 32, over=4, bal=(10, 34, 42, 14), floor=-40, fout=.3)
def eagleCry(k):
    d = [2.3, 1.9][k]; f = [640, 720][k]; e = seg(d, (0, 0), (.05, 1), (d * .55, .8), (d, 0)); g = segx(d, (0, f * .7), (.10, f * 1.35), (d * .3, f * 1.12), (d * .7, f * .94), (d, f * .55)) * (1 + .02 * slow(d, 34))
    return tail(drive(mix((osc(g, h=((1, .8), (2, 1), (3, .7), (4, .45), (5, .3), (7, .12))) * e * (1 + .5 * slow(d, 62)), 1), (osc(g * .5, h=((1, 1), (2, .7), (3, .5))) * e * (1 + .4 * slow(d, 40)), .7), (big(d, segx(d, (0, 88), (.3, 124), (d, 62)), ((0, 'a'), (d * .6, 'e'), (d, 'o')), e, .8, .45, .1, .5), .8), (noise(d, 1400, 9000, -3) * e * (1 + .5 * slow(d, 50)), .16)), 2), 2.2, .3, 150, 5000, .03, .7)
@sound(-13, 2, 24, over=2, bal=(16, 56, 22, 6), floor=-40, fout=.3)
def eagleLow(k): d = [1.9, 1.6][k]; f = [70, 62][k]; e = pip(d, 0, d, .25, .6); return tail(drive(mix((big(d, segx(d, (0, f), (d * .4, f * 1.25), (d, f * .8)), ((0, 'o'), (d * .5, 'a'), (d, 'o')), e, .85, .5, .05, .5), 1), (stick(d, 24, 40, [310, 520, 830, 1300], e, .015), .35)), 1.8), 1.2, .2, 80, 3000, .02, .5)
@sound(-11, 3, 24, over=3, bal=(34, 44, 18, 4), floor=-40, fout=.2)
def wingBeat(k): v = [1, .93, 1.06][k]; d = 1.3; return drive(mix((swish(d, 60 * v, 340 * v, 90, .34, .17, .6), 1), (noise(d, 24, 130, -2) * bump(d, .42, .16), 1.1), (hiss(d, lambda t, f: bpg(lambda t: 420 + 1500 * np.exp(-((t - .40) / .12) ** 2), .7)(t, f) * band(f, 150, 7000)) * bump(d, .44, .15) * (1 + .5 * slow(d, 44)), .5), (leather(.2, .35), .3, .62)), 1.5)

# ---------------------------------------------------------------- the village and the hall
@sound(-14, 3, 40, over=3, bal=(6, 32, 46, 16), floor=-40, fout=.16, fin=.0001)
def anvil(k): v = [1, 1.012, .99][k]; d = 1.2; return drive(mix((crack(d, .0015, 1500, 14000), .8), (thump(d, 190, 80, .012, .035, 2.6), .8), (tones(d, np.array([1046, 1050, 2890, 2904, 4460, 5700, 7900]) * v, [1, .7, .7, .5, .22, .3, .15], [.19, .16, .10, .09, .05, .05, .03]), .9), (metal(d, 540 * v, 16, 'plate', .3, 2.2, 3000), .5), (body(d, 250, 2200, .012), .5)), 1.5)
@sound(-13.5, 3, 40, over=3, bal=(16, 46, 28, 10), fin=.0001)
def anvilHot(k): v = [1, .95, 1.04][k]; d = .62; return drive(mix((thump(d, 172 * v, 66, .016, .055, 2.8), 1), (body(d, 180, 1300, .02), 1), (crack(d, .003, 700, 8000, -3), .6), (tones(d, np.array([1046, 2890, 4460]) * v, [1, .5, .2], [.05, .03, .018]), .4), (sizzle(d, 44, .11, 2500, 10000), .35, .008), (noise(d, 2500, 11000) * dec(d, .1, .02), .10)), 1.6)
@sound(-17, 2, 24, bal=(14, 52, 27, 7))
def bellows(k): d = [1.5, 1.35][k]; e = seg(d, (0, 0), (.2, .8), (.65, 1), (.8, .1), (.95, .45), (d, 0)); return mix((hiss(d, lambda t, f: bpg(lambda t: 420 + 500 * np.exp(-((t - .5) / .3) ** 2), .6)(t, f) * band(f, 60, 6000)) * e, 1), (stick(d, 22, 48, [190, 310, 520, 880], e, .02), .3), (leather(.12, .6), .4, .76), (thump(.3, 95, 52, .02, .05, 2.2), .5, .76), (noise(d, 40, 200, -2) * e * (1 + .4 * slow(d, 20)), .5))
@sound(-14.5, 3, 32, over=1, bal=(12, 46, 30, 12))
def oar(k): v = [1, .92, 1.08][k]; d = 1.05; t = T(d); return drive(mix((wood(.3, 165 * v, .04), .7), (thump(.3, 118, 60, .02, .05, 2.3), .7), (stick(.4, 40, 74 * v, [230, 380, 620, 1010], bump(.4, .2, .08), .018), .5, .02), (hiss(d, lambda t, f: bpg(lambda t: 560 + 1500 * np.exp(-((t - .3) / .14) ** 2), .5)(t, f) * band(f, 120, 9000)) * bump(d, .36, .14), 1), (bubbles(d, 80, bump(d, .5, .2) + .01, 260, 1900, .022), .7), (bubbles(d, 10, bump(d, .85, .08) + .001, 700, 2400), .3)), 1.3)
@sound(-10.5, 1, 32, over=5, bal=(26, 48, 20, 6), floor=-40)
def doorSlam(k): d = 1.5; return drive(mix((swish(.3, 80, 420, 200, .7, .2), .3), (thump(1.1, 108, 34, .04, .18, 3.1), 1.15, .12), (wood(.7, 84, .1), 1, .12), (wood(.5, 131, .06), .7, .126), (crack(.2, .004, 500, 9000, -2), .8, .12), (body(.6, 90, 900, .06), .8, .12), (metal(.4, 390, 10, 'bar', .2, 2, 2800), .2, .13), (wood(.4, 150, .05), .5, .33), (thump(.4, 110, 52, .02, .06, 2.4), .4, .33), (stick(.5, 60, 24, [230, 380, 640], dec(.5, .14, .01), .014), .15, .2), (rumble(1.2, .3, 30, 150), .4, .12), d=d), 2)
@sound(-11, 1, 32, over=5, bal=(20, 47, 25, 8), floor=-40)
def benchOver(k):
    d = 1.9; P = [(stick(.3, 60, 130, [240, 400, 660, 1080], seg(.3, (0, .4), (.24, 1), (.3, 0)), .015), .4)]
    for x, a, f in ((.26, 1, 118), (.36, .6, 160), (.55, .75, 131), (.78, .35, 175), (1.02, .2, 150)): P += [(wood(.4, f, .06), a, x), (thump(.4, f, 48, .022, .07, 2.7), a * .9, x), (crack(.1, .002, 700, 8000, -2), a * .6, x)]
    for x in r.uniform(.3, 1.3, 9): P.append((wood(.2, r.uniform(420, 800), .018), r.uniform(.12, .35), x))
    for x in (.34, .5, .9): P.append((ironring(.35, r.uniform(1400, 2200), .25), .12, x))
    return drive(mix(*P, (bubbles(d, 40, bump(d, .55, .2) + .001, 400, 2600), .2), (chips(d, 30, .28, .2, 900, 5000), .2), d=d), 1.8)
@sound(-16.5, 2, 32, over=1, bal=(8, 42, 36, 14))
def net(k): d = [.72, .65][k]; return drive(mix((swish(d, 300, 1500, 420, .32, .17, .8) * (1 + .5 * slow(d, 50)), 1), (rope_(d, 120, 60, bump(d, d * .3, d * .16)), .4), (mix(*[(rock(.08, r.uniform(700, 1300), .006), r.uniform(.3, 1), x) for x in r.uniform(.38, .55, 7)], d=d), .5), (thump(.3, 105, 58, .02, .045, 2.2), .5, .42)), 1.3)
@sound(-13.5, 1, 32, over=2, bal=(18, 44, 26, 12), floor=-40, fout=.3)
def fireLight(k): d = 1.7; e = seg(d, (0, 0), (.12, 1), (.5, .6), (d, 0)); return drive(mix((hiss(d, lambda t, f: lpg(lambda t: 500 + 3600 * np.exp(-((t - .12) / .13) ** 2) + 500, 1)(t, f) * (np.maximum(f, 50) / 300) ** -.4 * band(f, 45, 11000)) * e * (1 + .4 * slow(d, 19)), 1), (thump(.5, 88, 42, .05, .11, 2.4), .7, .06), (cracks_(d, 50, .1, .5), .5)), 1.5)
def cracks_(d, n, t0, sp):
    o = np.zeros(int(round(d * SR)))
    for t in t0 + r.exponential(sp, n): put(o, crk() * r.exponential(.4), int(t * SR)) if t < d - .03 else None
    return o
@sound(-15, 1, 32, over=1, bal=(8, 34, 36, 22), floor=-40, fout=.3)
def fireOut(k): d = 1.6; return mix((hiss(d, lambda t, f: bpg(lambda t: 1400 + 4200 * np.exp(-t / .3), .5)(t, f) * band(f, 200, 13000)) * dec(d, .4, .02) * (1 + .3 * slow(d, 30)), 1), (splashS(0), .6), (cracks_(d, 26, .05, .3), .5), (thump(.3, 120, 58, .03, .06, 2.2), .6))
@sound(-18, 3, 40, bal=(5, 42, 40, 13))
def cup(k): v = [1, 1.1, .92][k]; d = .3; return mix((wood(d, 390 * v, .024), 1), (wood(d, 520 * v, .018), .5, .012), (crack(d, .0014, 1200, 8000), .4), (bubbles(d, 8, dec(d, .08), 700, 2200), .35, .03), (thump(.12, 190, 110, .01, .018, 2), .5))
@sound(-18, 3, 32, bal=(4, 46, 38, 12))
def eat(k): v = [1, 1.1, .92][k]; d = .62; bite = lambda: mix((noise(.16, 350, 4200, -3) * dec(.16, .022, .004) * (1 + .8 * slow(.16, 110)), 1), (chips(.16, 22, .004, .03, 700, 3800, .004), .7), (body(.16, 180, 700, .02), .5)); return mix((bite(), 1), (bite(), .6, .17 * v), (bite(), .5, .33 * v), (bubbles(.2, 5, dec(.2, .05), 280, 600, .03), .3, .42), d=d)
@sound(-13.5, 2, 32, over=2, bal=(18, 56, 21, 5))
def knock(k): v = [1, .94][k]; d = .95; q = lambda: mix((thump(.35, 125 * v, 62, .016, .055, 2.5), 1), (wood(.35, 112 * v, .055), 1), (crack(.1, .002, 600, 5000, -3), .4)); return drive(mix((q(), .9), (q(), 1, .23), (q(), .95, .46), d=d), 1.4)
@sound(-13.5, 1, 32, over=2, bal=(20, 52, 22, 6))
def door(k): d = 1.55; return drive(mix((wood(.3, 210, .03), .4), (stick(.9, 26, 62, [148, 240, 392, 640, 1050, 1720], pip(.9, 0, .9, .15, .3), .03), .7, .05), (thump(.6, 108, 40, .03, .11, 2.8), 1, .98), (wood(.5, 92, .08), .9, .98), (body(.4, 90, 700, .05), .6, .98), (metal(.3, 430, 10, 'bar', .15, 2, 2800), .15, 1.0), d=d), 1.6)
@sound(-13.5, 2, 24, over=1, bal=(6, 66, 25, 3), floor=-42, fout=.5)
def horn_(k):
    d = [3.0, 2.4][k]; f = [110, 98][k]; g = segx(d, (0, f * .9), (.16, f), (d * .42, f), (d * .47, f * 1.5), (d - .4, f * 1.5), (d, f * 1.38)) * (1 + .004 * np.sin(2 * np.pi * 4.4 * T(d)) * np.clip(T(d) - .4, 0, 1)); e = pip(d, 0, d, .16, .5) * (1 - .45 * bump(d, d * .445, .03)); x = saw(g, n=30, tilt=.7); return tail(lp(lp(x * e, 1250), 2000) + .015 * noise(d, 300, 3000) * e, 3.0, .85, 90, 1700, .09, 1.7)
def crowd_f(d, a, b, c): return lambda i: (segx(d, (0, a), (d * .3, b), (d, c)) * (1 + .02 * slow(d, 5)) * r.uniform(.92, 1.1), pip(d, r.uniform(0, .1), d * r.uniform(.7, .92), .06, d * .35))
@sound(-13.5, 2, 32, over=2, bal=(2, 48, 41, 9), floor=-40, fout=.3)
def cheer(k): d = [2.2, 1.8][k]; return tail(drive(mix((folk(d, 15, crowd_f(d, 1.2, 1.75, 1.15), (0, 'e'), (.3, 'a'), (d, 'e'), f=(115, 290)), 1), (noise(d, 600, 6000, -2) * pip(d, .05, d, .2, d * .6), .10), *[(leather(.08, r.uniform(1, 1.6)), r.uniform(.1, .3), x) for x in r.uniform(.3, d - .3, 16)], d=d), 1.4), 1.0, .3, 120, 4000, .01, .5)
@sound(-14.5, 2, 32, over=2, bal=(2, 52, 38, 8), floor=-40, fout=.3)
def laughCrowd(k):
    d = [2.1, 1.7][k]
    def L(i):
        e = np.zeros(int(round(d * SR))); p = np.ones_like(e); a = r.uniform(0, .3); w = r.uniform(.15, .21)
        for j in range(int(r.integers(5, 9))): e = np.maximum(e, pip(d, a, a + w * .72, .02, .07) * (1 - .09 * j)); p += .22 * bump(d, a + .03, .04); a += w * r.uniform(.94, 1.08)
        return p * segx(d, (0, 1.45), (d, .9)), e
    return tail(drive(folk(d, 8, L, (0, 'a'), (d * .5, 'e'), (d, 'a'), f=(110, 270), late=.55), 1.1), .9, .28, 120, 4000, .01, .5)
@sound(-17, 1, 32, over=1, bal=(1, 36, 48, 15), floor=-40)
def gasp(k): d = .8; o = np.zeros(int(round(d * SR))); [put(o, one(hiss(.5, lambda t, f: (bpg(lambda t: q * (1 + .5 * t), 3)(t, f) + .6 * bpg(lambda t: q * 2.4, 4)(t, f)) * band(f, 300, 9000)) * pip(.5, 0, .34, .05, .1)) * r.uniform(.5, 1), int(r.uniform(0, .13) * SR)) for q in r.uniform(700, 1250, 9)]; return tail(mix((o, 1), (folk(d, 5, lambda i: (segx(d, (0, 1.4), (.25, 2)), pip(d, 0, .26, .04, .12) * .5), (0, 'a'), (d, 'a'), f=(140, 280), late=.1), .22)), .8, .25, 200, 5000, .01, .4)

# ---------------------------------------------------------------- the display: bone, wood and a small drum; nothing that beeps
def pluck(d, f, t60=1.2, bright=1., hit=.0008): k = np.arange(1, 22); q = f * k * np.sqrt(1 + .00035 * k * k); a = np.abs(np.sin(np.pi * k * .13)) / k ** (1.25 - .35 * bright) + .015; return tones(d, q, a, t60 / 6.9 / (1 + .24 * (k - 1)), hit) + .12 * crack(d, .0015, 800, 6000)                    # a lyre string
@sound(-23, 1, 48, bal=(0, 26, 56, 18))
def uiTick(k): d = .07; return mix((tones(d, [1240, 2010, 3280, 4900], [1, .7, .4, .2], [.007, .005, .004, .003], .0002), 1), (crack(d, .0007, 1800, 9000), .4), (thump(d, 360, 220, .004, .008, 1.6), .5))
@sound(-19, 1, 40, bal=(6, 46, 38, 10), floor=-40, fout=.16)
def uiOk(k): d = .55; return mix((wood(.15, 300, .025), .8), (thump(.15, 160, 92, .01, .022, 2.2), .7), (pluck(d, 293.7, .6), .6, .01), (pluck(d, 440, .6), .55, .06))
@sound(-20.5, 1, 40, bal=(6, 50, 36, 8), floor=-40, fout=.14)
def uiBack(k): d = .42; return mix((wood(.15, 240, .025), .9), (thump(.15, 140, 80, .01, .022, 2.2), .7), (pluck(d, 220, .45), .55, .01))
@sound(-18, 1, 32, bal=(8, 50, 34, 8), floor=-40, fout=.2)
def goal(k): d = 1.7; return mix((skin(.7, 98, .1, .5), .7), (pluck(d, 293.7, 1.5), .8, .02), (pluck(d - .2, 440, 1.5), .75, .16), (pluck(d - .4, 587.3, 1.5), .6, .3), d=d)
@sound(-18, 1, 32, bal=(8, 52, 33, 7), floor=-42, fout=.3)
def save(k): d = 2.3; return mix((skin(.8, 82, .12, .5), .7), *[(pluck(d - x, f, 2., .8), a, x) for f, a, x in ((146.8, .8, .02), (220, .6, .12), (293.7, .6, .24), (329.6, .5, .38), (440, .5, .54))], (lp(saw(np.full(int(round(d * SR)), 146.8), n=16, tilt=1.2), 900) * pip(d, .1, d, .6, 1.2), .16), d=d)
@sound(-16, 1, 32, over=1, bal=(18, 54, 23, 5), floor=-42, fout=.3)
def fail(k): d = 2.3; return drive(mix((skin(1.1, 62, .2), 1), (pluck(d, 220, 1.6, .7), .6, .05), (pluck(d - .25, 174.6, 1.6, .7), .6, .25), (pluck(d - .5, 146.8, 1.8, .7), .7, .47), (skin(1, 58, .2), .6, .5), (lp(saw(segx(d, (0, 110), (d, 98)), n=18, tilt=1), 700) * pip(d, .1, d, .5, 1.3), .25), d=d), 1.3)
@sound(-10.5, 1, 32, over=2.5, bal=(38, 48, 13, 1), floor=-44, fout=.4, post=3)
def step9(k): d = 1.9; return drive(mix((skin(d, 56, .34, .5), 1), (thump(d, 84, 38, .05, .4, 5), .9), (thump(d, 168, 76, .05, .22, 3), .5), (lp(thump(.9, 62, 34, .05, .16, 2.6), 300), .4, .25), (body(d, 50, 260, .1), .4), (rumble(d, .5, 28, 110, .02), .25)), 3.4)

@sound(-15.5, 1, 32, over=2, bal=(3, 52, 38, 7), floor=-40, fout=.3)
def bowNote(k):
    """One low bowed G, for A.step() in js/audio.js, which turns it into the notes of the tune."""
    d = 2.9; f = segx(d, (0, 190), (.05, 196), (d, 196)); g = np.clip(1 + .3 * slow(d, 55), .2, 2); e = pip(d, 0, d, .09, 2.2); x = sum(saw(f * q * (1 + .002 * slow(d, 6) + .0018 * slow(d, 70)), n=44, tilt=.95) * a for q, a in ((1, 1), (1.002, .45))); return mix((pk(pk(lp(x, 2600), 520, 1.4, 4), 980, 2, 4) * g * e, 1), (noise(d, 700, 7000, -2) * e * g * (.4 + 1.5 * np.exp(-T(d) / .08)), .10))

# ---------------------------------------------------------------- places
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
def far(x, fc=1200, t60=1.5, w=.8): keep = CIRC[0]; CIRC[0] = False; y = lp(lp(tail(x, t60, w, 80, 3000, .05), fc), fc * 1.5); CIRC[0] = keep; return y
def plain(f, *a, **k):
    """Makes a short sound in the middle of making a loop."""
    keep = CIRC[0]; CIRC[0] = False; y = f(*a, **k); CIRC[0] = keep; return y
def howl(n, f0, k, span, q=11, a=(1, 4)): w = cslow(512, *a); g = np.arange(512) / 512; I = lambda u: np.interp(u, g, w, period=1); return chiss(n, lambda u, f: bpg(lambda u: f0 * 2 ** (span * I(u)), q)(u, f) * np.clip(.55 + .45 * I(u), .06, 2), 2048) * k
@sound(-16, 1, 24, 6.144, bal=(16, 44, 28, 12))
def amSea(n):
    u = np.arange(n) / n; s = lambda p: np.clip(.5 + .5 * np.sin(2 * np.pi * (2 * u + p)), 0, 1) ** 2.2; k = .3 + .7 * s(0) + .2 * np.clip(np.sin(2 * np.pi * (3 * u + .3)), 0, 1); w = lambda q, p: .5 + .5 * np.sin(2 * np.pi * (2 * q + p)); return cnoise(n, 34, 190, -2) * .22 * (.5 + .5 * s(.1)) + chiss(n, lambda q, f: bpg(lambda q: 300 * 3.4 ** w(q, 0), .55)(q, f) * band(f, 80, 8000)) * .5 * k + chiss(n, lambda q, f: band(f, 1500, 11000) * (f / 3000 + .01) ** -.5) * .15 * (.2 + .8 * s(-.14)) + cbub(n, 800, 300, 2200, .016) * .07
@sound(-18, 1, 24, 6.144, bal=(16, 50, 27, 7))
def amWind(n): return chiss(n, lambda u, f: band(f, 60, 7000) * (np.maximum(f, 60) / 300) ** -.8) * .4 * np.clip(1 + .25 * cslow(n, 1, 5), .3, 2) + howl(n, 430, .8, .4, 5) + howl(n, 690, .35, .35, 9) + cnoise(n, 1500, 7000, -2) * .02
@sound(-14, 1, 24, 8.192, bal=(26, 48, 20, 6))
def amStorm(n):
    o = chiss(n, lambda u, f: band(f, 50, 8000) * (np.maximum(f, 50) / 300) ** -.75) * .5 * np.clip(1 + .25 * cslow(n, 2, 9), .3, 2) + cnoise(n, 26, 120, -3) * .10 * (1 + .35 * cslow(n, 1, 6)) + howl(n, 260, .8, .4, 9) + howl(n, 440, .5, .4, 12)
    for a, dst, sd in ((.12, 1500, 61), (.55, 2100, 62)): put(o, one(plain(sky, dst, 5.5, seed=sd)) * plain(pip, 5.5, 0, 5.5, .05, 2.5) * 1.1, int(a * n))
    return o + cgr(n, 900, lambda: noise(.005, r.uniform(900, 3000), 11000) * np.exp(-T(.005) / .0009)) * .16
@sound(-16, 1, 32, 4.096, over=9, bal=(20, 46, 23, 11))
def amFire(n): return (cnoise(n, 40, 240, -2) * (1 + .4 * cslow(n, 20, 70)) + chiss(n, lambda u, f: band(f, 200, 7000) * (np.maximum(f, 100) / 500) ** -1) * .35 * (1 + .4 * cslow(n, 40, 120))) / 3.4 + cgr(n, 120, crk) * .17
@sound(-18, 1, 24, 6.144, over=4, bal=(5, 62, 28, 5))
def amHall(n):
    o = np.zeros(n)
    for i in range(16):                                                                                      # sixteen people who each say something we cannot make out, and wait, and say something else
        f0 = np.exp(r.uniform(np.log(95), np.log(210))); at = r.uniform(0, 1.5)
        while at < 6.1:
            d = r.uniform(.7, 1.9); m = int(d * r.uniform(4, 5.6)) + 1; e = np.zeros(int(round(d * SR))); w = [(0, 'm')]
            for j in range(m): a = d * j / m; e = np.maximum(e, plain(pip, d, a, a + d / m * r.uniform(.75, 1.05), .03, .06) * r.uniform(.4, 1)); w.append((a + .3 * d / m, 'aeouin'[r.integers(6)]))
            x = plain(growl, d, f0 * plain(segx, d, (0, r.uniform(1, 1.25)), (d * .4, r.uniform(.95, 1.3)), (d, .8)) * (1 + .03 * plain(slow, d, 4)), plain(mouth, d, *w, (d, 'm'), k=r.uniform(.95, 1.15)), e, .1); put(o, one(x) * r.uniform(.25, 1), int(at * SR)); at += d + r.uniform(.2, 1.6)
    o = lp(o, 1900) ; q = np.zeros(n)
    for _ in range(9): put(q, plain(wood, .25, r.uniform(380, 640), .02) * r.uniform(.2, .8), r.integers(n))
    for _ in range(4): put(q, plain(wood, .3, r.uniform(120, 190), .05) * r.uniform(.4, .9), r.integers(n))
    return o / np.std(o) + q / np.max(np.abs(q)) * .9 + cnoise(n, 60, 420, -2) * .16 + cgr(n, 60, crk) * .25
@sound(-20, 1, 24, 8.192, over=4, bal=(10, 50, 31, 9))
def amFog(n):
    o = cnoise(n, 50, 500, -3) * .10 * (1 + .3 * cslow(n, 1, 4)) + chiss(n, lambda u, f: band(f, 300, 4000) * (np.maximum(f, 100) / 600) ** -1) * .05
    for i in range(7): d = r.uniform(.7, 1.2); put(o, one(plain(bubbles, d, 46, plain(bump, d, d * .4, d * .2) + .01, 240, 1300, .026)) * r.uniform(.3, .6) + plain(hiss, d, lambda t, f: bpg(lambda t: 480, .7)(t, f)) * plain(bump, d, d * .4, d * .2) * .10, int((i + r.uniform(0, .6)) / 7 * n))
    def drop(f): d = .3; t = T(d); return np.sin(2 * np.pi * (f * t + f * 4 * t * t)) * np.exp(-t / .022) * (1 - np.exp(-t / .0008))
    for i in range(9): put(o, far(drop(r.uniform(700, 1500)), 3500, .9, .5) * r.uniform(.3, .8), r.integers(n))
    for at in (.2, .68): d = 1.5; put(o, one(far(stick(d, 14, 34, [190, 310, 505, 830, 1360], plain(pip, d, 0, d, .4, .6), .03, .5), 1500, 1.4, .7)) * .42, int(at * n))
    return o
@sound(-20, 1, 24, 8.192, over=3, bal=(20, 52, 22, 6))
def amCave(n):
    o = cnoise(n, 34, 150, -3) * (1 + .3 * cslow(n, 1, 5)) * .3; fr = rfftfreq(n, 1 / SR)
    for f, a in ((110, 1), (165, .8), (247, .5), (392, .3)): o += irfft(rfft(cnoise(n, f * .6, f * 1.7)) / np.sqrt(1 + (14 * (fr / f - f / np.maximum(fr, 1))) ** 2), n) * a * (1 + .5 * cslow(n, 1, 4))
    def drop(f): d = .3; t = T(d); return np.sin(2 * np.pi * (f * t + f * 4 * t * t)) * np.exp(-t / .02) * (1 - np.exp(-t / .0008))
    for i in range(6): put(o, far(drop(r.uniform(800, 1700)), 5000, 2, .9) * r.uniform(.5, 1.3), r.integers(n))
    return o + chiss(n, lambda u, f: band(f, 500, 5000) * (np.maximum(f, 100) / 700) ** -1.1) * .08 * (1 + .25 * cslow(n, 1, 4))
@sound(-19, 1, 32, 6.144, bal=(5, 38, 42, 15))
def amSnow(n): g = np.clip(.8 + .5 * cslow(n, 1, 6), .1, 2.2); return howl(n, 620, .7, .45, 7) + howl(n, 1050, .35, .4, 14) + chiss(n, lambda u, f: band(f, 90, 5000) * (np.maximum(f, 60) / 300) ** -.7) * .3 + chiss(n, lambda u, f: band(f, 2500, 11000)) * .12 * g + cgr(n, 700, lambda: noise(.003, 3000, 13000) * np.exp(-T(.003) / .0005)) * .12 * g
@sound(-20, 1, 24, 8.192, over=5, bal=(20, 48, 25, 7))
def amIce(n):
    o = chiss(n, lambda u, f: band(f, 60, 6000) * (np.maximum(f, 60) / 300) ** -.9) * .22 * np.clip(1 + .3 * cslow(n, 1, 5), .2, 2) + howl(n, 540, .25, .4, 8)
    for i in range(5): put(o, one(far(chirp(1.2, r.uniform(2500, 5500), r.uniform(90, 200), r.uniform(.03, .07), r.uniform(.15, .3)), 2600, 2.2, 1.0)) * r.uniform(.25, .8), int((i + r.uniform(0, .7)) / 5 * n))
    for at in (.33, .8): put(o, one(far(thump(1.8, 66, 34, .12, .35, 2.2), 500, 2, .8)) * .8, int(at * n))
    return o
@sound(-14.5, 1, 32, 2.048, over=4, bal=(26, 44, 22, 8))
def wheels(n):
    o = cnoise(n, 30, 170, -2) * .30 * np.clip(1 + .4 * cslow(n, 6, 30), .2, 2) + chiss(n, lambda u, f: band(f, 120, 7000) * (np.maximum(f, 100) / 400) ** -.9) * .28 * np.clip(1 + .3 * cslow(n, 8, 40), .2, 2)
    for i in range(14): put(o, mix((plain(wood, .16, r.uniform(150, 215), .03), 1), (plain(thump, .16, 120, 62, .012, .035, 2.4), .9), (plain(crack, .1, .002, 600, 5000, -3), .3)) * (.42 if i % 7 == 0 else .2) * r.uniform(.7, 1.1), int((i + r.uniform(-.1, .1)) / 14 * n))
    for i in range(3): put(o, one(plain(stick, .4, 50, 90, [340, 560, 930, 1500], plain(bump, .4, .2, .09), .014)) * .16, int((i + .4) / 3 * n))
    return o + cosc(n, hz(n, 61), [(k, 1 / k) for k in range(1, 20)], .4 * cslow(n, 3, 12)) * .10

# ---------------------------------------------------------------- weather, near and far
@sound(-9, 1, 24, over=9, bal=(32, 42, 20, 6), floor=-40, fout=.5)
def thunder1(k): d = 4.0; t = T(d); x = one(sky(260, d, 2600, seed=5)); return drive(mix((np.sign(x) * np.abs(x) ** .7 * np.exp(-t / 2.4), 1), (crack(d, .006, 300, 9000), .5), (thump(d, 96, 28, .07, .34, 3), .8), (rumble(d, 1.5, 26, 170, .12, 4), .7)), 1.8)
@sound(-12, 1, 24, over=7, bal=(36, 50, 12, 2), floor=-40, fout=.7)
def thunder2(k): d = 4.8; x = one(sky(1100, d, 3000, seed=12)); return drive(mix((np.sign(x) * np.abs(x) ** .8 * pip(d, 0, d, .03, 2.5), 1), (rumble(d, 2.2, 28, 190, .3, 3.2), .75)), 1.6)
@sound(-16, 1, 24, over=5, bal=(38, 54, 7, 1), floor=-42, fout=1.)
def thunder3(k): d = 5.2; x = one(sky(3200, d, 3600, seed=33)); return drive(mix((lp(x, 420) * pip(d, 0, d, .4, 3), .7), (noise(d, 30, 240, -2) * pip(d, 0, d, .8, 3.2) * np.clip(.6 + .6 * slow(d, 2.6), .05, 2), 1)), 1.4)
@sound(-12, 1, 24, over=4, bal=(36, 50, 13, 1), floor=-42, fout=1.)
def distant(k):
    """The hammer landing on something that is not land, over the edge of the world; and then what it hit, turning over."""
    d = 5.6; g = segx(d, (0, 30), (2.6, 46), (d, 31)); low = lp(np.tanh((saw(g, n=22, tilt=.8) + .7 * saw(g * 1.007, n=22, tilt=.8)) * 1.2), 360) * pip(d, 1.1, d, 1.3, 2.4) * (1 + .3 * slow(d, 5)); return tail(drive(mix((lp(thump(2, 86, 30, .08, .4, 3), 500), 1), (lp(ironring(2.4, 311, 2), 900), .16, .02), (low, .7), (noise(d, 26, 150, -2) * pip(d, .2, d, 1.5, 2.6) * (1 + .4 * slow(d, 4)), .5)), 1.6), 3.2, .7, 40, 800, .15, 1.2)
@sound(-14, 1, 24, over=3, bal=(20, 62, 16, 2), floor=-42, fout=.8)
def snore(k):
    d = 5.6; f = seg(d, (0, 21), (.8, 17), (1.9, 25), (2.3, 27), (d, 20)) * (1 + .07 * slow(d, 9)); ph = np.cumsum(f) / SR % 1; fl = np.exp(-ph * 4.2) + .06; inn = seg(d, (0, 0), (.3, .5), (1.6, 1), (2.15, .85), (2.32, 0), (d, 0)); out = seg(d, (0, 0), (2.7, 0), (3.2, .8), (3.9, .6), (d, 0)); s = noise(d, 45, 2600, -5) * fl
    a = pk(pk(bp(s, [230, 205][k], .8), 120, 2, 9), [520, 470][k], 4, 9) * inn; w = hiss(d, lambda t, g: bpg(lambda t: 260 + 520 * np.exp(-((t - 3.3) / .5) ** 2), .6)(t, g) * band(g, 60, 5000)) * out * (1 + .15 * slow(d, 8)); return tail(drive(mix((a, 1), (w, .5), (thump(.7, 74, 36, .05, .14, 2.4), .3, 2.3)), 1.5), 2.8, .55, 45, 1300, .12, 1.6)

# ---------------------------------------------------------------- making them
def turn(db): return min(1.8, 10 ** (db / 20))                                                                # the game plays them louder than full scale and holds them with a compressor: up to a point
def make(name, k=0):
    """One take, finished: (samples at 32 kHz, seconds, loop start, loop end, how much to turn it up)."""
    global r; f, lv, takes, kbps, loop, o = S[name]; r = np.random.default_rng(zlib.crc32((name + str(k)).encode())); CIRC[0] = bool(loop)
    if loop:
        n = ring(loop); x = f(n); x = x - x.mean(); b = rfft(x); q = rfftfreq(n, 1 / SR); x = irfft(b * band(q, 28, 16000, .3), n); x = one(balance(x, o['bal'])) if 'bal' in o else one(x); over = o.get('over', 3); y = np.concatenate([x, x, x]) * 10 ** (over / 20); y = limit(y)[n:2 * n]; y = cdown(y); y = y - y.mean(); y = y / np.max(np.abs(y)) * .89; L = loud(np.r_[y, y], .4); m = int(.08 * OUT); CIRC[0] = False
        return np.concatenate([y[-m:], y, y[:m]]), (len(y) + 2 * m) / OUT, m / OUT, (m + len(y)) / OUT, turn(lv - L)
    x = f(k); x = balance(x, o['bal']) if 'bal' in o else x; over = o.get('over', 1.5); more = 1.5; post = 'bal' in o and o.get('post', 8)
    for _ in range(5):
        z = squash(x, over); z = limit(one(balance(z, o['bal'], post)) * 10 ** (more / 20), rel=.012) if post else z     # holding a blow down takes the front off it: put that back, and let go of it fast
        y = finish(z, o.get('floor', -36), o.get('fin', .0003), o.get('fout', .07)); L = loud(y); gap = lv - L
        if gap < 3.6: break
        if post and more < 9: more = min(9, more + gap - 2.4)
        elif over < 9.5: over = min(9.5, over + gap - 1.5)
        else: break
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
