"""Writes and plays all the music in Thunderwake: python music.py <cache folder> [names...]     (needs numpy, scipy, ffmpeg)
   Every note is written out below and every instrument is worked out here; nothing is sampled. A track is built on a circle, so note
   tails and the room's echo run round into the start and the loop has no seam. Files go to assets/audio/mu_<name>.mp3.

   One tune runs through the whole game, the brothers' (NINE): nine notes, three and three and three, that stop on the wrong one and leave
   a bar empty. In the menu, the feast, the fights and the ride that bar stays empty, or somebody hits a drum in it. Only STEPS and
   AFTER put the tenth note there, and it comes home. (Anyone adding a cue: leave the hole alone.)

   The players: a bowed lyre with horsehair strings (rough, two strings at once), its low sister, a bone flute, a lur, a plucked lyre,
   skins on hoops, feet on a floor, and men humming."""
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
WAVE = dict(bow=source(.95, 1, 1), brass=source(.55, 1, .12), voice=source(1.35, 1, .5), reed=source(.8, .35), saw=source(1., 1, .3), flute=source(2.1, .55, .2))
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
    men=dict(w='voice', n=8, det=10, a=.24, rel=.38, gl=.08, vib=(5.2, 20, .35), cut=(1500, 4200), air=.07), women=dict(w='voice', n=8, det=11, a=.24, rel=.38, gl=.08, vib=(5.5, 24, .3), cut=(1900, 5200), air=.08), pulse=dict(w='saw', n=3, det=9, a=.004, rel=.05, gl=.004, vib=(5, 0, 1), cut=(260, 2600), air=0), 
    harpa=dict(w='bow', n=2, det=5, a=.06, rel=.07, gl=.035, vib=(5.2, 7, .4), cut=(900, 4600), air=.10, rough=.34), lowharpa=dict(w='bow', n=2, det=5, a=.08, rel=.09, gl=.04, vib=(4.8, 5, .5), cut=(500, 2900), air=.09, rough=.4), drone=dict(w='bow', n=2, det=6, a=.6, rel=.5, gl=.02, vib=(4, 2, 1), cut=(380, 1700), air=.06, rough=.3),
    flute=dict(w='flute', n=1, det=1, a=.055, rel=.08, gl=.03, vib=(5.0, 13, .35), cut=(1300, 5600), air=.09, scoop=.5), lur=dict(w='brass', n=1, det=5, a=.09, rel=.18, gl=.05, vib=(4.3, 6, .5), cut=(320, 2300), air=.015), hum=dict(w='voice', n=6, det=9, a=.3, rel=.4, gl=.09, vib=(4.9, 14, .4), cut=(500, 1600), air=.04),
    sub=dict(w='voice', n=1, det=0, a=.06, rel=.12, gl=.03, vib=(5, 0, 1), cut=(70, 210), air=0))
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
            j = int(max(0, r.normal(0, .009) + .012) * SR) if n > 1 else 0; ph0 = r.random(); c = r.normal(0, P['det']) if n > 1 else 0; vr = P['vib'][0] * r.uniform(.93, 1.07); fr = hz(f + (c + wander(N, 1.6) * (1.5 + P['det'] * .35) + vb * P['vib'][1] * np.sin(2 * np.pi * vr * t + r.random() * 6)) / 100 - .3 * br * (P['w'] == 'brass')); cut = P['cut'][0] * (P['cut'][1] / P['cut'][0]) ** np.clip(lv * e * (1 + br), 0, 1.2); cut = np.minimum(cut, 5600); g = 1.
            if P.get('rough'): g = np.clip(1 + P['rough'] * wander(N, 55) * (.6 + br), .1, 2); fr = fr * (1 + .0022 * wander(N, 80) + .006 * br * wander(N, 30))      # horsehair: it catches and lets go, unevenly
            if P.get('scoop'): fr = fr * 2 ** (-P['scoop'] * br / acc / 12 if acc else 0)
            y = look(W, ph0 + np.cumsum(fr) / SR, cut, fr) * e * lv ** 1.3 * (1 + .05 * wander(N, 7)); y = y * g + nz[i * 311:i * 311 + N] * e * lv * P['air'] * (1 + br) * (g if P.get('rough') else 1); s.lay(bus, y.astype(np.float32), beat, 1 / np.sqrt(n), np.clip(pan + wide * (2 * i / max(1, n - 1) - 1) * (n > 1), -1, 1), j / SR)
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

def frame(v, m=None, f=86):
    """A skin on a hoop, held in the hand."""
    def one(v): d = .9; q = f * sfx.r.uniform(.97, 1.03); return loudn(dn(sfx.mix((sfx.skin(d, q, .11, .7 + .6 * v), 1), (sfx.body(d, 900, 4500, .012), .16 * v))), v)
    return held('frame%d' % f, v, one)
def bigdrum(v, m=None, f=54):
    def one(v): d = 1.5; q = f * sfx.r.uniform(.97, 1.03); return loudn(sfx.drive(dn(sfx.mix((sfx.skin(d, q, .26, .8 + .5 * v), 1), (sfx.thump(d, q * 2.6, q * 1.3, .03, .09, 2.6), .4), (sfx.body(d, 700, 3600, .014), .16 * v))), 1.6), v)
    return held('big%d' % f, v, lambda v: pair(lambda: one(v)))
def heart(v, m=None): return held('heart', v, lambda v: loudn(sfx.down(sfx.drive(sfx.lp(sfx.mix((sfx.skin(1.9, 56, .34, .4), 1), (sfx.thump(1.9, 84, 38, .05, .4, 4), .9)), 900), 2)), v), 1)
def stomp(v, m=None):
    """A bench of people bringing their feet down."""
    def one(v): return loudn(sfx.down(sfx.mix(*[(sfx.mix((sfx.thump(.4, sfx.r.uniform(105, 150), 60, .018, .06, 2.5), 1), (sfx.wood(.4, sfx.r.uniform(105, 150), .05), .9), (sfx.body(.4, 150, 1500, .012), .4)), sfx.r.uniform(.5, 1), sfx.r.uniform(0, .022)) for _ in range(6)], d=.5)), v)
    return held('stomp', v, lambda v: pair(lambda: one(v)))
def clap(v, m=None):
    def one(v): return loudn(sfx.down(sfx.mix(*[(sfx.mix((sfx.noise(.16, 700, 5200, -1) * sfx.dec(.16, .012, .0004), 1), (sfx.tones(.16, sfx.r.uniform(800, 1500), 1, .006), .5)), sfx.r.uniform(.4, 1), sfx.r.uniform(0, .026)) for _ in range(7)], d=.24)), v)
    return held('clap', v, lambda v: pair(lambda: one(v)), 4)
def bones(v, m=None): return held('bones', v, lambda v: loudn(dn(sfx.mix((sfx.tones(.1, np.array([1130, 1890, 2950, 4300]) * sfx.r.uniform(.95, 1.06), [1, .7, .5, .25], [.009, .007, .005, .003], .0003), 1), (sfx.crack(.1, .0008, 1800, 10000), .35))), v), 5)
def shields(v, m=None): return held('shields', v, lambda v: loudn(dn(sfx.mix((sfx.ironring(.9, sfx.r.uniform(560, 680), .7), .8), (sfx.wood(.9, 190, .05), .9), (sfx.crack(.9, .002, 900, 11000), .6), (sfx.thump(.9, 140, 60, .02, .06, 2.6), .7))), v), 3)
def hooves(v, m=None): return held('hooves', v, lambda v: pair(lambda: loudn(dn(sfx.mix((sfx.thump(.2, 165 * sfx.r.uniform(.9, 1.1), 80, .012, .032, 2.5), 1), (sfx.tones(.2, np.array([430, 690, 1130]) * sfx.r.uniform(.9, 1.1), [1, .7, .4], [.012, .009, .006], .0005), .7), (sfx.crack(.2, .0016, 900, 7000, -2), .4))), v)), 4)
def hey(v, m):
    """Men shouting one short note together."""
    def one(v):
        o = np.zeros(int(.5 * sfx.SR))
        for i in range(9): f = hz(m) * 2 ** (sfx.r.normal(0, .35) / 12); x = sfx.growl(.42, sfx.segx(.42, (0, f * .92), (.05, f * 1.04), (.42, f * .84)), sfx.mouth(.42, (0, 'e'), (.42, 'a'), k=sfx.r.uniform(.92, 1.08)), sfx.pip(.42, 0, .36, .02, .26), .18); sfx.put(o, sfx.one(x) * sfx.r.uniform(.5, 1), int(sfx.r.uniform(0, .03) * sfx.SR))
        return loudn(dn(o + .06 * sfx.noise(.5, 700, 5000, -2) * sfx.dec(.5, .07, .01)), v)
    return held('hey%d' % m, v, lambda v: pair(lambda: one(v)), 2)
