"""Writes and plays all the music in Stormrig: python music.py <cache folder> [names...]     (needs numpy, scipy, ffmpeg)
   Every note is written out below and every instrument is worked out here; nothing is sampled. A track is built on a circle, so note
   tails and the hall's echo run round into the start and the loop has no seam. Files go to assets/audio/mu_<name>.mp3.

   One tune runs through the whole game: Kit's, first heard on a horn at the lighthouse (HOME). It is half there in the Kettle's
   trombones, opened right up in FLY, hurried and in the minor in FIGHT, and stretched over the storm in EYE."""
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

# ---------------------------------------------------------------- the music
# Kit's tune, in D: out over the water and back (A), then up and over the top (B)
KIT_A = 'D4:1.5 E4:.5 A4:2 | B4:1.5 A4:.5 E4:2 | F#4:1.5 E4:.5 D4:1 B3:1 | D4:3 A3:1 | D4:1.5 E4:.5 A4:2 | D5:1.5 B4:.5 A4:2 | G4:1.5 F#4:.5 E4:1 F#4:1 | E4:4'
KIT_B = 'F#4:1.5 A4:.5 B4:2 | D5:1.5 B4:.5 A4:2 | F#5:1.5 E5:.5 D5:1 A4:1 | E5:3 C#5:1 | D5:1.5 C#5:.5 B4:2 | B4:1.5 A4:.5 D4:2 | G4:1 A4:1 B4:1 D5:1 | A4:3.4 -:.6'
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

def home():
    """The lighthouse: a horn, low strings, a harp, and the sea going in and out. 66 to the minute, D major."""
    s = Song('home', 66, 16)
    ch = chords('D2,A2,F#3,A3:4 | C#2,A2,E3,A3:4 | B1,F#2,D3,A3:4 | G1,D2,B2,A3:4 | F#2,A2,D3,A3:4 | G2,B2,D3,G3:4 | E2,B2,D3,G3:4 | A1,E2,D3,E3:2 A1,E2,C#3,E3:2')
    c2 = chords('B1,F#2,D3,F#3,B3:4 | G1,G2,D3,G3,B3:4 | A1,A2,D3,F#3,D4:4 | A1,E2,C#3,E3,C#4:4 | B1,F#2,D3,A3,D4:4 | G1,G2,B2,G3,D4:4 | E2,B2,D3,G3,B3:4 | A1,E2,D3,E3,A3:2 A1,E2,C#3,E3,A3:2')
    sw = scaled(arcs(64, 8, .7, 1), (0, .75), (28, .9), (32, .85), (42, 1.15), (48, 1.1), (56, .8), (64, .7))
    s.pad('basses', part(ch + c2, 0), 0, 'basses', .6, sw); s.pad('celli', part(ch + c2, 1, 2), 0, 'celli', .52, sw, .25); s.pad('violas', part(ch + c2, 3, 4), 0, 'violas', .46, sw, -.1)
    s.line('horn', tune(KIT_A), 0, 'horn', .62, scaled(arcs(32, 4, .78, 1.05), (0, .9), (20, 1.1), (32, .85)), -.2, keep=1, acc=.12)
    s.line('violins', tune(KIT_B), 32, 'violins', .62, scaled(arcs(32, 4, .82, 1.05), (0, .8), (8, 1.05), (12, 1.2), (20, 1), (32, .7)), -.35, .3, keep=1, acc=.12); s.line('cellotune', tune(KIT_B), 32, 'celli', .55, scaled(arcs(32, 4, .82, 1.05), (0, .8), (8, 1.05), (12, 1.2), (20, 1), (32, .7)), .3, .2, up=-12, acc=.1)
    s.line('hightune', tune('F#5:1.5 E5:.5 D5:1 A4:1 | E5:3 C#5:1 | D5:1.5 C#5:.5 B4:2'), 40, 'violins', .42, [(0, .6), (2, 1), (8, .8), (12, .3)], -.5, .25, up=12, acc=.05)
    s.line('horn2', tune('D4:4 | B3:2 D4:2 | A3:2 D4:2 | C#4:3 E4:1 | F#4:2 D4:2 | D4:2 B3:2 | E4:2 G4:2 | E4:3.5 -:.5'), 32, 'horn', .48, arcs(32, 4, .75, 1), -.25, n=2, acc=.06)
    s.line('air', tune('A5:8 F#5:4 E5:4 | A5:8 B5:4 A5:4'), 0, 'violins', .2, arcs(32, 8, .5, 1), -.5, .3, a=.9, rel=.8, acc=0)
    H = ['D3 A3 D4 F#4 A4', 'C#3 A3 C#4 E4 A4', 'B2 F#3 D4 F#4 A4', 'G2 D3 B3 D4 A4', 'F#3 A3 D4 F#4 A4', 'G2 D3 G3 B3 D4', 'E3 B3 D4 G4 B4', 'A2 E3 A3 D4 E4', 'B2 F#3 B3 D4 F#4', 'G2 D3 B3 D4 G4', 'A2 A3 D4 F#4 A4', 'A2 E3 C#4 E4 A4', 'B2 F#3 D4 F#4 A4', 'G2 D3 B3 D4 G4', 'E3 B3 D4 G4 B4', 'A2 E3 A3 C#4 E4']
    for i, h in enumerate(H):
        q = [midi(a) for a in h.split()]; k = [0, 1, 2, 3, 4, 3, 2, 1] if i % 2 == 0 else [0, 2, 1, 3, 4, 2, 3, 1]
        if i < 4: s.play('harp', harp, '5---3---', i * 4, .5, .8, .35, [q[0]] + [q[4]] * 7); s.play('harp', harp, '------2-', i * 4, .5, 1, .35, [q[4] + 12])
        else: s.play('harp', harp, '53435334' if i < 8 else '64546445' if i < 14 else '53424323', i * 4, .5, .95, .35, [q[j] - (i == 7 and n > 3 and j == 3) for n, j in enumerate(k)])
    for bar, sz in ((11, .75), (13, .5), (9, .4)): s.lay('low', cassa(sz), s.at(bar))
    for k in range(30): s.lay('timp', timp(.18 + .4 * (k / 30) ** 1.5, midi('A2')), s.at(10, 2.5) + k / 12)
    s.lay('timp', timp(.62, midi('A2')), s.at(11)); w = 2.6; s.lay('cym', swell(w, .9), s.at(11), .8, 0, -w)
    for bar in (2, 6, 10, 14): s.lay('sea', surf(8.5), s.at(bar) - 3)
    return s, dict(horn=(-18.5, .42, 'horn', 0), violins=(-19.5, .38, 'high', 0), cellotune=(-23, .3, 'low', 0), hightune=(-27, .5, 'high', 0), horn2=(-24, .5, 'horn', 0), basses=(-24.5, .16, 'low', 0), celli=(-23.5, .32, 'low', 0), violas=(-24, .36, 'high', 0), air=(-33, .6, 'high', 0), harp=(-24, .4, 'flat', 0), low=(-25, .3, 'drum', 0), timp=(-28, .4, 'drum', 0), cym=(-31, .3, 'bright', 0), sea=(-34, .15, 'sea', 0)), dict(room=dict(t60=2.7, dull=3000), want=-16.5, glue=1.5)

