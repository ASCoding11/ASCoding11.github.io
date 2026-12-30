"""cut.py: the small audio workshop the pack builder uses (numpy, scipy, ffmpeg).

Load a recording, find the separate hits in it, trim, filter, level, and join clips into one file with an index.
Levels are measured with the K-weighting of ITU-R BS.1770 over 100 ms, so "as loud as" means to an ear, not to a meter.
"""
import json, subprocess, functools, numpy as np
from scipy import signal as S
SR = 44100
rng = np.random.default_rng(7)

@functools.lru_cache(maxsize=6)
def _load(f, ch):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-map', '0:a:0', '-af', 'aresample=%d:resampler=swr:filter_size=64' % SR, '-ac', str(ch), '-f', 'f32le', '-'], capture_output=True)
    x = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    if not len(x): raise SystemExit('cannot read ' + f + ' ' + r.stderr.decode()[-200:])
    return x.reshape(-1, ch)
def load(f, ch=1): return _load(f, ch).copy()

def db(v): return 20 * np.log10(max(v, 1e-9))
def filt(x, kind, hz, order=2):
    return S.sosfilt(S.butter(order, np.array(hz) / (SR / 2), kind, output='sos'), x, axis=0)
def shelf(x, hz, gain, high=False):
    A = 10 ** (gain / 40); w = 2 * np.pi * hz / SR; c, al = np.cos(w), np.sin(w) / 2 * np.sqrt(2); k = 2 * np.sqrt(A) * al; s = -1 if high else 1
    b = [A * ((A + 1) - s * (A - 1) * c + k), s * 2 * A * ((A - 1) - s * (A + 1) * c), A * ((A + 1) - s * (A - 1) * c - k)]
    a = [(A + 1) + s * (A - 1) * c + k, -s * 2 * ((A - 1) + s * (A + 1) * c), (A + 1) + s * (A - 1) * c - k]
    return S.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)
def kweight(x): return filt(shelf(x, 1650, 4, True), 'highpass', 38)
def loud(x, win=.1):
    """the loudest `win` seconds, in LUFS (short clips are measured over their own length)"""
    y = (kweight(x) ** 2).sum(1); n = min(len(y), int(win * SR)); c = np.concatenate([[0], np.cumsum(y)])
    return -0.691 + 10 * np.log10(((c[n:] - c[:-n]).max() / n) + 1e-12)
def average(x):
    """the loudness of a whole piece, in LUFS, as broadcasters measure it (0.4 s blocks, the quiet ones left out)"""
    y = (kweight(x) ** 2).sum(1); n, h = int(.4 * SR), int(.1 * SR); c = np.concatenate([[0], np.cumsum(y)]); i = np.arange(0, max(1, len(y) - n), h); b = (c[np.minimum(i + n, len(y))] - c[i]) / n; b = b[b > 10 ** ((-70 + .691) / 10)]
    return -0.691 + 10 * np.log10(b[b > b.mean() * .1].mean() + 1e-12) if len(b) else -99.
