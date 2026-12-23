"""Writes and plays all the music in Threeline: python music.py <cache folder> [names...]     (needs numpy, scipy, ffmpeg)
   Every note is written out below and every instrument is worked out here; nothing is sampled. A track is built on a circle, so note
   tails and the hall's echo run round into the start and the loop has no seam. Files go to assets/audio/mu_<name>.mp3.

   Three tunes over one set of chords, one for each hero: Marlow's is slow and low, Dez's trips over itself, Pip's climbs in steps. Each is
   heard alone in its own city. They were written to fit, and from the chapter where the three meet they are played at once.
   Every chapter has two layers of the same length: walking about, and the fighting that A.heat() brings in on top."""
import sys, os, zlib, numpy as np
from scipy import signal as sg
from scipy.fft import rfft, irfft, rfftfreq, next_fast_len
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pack, sfx
SR = 32000
r = np.random.default_rng(1)

# ---------------------------------------------------------------- notes
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(s):
    """'F#4' -> 66"""
    k = STEP[s[0]] + 12 * (int(s[-1]) + 1); return k + s.count('#') - s[1:].count('b')
def hz(m): return 440 * 2 ** ((np.asarray(m, float) - 69) / 12)
def tune(s, up=0): return [(None if a == '-' else midi(a) + up, float(b)) for a, b in (q.split(':') for q in s.replace('|', ' ').split())]    # 'D4:1.5 E4:.5 A4:2 | -:4'
def chords(s, up=0): return [([midi(a) + up for a in q.split(':')[0].split(',')], float(q.split(':')[1])) for q in s.replace('|', ' ').split()]    # 'D2,A2,F#3:4'