def fly():
    """Kittiwake over the bay: the same tune, up a tone, with the whole sky under it. 132 to the minute, E major."""
    s = Song('fly', 132, 32); A2 = slow(tune(KIT_A, 2), 2); B2 = slow(tune(KIT_B, 2), 2)
    env = [(0, .92), (30, 1), (32, .95), (62, 1.08), (64, 1.05), (96, 1.12), (120, 1.05), (128, .95)]
    s.line('horns', A2, 0, 'horns', .92, scaled(arcs(64, 8, .88, 1.05), (0, 1), (40, 1.05), (64, 1)), -.25, .25, keep=1, acc=.45, short=.96); s.line('bones', A2, 0, 'bones', .74, scaled(arcs(64, 8, .88, 1.05), (0, .85), (30, .9), (32, 1.05), (64, 1.1)), .3, .2, up=-12, acc=.35, short=.95)
    s.line('trumpets', A2[12:], 32, 'trumpets', .62, scaled(arcs(32, 8, .85, 1.05), (0, .7), (16, 1), (32, 1.05)), .15, .2, acc=.4, short=.95)
    s.line('violins', B2, 64, 'violins', 1.0, scaled(arcs(64, 8, .9, 1.05), (0, 1), (24, 1.1), (64, .95)), -.35, .35, up=12, keep=1, acc=.25, n=9); s.line('violins2', B2, 64, 'violins', .92, scaled(arcs(64, 8, .9, 1.05), (0, 1), (64, .95)), .05, .35, acc=.25); s.line('trumpets', B2, 64, 'trumpets', .72, scaled(arcs(64, 8, .86, 1.05), (0, .85), (16, 1.1), (32, .95), (48, .9), (64, .85)), .15, .2, acc=.4, short=.94)
    s.line('horns', slow(tune('E4:2 G#4:2 | A4:3 E4:1 | B4:2 G#4:2 | F#4:2 B4:2 | G#4:2 E4:2 | E4:2 A4:2 | A4:1 B4:1 C#5:2 | B4:2 A4:1 F#4:1'), 2), 64, 'horns', .78, arcs(64, 8, .82, 1.05), -.25, .25, acc=.3)                    # what the horns sing under the top of it
    s.line('counter', slow(tune('B4:2 G#4:2 | C#5:2 E5:2 | E5:2 C#5:2 | E5:2 D#5:2'), 2), 32, 'violins', .7, arcs(32, 8, .75, 1.1), -.3, .35, up=12, acc=.1)
    c = chords('E2,B2,G#3,B3:8 | D#2,B2,F#3,B3:8 | C#2,G#2,E3,B3:8 | A1,E2,C#3,B3:8 | G#2,B2,E3,B3:8 | A1,E2,C#3,A3:8 | F#2,A2,E3,A3:8 | B1,F#2,E3,F#3:4 B1,F#2,D#3,F#3:4 | C#2,G#2,E3,G#3,C#4:8 | A1,E2,C#3,A3,C#4:8 | B1,G#2,E3,G#3,E4:8 | B1,F#2,D#3,F#3,D#4:8 | C#2,G#2,E3,B3,E4:8 | A1,E2,C#3,A3,E4:8 | F#2,C#3,E3,A3,C#4:8 | B1,F#2,E3,F#3,B3:4 B1,F#2,D#3,F#3,B3:4')
    s.pad('celli', part(c, 1, 2), 0, 'celli', .6, env, .3); s.pad('violas', part(c, 3, 4), 0, 'violas', .55, env, 0.)
    s.pad('choir', [([a + 12 for a in q[2:]], b) for q, b in c[9:]], 64, 'women', .72, arcs(64, 16, .8, 1.05), -.05, .5); s.pad('choirlow', part(c[9:], 1, 2), 64, 'men', .7, arcs(64, 16, .8, 1.05), .1, .5)
    run = ['E4 B4 F#4 B4 G#4 B4 F#4 B4', 'D#4 B4 E4 B4 F#4 B4 E4 B4', 'C#4 B4 E4 B4 G#4 B4 E4 B4', 'C#4 A4 E4 A4 B4 A4 E4 A4', 'E4 B4 F#4 B4 G#4 B4 F#4 B4', 'C#4 A4 E4 A4 C#5 A4 E4 A4', 'C#4 A4 E4 A4 F#4 A4 E4 A4', 'E4 B4 F#4 B4 F#4 B4 E4 B4', 'C#4 G#4 E4 G#4 C#5 G#4 E4 G#4', 'C#4 A4 E4 A4 C#5 A4 E4 A4', 'E4 B4 G#4 B4 E5 B4 G#4 B4', 'D#4 B4 F#4 B4 D#5 B4 F#4 B4', 'E4 B4 G#4 B4 C#5 B4 G#4 B4', 'E4 A4 C#5 A4 E5 A4 C#5 A4', 'C#4 A4 E4 A4 F#4 A4 C#5 A4', 'E4 B4 F#4 B4 F#4 B4 E4 B4']
    for i, q in enumerate(run):
        m = [midi(a) for a in q.split()]; lo = under(c, i * 8)[0]; b = i * 8
        if i in (7, 15): m2 = [midi(a) for a in 'D#4 B4 F#4 B4 F#4 B4 D#4 B4'.split()]
        else: m2 = m
        for h, mm in ((0, m), (4, m2)):
            s.play('run', spic, '9565 7655 9565 7576', b + h, .25, .82 if i < 4 else .92, -.25, mm, who='violas'); s.play('shine', shine, '9474 6454 8474 6464', b + h, .25, .8, .45, [x + 12 for x in mm])
            s.play('lowrun', spic, '9556 5585', b + h, .5, .95, .3, [lo + 12, lo, lo, lo + 12, lo, lo, lo + 12, lo], who='celli', dur=.15); s.play('bass', buzzbass, '9-6-5-8-4-6-8-5-', b + h, .25, .95, 0, [lo if lo > 32 else lo + 12] * 16, dur=.17)
    for bar in range(1, 33):
        q = (bar - 1) // 8; f = bar % 8 == 0; T_ = ['9---- -5-7---5---', '9--5--7-9--5--6-', '9--6--8-9-6-9-76', '9--6--8-9-6-9-76'][q] if not f else ['9---5---7-7-8-89', '9-5-7-5-7-7-8989', '9--6--8-9-6-9-89', '9---8---9-9-9999'][q]
        s.play('taiko', taiko, T_, s.at(bar), .25, .95); s.play('low', cassa, '9-------' if q < 2 else '9---7---', s.at(bar), .5, .8)
        if q > 0: s.play('snare', snare, ['', '-2--5-2--2--5-23', '-23-8-2--23-8-34', '-23-8-2--23-8-34'][q] if not f else '3-4-5-5-66778899', s.at(bar), .25, .9 if q > 1 else .7, .1)
        s.play('hat', hat, '5232 6232 5232 6242', s.at(bar), .25, .8, -.35)
        for k, h in enumerate(T_.replace(' ', '')): s.hits.append((s.at(bar) + k * .25, .75)) if h in '89' and k % 4 == 0 else None
    for bar, v in ((1, .8), (9, .8), (17, 1), (25, .85), (21, .5)): s.lay('cym', crash(v), s.at(bar), .8)
    for bar in (9, 17, 25, 1): s.lay('cym', swell(1.8, .3), s.at(bar), .7, 0, -1.8)
    for i in range(16): q = under(c, i * 8)[0]; s.lay('timp', timp(.7, q + 12 if q < 40 else q), i * 8)
    s.lay('rise', riser(1.8, midi('B2')), s.at(17), .8, 0, -1.8); s.lay('rise', riser(1.8, midi('B2')), s.at(1), .6, 0, -1.8)
    return s, dict(horns=(-17.5, .34, 'horn', 0), bones=(-22, .26, 'bone', 0), trumpets=(-22, .32, 'trumpet', 0), violins=(-17.5, .34, 'high', 0), violins2=(-22, .3, 'high', 0), counter=(-23, .4, 'high', 0), celli=(-26, .25, 'low', .3), violas=(-26, .3, 'high', .3), choir=(-24, .5, 'ah', .15), choirlow=(-27, .45, 'ah', .15), run=(-24, .24, 'high', .15), shine=(-30, .35, 'bright', .2), lowrun=(-23.5, .16, 'low', .25), bass=(-22, .02, 'low', .4), taiko=(-19.5, .22, 'drum', 0), low=(-23, .15, 'deep', 0), snare=(-24.5, .25, 'drum', 0), hat=(-34, .1, 'bright', 0), cym=(-28, .2, 'bright', 0), timp=(-26, .3, 'drum', 0), rise=(-31, .4, 'bright', 0)), dict(room=dict(t60=2.2, dull=3600), want=-14.5, glue=2)