def env(x, ms=5):
    h = int(SR * ms / 1000); m = np.abs(x).max(1); m = m[:len(m) // h * h].reshape(-1, h); return 20 * np.log10(np.sqrt((m ** 2).mean(1)) + 1e-7)

def onsets(x, jump=9, floor=24, gap=.08):
    e = env(x); out = []; last = -1e9; top = e.max()
    for i in range(2, len(e)):
        if e[i] > top - floor and e[i] - e[max(0, i - 5):i].min() > jump and (i - last) * .005 > gap: out.append(i * .005); last = i
    return out
def hits(x, n, dur, lead=.004, gap=.15, a=0, b=None, floor=20, spread=8):
    """the n cleanest separate hits between a and b seconds: loud enough, alone (nothing else starts before they are over), quiet before"""
    b = b or len(x) / SR; e = env(x); on = onsets(x, floor=floor, gap=min(gap, .1)); c = []
    for i, t in enumerate(on):
        if t < a or t + dur > b: continue
        nxt = on[i + 1] if i + 1 < len(on) else 1e9; prv = on[i - 1] if i else -1e9
        k = int(t / .005); peak = e[k:k + 20].max(); before = e[max(0, k - 14):max(1, k - 2)].mean()
        c.append((min(nxt - t, dur) / dur * 14 + min(t - prv, gap) / gap * 6 + min(peak - before, 40) * .35 - abs(peak - np.median(e[e > e.max() - 14])) * .5, t))
    c.sort(reverse=True); got = []
    for s, t in c:
        if len(got) < n and all(abs(t - g) > max(gap, dur * .6) for g in got): got.append(t)
    return [max(0, t - lead) for t in sorted(got)]
def take(x, t, dur, fi=.002, fo=None):
    s = int(max(0, t) * SR); y = x[s:s + int(dur * SR)].copy(); y -= y.mean(0) * 0
    fo = dur * .35 if fo is None else fo; i, o = max(1, int(fi * SR)), min(len(y), max(1, int(fo * SR)))
    y[:i] *= np.linspace(0, 1, i)[:, None]; y[-o:] *= (np.cos(np.linspace(0, np.pi, o)) * .5 + .5)[:, None]; return y
def level(y, lufs=-16, peak=-1.5, win=.1):
    """to a loudness; peaks that would go over are rounded off by at most 6 dB (a gun's first millisecond), then the clip is held under `peak`"""
    y = y * 10 ** ((lufs - loud(y, win)) / 20); p = np.abs(y).max(); c = 10 ** (peak / 20)
    if p > c * 2: y *= c * 2 / p
    if p > c: k = .5 * c; m = np.abs(y); y = np.where(m <= k, y, np.sign(y) * (k + (c - k) * np.tanh((m - k) / (c - k))))
    return y
def drive(y, d): p = np.abs(y).max(); return np.tanh(y / p * d) / np.tanh(d) * p
def pitch(y, r):
    n = int(len(y) / r); return np.stack([np.interp(np.arange(n) * r, np.arange(len(y)), y[:, c]) for c in range(y.shape[1])], 1)
def ops(y, o):
    for k, v in o.items():
        if k == 'hp': y = filt(y, 'highpass', v)
        elif k == 'lp': y = filt(y, 'lowpass', v)
        elif k == 'low': y = shelf(y, v[0], v[1])
        elif k == 'high': y = shelf(y, v[0], v[1], True)
        elif k == 'drive': y = drive(y, v)
        elif k == 'pitch': y = pitch(y, v)
        elif k == 'rev': y = y[::-1].copy()
        elif k == 'ir': y = conv(y, room(v))
    return y

# ------------------------------------------------------------------ places: the echo of a street, a park, a room
def conv(y, h):
    ch = max(y.shape[1], h.shape[1]); y = np.repeat(y, ch, 1) if y.shape[1] < ch else y; return np.stack([S.fftconvolve(y[:, c], h[:, min(c, h.shape[1] - 1)]) for c in range(ch)], 1)
@functools.lru_cache(maxsize=None)
def room(kind):
    """a stereo echo worked out from the place: a street is two walls 24 m apart with the crossings 80 m off, so a sound slaps back and forth; a park is one far tree line and hills of buildings; a room is small and dull"""
    r = np.random.default_rng(3); n = int(SR * 3.2); h = np.zeros((n, 2))
    def put(t, g, pan, hz):
        i = int(t * SR); L = int(.03 * SR)
        if i + L >= n: return
        g_ = r.standard_normal(L) * np.exp(-np.arange(L) / (L * .16)); g_[0] += 3; g_ = S.sosfilt(S.butter(1, min(.95, hz / (SR / 2)), output='sos'), g_)
        h[i:i + L, 0] += g_ * g * np.sqrt((1 - pan) / 2); h[i:i + L, 1] += g_ * g * np.sqrt((1 + pan) / 2)
    def wash(t0, t60, g, hz, up=.02):
        t = np.arange(n) / SR - t0; e = np.where(t > 0, np.minimum(1, t / up) * 10 ** (-3 * t / t60), 0); w = r.standard_normal((n, 2)) * e[:, None]; return S.sosfilt(S.butter(2, hz / (SR / 2), output='sos'), w, axis=0) * g
    if kind == 'street':
        a, b = 9., 15.; 
        for k in range(1, 9):
            for d, side in ((2 * a + (k - 1) * 48, -1), (2 * b + (k - 1) * 48, 1)): put(d / 343, 5 / d * .84 ** (2 * k), side * .7 / k, 7000 / k ** .7)
            put(k * 48 / 343, 4 / (k * 48) * .82 ** (2 * k), 0, 5200 / k ** .7)
        for d, p in ((160, .3), (165, -.5), (330, .2), (420, -.3)): put(d / 343, 1.6 / d, p, 1800)
        h += wash(.05, 1.5, .0075, 2600, .06)
    elif kind == 'open':
        for d, p in ((95, -.8), (140, .6), (230, -.2), (390, .5), (520, -.6)): put(d / 343, 1.5 / d, p, 1500)
        h += wash(.2, 2.4, .0032, 1100, .35)
    elif kind == 'room':
        for i in range(60): d = r.uniform(3, 26); put(d / 343, 1.1 / d * .9 ** (d / 4), r.uniform(-1, 1), 5200)
        h += wash(.008, .55, .035, 3600, .004)
    elif kind == 'hall':
        for i in range(60): d = r.uniform(14, 90); put(d / 343, 1.6 / d * .95 ** (d / 12), r.uniform(-1, 1), 5200)
        h += wash(.04, 2.6, .017, 3200, .03)
    elif kind == 'tunnel':
        for i in range(1, 40): put(i * 7.5 / 343, .11 * .9 ** i, (-1) ** i * .6, 4200 / i ** .3)
        h += wash(.02, 2.0, .022, 1900, .02)
    return h

# ------------------------------------------------------------------ joining clips into one file
class Pack:
    """clips after one another in one MP3 with silence between; the page finds the click at 0.05 s and corrects for the codec's delay"""
    def __init__(s, name, ch=1, rate='128k', gap=.06, hz=SR):      # hz: what the file holds (32000 for what js/audio.js decodes at 32 kHz anyway: more bits for what is left)
        s.name, s.ch, s.rate, s.gap, s.buf, s.i, s.t, s.hz = name, ch, rate, gap, [], {}, 0, hz
        m = np.zeros((int(.2 * SR), ch)); m[int(.05 * SR):int(.05 * SR) + 22] = .9; s._add(m)
    def _add(s, y): s.buf.append(y); s.t += len(y)
    def add(s, name, y, loop=0):
        if y.shape[1] != s.ch: y = y.mean(1, keepdims=True) if s.ch == 1 else np.repeat(y, 2, 1)
        e = [round(s.t / SR, 4), round(len(y) / SR, 4)] + ([round(loop, 5)] if loop else []); s.i.setdefault(name, []).append(e); s._add(y); s._add(np.zeros((int(s.gap * SR), s.ch)))
    def write(s, d):
        x = np.concatenate(s.buf); p = '%s/%s.mp3' % (d, s.name)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(s.ch), '-i', '-', '-ar', str(s.hz), '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', s.rate, '-write_xing', '0', p], input=x.astype(np.float32).tobytes(), check=True)
        return {'len': round(len(x) / SR, 2), 'clips': s.i}
def loop(x, t, dur, cross=1.5, pad=.12):
    """a piece that goes round without a seam: the end is faded into what came before the start (equal power), and a little of each end is repeated outside the loop so the codec has something to chew on"""
    s, n, c, p = int(t * SR), int(dur * SR), int(cross * SR), int(pad * SR); y = x[s:s + n].copy(); pre = x[s - c:s] if s >= c else x[s + n:s + n + c]
    w = np.linspace(0, np.pi / 2, c)[:, None]
    if s >= c: y[-c:] = y[-c:] * np.cos(w) + pre * np.sin(w)
    else: y[:c] = y[:c] * np.sin(w) + pre * np.cos(w)
    return np.concatenate([y[-p:], y, y[:p]]), n / SR