def lyre(v, m):
    """A gut string on a hollow maple box, plucked near the end: quick to speak, gone in a second or two."""
    def one(v): f = hz(m); k = np.arange(1, 24); d = min(3.4, 1.6 + 170 / f); tau = (.62 + 62 / f) / (1 + .3 * (k - 1)); a = np.abs(np.sin(np.pi * k * .14)) / k ** (1.1 + .8 * (1 - v)) + .003; q = f * k * np.sqrt(1 + .0002 * k * k); return loudn(dn(sfx.pk(sfx.mix((sfx.tones(d, np.r_[q, q * 1.0012], np.r_[a, a * .6], np.r_[tau, tau * .75], .0012), 1), (sfx.body(d, 260, 1900, .007), .12), (sfx.tones(d, [214, 391], [1, .6], [.03, .02], .0008), .10)), 720, 1.2, 4)), v)
    return held('lyre%d' % m, v, one, 2)
def pluck(v, m):
    """The low bowed lyre, plucked instead: fat and short."""
    def one(v): f = hz(m); k = np.arange(1, 20); d = 1.1; tau = (.16 + 16 / f) / (1 + .28 * (k - 1)); a = np.abs(np.sin(np.pi * k * .22)) / k ** (1.2 + .7 * (1 - v)); return loudn(dn(sfx.mix((sfx.tones(d, f * k * np.sqrt(1 + .0003 * k * k), a, tau, .0012), 1), (sfx.body(d, 180, 1300, .01), .22), (sfx.thump(d, 170, 95, .012, .025, 2), .2))), v)
    return held('pluck%d' % m, v, one, 2)
def grind(v, m, dur=.15): return spic(v, m, 'lowharpa', dur, 3, .04, .3)
def spin(v, m, dur=.10): return spic(v, m, 'harpa', dur, 2, .035, .25)