def mine(hot=False):
    """Below ground. Quiet: a drone, a heart, drops of metal, somebody's horn a long way off (72 to the minute, D minor). Hot: the same
    minute at a run (144), with the same harmony under it, so it can be faded in over the quiet one or played by itself."""
    if hot:
        s = Song('mineHot', 144, 32); area = [('D2 D2 Eb2 D2 D2 F2 Eb2 D2', 'A3 D4 A3 E4', 8), ('D2 D2 Bb2 D2 D2 G2 Eb2 D2', 'Bb3 Eb4 Bb3 G4', 8), ('D2 D2 Ab2 D2 D2 C3 Ab2 D2', 'C4 Eb4 Ab3 C4', 8), ('D2 D2 A2 D2 D2 F2 E2 D2', 'A3 D4 F4 D4', 4), ('C#2 C#2 A2 C#2 C#2 G2 E2 C#2', 'G3 C#4 E4 Bb3', 4)]; bar = 1
        for lo, hi, k in area:
            L = [midi(a) for a in lo.split()]; U = [midi(a) for a in hi.split()]
            for q in range(k):
                b = s.at(bar); g = .8 + .2 * ((bar - 1) % 8) / 7; s.play('low', spic, '96589657', b, .5, g, .2, L, who='celli', dur=.16, rel=.05); s.play('low', spic, '96589657', b, .5, g * .9, -.1, L, who='basses', dur=.17, rel=.05, n=2); s.play('bass', buzzbass, '9-6-8-5-9-6-5-7-', b, .25, .8 * g, 0, [x for x in L for _ in (0, 1)], dur=.14)
                s.play('trem', spic, '7454 6454 7454 6455', b, .25, .75 * g, -.35, U, who='violas', dur=.09, rel=.04); s.play('taiko', taiko, ('9--5--7-9--5-5--' if q % 2 == 0 else '9--5--7-9-7-5-79') if q % 8 < 7 else '9-7-9-7-99779999', b, .25, .92)
                s.play('rim', rim, '--5--5---5--5-5-' if q % 4 < 3 else '--5-55---5-55555', b, .25, .8, .35); s.play('hat', hat, '6343 5343 6343 5345', b, .25, .8, -.4); s.play('boom', cassa, '9-------' if q % 2 else '9-----5-', b, .5, .85); s.hits += [(b, .8), (b + 2, .7)]; bar += 1
        top = [('A4', 8), ('Bb4', 8), ('C5', 8), ('D5', 4), ('C#5', 4)]; b = 0
        for m, k in top:
            for q in range(k): s.play('high', spic, '5344 5344 5345 5456', b, .25, .55 + .4 * q / max(1, k - 1), -.1, [midi(m)] * 3 + [midi(m) + (1 if q >= k - 2 else 0)], who='violins', dur=.08, rel=.05, n=5, wide=.7); b += 4
        s.line('horns', tune('-:16 A3:3 Bb3:1 | A3:4 | A3:3 Bb3:1 | C4:4 | D4:3 Eb4:1 | G4:4 | F4:1.5 Eb4:.5 D4:2 | Bb3:4 | D4:3 Eb4:1 | G4:4 | Bb4:1.5 G4:.5 Eb4:2 | G4:4 | C4:3 D4:1 | Ab4:4 | G4:1.5 F4:.5 Eb4:2 | C4:4 | D4:3 Eb4:1 | Ab4:4 | C5:1.5 Bb4:.5 Ab4:2 | G4:4 | D4:1.5 E4:.5 A4:2 | Bb4:1.5 A4:.5 E4:2 | F4:1.5 E4:.5 D4:1 F4:1 | A4:4 | E4:1.5 F4:.5 Bb4:2 | A4:1.5 G4:.5 E4:2 | C#4:2 E4:2 | G4:3.4 -:.6'), 0, 'horns', .85, scaled(arcs(128, 8, .85, 1.05), (0, .8), (32, .85), (96, 1.05), (128, 1.05)), -.2, .3, keep=1, acc=.6, short=.92)
        for bar, c in ((1, 'D2 A2 Eb3'), (5, 'D2 A2 Eb3'), (9, 'D2 Bb2 G3'), (13, 'D2 Bb2 Eb3'), (17, 'D2 Ab2 C3'), (21, 'D2 Ab2 Eb3'), (25, 'D2 A2 F3'), (29, 'C#2 A2 G3')):
            for v, a in enumerate(c.split()): s.line('stab', [(midi(a), .4), (None, 11.6 - 8 * (bar % 8 == 1)), (midi(a), 3.6 - .2)], s.at(bar), 'bones', .95, [(0, 1.1), (3.9, 1.1), (4, .25), (15.4, 1.15)] if bar % 8 != 1 else [(0, 1.15), (3.9, .5), (7.2, 1.1)], .25 * (v - 1), .2, acc=.9)
            s.lay('cym', swell(1.5, .2), s.at(bar), .7, 0, -1.5) if bar > 1 else None
        for bar in (1, 9, 17, 25): s.lay('cym', crash(.8), s.at(bar), .7); s.lay('anvil', anvil(.8), s.at(bar), 1, .3); s.lay('timp', timp(.8, 38), s.at(bar))
        for k in range(24): s.lay('timp', timp(.25 + .6 * k / 24, 38 if k < 24 else 37), s.at(32, 1) + k / 6)
        return s, dict(horns=(-19, .36, 'horn', 0), low=(-20, .14, 'low', .2), bass=(-23.5, .03, 'low', .35), trem=(-25, .25, 'high', .1), high=(-26, .36, 'high', .1), taiko=(-19, .22, 'drum', 0), boom=(-23, .2, 'deep', 0), rim=(-30, .3, 'flat', 0), hat=(-34, .1, 'bright', 0), stab=(-22, .3, 'bone', 0), cym=(-29, .25, 'bright', 0), anvil=(-30, .4, 'flat', 0), timp=(-25, .3, 'drum', 0)), dict(room=dict(t60=1.9, dull=2600), want=-15, glue=2)
    s = Song('mine', 72, 16); sw = scaled(arcs(64, 8, .35, 1), (0, .7), (30, 1), (48, .85), (60, 1), (64, .7))
    c = chords('A2,D3,E3:16 | Bb2,Eb3,G3:16 | Ab2,C3,Eb3:16 | A2,D3,F3:8 | G2,C#3,E3:8'); s.pad('pad', part(c, 0, 1), 0, 'celli', .42, sw, .2, .4, a=.8, rel=.7); s.pad('pad2', part(c, 2), 0, 'violas', .36, sw, -.3, .4, a=.9, rel=.8)
    s.line('drone', tune('D2:64'), 0, 'basses', .5, arcs(64, 5.333, .55, 1), 0, .2, a=1., rel=1.); s.line('sub', tune('D1:64'), 0, 'sub', .8, arcs(64, 8, .5, 1), a=1, rel=1.)
    for bar in range(1, 17): s.play('heart', heart, '96------' if bar % 4 == 0 else '96--64--', s.at(bar), .5, .9); s.play('tick', tick, ['4--2-3--', '--3--2-3', '4--2----', '--3-2--2'][bar % 4], s.at(bar) + .25, .5, .7, .5 if bar % 2 else -.5)
    for b, m, v in ((2, 'A4', .8), (7.5, 'D5', .6), (9.5, 'E5', .7), (12.5, 'A4', .6), (18, 'Bb4', .8), (21.5, 'G4', .6), (24, 'Eb5', .75), (29.5, 'D5', .6), (33, 'C5', .8), (39, 'Ab4', .65), (41.5, 'Eb5', .75), (46, 'C5', .6), (50, 'F5', .55), (57, 'E5', .7), (60.5, 'C#5', .75)):
        for k, (dt, a, p) in enumerate(((0, 1, .3), (.75, .5, -.5), (1.5, .25, .6), (2.25, .13, -.7))): s.lay('tine', tine(v, midi(m)) * a, b + dt, 1, p * (1 if int(b) % 2 else -1))
    s.line('horn', tune('D4:1.5 E4:.5 A4:2 | Bb4:1.5 A4:.5 E4:2 | F4:1.5 E4:.5 D4:2 | C#4:3 -:1'), 48, 'horn', .42, arcs(16, 4, .75, 1), -.4, n=2, keep=1, acc=.05)
    s.line('men', tune('-:32 Ab2:8 C3:8 | A2:8 | G2:7 -:1'), 0, 'men', .4, arcs(64, 8, .4, 1), .1, .5)
    for b, m in ((12, 'A5'), (28, 'Bb5'), (44, 'Ab5'), (61, 'E5')): s.lay('glass', bowl(1, midi(m), 5.), b, 1, r.uniform(-.6, .6), -1.5)
    for b, v in ((14.5, .5), (30.75, .6), (47, .5), (62.5, .55)): s.lay('far', hammerlow(v), b, 1, r.uniform(-.7, .7))
    for b in (6, 26, 42, 58): s.lay('wind', surf(7.5, .55, 900), b)
    return s, dict(pad=(-22, .45, 'low', 0), pad2=(-25, .5, 'high', 0), drone=(-22, .2, 'low', 0), sub=(-27, 0, 'deep', 0), heart=(-23, .15, 'drum', 0), tick=(-33, .5, 'flat', 0), tine=(-23, .6, 'flat', 0), horn=(-26, 1.3, 'far', 0), men=(-26, .7, 'oo', 0), glass=(-31, .8, 'flat', 0), far=(-31, 1.1, 'far', 0), wind=(-36, .3, 'sea', 0)), dict(room=dict(t60=3.4, dull=2300, pre=.035, low=1.3), want=-18, glue=1.4)