# ---------------------------------------------------------------- the things that sound
ROW, PH = 4, 2048
def source(tilt, odd=1., scat=0.):
    """One turn of a bright wave, dulled by degrees: row i keeps the overtones up to about 2^(i/4)."""
    q = np.random.default_rng(5); ph = q.random(140) * 6.283 * scat; T_ = []
    for i in range(7 * ROW + 1): R = 2 ** (i / ROW); k = np.arange(1, 129); a = k ** -float(tilt) * np.where(k % 2 == 0, odd, 1) / np.sqrt(1 + (k / R) ** 4) * (k <= max(2, 2.7 * R)); X = np.zeros(PH // 2 + 1, complex); X[1:129] = a * np.exp(1j * (ph[1:129] - np.pi / 2)); y = irfft(X, PH) * PH / 2; T_.append(np.r_[y, y[0]])
    return np.array(T_)
WAVE = dict(bow=source(.95, 1, 1), brass=source(.55, 1, .12), voice=source(1.35, 1, .5), reed=source(.8, .35), saw=source(1., 1, .3))
def look(W, ph, cut, f):
    """Reads a wave at phase ph (in turns), as bright as a filter at cut Hz would leave a note of f Hz."""
    p = (ph % 1) * PH; i = p.astype(np.int32); a = (p - i).astype(np.float32); c = np.clip(np.log2(np.maximum(cut / f, 1)) * ROW, 0, 7 * ROW - .001); j = c.astype(np.int32); b = (c - j).astype(np.float32); W = W.astype(np.float32); F = W.ravel(); k = j * (PH + 1) + i
    lo = F[k] * (1 - a) + F[k + 1] * a; k += PH + 1; return lo * (1 - b) + (F[k] * (1 - a) + F[k + 1] * a) * b
def wander(n, rate):
    k = max(4, int(n / SR * rate) + 4); y = r.standard_normal(k); return np.interp(np.arange(n) / n * (k - 1), np.arange(k), y)
def smooth(x, sec): w = np.hanning(max(3, int(sec * SR) | 1) + 2)[1:-1]; return sg.fftconvolve(np.pad(x, len(w) // 2, 'edge'), w / w.sum(), 'valid')
def seg(n, pts, bt):
    """A line through (beat, value) points."""
    p = np.array(pts, float); return np.interp(np.arange(n), p[:, 0] * bt, p[:, 1])
# how each player starts, stops, shakes and brightens: wave, players, detune (cents), attack, release, slide (s), shake (Hz, cents, after s), cut Hz quiet..loud, breath
PLAY = dict(
    violins=dict(w='bow', n=7, det=7, a=.13, rel=.20, gl=.05, vib=(5.7, 13, .2), cut=(1100, 6200), air=.035), violas=dict(w='bow', n=5, det=7, a=.16, rel=.24, gl=.05, vib=(5.3, 10, .25), cut=(800, 4600), air=.03), celli=dict(w='bow', n=5, det=6, a=.17, rel=.26, gl=.06, vib=(5.0, 9, .25), cut=(520, 3600), air=.03), basses=dict(w='bow', n=3, det=5, a=.16, rel=.24, gl=.05, vib=(4.6, 5, .3), cut=(300, 1800), air=.02),
    horn=dict(w='brass', n=1, det=2, a=.075, rel=.13, gl=.035, vib=(4.8, 5, .4), cut=(420, 2300), air=.012), horns=dict(w='brass', n=4, det=5, a=.05, rel=.11, gl=.028, vib=(4.8, 4, .4), cut=(420, 3000), air=.015), bones=dict(w='brass', n=3, det=5, a=.04, rel=.10, gl=.045, vib=(4.6, 3, .4), cut=(380, 3600), air=.012), trumpets=dict(w='brass', n=3, det=5, a=.03, rel=.08, gl=.02, vib=(5.2, 7, .35), cut=(800, 6400), air=.012), tuba=dict(w='brass', n=1, det=2, a=.05, rel=.12, gl=.04, vib=(4, 2, .5), cut=(240, 1100), air=.01),
    men=dict(w='voice', n=8, det=10, a=.24, rel=.38, gl=.08, vib=(5.2, 20, .35), cut=(1500, 4200), air=.07), women=dict(w='voice', n=8, det=11, a=.24, rel=.38, gl=.08, vib=(5.5, 24, .3), cut=(1900, 5200), air=.08), pulse=dict(w='saw', n=3, det=9, a=.004, rel=.05, gl=.004, vib=(5, 0, 1), cut=(260, 2600), air=0), sub=dict(w='voice', n=1, det=0, a=.06, rel=.12, gl=.03, vib=(5, 0, 1), cut=(70, 210), air=0))
class Song:
    """A loop of so many bars. Everything is laid on named buses; a bus has a colour, a place in the hall and a loudness."""
    def __init__(s, name, bpm, bars, beats=4):
        global r; HELD.clear(); r = np.random.default_rng(zlib.crc32(name.encode())); sfx.r = np.random.default_rng(zlib.crc32(name.encode()) + 1); s.name, s.bpm, s.bars, s.beats = name, bpm, bars, beats; s.bt = 60 / bpm * SR; s.n = int(round(bars * beats * s.bt)); s.bus = {}; s.tunes = {}; s.hits = []
    def at(s, bar, beat=1.): return (bar - 1) * s.beats + beat - 1                                                            # bars and beats are counted from 1
    def lay(s, bus, x, beat, gain=1., pan=0., late=0.):
        """Adds a sound (mono, or two rows) at a beat; what runs over the end goes on at the beginning."""
        o = s.bus.setdefault(bus, np.zeros((2, s.n), np.float32)); x = np.atleast_2d(x); a = (pan + 1) * np.pi / 4; g = (np.cos(a) * 1.414 * gain, np.sin(a) * 1.414 * gain); i = int(round(beat * s.bt + late * SR)) % s.n; m = x.shape[1]; k = 0
        while k < m:
            q = min(m - k, s.n - i)
            for c in (0, 1): o[c, i:i + q] += (x[min(c, len(x) - 1), k:k + q] * g[c]).astype(np.float32)
            k += q; i = 0
    def line(s, bus, notes, beat, who, vel=.7, dyn=None, pan=0., wide=.25, up=0, short=1., acc=.25, keep=None, n=None, **kw):
        """A section playing one line, joined up: the pitch slides from note to note, the bow or breath gives a little between them, long notes begin to shake.
        dyn: (beat, level) points for the whole line. short: how much of each note is held. keep: remember it as a tune, to be checked."""
        P = dict(PLAY[who], **kw); W = WAVE[P['w']]; n = n or P['n']; L = sum(b for _, b in notes); N = int(L * s.bt) + int(P['rel'] * 7 * SR); t = np.arange(N, dtype=np.float32) / SR; f = np.zeros(N); e = np.zeros(N); vb = np.zeros(N); br = np.zeros(N); x = 0.; last = None; first = next(m for m, _ in notes if m is not None)
        if keep: s.tunes.setdefault(bus, []).extend([(beat + sum(b for _, b in notes[:i]), b, m + up) for i, (m, b) in enumerate(notes) if m is not None])
        for i, (m, b) in enumerate(notes):
            a = int(x * s.bt); z = int((x + b) * s.bt); x += b
            if m is None: f[a:z] = (last if last is not None else first) + up; continue
            f[a:] = m + up; last = m; h = a + int((z - a) * short); att = min(P['a'], .45 * (h - a) / SR); u = np.clip((t[a:h] - a / SR) / max(att, .002), 0, 1); e[a:h] = np.maximum(e[a:h], np.sin(u * np.pi / 2) ** 1.5); tl = t[h:] - h / SR; k = min(len(tl), int(P['rel'] * 7 * SR)); e[h:h + k] = np.maximum(e[h:h + k], np.exp(-tl[:k] / P['rel'])); vb[a:h] = np.clip((t[a:h] - a / SR - P['vib'][2]) / .5, 0, 1); br[a:h] += acc * np.exp(-(t[a:h] - a / SR) / .09)
        f = smooth(f, P['gl'] * 2) if P['gl'] > .005 else f; D = seg(N, dyn, s.bt) if dyn else np.ones(N); lv = np.clip(vel * D, 0, 1.3); nz = r.standard_normal(N + 4000); nz = sg.lfilter([.5, -.5], [1, -.55], nz)
        for i in range(n):
            j = int(max(0, r.normal(0, .009) + .012) * SR) if n > 1 else 0; ph0 = r.random(); c = r.normal(0, P['det']) if n > 1 else 0; vr = P['vib'][0] * r.uniform(.93, 1.07); fr = hz(f + (c + wander(N, 1.6) * (1.5 + P['det'] * .35) + vb * P['vib'][1] * np.sin(2 * np.pi * vr * t + r.random() * 6)) / 100 - .3 * br * (P['w'] == 'brass')); cut = P['cut'][0] * (P['cut'][1] / P['cut'][0]) ** np.clip(lv * e * (1 + br), 0, 1.2); cut = np.minimum(cut, 5600)
            y = look(W, ph0 + np.cumsum(fr) / SR, cut, fr) * e * lv ** 1.3 * (1 + .05 * wander(N, 7)); y = y + nz[i * 311:i * 311 + N] * e * lv * P['air'] * (1 + br); s.lay(bus, y.astype(np.float32), beat, 1 / np.sqrt(n), np.clip(pan + wide * (2 * i / max(1, n - 1) - 1) * (n > 1), -1, 1), j / SR)
    def pad(s, bus, ch, beat, who, vel=.5, dyn=None, pan=0., wide=.3, up=0, **kw):
        """Chords, sung as so many joined lines: a note two chords share is held through."""
        for v in range(max(len(c) for c, _ in ch)):
            q = []
            for c, b in ch:
                m = c[v] if v < len(c) else None
                if q and q[-1][0] == m: q[-1] = (m, q[-1][1] + b)
                else: q.append((m, b))
            if any(m is not None for m, _ in q): s.line(bus, q, beat, who, vel, dyn, pan + .18 * (v % 2 * 2 - 1) * (v > 0), wide, up, acc=0, **kw)
    def play(s, bus, inst, pat, beat, step=.25, vel=1., pan=0., notes=None, hum=.004, **kw):
        """A pattern, one sign a step: 1-9 how hard, - or . nothing. notes: which note each step plays, round and round."""
        k = 0
        for i, c in enumerate(pat.replace(' ', '').replace('|', '')):
            m = notes[i % len(notes)] if notes else None
            if c in '-.': continue
            v = int(c) / 9 * vel * r.uniform(.93, 1.04); s.lay(bus, inst(v, m, **kw), beat + i * step, 1, pan, r.normal(0, hum)); k += 1

# ---------------------------------------------------------------- struck, plucked and short things: each gives (how hard 0..1, note) -> sound
HELD = {}
def held(key, v, make, takes=3):
    """Drums are worked out once for each of five strengths and a few takes, then only turned up or down."""
    q = int(np.clip(round(v * 5), 1, 5)); k = (key, q, int(r.integers(takes)))
    if k not in HELD: HELD[k] = np.atleast_2d(make(q / 5)).astype(np.float32)
    return HELD[k] * (v / (q / 5)) ** 1.4
def dn(x): return sfx.down(np.r_[x, np.zeros(64)])
def loudn(x, v): m = np.max(np.abs(x)) + 1e-9; return x / m * v ** 1.4
def pair(f, spread=.25):
    """Two or three players, a hair apart, across the stage."""
    a, b, c = f(), f(), f(); n = max(map(len, (a, b, c))) + 700; o = np.zeros((2, n))
    for x, g, j in ((a, (.95, .55), 0), (b, (.55, .95), int(r.integers(60, 420))), (c, (.7, .7), int(r.integers(30, 600)))): o[0, j:j + len(x)] += x * g[0]; o[1, j:j + len(x)] += x * g[1]
    return o / 1.9
def taiko(v, m=None, f=66):
    def one(v): d = 1.0; q = f * sfx.r.uniform(.96, 1.04); return loudn(dn(sfx.mix((sfx.thump(d, q * 1.75, q, .022, .19, 1.9), 1), (sfx.tones(d, q * np.array([1.59, 2.14, 2.65, 3.2, 3.9]), [.6, .5, .35, .25, .15], [.13, .10, .08, .06, .04], .0012), .5), (sfx.body(d, 90, 800, .035), .55), (sfx.crack(d, .0045, 500, 5200, -3), .6 * v), (sfx.body(d, 900, 4500, .012), .22 * v))), v)
    return held('taiko%d' % f, v, lambda v: pair(lambda: one(v)))
def cassa(v, m=None): return held('cassa', v, lambda v: loudn(dn(sfx.mix((sfx.thump(2.4, 74, 37, .045, .62, 1.7), 1), (sfx.body(2.4, 45, 260, .16), .5), (sfx.body(2.4, 200, 1400, .02), .22 * v))), v), 2)
def timp(v, m):
    f = hz(m); return held('timp%d' % m, v, lambda v: loudn(dn(sfx.mix((sfx.tones(2.2, f * np.array([1, 1.504, 1.742, 2.0, 2.245, 2.494, 2.98]) * (1 + sfx.r.normal(0, .002, 7)), np.array([1, .8, .3, .5, .22, .18, .1]) * np.array([1, 1, 1, .6 + v * .5, v, v, v]), [.75, .62, .3, .45, .25, .22, .15], .003), 1), (sfx.body(2.2, 80, 700, .025), .4), (sfx.body(2.2, 500, 3000, .008), .25 * v))), v), 2)
def snare(v, m=None):
    def one(v): d = .4; return loudn(dn(sfx.mix((sfx.tones(d, np.array([187, 285, 342, 518]) * sfx.r.uniform(.98, 1.02), [1, .6, .6, .3], [.05, .035, .04, .025], .0006), .8), (sfx.noise(d, 1100, 11000, 1) * sfx.dec(d, .055 + .06 * v, .001), .75), (sfx.crack(d, .002, 1500, 14000), .7 * v), (sfx.thump(d, 240, 170, .01, .03, 1.8), .6))), v)
    return held('snare', v, lambda v: pair(lambda: one(v)), 4)
def rim(v, m=None): return held('rim', v, lambda v: loudn(dn(sfx.mix((sfx.tones(.12, [830, 1390, 2260, 3400], [1, .8, .5, .3], [.012, .010, .007, .005], .0004), 1), (sfx.crack(.12, .0012, 2000, 13000), .6 * v))), v), 4)
def hat(v, m=None): return held('hat', v, lambda v: loudn(dn(sfx.noise(.12, 5200, 14500, 1) * sfx.dec(.12, .011 + .02 * v, .0012)), v), 6)
def crash(v, m=None):
    def side(v): d = 3.6; f = np.exp(sfx.r.uniform(np.log(320), np.log(11000), 130)); return dn(sfx.mix((sfx.tones(d, f, (f / 1500) ** -.25, sfx.r.uniform(.25, 1.1, 130) * (3000 / f) ** .25, .004), .8), (sfx.noise(d, 2600, 14500, 0) * sfx.dec(d, .75, .003), .75), (sfx.noise(d, 900, 7000, 0) * sfx.dec(d, .16, .001), .6)))
    return held('crash', v, lambda v: np.array([loudn(side(v), v), loudn(side(v), v)]), 2)
def swell(sec, tail=.5):
    """A cymbal rolled up to a crash that somebody else plays."""
    def side(): d = sec + tail * 3; e = sfx.seg(d, (0, 0), (sec, 1), (d, 1)) ** 2.6 * np.where(sfx.T(d) < sec, 1, np.exp(-(sfx.T(d) - sec) / tail * 2.2)); f = np.exp(sfx.r.uniform(np.log(380), np.log(9000), 90)); return dn(sfx.mix((sum(np.sin(2 * np.pi * q * sfx.T(d) + q) for q in f) * e, .5), (sfx.hiss(d, lambda t, g: sfx.lpg(lambda t: 1500 + 9000 * np.minimum(1, t / sec) ** 2)(t, g) * sfx.band(g, 700, 14500)) * e, 1)))
    return np.array([loudn(side(), 1), loudn(side(), 1)])
def anvil(v, m=None): return held('anvil', v, lambda v: loudn(dn(sfx.mix((sfx.anvil(0), 1), (sfx.metal(1.6, 286, 24, 'bar', 1.3, 1.6, 3800), .55), (sfx.thump(1.6, 170, 70, .015, .05, 2.2), .5))), v), 3)
def hammerlow(v, m=None): return held('hlow', v, lambda v: loudn(dn(sfx.mix((sfx.thump(2, 118, 44, .03, .16, 2.4), 1), (sfx.metal(2, 82, 30, 'tank', 1.6, 2.4, 1300), .65), (sfx.crack(2, .003, 500, 8000, -2), .5 * v), (sfx.body(2, 90, 800, .05), .6))), v), 3)
def puff(v, m=None): return held('puff', v, lambda v: loudn(dn(sfx.steam(.55, 5200, 2400, .10, .012, .7, .35)), v), 3)
def rattle(v, m=None): return held('rattle', v, lambda v: loudn(dn(sfx.links(.22, 4, 0, .13, 1300)), v), 5)
def heart(v, m=None): return held('heart', v, lambda v: loudn(sfx.down(sfx.lp(sfx.mix((sfx.thump(.6, 74, 40, .03, .10, 1.7), 1), (sfx.body(.6, 40, 200, .05), .4)), 420)), v), 2)
def tick(v, m=None): return held('tick', v, lambda v: loudn(dn(sfx.mix((sfx.metal(.3, 2350, 7, 'bar', .22, 1, 7000), 1), (sfx.crack(.3, .0008, 2500, 14000), .5))), v), 5)
def tine(v, m): f = hz(m); return held('tine%d' % m, v, lambda v: loudn(dn(sfx.mix((sfx.tones(3.2, f * np.array([1, 1.003, 2.76, 5.404, 8.93]), np.array([1, .6, .42 * v, .22 * v, .1 * v]), [.95, .8, .3, .12, .06], .0012), 1), (sfx.body(3.2, 300, 2500, .006), .12))), v), 2)
def harp(v, m):
    def one(v): f = hz(m); k = np.arange(1, 26); d = min(4.2, 2.2 + 220 / f); tau = (1.05 + 90 / f) / (1 + .26 * (k - 1)) ; a = np.abs(np.sin(np.pi * k * .23)) / k ** (1.25 + .8 * (1 - v)) + .004; return loudn(dn(sfx.mix((sfx.tones(d, np.r_[f * k * np.sqrt(1 + .00012 * k * k), f * 1.0009 * k * np.sqrt(1 + .00012 * k * k)], np.r_[a, a * .7], np.r_[tau, tau * .8], .0018), 1), (sfx.body(d, 250, 2200, .008), .06))), v)
    return held('harp%d' % m, v, one, 2)
def bowl(v, m, sec=4.): return dn(sfx.glass(sec, hz(m), sec * 1.3, .5) * sfx.seg(sec, (0, 0), (sec * .3, 1), (sec, 0)) * (1 + .12 * np.sin(2 * np.pi * 4.3 * sfx.T(sec)))) * v
def spic(v, m, who='celli', dur=.12, n=4, rel=.055, wide=.4):
    """A bow bounced once: a scratch, then the string."""
    P = PLAY[who]; N = int((dur + rel * 6) * SR); t = np.arange(N) / SR; e = np.minimum(1, t / .006) * np.where(t < dur * .45, 1, np.exp(-(t - dur * .45) / rel)); o = np.zeros((2, N + 500)); f0 = hz(m); cut = np.minimum(5600, P['cut'][0] * (P['cut'][1] / P['cut'][0]) ** v * (.55 + .75 * np.exp(-t / .045)))
    for i in range(n): f = f0 * 2 ** (r.normal(0, P['det'] * 1.1) / 1200) * (1 + .006 * np.exp(-t / .012)); y = look(WAVE[P['w']], r.random() + np.cumsum(np.full(N, 1.) * f) / SR, cut, f) * e + r.standard_normal(N) * np.exp(-t / .007) * .10; a = (wide * (2 * i / max(1, n - 1) - 1) + 1) * np.pi / 4; j = int(r.integers(0, 420)); o[0, j:j + N] += y * np.cos(a); o[1, j:j + N] += y * np.sin(a)
    return o * v ** 1.4 / np.sqrt(n)
def buzzbass(v, m, dur=.16):
    """A wire of a bass: a saw with its mouth closing."""
    N = int((dur + .12) * SR); t = np.arange(N) / SR; f = hz(m); e = np.minimum(1, t / .003) * np.where(t < dur, 1, np.exp(-(t - dur) / .03)); return (look(WAVE['saw'], np.cumsum(np.full(N, f * 1.003)) / SR, 180 + 2400 * v * np.exp(-t / .06), f) + look(WAVE['saw'], .3 + np.cumsum(np.full(N, f * .997)) / SR, 180 + 2400 * v * np.exp(-t / .06), f)) * e * v ** 1.2 * .5
def shine(v, m, dur=.10):
    """A small bright pluck, for running figures."""
    N = int(.5 * SR); t = np.arange(N) / SR; f = hz(m); return (look(WAVE['reed'], np.cumsum(np.full(N, f * 1.002)) / SR, 500 + 4800 * v * np.exp(-t / .05), f) + look(WAVE['reed'], .4 + np.cumsum(np.full(N, f * .998)) / SR, 500 + 4800 * v * np.exp(-t / .05), f)) * np.exp(-t / dur) * np.minimum(1, t / .002) * v ** 1.3 * .5
def surf(sec, peak=.5, top=2600): return np.array([loudn(sfx.down(sfx.hiss(sec, lambda t, f: sfx.bpg(lambda t: 260 + top * np.exp(-((t - peak * sec) / (.22 * sec)) ** 2), .5)(t, f) * sfx.band(f, 90, 9000)) * np.sin(np.pi * np.clip(sfx.T(sec) / sec, 0, 1)) ** 2), 1) for _ in (0, 1)])
def riser(sec, m, up=12): t = np.arange(int(sec * SR)) / SR; f = hz(m + up * (t / sec) ** 1.6); e = (t / sec) ** 1.8 * np.minimum(1, (sec - t) / .02); return np.array([(look(WAVE['saw'], j + np.cumsum(f * q) / SR, 300 * 14 ** (t / sec), f) + .5 * r.standard_normal(len(t)) * (t / sec)) * e for j, q in ((0, 1.004), (.4, .996))])

# ---------------------------------------------------------------- the desk
COLOUR = dict(flat=[(20, 0), (16000, 0)],
    high=[(120, -18), (190, -5), (290, 1.5), (450, 1), (800, -1), (1300, -1.5), (2300, .5), (3200, 1.5), (5200, -3), (8000, -9), (14000, -18)], low=[(30, -12), (50, -1), (90, 1.5), (180, 1), (330, -1), (600, 1), (1100, -1.5), (2200, -1), (4000, -6), (8000, -16)],
    horn=[(60, -14), (110, -3), (220, 2), (380, 4), (560, 2), (850, -2), (1300, -2), (2200, -5), (4000, -11), (9000, -22)], bone=[(45, -8), (90, 0), (240, 1), (500, 3), (700, 2.5), (1100, 0), (2000, -1), (3500, -5), (8000, -16)], trumpet=[(150, -14), (350, -2), (800, 1.5), (1300, 3.5), (2300, 2), (3600, -1), (6500, -8), (12000, -18)],
    ah=[(80, -8), (150, -1), (320, -2), (560, 5), (760, 5), (900, 0), (1100, 5), (1350, 0), (2000, -9), (2700, 1), (3300, 0), (4200, -8), (8000, -16)], oo=[(80, -4), (180, 1), (300, 6), (420, 3), (650, -4), (850, 2), (1100, -8), (2300, -7), (2900, -8), (5000, -18), (9000, -26)],
    drum=[(25, -14), (40, 0), (75, 2), (200, -1.5), (450, -2), (2500, 2), (5000, 2), (12000, -2)], far=[(60, -10), (200, 0), (900, 0), (2200, -8), (6000, -20)], deep=[(24, -10), (36, 0), (120, 0), (260, -8), (700, -24)], bright=[(200, -16), (600, -3), (2000, 0), (6000, 1), (14000, -3)], sea=[(60, -10), (200, -2), (1000, 0), (5000, -4), (10000, -12)])
def colour(x, pts): n = x.shape[-1]; f = np.maximum(rfftfreq(n, 1 / SR), 5); p = np.array(pts, float); return irfft(rfft(x) * 10 ** (np.interp(np.log2(f), np.log2(p[:, 0]), p[:, 1]) / 20), n)
def hall(t60=2.3, pre=.022, dull=3200, low=1.15, seed=3):
    """The room it is played in: a few early walls, then a thickening tail that loses its top first. Left and right never agree."""
    q = np.random.default_rng(seed); n = int(t60 * 1.25 * SR); f = rfftfreq(2048, 1 / SR); k = n // 512 + 5; t = np.arange(k) * 512 / SR; o = []
    for c in (0, 1):
        T6 = t60 * np.where(f < 250, low, 1) / (1 + (f / dull) ** 1.2); g = np.exp(-6.9 * t[:, None] / np.maximum(T6[None], .08)) * sfx.band(f, 70, 11000)[None]; X = (q.standard_normal((k, len(f))) + 1j * q.standard_normal((k, len(f)))) * g; y = irfft(X, 2048, axis=1) * np.hanning(2049)[:-1]; z = np.zeros((k + 4) * 512)
        for i in range(4): z[i * 512:(i + k) * 512] += y[:, i * 512:(i + 1) * 512].ravel()
        z = z[1536:1536 + n]; z *= np.minimum(1, np.arange(n) / (.05 * SR)) ** .5; z /= np.sqrt(np.sum(z * z)); e = np.zeros(n)
        for i in range(9): e[int(q.uniform(.004, .058) * SR)] += q.choice((-1, 1)) * q.uniform(.12, .34) * (1 - i * .05)
        o.append(np.r_[np.zeros(int(pre * SR)), z + sg.lfilter([.6, .4], [1], e) * .55])
    return np.array(o)
def level(x):
    """How loud its louder half is, on the ear's scale."""
    y = sum(sfx.kw(np.r_[c[-SR // 4:], c], SR)[SR // 4:] ** 2 for c in x); w = SR // 5 * 2; m = y[:len(y) // w * w].reshape(-1, w).mean(1); m = np.sort(m)[::-1]; return -.691 + 10 * np.log10(np.mean(m[:max(1, int(len(m) * .4))]) + 1e-12)
def wrapmax(a, w): from scipy.ndimage import maximum_filter1d; return maximum_filter1d(a, w, mode='wrap')
def wrapsmooth(a, w): h = np.hanning(w + 2)[1:-1]; h /= h.sum(); n = len(a); H = np.zeros(n); H[:w] = h; H = np.roll(H, -(w // 2)); return irfft(rfft(a) * rfft(H), n)
def mixdown(s, plan, room=None, duck=(), want=-15., glue=2.):
    """plan: bus -> (loudness, echo, colour, how far it dips under the big drums). Returns two rows, exactly one loop long, and each bus as mixed."""
    n = s.n; ir = hall(**(room or {})); IR = rfft(np.pad(ir, ((0, 0), (0, n - ir.shape[1])))); dip = np.zeros(n)
    for b, k in s.hits: i = int(b * s.bt) % n; m = int(.5 * SR); u = np.arange(m) / SR; e = k * np.exp(-u / .13) * np.minimum(1, u / .006); j = (i + np.arange(m)) % n; dip[j] = np.maximum(dip[j], e)
    dry = np.zeros((2, n)); send = np.zeros((2, n)); out = {}
    for b, (lv, echo, col, dp) in plan.items():
        if b not in s.bus: print('   no bus', b); continue
        x = colour(s.bus[b].astype(float), COLOUR[col]); g = 10 ** ((lv - level(x)) / 20); x = x * g * (1 - dp * dip); dry += x; send += x * echo; out[b] = x
    for b in s.bus:
        if b not in plan: print('   left out:', b)
    wet = irfft(rfft(send) * IR, n); mix = dry + wet * .8; mix = colour(mix, [(22, -30), (30, -3), (45, 0), (9000, 0), (14000, 0)])
    p = np.sqrt(wrapsmooth((mix ** 2).mean(0), int(.08 * SR)).clip(1e-12)); th = np.sqrt(np.mean(p * p)) * 1.05; g = np.where(p > th, (p / th) ** (1 / glue - 1), 1); g = wrapsmooth(g, int(.12 * SR)); mix = mix * g
    k = 10 ** ((want - level(mix)) / 20)
    for _ in range(4):                                                                                       # louder until it is loud enough: only the very tops are rounded and held
        y = mix * k; a = np.abs(y); y = np.where(a > .6, np.sign(y) * (.6 + .4 * np.tanh((a - .6) / .4)), y); lim = wrapsmooth(np.minimum(1, .84 / wrapmax(np.max(np.abs(y), 0), int(.005 * SR))), int(.004 * SR)); y = y * np.minimum(lim, 1); k *= 10 ** ((want - level(y)) / 20)
    mix = y
    return mix, {b: x * g for b, x in out.items()}, wet

# ---------------------------------------------------------------- the music# ---------------------------------------------------------------- the music
def slow(t, k): return [(m, b * k) for m, b in t]
def part(ch, *i): return [([c[j] for j in i if j < len(c)], b) for c, b in ch]
def under(ch, beat):
    """The chord that is sounding at a beat."""
    for c, b in ch:
        if beat < b: return c
        beat -= b
def arcs(total, each, lo=.72, hi=1., top=.55):
    """Phrases that lean toward their middles."""
    p = []
    for k in np.arange(0, total, each): p += [(k, lo), (k + each * top, hi), (k + each * .98, lo)]
    return p
def scaled(p, *pts): b = np.array([q[0] for q in p]); v = np.array([q[1] for q in p]); z = np.array(pts, float); x = np.unique(np.r_[b, z[:, 0]]); return list(zip(x, np.interp(x, b, v) * np.interp(x, z[:, 0], z[:, 1])))

CH = 'G2,D3,B3,D4:4 | F#2,D3,A3,D4:4 | E2,E3,G3,B3:4 | C3,G3,C4,E4:4 | G2,D3,B3,D4:4 | B2,F#3,B3,D4:4 | C3,G3,C4,E4:4 | D3,A3,D4,F#4:4 | E2,E3,G3,B3:4 | C3,G3,C4,E4:4 | G2,D3,B3,D4:4 | D3,A3,D4,F#4:4 | E2,E3,G3,B3:4 | C3,G3,C4,E4:4 | A2,E3,A3,C4:4 | D3,A3,D4,F#4:4'
MAR = 'G3:3 A3:1 | A3:2 F#3:2 | G3:3 B3:1 | C4:4 | B3:3 D4:1 | D4:2 B3:2 | C4:2 E4:2 | D4:4 | E3:3 F#3:1 | G3:2 E3:2 | D3:3 B3:1 | A3:4 | B3:3 G3:1 | C4:2 B3:2 | A3:2 C4:2 | D4:4'
DEZ = '-:.5 B4:.5 D5:.5 B4:.5 -:.5 G4:.5 A4:1 | -:.5 A4:.5 D5:.5 A4:.5 -:.5 F#4:.5 D4:1 | -:.5 G4:.5 B4:.5 E5:.5 -:.5 D5:.5 B4:1 | C5:1.5 B4:.5 A4:.5 G4:1.5 | -:.5 B4:.5 D5:.5 G5:.5 -:.5 F#5:.5 D5:1 | -:.5 B4:.5 D5:.5 F#5:.5 -:.5 E5:.5 D5:1 | E5:1.5 D5:.5 C5:.5 D5:.5 E5:1 | D5:3 -:1 | -:.5 E5:.5 B4:.5 G4:.5 -:.5 B4:.5 E5:1 | G5:1.5 E5:.5 D5:.5 C5:1.5 | -:.5 D5:.5 B4:.5 G4:.5 -:.5 A4:.5 B4:1 | A4:1 D5:1 F#5:2 | -:.5 G5:.5 E5:.5 B4:.5 -:.5 D5:.5 E5:1 | E5:1.5 D5:.5 C5:1 G4:1 | A4:.5 C5:.5 E5:1 C5:1 E5:1 | D5:3 -:1'
PIP = 'D5:1 G5:1 B5:1 A5:1 | A5:1 F#5:1 D5:2 | E5:1 G5:1 B5:1 G5:1 | E5:1 G5:1 C6:2 | B5:1 G5:1 D6:1 B5:1 | F#5:1 B5:1 D6:2 | C6:1 G5:1 E5:1 G5:1 | F#5:1 A5:1 D6:2 | B5:2 G5:2 | C6:2 G5:2 | B5:1 D6:1 G5:2 | A5:1 F#5:1 D5:2 | B5:2 E5:2 | G5:2 E5:2 | C6:1 A5:1 E5:2 | F#5:1 A5:1 D6:2'
def turned(x, bars=2):
    """The same music begun two bars in, on the minor chord."""
    q, b = list(x), 0
    while b < bars * 4 - 1e-6: m = q.pop(0); q.append(m); b += m[1]
    return q
def bell(s, bus, notes, beat, inst, v=.6, up=0, pan=0.):
    for m, b in notes:
        if m is not None: s.lay(bus, inst(v * r.uniform(.88, 1.05), m + up), beat, 1, pan, r.normal(0, .006)); s.tunes.setdefault(bus, []).append((beat, b, m + up))
        beat += b
def arp(s, bus, inst, ch, shape, step, v, pan=0., up=12, beat=0):
    """Broken chords: shape is which note of the chord, one sign a step."""
    for c, b in ch:
        for i in range(int(b / step)):
            q = shape[i % len(shape)]
            if q != '-': n = int(q); s.lay(bus, inst(v * (1.12 if i % 4 == 0 else .9) * r.uniform(.9, 1.05), c[n % len(c)] + up + 12 * (n // len(c))), beat + i * step, 1, pan, r.normal(0, .004))
        beat += b
def drums(s, bars, rows, hits=True):
    for bus, inst, pats, v, pan in rows:
        for b in range(bars): s.play(bus, inst, pats[b % len(pats)], s.at(b + 1), 4 / len(pats[b % len(pats)].replace(' ', '')), v, pan)
        if hits and inst in (taiko, cassa, kick):
            for b in range(bars): p = pats[b % len(pats)].replace(' ', ''); s.hits += [(s.at(b + 1) + k * 4 / len(p), .7) for k, h in enumerate(p) if h in '89']
def kick(v, m=None): return held('kick', v, lambda v: loudn(dn(sfx.mix((sfx.thump(.4, 150, 48, .02, .09, 2.2), 1), (sfx.crack(.1, .0015, 800, 7000, -2), .35))), v), 2)
def clap(v, m=None): return held('clap', v, lambda v: pair(lambda: loudn(dn(sfx.mix(*[(sfx.noise(.22, 900, 9000) * sfx.dec(.22, .02 if i < 2 else .07, .0008), .8, .011 * i) for i in range(3)])), v)), 3)
def pizz(v, m): return held('pizz%d' % m, v, lambda v: loudn(dn(sfx.cordy(hz(m), v)), v), 2)

def title():
    """The title: a harp, the three tunes coming in one after another, each where its hero would be."""
    s = Song('title', 76, 16); c = chords(CH); a, b = c[:8], c[8:]
    s.pad('strings', part(c, 1, 2, 3), 0, 'violas', .42, arcs(64, 8, .6, 1), 0, .4, a=.5, rel=.5); s.pad('low', part(c, 0), 0, 'celli', .5, arcs(64, 8, .7, 1), .15)
    arp(s, 'harp', harp, c, '01232132', .5, .5, .3); s.line('mar', tune(MAR), 0, 'horn', .6, scaled(arcs(64, 4, .75, 1.05), (0, .9), (64, 1)), -.25, keep=1, acc=.1)
    bell(s, 'pip', tune(PIP)[-32:] if 0 else tune(PIP), 0, tine, .42, 0, .4); s.line('dez', tune(DEZ), 0, 'violins', .5, [(0, 0), (31, 0), (33, .8), (64, 1)], -.1, .3, keep=1, acc=.2, short=.9)
    for bar in (1, 9): s.lay('cym', swell(2.6, .9), s.at(bar), .7, 0, -2.6)
    for bar in (1, 5, 9, 13): s.lay('air', surf(8, .5, 1800), s.at(bar))
    return s, dict(strings=(-24, .5, 'high', 0), low=(-24, .3, 'low', 0), harp=(-23, .45, 'flat', 0), mar=(-19.5, .45, 'horn', 0), pip=(-26, .6, 'flat', 0), dez=(-24, .45, 'high', 0), cym=(-31, .3, 'bright', 0), air=(-36, .2, 'sea', 0)), dict(room=dict(t60=2.8), want=-17., glue=1.8)

def brick(hot=False):
    """Marlow's city: walking pace, plucked strings and a rail joint under it, the tune on low strings and then the horn."""
    s = Song('brick', 92, 16); c = chords(CH)
    if not hot:
        arp(s, 'pizz', pizz, c, '0-2-1-2-', .5, .7, .2, 0); s.pad('low', part(c, 0), 0, 'basses', .45, arcs(64, 8, .7, 1), .1, up=-12 + 12); s.pad('strings', part(c, 1, 2, 3), 0, 'violas', .36, arcs(64, 8, .6, 1), -.2, .3, a=.4)
        s.line('mar', tune(MAR)[:sum(1 for _ in tune('|'.join(MAR.split('|')[:8])))], 0, 'celli', .62, arcs(32, 4, .78, 1.05), .25, .2, keep=1); s.line('mar2', tune('|'.join(MAR.split('|')[8:])), 32, 'horn', .62, arcs(32, 4, .78, 1.05), -.25, keep=1)
        drums(s, 16, [('rail', rim, ['5--3----4--2----'], .55, -.3), ('brush', hat, ['3-4-3-4-'], .5, .3)], False); bell(s, 'glow', [(m, b) for m, b in tune(PIP)[-26:]] if 0 else tune('-:28 D5:2 A5:2 | -:28 A5:2 D6:2'), 0, tine, .4, 0, .5)
        return s, dict(pizz=(-21, .3, 'flat', 0), low=(-25, .2, 'low', 0), strings=(-26, .4, 'high', 0), mar=(-20, .35, 'low', 0), mar2=(-19.5, .4, 'horn', 0), rail=(-30, .3, 'flat', 0), brush=(-34, .2, 'bright', 0), glow=(-28, .6, 'flat', 0)), dict(room=dict(t60=1.9), want=-17., glue=1.8)
    for bar, (q, b) in enumerate(c): s.play('run', spic, '9-65 7-65 9-65 7675', bar * 4, .25, .85, .25, [q[0] + (12 if q[0] < 43 else 0)] * 4 + [q[1]] * 4 + [q[2]] * 4 + [q[1]] * 4)
    s.line('bones', [(q[1], b) for q, b in c], 0, 'bones', .6, arcs(64, 8, .7, 1.1), .3, short=.9); drums(s, 16, [('taiko', taiko, ['9--5--7---5-8---', '9--5--7-5-6-8-78'], .95, 0), ('snare', snare, ['----7--2----8-2-', '----7--2--4-8-56'], .7, .1), ('hammer', hammerlow, ['8-------6-------'], .7, -.3)])
    for bar in (1, 9): s.lay('cym', crash(.8), s.at(bar), .8)
    return s, dict(run=(-19, .22, 'low', .2), bones=(-22, .3, 'bone', .1), taiko=(-18, .3, 'drum', 0), snare=(-23, .3, 'bright', 0), hammer=(-24, .35, 'drum', 0), cym=(-28, .3, 'bright', 0)), dict(room=dict(t60=1.7), want=-16.5, glue=2)

def neon(hot=False):
    """Dez's city: quick, never settling, begun on the minor chord; a wire bass, short bright plucks, and a tune that trips over itself."""
    s = Song('neon', 124, 32); c = turned(chords(CH)) * 2; d = turned(tune(DEZ))
    if not hot:
        arp(s, 'shine', shine, c, '0121301213021302', .25, .62, .35); s.pad('air', part(c, 1, 2, 3), 0, 'women', .34, arcs(128, 16, .5, 1), 0, .5, a=.8, rel=.7)
        for i, (q, b) in enumerate(c): s.play('bass', buzzbass, '9--6--7---5-6-5-', i * 4, .25, .8, 0, [q[0] if q[0] > 34 else q[0] + 12] * 16)
        for m0 in (0, 64):
            x = m0
            for m, b in d:
                if m is not None: s.lay('dez', shine(.8, m, .14), x, 1, -.2 if m0 else .1, r.normal(0, .004)); s.lay('dez', shine(.4, m, .12), x + .75, 1, .5)
                x += b
        drums(s, 32, [('kick', kick, ['8-------7--5----', '8-------7-----4-'], .8, 0), ('hat', hat, ['3-5-3-6-3-5-3-64'], .65, .25), ('rim', rim, ['----6-------6--3'], .6, -.25)])
        return s, dict(shine=(-24, .35, 'bright', .25), air=(-28, .6, 'ah', .1), bass=(-20.5, .06, 'low', .35), dez=(-20.5, .4, 'flat', .1), kick=(-20, .08, 'drum', 0), hat=(-31, .12, 'bright', 0), rim=(-28, .35, 'flat', 0)), dict(room=dict(t60=2.4, dull=2600), want=-17., glue=2)
    for i, (q, b) in enumerate(c): s.play('pump', buzzbass, '9696969696969697', i * 4, .25, .95, 0, [q[0] if q[0] > 34 else q[0] + 12, (q[0] if q[0] > 34 else q[0] + 12) + 12] * 8, dur=.09)
    s.line('lead', d * 2, 0, 'violins', .75, arcs(128, 8, .85, 1.1), -.2, .3, acc=.4, short=.7); drums(s, 32, [('kick', kick, ['9---8---9---8---', '9---8---9---8-6-'], 1, 0), ('clap', clap, ['----8-------8---', '----8-------8-45'], .8, 0), ('hat', hat, ['--7---7---7---75'], .8, -.2)])
    for bar in (1, 17): s.lay('cym', crash(.8), s.at(bar), .8); s.lay('rise', riser(1.9, midi('B2')), s.at(bar), .7, 0, -1.9)
    return s, dict(pump=(-19, .05, 'low', .4), lead=(-22, .35, 'high', .15), kick=(-17, .06, 'drum', 0), clap=(-23, .3, 'bright', 0), hat=(-29, .12, 'bright', 0), cym=(-29, .3, 'bright', 0), rise=(-27, .3, 'flat', 0)), dict(room=dict(t60=1.8), want=-16., glue=2)

def glass(hot=False):
    """Pip's city: cold and clear. Tines and a harp climbing in steps, high strings held still, bowls."""
    s = Song('glass', 108, 24 - 8); c = chords(CH)
    if not hot:
        bell(s, 'pip', tune(PIP), 0, tine, .66, 0, .15); arp(s, 'harp', harp, c, '0-1-2-3-', .5, .42, -.35); s.pad('high', [([a + 12 for a in q[1:]], b) for q, b in c], 0, 'violins', .26, arcs(64, 16, .6, 1), 0, .5, a=.7, rel=.7, vib=(5, 4, .6)); s.pad('low', part(c, 0), 0, 'celli', .4, arcs(64, 8, .6, 1), .2)
        for i, m in ((0, 'D6'), (16, 'E6'), (32, 'G5'), (48, 'B5')): s.lay('bowl', bowl(1, midi(m), 6.), i, 1, r.uniform(-.6, .6))
        s.play('tick', tick, '--4---4---4---43' * 16, 0, .25, .4, .5)
        return s, dict(pip=(-19.5, .5, 'flat', 0), harp=(-25, .5, 'flat', 0), high=(-26, .5, 'high', 0), low=(-26, .3, 'low', 0), bowl=(-32, .8, 'flat', 0), tick=(-37, .5, 'flat', 0)), dict(room=dict(t60=3.1, dull=4200), want=-17., glue=1.7)
    for i, (q, b) in enumerate(c): s.play('run', spic, '9565 7655 9565 7576', i * 4, .25, .85, -.2, [q[1] + 12, q[2] + 12, q[3] + 12, q[2] + 12] * 4, who='violas'); s.play('lowrun', spic, '9-6-9-65', i * 4, .5, .95, .3, [q[0] if q[0] > 40 else q[0] + 12] * 8, dur=.15)
    s.line('vio', tune(PIP), 0, 'violins', .7, arcs(64, 8, .8, 1.1), -.3, .3, acc=.3, short=.85); drums(s, 16, [('taiko', taiko, ['9-----6-8-----5-', '9-----6-8---5-67'], .85, 0), ('rim', rim, ['--5---5---5---56'], .7, .3), ('snare', snare, ['--------7-------'], .7, .1)])
    for bar in (1, 9): s.lay('cym', crash(.7), s.at(bar), .8)
    return s, dict(run=(-21, .3, 'high', .15), lowrun=(-20, .2, 'low', .2), vio=(-21.5, .4, 'high', 0), taiko=(-19, .3, 'drum', 0), rim=(-28, .3, 'flat', 0), snare=(-24, .35, 'bright', 0), cym=(-29, .4, 'bright', 0)), dict(room=dict(t60=2.4), want=-16.5, glue=2)

def seam(hot=False):
    """Where the three meet: begun on the minor chord, the tunes keep handing over and only near the end get in step."""
    s = Song('seam', 104, 32); c = turned(chords(CH)) * 2; M_, D_, P_ = [turned(tune(q)) for q in (MAR, DEZ, PIP)]
    if not hot:
        s.pad('low', part(c, 0), 0, 'basses', .5, arcs(128, 8, .6, 1), .1); s.pad('pad', part(c, 1, 2, 3), 0, 'violas', .36, arcs(128, 8, .55, 1), -.1, .4, a=.5, rel=.5); arp(s, 'pizz', pizz, c, '0--2--1-', .5, .55, .25, 0)
        gate = lambda *on: [(x, 1. if any(a <= x < b for a, b in on) else 0.) for x in np.arange(0, 129, 1.)]
        s.line('mar', M_ * 2, 0, 'horn', .62, gate((0, 16), (48, 128)), -.3, keep=1, acc=.1)
        x = 0
        for m, b in D_ * 2:
            if m is not None and (16 <= x < 32 or 40 <= x < 48 or x >= 64): s.lay('dez', shine(.75, m, .14), x, 1, .1)
            x += b
        x = 0
        for m, b in P_ * 2:
            if m is not None and (32 <= x < 48 or x >= 80): s.lay('pip', tine(.55, m), x, 1, .4)
            x += b
        drums(s, 32, [('rim', rim, ['5--3--4---3-----'], .5, -.3), ('heart', heart, ['7-5-----'], .8, 0)], False)
        return s, dict(low=(-24, .2, 'low', 0), pad=(-25, .45, 'high', 0), pizz=(-25, .3, 'flat', 0), mar=(-20, .4, 'horn', 0), dez=(-22, .4, 'flat', 0), pip=(-23.5, .5, 'flat', 0), rim=(-31, .35, 'flat', 0), heart=(-25, .2, 'deep', 0)), dict(room=dict(t60=2.7), want=-17., glue=1.8)
    for i, (q, b) in enumerate(c): s.play('run', spic, '9-65 7-65 9-65 7675', i * 4, .25, .9, .25, [q[0] + (12 if q[0] < 43 else 0)] * 4 + [q[1]] * 4 + [q[2]] * 4 + [q[1]] * 4); s.play('pump', buzzbass, '9--6--7---6-7-5-', i * 4, .25, .9, 0, [q[0] if q[0] > 34 else q[0] + 12] * 16)
    s.line('bones', [(q[1], b) for q, b in c], 0, 'bones', .62, arcs(128, 8, .7, 1.1), .3, short=.9); drums(s, 32, [('taiko', taiko, ['9--6--8---6-8---', '9--6--8-6-7-8-89'], 1, 0), ('snare', snare, ['----8--3----8-3-', '----8--3--5-8-67'], .75, .1), ('hat', hat, ['5-6-5-6-5-6-5-65'], .6, -.3)])
    for bar in (1, 17): s.lay('cym', crash(.9), s.at(bar), .8)
    return s, dict(run=(-20, .22, 'low', .2), pump=(-21, .05, 'low', .35), bones=(-22, .3, 'bone', .1), taiko=(-17.5, .3, 'drum', 0), snare=(-23, .3, 'bright', 0), hat=(-31, .12, 'bright', 0), cym=(-28, .3, 'bright', 0)), dict(room=dict(t60=1.8), want=-16., glue=2)

def fold(hot=False):
    """The last chapter: all three tunes at once, over the whole band."""
    s = Song('fold', 128, 32); c = chords(CH) * 2; env = [(0, .8), (30, .9), (32, .9), (64, 1), (96, 1.05), (126, 1.1), (128, .85)]
    if not hot:
        s.line('mar', tune(MAR) * 2, 0, 'horns', .82, scaled(arcs(128, 8, .85, 1.05), (0, .85), (64, 1), (128, 1)), -.2, .25, keep=1, acc=.25); s.pad('choir', [([a + 12 for a in q[1:]], b) for q, b in c], 0, 'women', .5, arcs(128, 16, .6, 1), 0, .5); s.pad('low', part(c, 0, 1), 0, 'celli', .6, env, .2)
        x = 0
        for m, b in tune(DEZ) * 2:
            if m is not None: s.lay('dez', shine(.8, m, .14), x, 1, -.1)
            x += b
        bell(s, 'pip', tune(PIP) * 2, 0, tine, .6, 0, .45); arp(s, 'harp', harp, c, '0123213201232132', .25, .4, -.4); s.play('pulse', kick, '7---5---' * 32, 0, .5, .7)
        for bar in (1, 17): s.lay('cym', swell(1.8, .6), s.at(bar), .7, 0, -1.8)
        return s, dict(mar=(-19, .4, 'horn', 0), choir=(-24, .5, 'ah', 0), low=(-23, .25, 'low', 0), dez=(-22, .35, 'flat', 0), pip=(-23, .45, 'flat', 0), harp=(-28, .4, 'flat', 0), pulse=(-24, .1, 'drum', 0), cym=(-30, .3, 'bright', 0)), dict(room=dict(t60=2.8), want=-16.5, glue=1.8)
    for i, (q, b) in enumerate(c): s.play('run', spic, '9565 7655 9565 7576', i * 4, .25, .95, -.2, [q[1] + 12, q[2] + 12, q[3] + 12, q[2] + 12] * 4, who='violas'); s.play('pump', buzzbass, '9-6-5-8-4-6-8-5-', i * 4, .25, .95, 0, [q[0] if q[0] > 34 else q[0] + 12] * 16); s.lay('timp', timp(.7, q[0] if q[0] > 40 else q[0] + 12), i * 4)
    s.line('vio', tune(DEZ) * 2, 0, 'violins', .85, scaled(arcs(128, 8, .85, 1.1), (0, .9), (128, 1.05)), -.3, .3, acc=.35, short=.85); s.line('bones', tune(MAR) * 2, 0, 'bones', .7, arcs(128, 8, .8, 1.1), .3, .2, up=0, short=.95); s.line('trumpets', tune(PIP), 64, 'trumpets', .55, arcs(64, 8, .8, 1.05), .1, .2, up=-12, short=.9)
    drums(s, 32, [('taiko', taiko, ['9--6--8-9-6-9-76', '9--6--8-9-6-9-89'], 1, 0), ('snare', snare, ['--2-8-2---2-8-34', '--2-8-2-3-4-8-78'], .85, .1), ('hat', hat, ['5232623252326242'], .75, -.35)])
    for bar in (1, 9, 17, 25): s.lay('cym', crash(.9), s.at(bar), .8)
    return s, dict(run=(-22, .24, 'high', .15), pump=(-20.5, .05, 'low', .35), timp=(-24, .35, 'drum', 0), vio=(-20, .36, 'high', 0), bones=(-21.5, .28, 'bone', 0), trumpets=(-23, .32, 'trumpet', 0), taiko=(-17.5, .3, 'drum', 0), snare=(-22, .3, 'bright', 0), hat=(-31, .12, 'bright', 0), cym=(-28, .3, 'bright', 0)), dict(room=dict(t60=1.9), want=-15.5, glue=2)
def brickHot(): return brick(True)
def neonHot(): return neon(True)
def glassHot(): return glass(True)
def seamHot(): return seam(True)
def foldHot(): return fold(True)

# ---------------------------------------------------------------- making them
SONGS = dict(title=(56, 32000), **{k + h: (56, 32000) for k in ('brick', 'neon', 'glass', 'seam', 'fold') for h in ('', 'Hot')})      # kbps, and the rate it is packed at
USE = dict(title=['title'], **{k: [k, k + 'Hot'] for k in ('brick', 'neon', 'glass', 'seam', 'fold')})                              # a second file is the layer A.heat() brings in
VOL = dict(title=1.5, brick=1.45, neon=1.45, glass=1.45, seam=1.45, fold=1.6)
EDGE = .1                                                                                                     # seconds of the loop's other end kept on each side of it, so that it joins however a browser counts an MP3's first samples
def play(name): s, plan, o = globals()[name](); return s, mixdown(s, plan, **o)[0]
def write(q):
    name, cache = q; s, x = play(name); k = int(EDGE * SR); y = np.concatenate([x[:, -k:], x, x[:, :k]], 1); b = pack.mp3(y.T, SR, SONGS[name][0], cache, True, SONGS[name][1]); open(os.path.join(pack.OUT, 'mu_%s.mp3' % name), 'wb').write(b); return name, s.n / SR, len(b)
def main():
    cache = sys.argv[1]; only = sys.argv[2:] or list(SONGS); from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(2) as ex: made = {n: L for n, L, b in ex.map(write, [(n, cache) for n in only]) if not print(n, round(L, 2), 's', b // 1024, 'KB')}
    j = pack.index(); m = j.setdefault('music', {})
    for n, f in USE.items():
        L = next((made[k] for k in f if k in made), 0)                                                       # the layers of a track are the same length
        if L: q = ['mu_%s.mp3' % k for k in f]; s = pack.seam([open(os.path.join(pack.OUT, k), 'rb').read() for k in q], EDGE, EDGE + L); m[n] = {'files': q, 'a': round(EDGE + s, 6), 'b': round(EDGE + s + L, 6), 'from': EDGE - .03, 'vol': VOL.get(n, 1)}
    pack.save(j)
if __name__ == '__main__': main()