# ---------------------------------------------------------------- the desk
COLOUR = dict(harpa=[(90, -14), (170, -2), (320, 2), (560, 1), (900, 3), (1500, 0), (2300, 1.5), (3400, -1), (5500, -8), (12000, -18)], flute=[(150, -20), (400, -2), (900, 1), (2000, 0), (4200, -4), (8000, -11), (14000, -18)],
    flat=[(20, 0), (16000, 0)],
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
NINE = 'D4:2 A4:1 G4:3 | B4:2 A4:1 E4:3 | F4:1 G4:2 E4:3'                                                      # and then six beats of nothing
HOLE, TENTH = ' | -:6', ' | D4:6'
NINE_ = NINE.replace('F4', 'F#4')                                                                             # with the sun on it
def slow(t, k): return [(m, b * k) for m, b in t]
def part(ch, *i): return [([c[j] for j in i if j < len(c)], b) for c, b in ch]
def arcs(total, each, lo=.72, hi=1., top=.55):
    """Phrases that lean toward their middles."""
    p = []
    for k in np.arange(0, total, each): p += [(k, lo), (k + each * top, hi), (k + each * .98, lo)]
    return p
def scaled(p, *pts): b = np.array([q[0] for q in p]); v = np.array([q[1] for q in p]); z = np.array(pts, float); x = np.unique(np.r_[b, z[:, 0]]); return list(zip(x, np.interp(x, b, v) * np.interp(x, z[:, 0], z[:, 1])))
def bow(s, bus, t, beat, vel=.8, dyn=None, pan=0., string=None, **kw):
    """The bowed lyre: a tune, with an open string sounding under it the whole time, as the bow cannot help touching both."""
    s.line(bus, t, beat, 'harpa', vel, dyn, pan, .12, acc=.45, **kw)
    if string: s.line(bus, [(None if m is None else midi(string), b) for m, b in t], beat, 'harpa', vel * .5, dyn, pan, .12, acc=.3)
def drone(s, bus, notes, beat, beats, each, vel=.6, dyn=None, who='drone', pan=0.):
    """Long low bows, changed one after another so that it never quite stops."""
    for i, m in enumerate(notes.split()): off = each * i / max(1, len(notes.split())); s.line(bus, [(midi(m), each)] * int(round(beats / each)), beat + off, who, vel, None if dyn is None else [(b - off, v) for b, v in dyn], pan + .25 * (i % 2 * 2 - 1), .2, acc=.12)

def menu():
    """The tune, sparse: a low bowed lyre, then the flute an octave up over men humming, then only scraps of it. The tenth note does not come. 84 to the minute, sixes."""
    s = Song('menu', 84, 12, 6); up = scaled(arcs(72, 6, .8, 1.), (0, .8), (24, .9), (42, 1.1), (48, .8), (72, .7))
    drone(s, 'drone', 'D2 A2', 0, 72, 12, .62, up); bow(s, 'harpa', tune(NINE + HOLE), 0, .8, arcs(24, 6, .8, 1.05), -.15, 'A3', keep=1, up=-12)
    s.line('flute', tune(NINE + HOLE), 24, 'flute', .75, arcs(24, 6, .8, 1.05), .25, up=12, keep=1); ch = chords('D3,A3,F4:6 | G2,D3,B3:6 | C3,G3,E4:6 | A2,E3,A3:6'); s.pad('hum', ch, 24, 'hum', .6, scaled(arcs(24, 6, .7, 1), (0, .6), (12, 1), (24, .5)), 0, .5)
    s.line('lur', tune('A3:3 E4:9'), 43, 'lur', .5, [(0, .6), (3, 1), (12, .2)], -.4); s.line('harpa2', tune('-:6 | D3:2 A3:1 G3:9 | -:6'), 48, 'harpa', .6, None, -.15); s.line('flute', tune('B4:2 A4:1 E4:9'), 60, 'flute', .5, [(0, 1), (12, .3)], .25, up=12)
    for b, ns in ((0, 'D3 A3'), (6, 'G2 D3'), (12, 'C3 G3'), (18, 'A2 E3 A3'), (24, 'D3 A3 D4'), (30, 'G2 D3 B3'), (36, 'C3 G3 E4'), (42, 'A2 E3 A3'), (48, 'D3 A3'), (54, 'G2 D3 A3'), (60, 'A2 E3 B3'), (66, 'A2 E3')):
        for i, m in enumerate(ns.split()): s.lay('lyre', lyre(.7 - .1 * i, midi(m)), b + i * .5, 1, .3)
    for b in range(0, 72, 6): s.lay('drum', frame(.35 if b % 12 else .55, None, 62), b, 1, -.1); s.lay('drum', frame(.2, None, 62), b + .75, 1, -.1)
    for b in (15, 40, 63): s.lay('sea', surf(9, .5, 1700), b)
    return s, dict(harpa=(-19, .4, 'harpa', 0), harpa2=(-23, .5, 'harpa', 0), flute=(-20.5, .6, 'flute', 0), hum=(-23, .5, 'oo', 0), lur=(-26, .9, 'horn', 0), drone=(-24, .3, 'low', 0), lyre=(-25, .4, 'flat', 0), drum=(-25, .4, 'drum', 0), sea=(-34, .2, 'sea', 0)), dict(room=dict(t60=3.0, dull=2600), want=-18, glue=1.5)

FEAST_A = 'D4:2 A4:1 G4:3 | B4:2 A4:1 E4:3 | F#4:1 G4:2 E4:3 | -:6 | D4:2 A4:1 G4:3 | B4:1 C5:1 B4:1 A4:2 G4:1 | F#4:2 E4:1 G4:3 | -:6'
FEAST_B = 'A4:2 B4:1 D5:2 B4:1 | A4:2 F#4:1 G4:3 | E4:2 G4:1 B4:2 G4:1 | A4:3 F#4:3 | A4:2 B4:1 D5:2 E5:1 | D5:2 B4:1 G4:3 | F#4:1 G4:1 A4:1 B4:2 G4:1 | A4:4 -:2'
FEAST_C = 'D4:1 E4:1 F#4:1 A4:3 | G4:1 F#4:1 E4:1 D4:3 | C4:1 D4:1 E4:1 G4:3 | F#4:1 E4:1 D4:1 E4:3 | D4:1 E4:1 F#4:1 A4:3 | B4:1 A4:1 G4:1 E4:3 | G4:1 F#4:1 E4:1 C4:3 | E4:3 -:3'
def feast():
    """The last feast: a stamping six, bowed lyre and flute, feet on the boards, and in the hole at the end of every line the whole table hits it. 110 to the minute."""
    s = Song('feast', 330, 48, 6); form = [('A', 0), ('A', 1), ('B', 2), ('C', 0), ('A', 2), ('B', 3)]; CH = dict(A='D2 G2 C3 D2 D2 G2 C3 D2', B='D2 G2 C3 D2 D2 G2 C3 A2', C='D2 G2 C3 A2 D2 G2 C3 A2')
    for k, (f, lv) in enumerate(form):
        b = k * 48; t = tune(dict(A=FEAST_A, B=FEAST_B, C=FEAST_C)[f]); bow(s, 'harpa', t, b, .85, arcs(48, 12, .85, 1.05), -.25, 'D4' if f != 'C' else None, keep=1, short=.86)
        if lv >= 1: s.line('flute', t, b, 'flute', .75, arcs(48, 12, .85, 1.05), .3, up=12, short=.85, acc=.5)
        if lv >= 2: bow(s, 'harpa2', t, b, .8, None, .1, None, up=-12, short=.86)
        if lv >= 3: s.line('lur', tune('D4:6 | D4:3 B3:3 | G3:3 C4:3 | D4:6 | D4:6 | G4:3 D4:3 | C4:3 G3:3 | A3:4 -:2'), b, 'lur', .8, None, .3, short=.9)
        for i, c in enumerate(CH[f].split()):
            q = b + i * 6; m = midi(c); hole = f == 'A' and i in (3, 7); s.line('low', [(m, 2.6), (None, .4), (m + 7 if m < 48 else m - 5, 2.4), (None, .6)], q, 'lowharpa', .8, None, 0, .15, acc=.6)
            third = m + (4 if c != 'D2' else 4); s.play('lyre', lyre, '7-46-4', q, 1, .8, .4, [m + 12, 0, third + 12, m + 19, 0, m + 24] if m < 45 else [m, 0, third, m + 7, 0, m + 12])
            s.play('stomp', stomp, '9-----' if not hole else '9--9--', q, 1, .9); s.play('clap', clap, '---7--' if not hole else '------', q, 1, .8, .2); s.play('frame', frame, '8-46-5' if lv < 2 else '8-57-6', q, 1, .8, -.3)
            if hole: s.play('clap', clap, '9-89--', q, 1, 1., -.1); s.play('men', hey, '9-----', q + 3, 1, 1., .1, [midi('D3')])
            if lv >= 2: s.play('bones', bones, '535535', q, 1, .7, .45)
    return s, dict(harpa=(-18, .22, 'harpa', 0), harpa2=(-22, .2, 'harpa', 0), flute=(-20.5, .3, 'flute', 0), lur=(-24, .35, 'horn', 0), low=(-21, .15, 'low', .1), lyre=(-23, .2, 'flat', 0), stomp=(-20, .2, 'drum', 0), clap=(-23, .28, 'flat', 0), frame=(-22, .2, 'drum', 0), men=(-22, .35, 'ah', 0), bones=(-32, .15, 'flat', 0)), dict(room=dict(t60=1.3, dull=2800), want=-16, glue=1.8)

FIGHT_CH = 'D2 D2 D2 C2 | D2 D2 F2 G2 | D2 D2 D2 C2 | Bb1 Bb1 C2 A1'
def fight(hot=False):
    """The harbour: skins, a low bowed figure that will not sit still, a lur across the water, and the tune in long notes. 126 to the minute.
    Hot: more of everything, made to go on top: running bows, men shouting on the beat, the tune on two lurs."""
    s = Song('fightHot' if hot else 'fight', 126, 32); ch = [midi(a) for a in (FIGHT_CH + ' | ' + FIGHT_CH).replace('|', ' ').split()]
    for i, m in enumerate(ch):
        b = i * 4; last = i % 8 == 7; late = i >= 16; lo = m if m >= 36 else m + 12
        if not hot:
            s.play('low', grind, '9-6-96-69-6-9565' if i % 2 == 0 else '9-6-96-69-69-696', b, .25, .85 + .15 * late, 0, [lo, lo, lo, lo, lo, lo + 1 if i % 4 == 3 else lo, lo, lo + 7, lo, lo, lo, lo, lo + 12, lo + 10, lo + 7, lo + 5])
            s.play('big', bigdrum, ('9-----6-9-------' if i % 2 == 0 else '9-----6-9---5-7-') if not last else '9---9---9-9-9999', b, .25, .95); s.play('frame', frame, '--5-6-5---5-6-55' if not late else '--546-54--546-65', b, .25, .75, -.35, f=112); s.play('bones', bones, '4-2-5-2-4-2-5-23', b, .25, .7, .4); s.hits += [(b, .5), (b + 2, .4)]
        else:
            u = [lo + 24, lo + 24 + (3 if m % 12 in (2, 9) else 4), lo + 31, lo + 36]; s.play('run', spin, '9565 7565 8565 7667', b, .25, .8, .35, [u[0], u[1], u[2], u[1], u[0], u[2], u[3], u[2], u[0], u[1], u[2], u[3], u[2], u[1], u[0], u[1]]); s.play('mid', grind, '9--9--9-9--9--7-', b, .25, .95, -.2, [lo + 12] * 16)
            s.play('big', bigdrum, '9--7--8-9--7--77' if not last else '9-99-99-9-999999', b, .25, 1., .1); s.play('frame', frame, '9-67-67-9-67-677', b, .25, .85, .3, f=96); s.play('men', hey, '9-------8-------' if i % 2 == 0 else '9-----7-8---9---', b, .25, .95, 0, [midi('D3') if m % 12 in (2, 5, 7, 10) else midi('C3')] * 16); s.play('iron', shields, '--------7-------', b, .25, .8, -.4)
            s.hits += [(b, .5), (b + 1.5, .3), (b + 2, .4)]
    T_ = slow(tune(NINE), 4 / 3); hole = [(None, 8)]                                                          # each three-beat half of the tune takes a bar
    if not hot:
        for b in (0, 64): s.line('lur', tune('D4:1 A3:7' if b == 0 else 'D4:1 A4:7'), b, 'lur', .95, [(0, .8), (3, 1.05), (8, .3)], -.4, acc=.6); s.line('lur', tune('A3:1 D4:5'), b + 9, 'lur', .7, [(0, .7), (2, .9), (6, .2)], .45, acc=.5)
        bow(s, 'harpa', T_ + hole, 32, .95, arcs(32, 8, .88, 1.08), -.1, 'D4', keep=1); bow(s, 'harpa', T_ + hole, 96, 1., arcs(32, 8, .9, 1.1), -.1, 'D4'); s.line('harpa2', T_ + hole, 96, 'harpa', .9, None, .2, up=-12, acc=.5)
        return s, dict(low=(-19.5, .12, 'low', .25), harpa=(-18.5, .3, 'harpa', 0), harpa2=(-23, .25, 'harpa', 0), lur=(-19.5, .5, 'horn', 0), big=(-18, .22, 'drum', 0), frame=(-22.5, .22, 'drum', 0), bones=(-32, .15, 'flat', 0)), dict(room=dict(t60=1.9, dull=2800), want=-15.5, glue=2)
    for b in (0, 32, 64, 96): s.line('lurs', T_ + hole, b, 'lur', 1., arcs(32, 8, .9, 1.08), -.25, .3, n=3, keep=b == 0 or None, acc=.6, up=0 if b < 64 else 0)
    for b in (0, 64): s.line('cry', tune('A5:7 G5:1 | B5:7 A5:1 | A5:3 G5:1 F5:3 G5:1 | E5:7 -:1'), b + 32, 'harpa', .7, arcs(32, 8, .8, 1.1), .35, .3, n=3)
    return s, dict(run=(-21, .2, 'harpa', .1), mid=(-22, .14, 'low', .2), lurs=(-18.5, .35, 'horn', 0), cry=(-25, .4, 'high', 0), big=(-18.5, .2, 'drum', 0), frame=(-21, .2, 'drum', 0), men=(-21, .35, 'ah', 0), iron=(-29, .3, 'flat', 0)), dict(room=dict(t60=1.9, dull=2800), want=-15.5, glue=2)

def tide():
    """Low tide: one flute that starts the tune and forgets where it was going, a plucked string now and then, the sea. No thunder and nothing big in it anywhere. 76 to the minute, threes."""
    s = Song('tide', 76, 20, 3); f = tune('D5:2 A5:1 | G5:5 -:1 | B5:2 A5:1 | E5:4 -:2 | -:3 | G5:1 A5:1 B5:1 | A5:2 G5:1 | E5:5 -:1 | D5:1 E5:2 | G5:4.4 -:1.6 | -:3 | E5:1 G5:1 A5:1 | B5:2 D6:1 | A5:5 -:1 | G5:1 E5:2 | D5:1 E5:4 -:1')
    s.line('flute', f, 0, 'flute', .72, scaled(arcs(60, 6, .78, 1.05), (0, .85), (36, 1), (45, 1.1), (60, .7)), .1, keep=1); drone(s, 'drone', 'G2 D3', 0, 60, 15, .45, [(0, .7), (30, 1), (60, .7)])
    for b, ns in ((0, 'G2 D3 B3'), (9, 'E3 B3'), (15, 'C3 G3 E4'), (21, 'E3 B3 G4'), (27, 'C3 G3 D4'), (33, 'D3 A3'), (36, 'G2 D3 B3'), (42, 'D3 A3 F#4'), (48, 'C3 G3 E4'), (54, 'D3 A3 E4')):
        for i, m in enumerate(ns.split()): s.lay('lyre', lyre(.62 - .08 * i, midi(m)), b + i * .67, 1, -.3)
    for b, m in ((12.5, 'D5'), (31, 'E5'), (56.5, 'D5')): s.lay('lyre', lyre(.35, midi(m)), b, 1, -.3)
    for b in (3, 15, 27, 40, 51): s.lay('sea', surf(8, .45, 1900), b)
    return s, dict(flute=(-19, .45, 'flute', 0), drone=(-28, .3, 'low', 0), lyre=(-23.5, .35, 'flat', 0), sea=(-32, .1, 'sea', 0)), dict(room=dict(t60=1.8, dull=2600), want=-20, glue=1.3)

def fog():
    """Almost nothing: two low strings not quite in tune with each other, a bow drawn so slowly that it whistles, and somebody humming a note who is not there. 60 to the minute."""
    s = Song('fog', 60, 15); s.line('drone', [(midi('D2'), 20)] * 3, 0, 'drone', .6, [(0, .7), (15, 1), (32, .6), (48, 1), (60, .7)], -.3, .2, a=2.5, rel=1.2, acc=0); s.line('drone', [(midi('D2') + .32, 15)] * 4, 7, 'drone', .55, None, .3, .2, a=2.5, rel=1.2, acc=0)
    for b, m, L, p in ((4, 'A5', 7, -.6), (19, 'G#5', 8, .5), (36, 'A5', 6, .6), (49, 'D#6', 7, -.4)): s.line('whistle', [(midi(m), L)], b, 'harpa', .5, [(0, .1), (L * .6, 1), (L, .05)], p, 0, n=1, a=1.5, rel=.8, acc=0, air=.35, vib=(3.1, 16, 1.))
    for b, t in ((11, 'E3:3 F3:3.5'), (29, 'E3:2.5 D#3:4'), (44, 'E3:3 F3:4')): s.line('hum', tune(t), b, 'hum', .6, [(0, .2), (3, 1), (6.5, .1)], 0, .7, gl=.35, a=.9, rel=.7, n=4, acc=0)
    for b in (0, 1.1, 30, 31.1): s.lay('drum', frame(.35 if b % 1 == 0 else .2, None, 50), b)
    for b, m in ((23, 'D3'), (41.5, 'A3'), (57, 'G#3')): s.lay('lyre', lyre(.5, midi(m)), b, 1, r.uniform(-.5, .5))
    for b, m in ((15, 'G#5'), (34, 'A5'), (53, 'E6')): s.lay('glass', bowl(1, midi(m), 6.), b, 1, r.uniform(-.6, .6))
    return s, dict(drone=(-22, .35, 'low', 0), whistle=(-30, .8, 'high', 0), hum=(-26, .9, 'oo', 0), drum=(-27, .6, 'deep', 0), lyre=(-30, .8, 'flat', 0), glass=(-34, .9, 'flat', 0)), dict(room=dict(t60=4.2, dull=1900, pre=.04), want=-23, glue=1.3)

def sneak():
    """The wrong bride goes for a walk: plucked strings on tiptoe, a flute that thinks this is very funny, and rests where everybody holds their breath. 112 to the minute."""
    s = Song('sneak', 112, 24); A = ['D3 - F3 - A3 - G#3 A3', 'D3 - F3 - C4 B3 Bb3 A3', 'G2 - Bb2 - D3 - C#3 D3', 'A2 - - A3 G#3 - - -']; B = ['D3 A3 G3 - B3 A3 E3 -', 'F3 G3 E3 - - - A2 -', 'D3 A3 G3 - B3 A3 E3 -', 'F3 G3 E3 - - - - -']; C = ['G2 - D3 - Bb2 - D3 -', 'C3 - G3 - E3 - G3 -', 'F3 - C#3 - A3 - C#3 -', 'A2 - E3 - A3 G3 F3 E3']
    form = A + A[:3] + B[3:] + B + C + A + B
    for i, bar in enumerate(form):
        b = i * 4; q = bar.split(); hush_ = i % 4 == 3
        for k, m in enumerate(q):
            if m != '-': s.lay('pizz', pluck(.75 if k % 4 else .95, midi(m)), b + k * .5 + (.05 if k % 2 else 0), 1, -.15); s.lay('pizz2', lyre(.45, midi(m) + 12), b + k * .5 + (.05 if k % 2 else 0), 1, .35) if 8 <= i else 0
        s.play('bones', bones, '--5---5---5---52' if not hush_ else '--5-----------3-', b, .25, .8, .4); s.play('frame', frame, '6-------4-------' if not hush_ else '6---------------', b, .25, .6, -.3, f=104)
        if 4 <= i < 8 or i >= 16: s.play('off', lyre, '-5-5-5-5' if not hush_ else '-5------', b, .5, .7, .2, [None, midi('F4'), None, midi('A4'), None, midi('F4'), None, midi('A4')] if q[0][0] in 'DF' else [None, midi('E4'), None, midi('G4')] * 2)
    s.line('flute', tune('-:6 A5:.25 G#5:.25 A5:.5 -:1 | -:4 | -:2 D6:.5 C#6:.5 C6:.5 B5:.5 | -:4'), 16, 'flute', .7, None, .3, short=.6, gl=.01, a=.02); s.line('flute', tune('D5:.5 A5:.5 G5:1 B5:.5 A5:.5 E5:1 | F5:.5 G5:.5 E5:1 -:2 | D5:.5 A5:.5 G5:1 B5:.5 A5:.5 E5:1 | F5:.5 G5:.5 E5:1 -:2'), 32, 'flute', .75, None, .3, short=.55, gl=.012, a=.02, keep=1)
    s.line('flute', tune('G5:.75 F5:.25 D5:1 Bb5:1 A5:1 | G5:.75 E5:.25 C5:1 G5:1 -:1 | F5:.75 E5:.25 C#5:1 A5:1 G5:1 | E5:1 C#5:1 -:2'), 48, 'flute', .75, None, .3, short=.7, a=.03); s.line('flute', tune('-:6 E6:.25 D#6:.25 E6:.5 -:1'), 72, 'flute', .6, None, .3, short=.6, gl=.01, a=.02); s.line('flute', tune('D5:.5 A5:.5 G5:1 B5:.5 A5:.5 E5:1 | F5:.5 G5:.5 E5:1 -:2 | D5:.5 A5:.5 G5:1 B5:.5 A5:.5 E5:1 | F5:.5 G5:.5 E5:1 -:2'), 80, 'flute', .75, None, .3, short=.55, gl=.012, a=.02)
    s.line('low', tune('D2:3 -:1 | D2:3 -:1 | G2:3 -:1 | A2:1 -:3 | D2:3 -:1 | F2:1 E2:1 -:2 | D2:3 -:1 | F2:1 E2:1 -:2'), 64, 'lowharpa', .55, None, 0, short=.8)
    return s, dict(pizz=(-18.5, .22, 'flat', 0), pizz2=(-25, .3, 'flat', 0), off=(-27, .25, 'flat', 0), flute=(-21, .35, 'flute', 0), low=(-26, .2, 'low', 0), bones=(-27, .25, 'flat', 0), frame=(-24, .25, 'drum', 0)), dict(room=dict(t60=1.3, dull=2600), want=-18, glue=1.5)

def reception():
    """The veil comes off: the feast's own dance at a gallop, with lurs. 156 to the minute, sixes."""
    s = Song('reception', 468, 64, 6); CH = dict(A='D2 G2 C3 D2 D2 G2 C3 D2', B='D2 G2 C3 D2 D2 G2 C3 A2', X='Bb2 Bb2 C3 C3 D2 D2 A2 A2'); X = 'F4:2 G4:1 A4:3 | D5:3 A4:3 | G4:2 A4:1 C5:3 | E5:3 C5:3 | D5:2 C5:1 A4:2 F4:1 | G4:2 A4:1 D4:3 | E4:2 G4:1 A4:3 | C#5:3 -:3'
    form = ['A', 'A', 'B', 'X', 'A', 'B', 'X', 'B']
    for k, f in enumerate(form):
        b = k * 48; t = tune(dict(A=FEAST_A, B=FEAST_B, X=X)[f]); hi = k in (1, 4, 5, 7); s.line('lurs', t, b, 'lur', 1., arcs(48, 12, .9, 1.08), -.25, .3, n=3, short=.85, acc=.6, a=.03, rel=.07, keep=1) if f != 'X' or k == 6 else 0
        bow(s, 'harpa', t, b, .95, arcs(48, 12, .88, 1.08), .1, 'D4', up=0, short=.8, keep=1 if f == 'X' else None); s.line('flute', t, b, 'flute', .85, None, .35, up=12, short=.8, a=.02) if hi else 0
        for i, c in enumerate(CH[f].split()):
            q = b + i * 6; m = midi(c); lo = m if m < 45 else m; hole = f == 'A' and i in (3, 7); s.play('low', grind, '9-67-6', q, 1, .9, 0, [lo, 0, lo, lo + 7 if lo < 45 else lo - 5, 0, lo]); u = lo + 24 if lo < 44 else lo + 12
            maj = 3 if f == 'X' and c == 'D2' else 4; s.play('run', spin, '856756', q, 1, .75, .4, [u, u + maj, u + 7, u + 12, u + 7, u + maj]) if not hole else 0
            s.play('big', bigdrum, '9--7--' if not hole else '9--9--', q, 1, .95); s.play('frame', frame, '8-57-5', q, 1, .85, -.3, f=100); s.play('clap', clap, '---8--' if not hole else '8-9-9-', q, 1, .85, .25); s.play('bones', bones, '535535', q, 1, .7, .45); s.hits += [(q, .45), (q + 3, .3)]
            if hole: s.play('men', hey, '9--9--', q, 1, 1., 0, [midi('D3'), 0, 0, midi('A3')] * 2); s.play('iron', shields, '---8--', q, 1, .9, -.4)
        if f == 'X': s.pad('men2', chords('Bb2,F3,D4:12 | C3,G3,E4:12 | D3,A3,F4:12 | A2,E3,C#4:9 A2,E3,C#4:3'), b, 'men', .85, [(0, .7), (48, 1.1)], 0, .5)
    return s, dict(lurs=(-18.5, .28, 'horn', 0), harpa=(-19, .2, 'harpa', 0), flute=(-22.5, .3, 'flute', 0), run=(-24.5, .2, 'harpa', .1), low=(-20.5, .12, 'low', .25), big=(-18.5, .18, 'drum', 0), frame=(-22, .18, 'drum', 0), clap=(-23, .25, 'flat', 0), bones=(-31, .1, 'flat', 0), men=(-20, .35, 'ah', 0), men2=(-22, .4, 'ah', 0), iron=(-28, .3, 'flat', 0)), dict(room=dict(t60=1.4, dull=2900), want=-15.2, glue=2)

def thrym():
    """Thrym, jilted: a wedding waltz with boots on. It is far too heavy to dance to and he means every step of it. 144 to the minute, threes, G minor."""
    s = Song('thrym', 144, 48, 3); CH = 'G2 G2 Eb2 Eb2 C2 C2 D2 D2 G2 G2 Bb2 Bb2 Eb2 C2 D2 D2'.split(); CH = CH + 'G2 G2 F2 F2 Eb2 Eb2 D2 D2 C2 C2 G2 G2 A2 A2 D2 D2'.split() + CH[:12] + 'C2 D2 G2 G2'.split(); TR = {'G2': 3, 'Eb2': 4, 'C2': 3, 'D2': 4, 'Bb2': 4, 'F2': 4, 'A2': 4}
    T1 = 'G4:2 D5:1 | C5:2 Bb4:1 | G4:2 Bb4:1 | Eb5:3 | D5:1 C5:1 Bb4:1 | C5:2 G4:1 | A4:3 | F#4:2 -:1 | G4:2 D5:1 | C5:2 Bb4:1 | D5:2 F5:1 | D5:3 | G5:1 Eb5:1 Bb4:1 | C5:1 A4:1 G4:1 | F#4:2 A4:1 | D5:2 -:1'
    T2 = 'Bb4:3 | D5:2 G5:1 | A5:3 | F5:2 C5:1 | G5:2 F5:1 | Eb5:2 Bb4:1 | A4:1 Bb4:1 C5:1 | D5:3 | Eb5:3 | G5:2 C5:1 | Bb4:3 | D5:2 G4:1 | C#5:3 | E5:2 A4:1 | D5:3 | F#5:2 -:1'
    s.line('lurs', tune(T1), 0, 'lur', .95, arcs(48, 6, .85, 1.08), -.25, .3, n=3, acc=.6, keep=1); bow(s, 'harpa', tune(T2), 48, 1., arcs(48, 6, .85, 1.1), -.1, None, keep=1); s.line('harpa2', tune(T2), 48, 'harpa', .9, arcs(48, 6, .85, 1.1), .3, .3, up=-12, n=3, acc=.5); s.line('lurs', tune(T1.rsplit('|', 4)[0] + '| C5:1 A4:1 G4:1 | F#4:2 A4:1 | G4:3 | -:3'), 96, 'lur', 1., arcs(48, 6, .9, 1.1), -.25, .3, n=3, acc=.7); s.line('harpa2', tune(T1.rsplit('|', 4)[0] + '| C5:1 A4:1 G4:1 | F#4:2 A4:1 | G4:3 | -:3'), 96, 'harpa', .9, None, .3, .3, n=3, acc=.5, up=12)
    for i, c in enumerate(CH):
        b = i * 3; m = midi(c); lo = m if m >= 36 else m + 12; v = .85 if i < 32 else 1; end = i % 16 >= 14
        s.play('big', bigdrum, '9--5--' if not end else '9-7-79', b, .5, v); s.play('stomp', stomp, '--7-6-', b, .5, .8 * v); s.play('low', grind, '9-----', b, .5, 1., 0, [lo], dur=.5); s.play('low', grind, '--6-6-', b, .5, .8, 0, [lo + 7] * 6, dur=.14); s.hits.append((b, .5))
        s.play('lyre', lyre, '--7-6-', b, .5, .9, .4, [lo + 24 + TR[c]] * 6); s.play('lyre', lyre, '--7-6-', b, .5, .9, .4, [lo + 19] * 6); s.play('frame', frame, '8-5535' if i % 2 else '8-5-5-', b, .5, .8 * v, -.35, f=92)
        if i % 8 == 0: s.lay('ice', bowl(1, midi('D6') if i % 16 else midi('G5'), 4.), b, 1, r.uniform(-.5, .5))
        if i % 4 == 3: s.lay('iron', shields(.8), b + 2, 1, -.4)
    s.pad('men', [([midi(c) + 12 if midi(c) < 41 else midi(c), midi(c) + 19 if midi(c) < 41 else midi(c) + 7, (midi(c) + 12 if midi(c) < 41 else midi(c)) + 12 + TR[c]], 3) for c in CH[16:]], 48, 'men', .85, scaled(arcs(96, 12, .8, 1.05), (0, .7), (48, 1), (96, .9)), 0, .5)
    return s, dict(lurs=(-18, .32, 'horn', 0), harpa=(-18.5, .28, 'harpa', 0), harpa2=(-22.5, .3, 'harpa', 0), low=(-20, .12, 'low', .2), men=(-22, .45, 'ah', 0), big=(-18, .22, 'drum', 0), stomp=(-22, .2, 'drum', 0), frame=(-23, .2, 'drum', 0), lyre=(-24.5, .2, 'flat', 0), ice=(-30, .7, 'flat', 0), iron=(-28, .4, 'flat', 0)), dict(room=dict(t60=2.2, dull=2700), want=-15.2, glue=2)

def ride():
    """Two goats, one axle, no brakes: hooves for drums, and the tune with the whole sky under it. 152 to the minute."""
    s = Song('ride', 152, 40); CH = 'D2 D2 G2 G2 C3 C3 A2 A2 | D2 D2 G2 G2 F2 C3 A2 A2 | Bb2 Bb2 F2 F2 C3 C3 D2 D2 | Bb2 Bb2 F2 F2 G2 G2 A2 A2 | D2 D2 G2 G2 C3 C3 A2 A2'.replace('|', ' ').split(); T_ = slow(tune(NINE), 4 / 3); T_ = T_ + [(None, 8)]
    bow(s, 'harpa', T_, 0, .95, arcs(32, 8, .88, 1.08), -.2, 'D4', keep=1); s.line('lurs', T_, 32, 'lur', .95, arcs(32, 8, .88, 1.08), -.3, .3, n=3, acc=.5, keep=1); s.line('flute', T_, 32, 'flute', .85, None, .3, up=12)
    U = tune('F5:3 D5:1 Bb4:4 | A4:3 C5:1 F5:4 | E5:3 G5:1 C6:3 B5:1 | A5:6 G5:1 F5:1 | D5:3 F5:1 Bb5:4 | A5:3 F5:1 C5:4 | B4:3 D5:1 G5:3 A5:1 | E5:4 A5:3 -:1'); s.line('harpa', U, 64, 'harpa', 1., arcs(64, 8, .88, 1.1), -.1, .3, n=3, acc=.4, keep=1); s.line('flute', U, 64, 'flute', .8, arcs(64, 8, .85, 1.08), .35, up=0)
    s.pad('men', chords('Bb2,F3,D4:8 | F3,A3,C4:8 | C3,G3,E4:8 | D3,A3,F4:8 | Bb2,F3,D4:8 | F3,A3,C4:8 | G2,D3,B3:8 | A2,E3,C#4:8'), 64, 'men', .8, scaled(arcs(64, 16, .8, 1.05), (0, .8), (64, 1.1)), 0, .5)
    s.line('lurs', T_, 128, 'lur', 1., arcs(32, 8, .9, 1.1), -.3, .3, n=4, acc=.6); bow(s, 'harpa', T_, 128, 1., arcs(32, 8, .9, 1.1), .1, 'D4', up=12); s.line('flute', T_, 128, 'flute', .8, None, .35, up=12)
    for i, c in enumerate(CH):
        b = i * 4; m = midi(c); u = m + 12 if m < 45 else m; g = '9-659-659-659-65' if i % 4 != 3 else '9-659-659-999-99'
        s.play('hoof', hooves, g, b, .25, .85 if i < 8 else 1., .15); s.play('low', grind, '9-669-669-669-66', b, .25, .85, 0, [m if m < 44 else m - 0] * 8 + [m + 7 if m < 42 else m] * 8); s.play('big', bigdrum, '9-------7-------' if i % 4 != 3 else '9-------7---7-77', b, .25, .9); s.play('frame', frame, '--5---6---5---65', b, .25, .75, -.35, f=108); s.hits += [(b, .45), (b + 2, .3)]
        s.play('run', spin, '7455 6455 7455 6456', b, .25, .75, .4, [u + 12, u + 19, u + 24, u + 19] * 4)
        if i % 8 == 0: s.lay('cym', surf(3.2, .3, 4200), b, 1, 0, -1.0)
    return s, dict(harpa=(-18.5, .28, 'harpa', 0), lurs=(-19, .35, 'horn', 0), flute=(-21.5, .4, 'flute', 0), men=(-23, .5, 'ah', 0), low=(-20.5, .12, 'low', .2), run=(-24.5, .22, 'harpa', .1), hoof=(-20.5, .2, 'flat', 0), big=(-19, .2, 'drum', 0), frame=(-24, .2, 'drum', 0), cym=(-29, .3, 'sea', 0)), dict(room=dict(t60=2.0, dull=3200), want=-15.5, glue=2)

def ice():
    """Two brothers and one hammer: the low bowed lyre says a line, the flute answers with the rest of it, and toward the end neither waits for the other. 69 to the minute, sixes."""
    s = Song('ice', 69, 10, 6)
    bow(s, 'harpa', tune('D4:2 A4:1 G4:3'), 0, .85, [(0, .8), (3, 1.05), (6, .5)], -.4, 'D4', up=-12); s.line('flute', tune('B4:2 A4:1 E4:3'), 6, 'flute', .75, [(0, .8), (3, 1), (6, .4)], .45, up=12); bow(s, 'harpa', tune('F4:1 G4:2 E4:3'), 12, .85, [(0, .8), (2, 1.05), (6, .5)], -.4, 'A3', up=-12, keep=1); s.line('flute', tune('-:2 E4:1 F4:3'), 18, 'flute', .65, [(0, .8), (3, 1), (6, .3)], .45, up=12)
    bow(s, 'harpa', tune('D4:2 Bb4:1 A4:3 | G4:1 F4:2 D4:3'), 24, .9, arcs(12, 6, .8, 1.08), -.4, None, up=-12); s.line('flute', tune('-:3 F5:2 E5:1 | D5:3 A4:2 Bb4:1 | G4:6'), 24, 'flute', .75, arcs(18, 6, .8, 1.05), .45, up=12, keep=1); bow(s, 'harpa', tune('E4:2 G4:1 C#5:3 | D5:2 C5:1 A4:3'), 36, 1., arcs(12, 6, .85, 1.15), -.4, None, up=-12); s.line('flute', tune('Bb4:3 A4:3 | F4:2 G4:1 E4:3 | -:3 D4:2 A4:1 | G4:6'), 42, 'flute', .8, scaled(arcs(24, 6, .8, 1.05), (0, 1.1), (12, .8), (24, .4)), .45, up=12)
    bow(s, 'harpa', tune('F4:3 E4:3 | -:6'), 48, .7, [(0, 1), (6, .3), (12, .3)], -.4, None, up=-12); drone(s, 'drone', 'D2 A2', 0, 60, 15, .55, [(0, .7), (36, 1), (48, .8), (60, .6)])
    s.pad('hum', chords('G2,D3,Bb3:6 | D3,A3,F4:6 | A2,E3,C#4:6 | D3,A3,F4:6 | Bb2,F3,D4:6 | A2,E3,A3:6'), 24, 'hum', .55, [(0, .4), (15, 1), (28, .7), (36, .3)], 0, .6)
    for b, m in ((3, 'D6'), (15, 'A5'), (21, 'F6'), (33, 'D6'), (45, 'E6'), (54, 'A5')): s.lay('glass', bowl(1, midi(m), 6.), b, 1, r.uniform(-.6, .6), -1)
    for b, ns in ((0, 'D3 A3'), (6, 'G3 D4'), (12, 'C3 G3'), (18, 'A2 E3'), (24, 'G2 D3'), (30, 'D3 A3'), (36, 'A2 E3'), (42, 'D3 A3'), (48, 'Bb2 F3'), (54, 'A2 E3')): [s.lay('lyre', lyre(.6 - .1 * i, midi(m)), b + i * .5, 1, 0) for i, m in enumerate(ns.split())]
    for b in (0, 24, 36, 48): s.lay('drum', frame(.55, None, 56), b); s.lay('drum', frame(.3, None, 56), b + .8)
    return s, dict(harpa=(-18.5, .45, 'harpa', 0), flute=(-19.5, .55, 'flute', 0), hum=(-25, .5, 'oo', 0), drone=(-25.5, .3, 'low', 0), glass=(-32, .9, 'flat', 0), lyre=(-26, .5, 'flat', 0), drum=(-24, .45, 'drum', 0)), dict(room=dict(t60=3.2, dull=3000, pre=.03), want=-18, glue=1.5)

SERP = [('D2', 'A2 D3 F3', 8), ('E2', 'B2 E3 G3', 8), ('G1', 'D3 G3 Bb3', 8), ('Eb2', 'Bb2 G3 Bb3', 4), ('A1', 'E3 A3 C#4', 4), ('D2', 'A2 D3 F3', 8), ('B1', 'F2 D3 G#3', 8), ('A1', 'E3 G3 C#4', 8)]
def serpent(hot=False):
    """The thing that goes round the world: drums the size of houses, men, and the tune sung so slowly that it is a landscape. 58 to the minute.
    Hot: bows, skins and lurs at twice the pace, to go on top of the slow one."""
    if hot:
        s = Song('serpentHot', 116, 28); b = 0
        for r0, up, k in SERP:
            m = midi(r0); lo = m if m >= 36 else m + 12; u = [midi(a) for a in up.split()]
            for q in range(k // 2):
                i = b // 4; late = i >= 14; last = i % 4 == 3
                s.play('low', grind, '9-969-969-969-99' if late else '9--69--69--69-69', b, .25, .95, 0, [lo] * 8 + [lo + 12, lo + 12, lo, lo, lo + 1, lo + 1, lo, lo]); s.play('run', spin, '9565 8565 9565 8577', b, .25, .8, .35, [u[0] + 12, u[1] + 12, u[2] + 12, u[1] + 12, u[2] + 12, u[1] + 12, u[0] + 12, u[1] + 12] * 2)
                s.play('big', bigdrum, ('9--6--9---6-9---' if not late else '9--7--9--7-79-7-') if not last else '9--7--9-9-9-9999', b, .25, 1.); s.play('frame', frame, '6-576-576-576-57', b, .25, .8, -.35, f=100); s.play('men', hey, '9-----------7---' if not late else '9-----8-----8-8-', b, .25, .95, 0, [midi('D3') if m % 12 != 9 else midi('C#3')] * 16); s.play('iron', shields, '------------8---', b, .25, .8, .4); s.hits += [(b, .55), (b + 1.5, .4), (b + 3, .4)]; b += 4
        T_ = slow(tune(NINE), 4 / 3) + [(None, 8)]; s.line('lurs', T_, 0, 'lur', 1., arcs(32, 8, .88, 1.08), -.25, .3, n=4, acc=.6, keep=1); s.line('lurs', tune('G4:3 D4:1 Bb4:4 | A4:4 E4:3 -:1') , 32, 'lur', 1., None, -.25, .3, n=4, acc=.6); s.line('lurs', T_[:6] + tune('F4:4 G#4:4 | F4:4 D4:3 -:1 | A4:3 G4:1 E4:4 | C#5:4 A4:3 -:1'), 64, 'lur', 1., arcs(48, 8, .9, 1.1), -.25, .3, n=4, acc=.7)
        return s, dict(lurs=(-18.5, .38, 'horn', 0), low=(-19.5, .14, 'low', .22), run=(-23, .25, 'harpa', .1), big=(-18, .24, 'drum', 0), frame=(-22, .24, 'drum', 0), men=(-21.5, .4, 'ah', 0), iron=(-28, .4, 'flat', 0)), dict(room=dict(t60=2.6, dull=2600), want=-15.5, glue=2)
    s = Song('serpent', 58, 14); up = scaled(arcs(56, 8, .8, 1.05), (0, .7), (24, .9), (40, 1.05), (50, 1.15), (56, .7)); c = [([midi(a) for a in [q[0]] + q[1].split()], q[2]) for q in SERP]
    s.line('men2', slow(tune(NINE), 8 / 6 * 1.0) + [(None, 8)], 0, 'men', .9, up, 0, .5, n=9, up=-12, keep=1, acc=.1); s.line('men2', slow(tune('D4:2 A4:1 G4:3 | B4:2 G#4:1 F4:3 | E4:2 G4:1 C#4:2.5 -:.5'), 8 / 6), 32, 'men', 1., [(0, .8), (24, 1.15)], 0, .5, n=9, acc=.1)
    s.pad('men', part(c, 1, 2, 3), 0, 'hum', .75, up, .05, .55); s.line('low', [(q[0] if q[0] >= 31 else q[0] + 12, b) for q, b in c], 0, 'lowharpa', .85, up, 0, .3, n=3, a=.4, rel=.5); s.line('sub', [(q[0] if q[0] < 36 else q[0] - 12, b) for q, b in c], 0, 'sub', .85, up, a=.3, rel=.4)
    s.line('lurs', tune('D3:3 G#3:5 | -:8 | D3:2 G3:1 Bb3:5'), 4, 'lur', .9, [(0, .4), (3, 1), (8, .3), (16, .5), (19, 1.1), (24, .3)], -.35, .3, n=2); s.line('lurs', tune('D4:3 G#3:5 | -:8 | C#4:3 A3:4 -:1'), 32, 'lur', 1., [(0, .5), (3, 1.05), (8, .3), (16, .5), (19, 1.15), (24, .3)], .3, .3, n=3)
    for b, L, m in ((6, 8, 'A5'), (22, 8, 'G#5'), (38, 9, 'D6')): s.line('cry', [(midi(m), L)], b, 'harpa', .5, [(0, .1), (L * .7, 1), (L, .1)], -.4, .4, n=3, a=1., rel=.6, acc=0, vib=(7, 22, 0.))
    for i in range(14):
        b = i * 4; v = .8 + .2 * min(1, i / 10); s.lay('big', bigdrum(v, None, 44), b); s.lay('big', bigdrum(v * .6, None, 44), b + 2.5); s.lay('frame', frame(.4 * v, None, 58), b + 3.5)
        if i >= 6: s.play('frame', frame, '--4-5-4---5-6-56' if i % 2 else '--4-5-4---4-5-4-', b, .25, .8 * v, .2, f=58)
        if i % 4 == 3: s.play('big', bigdrum, '4455667789'[:8], b + 2, .25, .8, 0, None, f=44)
    for b, L in ((2, 9), (17, 10), (32, 9), (45, 10)): s.lay('sea', surf(L, .55, 1300), b)
    return s, dict(men2=(-19, .5, 'ah', 0), men=(-22.5, .5, 'oo', 0), low=(-20.5, .2, 'low', .1), sub=(-25, 0, 'deep', 0), lurs=(-20.5, .55, 'horn', 0), cry=(-29, .6, 'high', 0), big=(-18.5, .35, 'drum', 0), frame=(-24, .4, 'drum', 0), sea=(-31, .25, 'sea', 0)), dict(room=dict(t60=3.6, dull=2300, pre=.03, low=1.2), want=-15.8, glue=1.7)
def fightHot(): return fight(True)
def serpentHot(): return serpent(True)

STEP_AT = [2, 5, 8.2, 11.6, 15.2, 19.1, 23.4, 28.1, 33.2]                                                     # each one slower than the last
def under_wind(s, n, dyn):
    """What is under the nine steps: air, and one bowed string on the note that is not home."""
    s.line('drone', [(midi('A2'), n / 4)] * 4, 0, 'drone', .45, dyn, -.2, .2, a=1.6, rel=1., acc=0); s.line('drone', [(midi('E3'), n / 2)] * 2, n / 8, 'drone', .35, None, .25, .2, a=2.5, rel=1.2, acc=0)
    for b in np.arange(0, n - 2, n / 5): s.lay('sea', surf(n / 4, .5, 700), b)
def steps():
    """Nine steps, whole: nine drums and nine notes, each slower; then nothing, for as long as it takes to be sure; then the tenth. One second to the beat."""
    s = Song('steps', 60, 15); N = [m for m, _ in tune(NINE)]; under_wind(s, 60, [(0, .6), (30, .8), (36, .1), (52, .1), (60, .6)])
    for i, (b, m) in enumerate(zip(STEP_AT, N)): v = 1 - .055 * i; s.lay('big', heart(v), b); L = (STEP_AT[i + 1] if i < 8 else 37.5) - b; s.line('harpa', [(m - 12, L * .82)], b + .05, 'lowharpa', .75 * v, [(0, 1), (L * .3, .85), (L * .82, .35)], -.05, .1, n=2, acc=.5, rel=.25)
    s.tunes['nine'] = [(b, 1, m) for b, m in zip(STEP_AT, N)] + [(42, 12, midi('D4'))]
    b = 42; e = [(0, .55), (3, 1), (8, .7), (14, .12)]; s.lay('big', heart(.7), b); s.line('tenth', [(midi('D3'), 13)], b, 'lowharpa', .8, e, -.1, .15, a=.25, rel=.8, acc=.2); s.line('tenth', [(midi('D4'), 13)], b + .1, 'harpa', .65, e, .1, .15, a=.4, rel=.8, acc=.1); s.pad('hum', chords('D2,A2,D3,F#3:13'), b + .6, 'hum', .7, e, 0, .6, a=1.2, rel=1.); s.line('flute', tune('D5:3 A4:3 D5:5'), b + 3, 'flute', .5, [(0, .6), (6, .9), (11, .2)], .3)
    for i, m in enumerate('D3 A3 D4 F#4 A4'.split()): s.lay('lyre', lyre(.55, midi(m)), b + .3 + i * .35, 1, .25)
    return s, dict(harpa=(-20, .5, 'harpa', 0), big=(-19, .35, 'drum', 0), drone=(-33, .4, 'low', 0), sea=(-34, .2, 'sea', 0), tenth=(-20, .5, 'harpa', 0), hum=(-22, .55, 'oo', 0), flute=(-25, .7, 'flute', 0), lyre=(-25, .5, 'flat', 0)), dict(room=dict(t60=3.4, dull=2200, pre=.03), want=-19, glue=1.2)
def stepsBed(): s = Song('stepsBed', 60, 10); under_wind(s, 40, [(0, .7), (20, 1), (40, .7)]); return s, dict(drone=(-24, .4, 'low', 0), sea=(-26, .2, 'sea', 0)), dict(room=dict(t60=3.4, dull=2200, pre=.03), want=-29, glue=1.1)

def after():
    """Morning. The tune, all ten notes of it, twice, and then somewhere to go with it. 80 to the minute, sixes, D major."""
    s = Song('after', 80, 13, 6); W = 'A4:2 B4:1 D5:3 | B4:2 A4:1 F#4:3 | G4:1 A4:2 B4:2 A4:1 | F#4:2 E4:1 D4:3 | -:6'; up = scaled(arcs(78, 6, .8, 1.03), (0, .8), (24, .95), (48, 1.08), (66, 1), (78, .75))
    s.line('flute', tune(NINE_ + TENTH), 0, 'flute', .75, arcs(24, 6, .8, 1.05), .25, up=12, keep=1); bow(s, 'harpa', tune(NINE_ + TENTH), 24, .9, arcs(24, 6, .82, 1.08), -.2, 'D4', keep=1); s.line('flute', tune('-:4 F#5:2 | G5:3 -:3 | A5:1 B5:2 A5:3 | F#5:6'), 24, 'flute', .5, None, .35)
    s.line('harpa', tune(W), 48, 'harpa', .9, arcs(30, 6, .82, 1.06), -.2, .15, acc=.35, keep=1); s.line('flute', tune(W), 48, 'flute', .65, arcs(30, 6, .8, 1.03), .3, up=12); s.line('lur', tune('D3:3 A3:3 | G3:6 | E3:3 A3:3 | D3:9'), 48, 'lur', .55, [(0, .6), (12, .9), (21, .3)], -.35)
    ch = 'D3,A3,F#4:6 | G2,D3,B3:6 | A2,E3,C#4:6 | D3,A3,F#4:6 | '; ch = chords(ch + ch + 'D3,A3,F#4:6 | G2,D3,B3:6 | E3,B3,G4:3 A2,E3,C#4:3 | D3,A3,F#4:6 | D3,A3,D4:6'); s.pad('hum', ch[4:], 24, 'hum', .65, [(b - 24, v) for b, v in up if b >= 24], 0, .55); drone(s, 'drone', 'D2 A2', 0, 72, 12, .5, up); b = 0
    for q, L in ch:
        L = int(L)
        k = [0, 1, 2, 1, 2, 1] if L == 6 else [0, 1, 2]; s.play('lyre', lyre, '745454'[:L], b, 1, .8, .1, [q[j] for j in k]); s.lay('lyre', lyre(.4, q[2] + 12), b + L - .5, 1, .1) if L == 6 and int(b) % 12 == 0 else 0; b += L
    for b in range(24, 72, 6): s.lay('drum', frame(.45, None, 74), b, 1, -.1); s.lay('drum', frame(.25, None, 74), b + 3, 1, -.1)
    for b in (0, 20, 44, 62): s.lay('sea', surf(8, .5, 2200), b)
    return s, dict(flute=(-19.5, .5, 'flute', 0), harpa=(-19, .4, 'harpa', 0), lur=(-26, .6, 'horn', 0), hum=(-22.5, .5, 'oo', 0), drone=(-26, .3, 'low', 0), lyre=(-22, .35, 'flat', 0), drum=(-26, .35, 'drum', 0), sea=(-33, .1, 'sea', 0)), dict(room=dict(t60=2.6, dull=3200), want=-17.5, glue=1.5)

# ---------------------------------------------------------------- making them
SONGS = dict(menu=48, feast=56, fight=56, fightHot=56, tide=48, fog=40, sneak=48, reception=56, thrym=56, ride=56, ice=48, serpent=48, serpentHot=56, steps=48, stepsBed=32, after=48)      # kbps
USE = dict(menu=['menu'], feast=['feast'], fight=['fight', 'fightHot'], tide=['tide'], fog=['fog'], sneak=['sneak'], reception=['reception'], thrym=['thrym'], ride=['ride'], ice=['ice'], serpent=['serpent', 'serpentHot'], steps=['steps'], stepsBed=['stepsBed'], after=['after'])      # what the game asks for: a second file is the layer A.heat() brings in
VOL = dict(menu=1.6, feast=1.6, fight=1.65, tide=1.6, fog=1.6, sneak=1.6, reception=1.65, thrym=1.65, ride=1.7, ice=1.6, serpent=1.65, steps=1.7, stepsBed=1.6, after=1.7)
EDGE = .1                                                                                                     # seconds of the loop's other end kept on each side of it, so that it joins however a browser counts an MP3's first samples
def play(name): s, plan, o = globals()[name](); return s, mixdown(s, plan, **o)[0]
def write(q):
    name, cache = q; s, x = play(name); k = int(EDGE * SR); y = np.concatenate([x[:, -k:], x, x[:, :k]], 1); b = pack.mp3(y.T, SR, SONGS[name], cache, True, SR); open(os.path.join(pack.OUT, 'mu_%s.mp3' % name), 'wb').write(b); return name, s.n / SR, len(b)
def main():
    cache = sys.argv[1]; only = sys.argv[2:] or list(SONGS); from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(2) as ex: made = {n: L for n, L, b in ex.map(write, [(n, cache) for n in only]) if not print(n, round(L, 2), 's', b // 1024, 'KB', flush=True)}
    j = pack.index(); m = j.setdefault('music', {})
    for n, f in USE.items():
        L = next((made[k] for k in f if k in made), 0)                                                       # the layers of a track are the same length
        if L: q = ['mu_%s.mp3' % k for k in f]; s = pack.seam([open(os.path.join(pack.OUT, k), 'rb').read() for k in q], EDGE, EDGE + L); m[n] = {'files': q, 'a': round(EDGE + s, 6), 'b': round(EDGE + s + L, 6), 'from': EDGE - .03, 'vol': VOL.get(n, 1)}
    pack.save(j)
if __name__ == '__main__': main()