def mineHot(): return mine(True)

def kettle():
    """A ton and a half of boiler plate, walking. Steam, chain, anvil; and Kit's tune, only half there, in the trombones. 84 to the minute, D minor."""
    s = Song('kettle', 84, 20); R = dict(D='D2:.75 D2:.25 Eb2:.5 D2:.5 C2:.5 D2:1 A1:.5', d='D2:.75 D2:.25 F2:.5 Eb2:.5 D2:1 C2:.5 Bb1:.5', B='Bb1:.75 Bb1:.25 C2:.5 Bb1:.5 A1:.5 Bb1:1 F1:.5', C='C2:.75 C2:.25 D2:.5 C2:.5 Bb1:.5 C2:1 G1:.5', G='G1:.75 G1:.25 A1:.5 G1:.5 F1:.5 G1:1 D2:.5', A='A1:.75 A1:.25 Bb1:.5 A1:.5 G1:.5 A1:1 E2:.5'); road = 'DdDd DdBCDBGA BCDA DdDd'.replace(' ', '')
    riff = [n for k in road for n in tune(R[k])]; dy = [(0, .85), (14, .9), (16, .8), (48, .9), (64, 1), (80, 1.02)]; s.line('riff', riff, 0, 'bones', .85, dy, .2, .25, acc=.9, short=.84); s.line('riff2', riff, 0, 'tuba', .95, dy, 0, acc=.6, short=.86); s.line('riffstr', riff, 0, 'celli', .9, dy, -.25, .3, acc=.8, short=.8, a=.03, rel=.09); s.line('riffbass', riff, 0, 'pulse', .8, dy, 0, .1, acc=1.2, short=.8)
    T_ = tune('D3:1.5 E3:.5 A3:2 | Bb3:1.5 A3:.5 E3:2 | F3:1.5 E3:.5 D3:1 Bb2:1 | C3:3 A2:1 | D3:1.5 E3:.5 A3:2 | D4:1.5 Bb3:.5 A3:2 | G3:1.5 F3:.5 E3:1 F3:1 | E3:3.6 -:.4'); s.line('bones', T_, 16, 'bones', .92, scaled(arcs(32, 4, .85, 1.05), (0, .95), (32, 1.08)), .15, .3, acc=.5, short=.96, n=4); s.line('horns', T_, 16, 'horns', .88, scaled(arcs(32, 4, .85, 1.05), (0, .9), (32, 1.08)), -.25, .3, up=12, keep=1, acc=.45, short=.96)
    s.line('horns', tune('F4:3 G4:1 | G4:3 A4:1 | A4:2 D5:2 | C#5:4'), 48, 'horns', .95, scaled(arcs(16, 4, .88, 1.05), (0, .9), (16, 1.1)), -.25, .3, keep=1, acc=.45, n=5); s.line('trumpets', tune('D4:.75 E4:.25 A4:3 | Bb4:.75 A4:.25 E4:3 | D4:.75 E4:.25 A4:1 D5:2 | C5:1 Bb4:1 A4:1.2 -:.8'), 64, 'trumpets', .85, None, .1, .25, keep=1, acc=.7, short=.93); s.line('horns', tune('D3:.75 E3:.25 A3:3 | Bb3:.75 A3:.25 E3:3 | D3:.75 E3:.25 A3:1 D4:2 | C4:1 Bb3:1 A3:1.2 -:.8'), 64, 'horns', .9, None, -.25, .25, acc=.6, short=.94)
    c = chords('D3,A3,D4:4 | D3,G3,D4:2 D3,A3,D4:2 | D3,F3,Bb3:4 | E3,G3,C4:4 | D3,A3,D4:4 | D3,F3,Bb3:2 D3,F3,A3:2 | D3,G3,Bb3:4 | C#3,E3,A3:4 | D3,F3,Bb3,D4:4 | E3,G3,C4,E4:4 | F3,A3,D4,F4:4 | E3,A3,C#4,E4:4 | F3,A3,D4,F4:4 | E3,G3,C4,E4:4 | F3,A3,D4,F4:8'); s.pad('violas', c, 16, 'violas', .6, [(0, .6), (32, .9), (48, 1.05), (64, .9)], -.2, .4); s.pad('men', part(c[10:], 0, 1, 2), 48, 'men', .85, arcs(32, 4, .85, 1.05), .1, .5); s.pad('women', part(c[10:], 2, 3), 48, 'women', .7, arcs(32, 4, .85, 1.05), -.1, .5)
    root = dict(D=38, d=38, B=34, C=36, G=43, A=33)
    for bar in range(1, 21):
        b = s.at(bar); q = (bar - 1) % 4; k = road[bar - 1]; rt = root[k] + 12; f5 = rt + 7
        s.play('stomp', hammerlow, '9-------8-----4-' if bar < 20 else '9---9---9-9-9-99', b, .25, .95); s.play('low', cassa, '9---7---', b, .5, .9); s.play('anvil', anvil, ('----8-------8---' if q < 3 else '----8-------8-57') if bar < 20 else '----9---9-9---99', b, .25, .95, .25); s.play('taiko', taiko, '9--4--5-8--4-4--' if q < 3 else '9--4--5-8-6-7-89', b, .25, .85, f=58); s.play('puff', puff, '------7-------5-' if bar % 2 else '------7---5---3-', b, .25, .9, -.4); s.play('rattle', rattle, '4-2-3-2-4-2-3-24', b, .25, .9, .45); s.hits += [(b, .9), (b + 2, .8)]
        if bar > 8: s.play('snare', snare, '----7--2----7-23' if q < 3 else '----7--2--3-7788', b, .25, .8, .05)
        if bar > 4: s.play('chug', spic, '9-5-6-5-8-5-6-5-' if bar < 13 else '9545 6545 8545 6556', b, .25, .8, .3, [rt] * 16 if bar < 13 else [rt, rt, rt, f5], who='celli', dur=.1, rel=.05)
        if bar > 16: s.play('top', spic, '7434 6434 7434 6435', b, .25, .8, -.3, [74, 69, 74, 77], who='violins', dur=.09, rel=.05, n=5, wide=.6)
    for bar, a, v in ((4, 'D3 G#3 A3', 3), (12, 'C#3 G3 A3', 3), (16, 'C#3 G3 A3', 3), (8, 'E3 A3 C4', 3)):
        for i, m in enumerate(a.split()): s.line('stab', [(midi(m), .4), (None, .6), (midi(m), .9)], s.at(bar, v), 'trumpets' if i else 'bones', .95, [(0, 1.05), (.9, .4), (1, .5), (2, 1.2)], .2 * (i - 1), .2, acc=.9)
    for bar in (1, 5, 13, 17): s.lay('cym', crash(.8), s.at(bar), .8); s.lay('cym', swell(2., .3), s.at(bar), .7, 0, -2.)
    return s, dict(riff=(-20.5, .22, 'bone', .12), riff2=(-22, .1, 'low', .15), riffstr=(-24, .2, 'low', .12), riffbass=(-23, .03, 'low', .35), bones=(-19.5, .3, 'bone', 0), horns=(-18.5, .34, 'horn', 0), trumpets=(-21.5, .32, 'trumpet', 0), violas=(-26, .32, 'high', .2), men=(-23.5, .45, 'ah', .15), women=(-25, .5, 'ah', .15), stomp=(-18.5, .22, 'drum', 0), low=(-22, .12, 'deep', 0), anvil=(-24.5, .3, 'flat', 0), taiko=(-21.5, .22, 'drum', 0), puff=(-29, .2, 'bright', 0), rattle=(-34, .2, 'bright', 0), snare=(-25, .25, 'drum', 0), chug=(-25, .15, 'low', .2), top=(-26, .3, 'high', .1), stab=(-23, .35, 'trumpet', 0), cym=(-29, .2, 'bright', 0)), dict(room=dict(t60=2.0, dull=2600, low=1.2), want=-14.5, glue=2)

def fight():
    """The harbour under attack: Kit's tune hurried and in the minor, thrown between horns and trumpets, then sung out by the strings. 150 to the minute, E minor, counted 3 and 3 and 2."""
    s = Song('fight', 150, 36); C = dict(Em='E2 G3 B3 E4', F='E2 A3 C4 F4', Am='A1 A3 C4 E4', C='C2 G3 C4 E4', EmB='B1 G3 B3 E4', EmG='G1 G3 B3 E4', AmC='C2 A3 C4 E4', Fd='A1 A3 C4 F#4', Bs='B1 F#3 B3 E4', B='B1 F#3 A3 D#4', D='D2 F#3 A3 D4', Bb='Bb1 F3 Bb3 D4', C7='C2 G3 B3 E4', A9='A1 G3 B3 E4')
    road = 'Em Em F Em | Em Am C EmB EmG C7 Fd B | C D Em Em Am Bb Bs B | C C Am A9 Em Em Bs B | C D Em D Am C Bs B'.replace('|', '').split(); ch = [[midi(a) for a in C[k].split()] for k in road]
    A = tune('E4:1.5 F#4:.5 B4:2 | C5:1.5 B4:.5 F#4:2 | G4:1.5 F#4:.5 E4:1 C4:1 | E4:3 B3:1 | E4:1.5 F#4:.5 B4:2 | E5:1.5 C5:.5 B4:2 | A4:1.5 G4:.5 F#4:1 G4:1 | F#4:3.5 -:.5')
    s.line('horns', A, 16, 'horns', .95, scaled(arcs(32, 4, .88, 1.08), (0, .95), (32, 1.08)), -.25, .3, keep=1, acc=.6, short=.92); s.line('bones', A[12:], 32, 'bones', .8, arcs(16, 4, .88, 1.05), .25, .2, up=-12, acc=.5, short=.92)
    s.line('trumpets', tune('G4:1.5 A4:.5 D5:2 | A4:1.5 B4:.5 E5:2 | B4:1.5 C#5:.5 F#5:2 | G5:1.5 F#5:.5 E5:1.6 -:.4'), 48, 'trumpets', .9, scaled(arcs(16, 4, .9, 1.05), (0, .85), (16, 1.1)), .2, .25, keep=1, acc=.6, short=.92); s.line('horns', tune('C5:1.5 B4:.5 A4:1 E4:1 | D5:1.5 C5:.5 Bb4:1 F4:1 | E5:2 F#4:2 | D#5:3.6 -:.4'), 64, 'horns', 1., scaled(arcs(16, 4, .9, 1.05), (0, .95), (16, 1.1)), -.25, .3, keep=1, acc=.55, short=.93, n=5)
    B = tune('G4:3 B4:1 C5:4 | E5:3 C5:1 B4:4 | G5:3 F#5:1 E5:2 B4:2 | F#5:6 D#5:1.7 -:.3'); dy = scaled(arcs(32, 8, .92, 1.05), (0, .95), (16, 1.05), (32, 1.05)); s.line('violins', B, 80, 'violins', 1.0, dy, -.35, .35, up=12, keep=1, acc=.25, n=9); s.line('violins2', B, 80, 'violins', .95, dy, .1, .35, acc=.25); s.line('trumpets', B, 80, 'trumpets', .72, dy, .2, .2, acc=.35, short=.95)
    s.line('horns', tune('E4:1.5 G4:.5 C5:2 | D5:1 C5:1 G4:2 | A4:1.5 C5:.5 E5:2 | D5:1 B4:1 G4:2 | E4:1.5 F#4:.5 B4:2 | G4:1.5 F#4:.5 E4:2 | E4:1.5 F#4:.5 B4:2 | F#4:3.5 -:.5'), 80, 'horns', .88, arcs(32, 4, .88, 1.05), -.3, .25, acc=.5, short=.92)      # under the long tune the short one goes on running
    E_ = tune('E5:1.5 D5:.5 C5:2 | F#5:1.5 E5:.5 D5:2 | G5:1.5 F#5:.5 E5:1 B4:1 | A4:1.5 B4:.5 D5:2 | C5:1.5 B4:.5 A4:1 C5:1 | E5:1.5 D5:.5 C5:1 E5:1 | F#5:4 | D#5:2.6 -:1.4'); s.line('trumpets', E_, 112, 'trumpets', .95, scaled(arcs(32, 4, .9, 1.05), (0, .95), (32, 1.12)), .2, .25, keep=1, acc=.6, short=.92); s.line('horns', E_, 112, 'horns', .95, scaled(arcs(32, 4, .9, 1.05), (0, .95), (32, 1.12)), -.25, .3, up=-12, acc=.6, short=.92, n=5)
    env = [(0, .8), (16, .9), (80, 1), (112, 1.05), (144, 1.1)]; pads = [(q, 4) for q in ch[4:]]; s.pad('violas', part(pads, 1, 2, 3), 16, 'violas', .6, env, 0, .5); s.pad('choir', [([q[1], q[2], q[3]], 4) for q in ch[20:]], 80, 'men', .85, arcs(64, 8, .85, 1.08), .1, .5); s.pad('women', [([q[2] + 12, q[3] + 12], 4) for q in ch[20:]], 80, 'women', .8, arcs(64, 8, .85, 1.08), -.1, .5)
    for i, q in enumerate(ch):
        b = i * 4; bar = i + 1; g = .85 if i < 4 else .95; last = i % 4 == 3; lo = q[0]; up = q[1:]; hit = i < 4 or i >= 28; roll = i in (19, 35)
        s.play('low', spic, '95595595', b, .5, g, .25, [lo, lo + 12, lo + 12] * 2 + [lo, lo + 12], who='celli', dur=.12, rel=.045); s.play('low', spic, '9--9--9-', b, .5, g, -.1, [lo] * 8, who='basses', dur=.2, rel=.06, n=3); s.play('bass', buzzbass, '9-6-6-9-6-6-9-6-', b, .25, .9, 0, [lo if lo >= 33 else lo + 12] * 16, dur=.15)
        s.play('run', spic, '9455 6494 5564 9465' if i >= 4 else '7343 5373 4453 7354', b, .25, .8 * g, -.35, [up[0], up[1], up[2], up[1], up[0] + 12, up[2], up[1], up[2]] * 2, who='violas', dur=.08, rel=.04)
        if i >= 12: s.play('high', spic, '6343 4364 3443 6345', b, .25, .75 if i < 20 else .85, -.05, [up[2] + 12, up[1] + 12, up[2] + 12, up[0] + 12], who='violins', dur=.07, rel=.045, n=5, wide=.7)
        s.play('taiko', taiko, ('9--4--9--4--9-4-' if i < 20 else '9-54--9-54--9-65') if not last else ('9--4--9-7-7-9989' if not roll else '9-9-9-9-99999999'), b, .25, .95, f=72); s.play('boom', cassa, '9-----6-----6---' if hit else '9-------7-------', b, .25, .9)
        s.play('snare', snare, ('6-235-236-235-34' if i < 4 else '7-238-237-238-34' if i < 20 else '7-348-347-348-45') if not last else ('6-235-236-556677' if i < 4 else '7-238-2378787889') if not roll else '4455556667778899', b, .25, .85, .12); s.play('hat', hat, '6353 5353 6353 5354', b, .25, .75, -.4)
        for h in (0, 1.5, 3): s.hits.append((b + h, .7 if h else .8))
        if hit or i in (4, 12, 20):
            for v, m in enumerate((lo + 12, up[0], up[2])):
                if i in (1, 3): s.line('stab', [(m, 3.7)], b, 'bones', .95, [(0, .45), (3.6, 1.15)], .25 * (v - 1), .2, acc=.7)
                elif hit and i < 34 or i < 4: s.line('stab', [(m, .6), (None, .9), (m, .6), (None, .9), (m, .7)], b, 'bones', .98, None, .25 * (v - 1), .2, acc=1.)
                elif i >= 34: s.line('stab', [(m, 3.8)], b, 'bones', .98, [(0, .6), (3.6, 1.15)], .25 * (v - 1), .2, acc=.8)
        if last or i in (0, 28): s.lay('anvil', anvil(.8), b + (3 if last else 0), 1, .35)
    for bar, v in ((1, .8), (5, .7), (13, .8), (21, 1), (29, .9)): s.lay('cym', crash(v), s.at(bar), .8); s.lay('cym', swell(1.4, .2), s.at(bar), .7, 0, -1.4); s.lay('timp', timp(.85, ch[bar - 1][0] + (12 if ch[bar - 1][0] < 38 else 0)), s.at(bar))
    for k in range(28): s.lay('timp', timp(.25 + .6 * k / 28, midi('B2')), s.at(35) + k / 3.5)
    s.lay('rise', riser(1.6, midi('B2')), s.at(21), .8, 0, -1.6); s.lay('rise', riser(1.6, midi('B2')), s.at(1), .8, 0, -1.6)
    return s, dict(horns=(-18, .3, 'horn', 0), bones=(-23, .25, 'bone', 0), trumpets=(-20, .3, 'trumpet', 0), violins=(-18.5, .32, 'high', 0), violins2=(-22.5, .3, 'high', 0), violas=(-27, .3, 'high', .25), choir=(-25, .45, 'ah', .15), women=(-26, .5, 'ah', .15), low=(-21, .14, 'low', .2), bass=(-23, .02, 'low', .35), run=(-25, .22, 'high', .12), high=(-27, .3, 'high', .1), taiko=(-19.5, .22, 'drum', 0), boom=(-23, .15, 'deep', 0), snare=(-22.5, .22, 'drum', 0), hat=(-34, .1, 'bright', 0), stab=(-21.5, .3, 'bone', 0), anvil=(-28, .35, 'flat', 0), cym=(-28, .22, 'bright', 0), timp=(-26, .3, 'drum', 0), rise=(-31, .4, 'bright', 0)), dict(room=dict(t60=1.9, dull=3200), want=-14.5, glue=2)

EYE = [('C2', 'G2 C3 Eb3', 8), ('Ab1', 'Ab2 C3 Eb3', 4), ('Ab1', 'Ab2 D3 F3', 4), ('F1', 'F2 C3 Ab3', 8), ('Db2', 'Ab2 F3 Ab3', 6), ('G1', 'G2 B2 D3', 2), ('C2', 'G2 C3 Eb3', 8), ('Ab1', 'Ab2 Eb3 C4', 4), ('G1', 'G2 Eb3 Bb3', 4), ('F1', 'Ab2 C3 F3', 4), ('G1', 'G2 C3 D3', 4), ('G1', 'G2 B2 D3', 8)]
def eye(hot=False):
    """The eye of the storm and the thing standing in it: Kit's tune sung very slowly, wide and dark, over drums the size of houses. 64 to the minute, C minor.
    Hot: strings, drums and brass at twice the pace, made to go on top of the slow one when the fight is on."""
    if hot:
        s = Song('eyeHot', 128, 32); b = 0
        for r0, up, k in EYE:
            lo = midi(r0); u = [midi(a) for a in up.split()]; lo2 = lo if lo >= 33 else lo + 12
            for q in range(k // 2):
                i = b // 4; g = .75 + .25 * i / 31; late = i >= 16
                s.play('low', spic, '9559 5595' if not late else '9659 6696', b, .5, g, .25, [lo2, lo2 + 12, lo2 + 12] * 2 + [lo2, lo2 + 12], who='celli', dur=.15, rel=.05); s.play('low', spic, '9--9--9-', b, .5, g, -.1, [lo2] * 8, who='basses', dur=.25, rel=.07, n=3); s.play('bass', buzzbass, '9-6-6-9-6-6-9-6-', b, .25, .9 * g, 0, [lo2] * 16, dur=.17)
                s.play('run', spic, '9455 6494 5564 9465', b, .25, .75 * g, -.35, [u[0] + 12, u[1] + 12, u[2] + 12, u[1] + 12] * 4, who='violas', dur=.09, rel=.045)
                if late: s.play('high', spic, '7454 5474 4554 7456', b, .25, .8 * g, 0, [u[2] + 24, u[1] + 24, u[2] + 24, u[0] + 24], who='violins', dur=.08, rel=.05, n=5, wide=.7)
                s.play('taiko', taiko, ('9-----7-----7-5-' if i < 8 else '9--5--8--5--8-55' if not late else '9-55--9-55--9-66') if i % 4 != 3 else '9--5--8-7-7-8899', b, .25, .95, f=62); s.play('stomp', hammerlow, '9-----------7---' if i % 2 == 0 else '9-----8-----7---', b, .25, .8); s.play('snare', snare, '--2---3---2---34' if i < 8 else '--237-2---237-35' if i % 4 != 3 else '--237-2-33557789', b, .25, .75, .12); s.play('hat', hat, '5343 4353 4343 5344', b, .25, .7, -.4)
                s.hits += [(b, .8), (b + 1.5, .6), (b + 3, .6)]
                if i % 2 == 0:
                    for v, m in enumerate((lo2, u[0], u[1])): s.line('stab', [(m, .6), (None, .9), (m, .6), (None, .9), (m, .8), (None, 1.2 if not late else .7), (m, 2 if not late else 2.4)][:7 if q + 1 < k // 2 else 5], b, 'bones', .85 + .12 * late, [(0, 1.05), (3.9, 1.05), (5, .5), (7.5, 1.1)], .25 * (v - 1), .2, acc=1.)
                b += 4
        s.line('horns', tune('-:8 | C4:1.5 D4:.5 G4:2 | Eb4:3 -:1 | C4:1.5 Eb4:.5 Ab4:2 | Ab4:1.5 G4:.5 Eb4:2 | D4:1.5 F4:.5 Bb4:2 | Ab4:1.5 F4:.5 D4:2 | C4:1.5 D4:.5 F4:2 | G4:1.5 F4:.5 C4:2 | F4:1.5 G4:.5 Ab4:2 | C5:3 -:1 | Db5:1.5 C5:.5 Ab4:2 | F4:1.5 G4:.5 Ab4:2 | Ab4:1.5 Bb4:.5 Db5:2 | D5:3 -:1 | C4:1.5 D4:.5 G4:2 | Eb5:1.5 D5:.5 C5:1 G4:1 | C5:1.5 D5:.5 Eb5:2 | G4:3 -:1 | Ab4:1.5 Bb4:.5 Eb5:2 | C5:3 Ab4:1 | Eb5:1.5 D5:.5 Bb4:2 | G4:3 -:1 | F4:1.5 G4:.5 C5:2 | Ab4:1.5 Bb4:.5 C5:2 | G4:1.5 Ab4:.5 C5:2 | D5:4 | G4:1.5 Ab4:.5 D5:2 | F5:1.5 Eb5:.5 D5:2 | D5:1.5 C5:.5 B4:2 | G4:3.4 -:.6'), 0, 'horns', .92, scaled(arcs(128, 4, .88, 1.06), (0, .8), (64, .92), (96, 1.05), (128, 1)), -.25, .3, keep=1, acc=.6, short=.92)
        for bar, v in ((1, .8), (9, .7), (17, .9), (25, 1), (29, .8)): s.lay('cym', crash(v), s.at(bar), .8); s.lay('cym', swell(1.7, .25), s.at(bar), .7, 0, -1.7); s.lay('anvil', anvil(.8), s.at(bar), 1, .35)
        return s, dict(horns=(-19, .36, 'horn', 0), stab=(-21, .32, 'bone', 0), low=(-20, .16, 'low', .2), bass=(-23, .03, 'low', .35), run=(-24.5, .26, 'high', .12), high=(-26, .35, 'high', .1), taiko=(-18.5, .24, 'drum', 0), stomp=(-21.5, .25, 'drum', 0), snare=(-25, .28, 'drum', 0), hat=(-34, .1, 'bright', 0), cym=(-29, .25, 'bright', 0), anvil=(-30, .4, 'flat', 0)), dict(room=dict(t60=2.4, dull=2800), want=-15.5, glue=2)
    s = Song('eye', 64, 16); T_ = tune('C4:3 D4:1 G4:4 | Ab4:3 G4:1 D4:4 | Eb4:3 D4:1 C4:2 Ab3:2 | C4:6 G3:2 | C4:3 D4:1 G4:4 | C5:3 Ab4:1 G4:4 | F4:3 Eb4:1 D4:2 Eb4:2 | D4:7 -:1'); up = scaled(arcs(64, 8, .8, 1.05), (0, .55), (16, .7), (32, .8), (48, 1.05), (54, 1.18), (58, 1), (64, .6)); c = [([midi(a) for a in [q[0]] + q[1].split()], q[2]) for q in EYE]
    s.line('women', T_, 0, 'women', .8, up, -.1, .55, n=9, keep=1, acc=.08); s.line('altos', tune('Eb3:3 G3:1 C4:4 | C4:4 F3:4 | Ab3:4 F3:4 | F3:6 D3:2 | Eb3:3 G3:1 Eb4:4 | Eb4:4 Bb3:4 | C4:8 | B3:7 -:1'), 0, 'men', .75, up, .15, .5, acc=.08); s.line('top', T_[12:], 32, 'violins', .8, scaled(arcs(32, 8, .85, 1.05), (0, .6), (16, 1), (22, 1.1), (32, .6)), -.3, .4, up=12, acc=.1, n=9)
    s.pad('men', part(c, 1, 2, 3), 0, 'men', .7, up, .05, .55); s.pad('celli', part(c, 1, 2), 0, 'celli', .62, up, .25, .35, a=.4, rel=.5); s.pad('violas', [([m + 12 for m in q[1:]], b) for q, b in c], 0, 'violas', .5, up, -.2, .4, a=.5, rel=.5)
    s.line('basses', [(q[0] if q[0] >= 31 else q[0] + 12, b) for q, b in c], 0, 'basses', .75, up, 0, .15, a=.3); s.line('sub', [(q[0] - 12 if q[0] >= 36 else q[0], b) for q, b in c], 0, 'sub', .9, up, a=.3, rel=.4)
    s.pad('brass', part(c[6:], 0, 1, 2, 3), 32, 'bones', .85, [(0, .3), (6.5, .85), (7.9, .5), (8, .4), (14.5, .95), (15.9, .55), (16, .7), (19.8, 1.05), (20, .75), (23.8, 1.15), (24, 1), (28, .4), (32, .2)], .15, .35, short=.97); s.line('horns', tune('G4:2 Eb4:2 C5:4 | Eb5:2 C5:2 Eb5:4 | C5:2 Ab4:2 G4:2 C5:2 | B4:4 G4:3 -:1'), 32, 'horns', .82, scaled(arcs(32, 8, .8, 1.05), (0, .6), (16, 1), (22, 1.12), (32, .5)), -.3, .3, acc=.25)
    s.line('shiver', tune('G5:16 | F5:8 | Ab5:6 G5:2 | G5:8 | Eb6:8 | F6:4 | D6:4 | D6:8'), 0, 'violins', .5, [(0, .35), (28, .8), (32, .5), (54, 1.1), (64, .3)], -.4, .5, a=.6, rel=.6, acc=0, vib=(8.5, 26, 0.))
    for bar in range(1, 17):
        v = [.62, .72, .8, .86, .95, .9][min(5, (bar - 1) // 3)] if bar < 15 else .55; s.lay('boom', cassa(v), s.at(bar)); s.lay('stomp', hammerlow(v), s.at(bar), .8); s.lay('taiko', taiko(v, None, 52), s.at(bar), .9)
        if bar >= 4: s.lay('taiko', taiko(v * .7, None, 52), s.at(bar, 4.5), .8); s.lay('boom', cassa(v * .6), s.at(bar, 3))
        if 7 <= bar <= 14: s.play('taiko', taiko, '--5---5-4-5-6-5-', s.at(bar), .25, .6 + .05 * (bar - 7), .1, f=52)
        if 9 <= bar <= 15: r0 = under(c, bar * 4 - 4)[0]; r1 = r0 if r0 >= 33 else r0 + 12; s.play('walk', spic, '9656 7656 8656 7666' if bar < 15 else '7434 5323 4222 3211', s.at(bar), .25, .55 + .06 * (bar - 9) if bar < 15 else .8, .1, [r1, r1, r1 + 12, r1], who='celli', dur=.18, rel=.07, n=5)
    for b0, L, m, z in ((28, 4, 'G2', .7), (44, 4, 'G2', .8), (52, 4, 'G2', 1.)):
        for k in range(int(L * 5)): s.lay('timp', timp(z * (.2 + .75 * (k / (L * 5)) ** 1.4), midi(m)), b0 + k / 5)
    for bar, v, w in ((9, .7, 3.4), (13, .9, 3.4), (14, 1., 2.)): s.lay('cym', crash(v), s.at(bar), .8); s.lay('cym', swell(w, .5), s.at(bar), .8, 0, -w)
    for b0, L in ((4, 9), (17, 10), (30, 9), (47, 10), (59, 9)): s.lay('wind', surf(L, .55, 1500), b0)
    for b0, m in ((6, 'G5'), (14, 'D6'), (22, 'C6'), (30, 'G5'), (62, 'D6')): s.lay('glass', bowl(1, midi(m), 6.), b0, 1, r.uniform(-.6, .6), -2)
    return s, dict(women=(-19.5, .6, 'ah', 0), altos=(-22.5, .5, 'ah', 0), top=(-21.5, .45, 'high', 0), men=(-22.5, .55, 'oo', 0), celli=(-23.5, .3, 'low', 0), violas=(-27, .4, 'high', 0), basses=(-23, .18, 'low', 0), sub=(-24, 0, 'deep', 0), brass=(-20.5, .35, 'bone', 0), horns=(-22, .45, 'horn', 0), shiver=(-29, .5, 'high', 0), boom=(-21, .3, 'deep', 0), stomp=(-23, .4, 'drum', 0), taiko=(-21, .4, 'drum', 0), walk=(-24, .22, 'low', 0), timp=(-25, .4, 'drum', 0), cym=(-28, .3, 'bright', 0), wind=(-33, .25, 'sea', 0), glass=(-32, .8, 'flat', 0)), dict(room=dict(t60=3.6, dull=2600, pre=.03, low=1.25), want=-15.5, glue=1.7)
def eyeHot(): return eye(True)

# ---------------------------------------------------------------- making them
SONGS = dict(home=(56, 32000), fly=(64, 32000), mine=(48, 32000), mineHot=(64, 32000), kettle=(64, 32000), fight=(64, 32000), eye=(56, 32000), eyeHot=(64, 32000))      # kbps, and the rate it is packed at (two layers of one track need the same)
USE = dict(title=['home'], home=['home'], mine=['mine', 'mineHot'], mineHot=['mineHot'], kettle=['kettle'], fly=['fly'], fight=['fight'], eye=['eye', 'eyeHot'])            # what the game asks for: a second file is the layer A.heat() brings in
VOL = dict(title=1.6, home=1.6, mine=1.5, mineHot=1.75, kettle=1.9, fly=1.9, fight=1.85, eye=1.7)                               # set by recording the game's own mixer: some 8 dB under the fighting and the talk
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
