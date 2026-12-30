"""songs.py: every piece of music on the radio. All of it was written for this game: the chords, the tunes and the beats are ours.

Each piece is a function that gives back stereo samples. `parts('i2 a8 b8')` walks through a plan: a letter and how many bars.
The players that improvise (walk, solo) follow the chords with rules and a fixed seed, so a piece is the same every time it is made.
"""
import numpy as np
from band import *

def parts(plan):
    b = 0
    for w in plan.split():
        n = int(w[1:]); yield from ((b + i, w[0], i, n) for i in range(n)); b += n
def bars(plan): return sum(int(w[1:]) for w in plan.split())
def comp(s, inst, tr, bar, name, pat, prev, mid=62, n=4, vel=.6, dur=.4, bpb=4, strum=0, hold=False):
    """chords on the steps of pat (as in Song.beat); hold: each lasts until the next"""
    v = voice(name, mid, n, prev); pat = pat.replace(' ', ''); st = bpb / len(pat); on = [i for i, c in enumerate(pat) if c != '.']
    for j, i in enumerate(on): s.chord(inst, tr, bar * bpb + i * st, v, ((on[j + 1] if j + 1 < len(on) else len(pat)) - i) * st * .95 if hold else dur, vel * dict(x=1, X=1.2, o=.6)[pat[i]], strum)
    return v
def near(pc, at): return min((m for m in range(at - 7, at + 8) if m % 12 == pc), key=lambda m: abs(m - at))
def bassline(s, inst, tr, bar, name, pat, at=36, vel=.8, dur=.45, bpb=4):
    """pat: r root, f fifth, o octave, t third, s seventh, a half a step under the next root (given as the text after the space)"""
    p, nxt = (pat.split('>') + [name])[:2]; r, pc, b, q = chord(name); root = near(b, at); st = bpb / len(p)
    for i, c in enumerate(p):
        if c in '.-': continue
        L = 1
        while i + L < len(p) and p[i + L] == '-': L += 1
        m = dict(r=root, f=root + (6 if 'b5' in q or 'dim' in q else 7), o=root + 12, t=root + (3 if q[:1] == 'm' and 'maj' not in q or 'dim' in q else 4), s=root + 10, a=near(chord(nxt)[2], at) - 1, b=near(chord(nxt)[2], at) + 2, l=root - 5, g=root)[c]; s.note(inst, tr, bar * bpb + i * st, m, L * st * dur * 2 if L == 1 else L * st * .95, vel * (.4 if c == 'g' else 1))
def walk(s, tr, bar, name, nxt, last, inst='upright', vel=.8):
    """a walking bass: the root, two steps of the scale, and a step that leans on the next root"""
    r, pc, b, q = chord(name); root = near(b, last if 29 <= last <= 46 else 38); goal = near(chord(nxt)[2], root); sc = [m for m in range(28, 53) if m % 12 in scale(name)]; up = s.rng.random() < .5 if abs(goal - root) < 3 else goal > root; near_ = [m for m in sc if (m > root) == up and m != root] or sc; near_ = near_ if up else near_[::-1]; ch = [m for m in near_[:4] if m % 12 in pc]; L = [root, near_[min(len(near_) - 1, int(s.rng.integers(0, 2)))], (ch or near_)[int(s.rng.integers(0, len(ch or near_[:2])))], goal + (-1 if s.rng.random() < .6 else 1)]
    for i, m in enumerate(L): s.note(inst, tr, bar * 4 + i, int(np.clip(m, 28, 53)), .95, vel * (1 if i % 2 else .92))
    if s.rng.random() < .25: s.note(inst, tr, bar * 4 + 3.5, int(np.clip(L[3], 28, 53)), .3, vel * .5)
    return L[3]
RH = [[(0, 1.5), (1.5, .5), (2, 1)], [(.5, .5), (1, .5), (1.5, .5), (2, 1.5)], [(0, .5), (.5, .5), (1, .5), (1.5, .5), (2, .5), (2.5, 1)], [(1, .5), (1.5, 1), (2.5, .5), (3, .9)], [(0, 1 / 3), (1 / 3, 1 / 3), (2 / 3, 1 / 3), (1, 1), (2.5, .5), (3, .5)], [(0, 3)], [(.5, 2.5)], [(0, .5), (.5, 1), (2, .5), (2.5, .5), (3, .5), (3.5, .5)]]
def solo(s, inst, tr, bar, names, lo, hi, vel=.8, busy=.5, start=None, pan=0):
    """an improvised line over one chord a bar: phrases of two bars, chord notes on the beat, steps between, a breath at the end of each"""
    m = start or (lo + hi) // 2; way = 1
    for i, name in enumerate(names):
        pc, sc = chord(name)[1], [n for n in range(lo, hi + 1) if n % 12 in scale(name)]; pool = [RH[k] for k in ((1, 2, 4, 7) if s.rng.random() < busy else (0, 3, 5, 6))]; q = pool[int(s.rng.integers(0, len(pool)))]
        if i % 4 == 3: q = q[:max(1, len(q) // 2)]
        for j, (b, d) in enumerate(q):
            if m > hi - 4: way = -1
            elif m < lo + 4: way = 1
            elif s.rng.random() < .22: way = -way
            k = min(range(len(sc)), key=lambda z: abs(sc[z] - m)); k = int(np.clip(k + way * (1 if s.rng.random() < .72 else 2 if s.rng.random() < .8 else 4), 0, len(sc) - 1)); m = sc[k]
            if b == int(b): m = min((n for n in sc if n % 12 in pc), key=lambda n: abs(n - m) + (.5 if n == m else 0))
            s.note(inst, tr, bar * 4 + i * 4 + b, m, d * .92, vel * (1 if b == int(b) else .82), pan)
    return m

# ------------------------------------------------------------------ Stoop 98.3: beats
def beats(bpm, plan, ch, kick, snare, hat, bass, hook, inst=('keys', 'vibes', 'upright'), seed=1, comp_=('x.....x...x.....', 'x.........x.x...'), sw=.2, scratch=True, lead_up=0):
    s = Song(bpm, sw, seed, .007); pv = None; N = len(ch)
    for b, k, i, n in parts(plan):
        c = ch[b % N]; nx = ch[(b + 1) % N]; pv = comp(s, inst[0], 'keys', b, c, comp_[b % 2], pv, 61, 4, .62, hold=True, strum=.02)
        if k in 'ibc' and hook: h = hook[b % len(hook)]; s.line(inst[1], 'hook', b * 4, h, .62, lead_up)
        if k != 'i': bassline(s, inst[2], 'bass', b, c, bass[b % len(bass)] + '>' + nx, 36, .85)
        if k in 'abd':
            last = i == n - 1; s.beat('kick', b, 'kick', kick[b % len(kick)], .95); s.beat('snare', b, 'snare', snare if not last else snare[:12] + 'x.ox', .85); s.beat('hats', b, 'rHat', hat, .5, .25)
            if k == 'b': s.beat('hats', b, 'shaker', 'o.x.o.x.o.x.o.x.', .35, -.4)
            if i == 0: s.hit('crashS', 'hats', b * 4, .4, -.3)
        if k == 'c': s.beat('hats', b, 'rim', '....x.......x...', .5)
    return s
DESK1 = dict(kick=dict(db=-11, rev=.02, drive=1.6), snare=dict(db=-13, rev=.1, drive=1.5), hats=dict(db=-25, rev=.05), bass=dict(db=-12, rev=.01, lp=1800, comp=.4), keys=dict(db=-16, rev=.18, lp=5200, chorus=1), hook=dict(db=-18, rev=.3, delay=(.75, .28), hp=250))
def dusty(s, desk, **o): y = s.mix(desk, -16, **o); return limiter(filt(y, 'lowpass', 13500, 1) + crackle(len(y) / SR)[:len(y)] * .055)
def stoop1(): return dusty(beats(87, 'i2 a8 b8 c2 b6', ['Fm9', 'Dbmaj9', 'Bbm9', 'C7#9'], ['x..x..x...x.....', 'x.....xx..x..x..'], '....x.......x...', 'x.x.x.x.x.x.x.xo', ['r--.r.f-..r-..a.', 'r-....r-f-..r.b.'], ['C5:.75 Ab4:.25 Bb4:.5 C5:1.5 -:1', 'F5:.5 Eb5:.5 C5:1 Ab4:1 -:1', '-:.5 Db5:.5 C5:.5 Bb4:.5 Ab4:1 F4:1', 'G4:.5 Bb4:.5 Db5:1 C5:1 -:1']), DESK1)
def stoop2(): return dusty(beats(93, 'i2 a8 b8 d2 b8', ['Am9', 'Am9', 'Fmaj9', 'E7#9'], ['x.....x..x......', 'x..x....x.x...x.'], '....x..o....x..o', 'xoxoxoxoxoxoxoxx', ['r-..r-..s-f-r...', 'r-....r.r-..f-a.'], ['E4:.5 A4:.5 C5:.5 B4:1 A4:.5 -:1', '-:1 G4:.5 A4:.5 E4:2', 'C5:.5 A4:.5 F4:1 E4:.5 G4:.5 -:1', 'Ab4:1 B4:.5 D5:.5 C5:.5 B4:.5 -:1'], ('piano', 'trumpet', 'ebass'), 4, ('x..x......x.....', 'x.......x..x....'), .14), dict(DESK1, keys=dict(db=-14, rev=.12, lp=4200), hook=dict(db=-19, rev=.35, delay=(.75, .3), hp=400, lp=3800)))
def stoop3(): return dusty(beats(82, 'i2 a6 b8 c2 b6', ['Ebmaj9', 'D7#9', 'Gm9', 'Gm9', 'Cm9', 'F13', 'Bbmaj9', 'D7b9'], ['x...x.....x.....', 'x.x.......x..x..'], '....X.......X...', 'x.xxx.x.x.xxx.x.', ['r---..r-f-..r...', 'r--...r-..r-..a.'], ['D5:1 Bb4:.5 G4:.5 F4:1 -:1', 'F#4:.5 A4:.5 C5:1 Bb4:1 -:1', 'Bb4:1.5 A4:.5 G4:1 D4:1', '-:4', 'Eb5:1 D5:.5 C5:.5 G4:1 -:1', 'A4:.5 C5:.5 D5:1 C5:1 -:1', 'D5:1.5 C5:.5 Bb4:1 F4:1', '-:4'], ('keys', 'sax', 'sub'), 9, sw=.26), DESK1)

# ------------------------------------------------------------------ Night Line 101.9: synthesisers after dark
def night(bpm, plan, ch, arp, tune, seed=1, half=False, bass='rrrrrrrr', lead='lead'):
    s = Song(bpm, 0, seed, .001); pv = None; N = len(ch)
    for b, k, i, n in parts(plan):
        c = ch[b % N]; v = pv = voice(c, 62, 4, pv, True); r = chord(c)[2]
        s.chord('pad', 'pad', b * 4, v, 4, .6, 0, .6)
        if k in 'iabcd':
            a = [x + 12 for x in v]; [s.note('pluck', 'arp', b * 4 + j / 4, a[int(x)] + (12 if x in '4567' and False else 0), .22, .62 if j % 4 else .8, .5 if j % 2 else -.5) for j, x in enumerate(arp) if x != '.']
        if k in 'abd': [s.note('sbass', 'bass', b * 4 + j * 4 / len(bass), near(r, 34) + (12 if x == 'o' else 7 if x == 'f' else 0), 3.6 / len(bass), .8 if j % 2 else .95) for j, x in enumerate(bass) if x != '.']
        if k in 'abd':
            s.beat('kick', b, 'kick4', 'x...x...x...x...' if not half else 'x.......x.x.....', .95); s.beat('snare', b, 'snareG', '....x.......x...' if not half else '........x.......', .9); s.beat('hats', b, 'hat', '..x...x...x...x.' if k == 'a' else 'x.xxx.xxx.xxx.xx', .45, .2)
            if i == n - 1: [s.hit(t, 'toms', b * 4 + 2.5 + j * .25, .8, p) for j, (t, p) in enumerate((('tomH', -.5), ('tomH', -.2), ('tomL', .2), ('tomL', .5), ('tomL', .6), ('tomL', .6)))]
            if i == 0: s.hit('crash', 'hats', b * 4, .6)
        if k in 'bc': s.line(lead, 'lead', b * 4, tune[b % len(tune)], .72)
    return s
DESK2 = dict(kick=dict(db=-11, rev=.02), snare=dict(db=-13, rev=.2), hats=dict(db=-25, rev=.08), toms=dict(db=-22, rev=.3), bass=dict(db=-13, rev=.02, duck=.45, drive=1.4), pad=dict(db=-18, rev=.35, duck=.35, hp=180), arp=dict(db=-20, rev=.25, delay=(.75, .4), hp=250), lead=dict(db=-15.5, rev=.35, delay=(1.5, .3)))
def night1(): return night(104, 'i4 a8 b8 c2 b8', ['Am9', 'Fmaj7', 'Cadd9', 'G'], '0123210301232103', ['E5:1.5 D5:.5 C5:1 B4:1', 'C5:2 A4:1 G4:1', 'E5:1 G5:1.5 E5:.5 D5:1', 'D5:3 B4:1', 'A5:1.5 G5:.5 E5:2', 'F5:1 E5:1 C5:2', 'G5:1.5 E5:.5 D5:1 C5:1', 'B4:1 D5:3'], 2, bass='rrrrrrro').mix(DESK2, -16, room=(2.4, .6))
def night2(): return night(118, 'i4 a8 b8 d4 b8 c4', ['Dm', 'Bbmaj7', 'Gm9', 'A7sus4'], '0.2.1.3.0.2.1.32', ['F5:.75 E5:.75 D5:1.5 -:1', 'D5:.75 C5:.75 Bb4:1.5 A4:1', 'Bb4:1 D5:1 F5:1.5 E5:.5', 'E5:2 D5:1 C#5:1'], 5, bass='r.rr.rr.r.rr.ro.').mix(dict(DESK2, bass=dict(db=-12, duck=.6, drive=2)), -16, room=(2, .6))
def night3(): return night(84, 'i2 a8 b8 c2 b4', ['Ebmaj9', 'Cm9', 'Abmaj9', 'Bb'], '01230123', ['G5:2 F5:1 Eb5:1', 'D5:1 Eb5:1 G5:2', 'C5:1.5 Eb5:.5 G5:1 F5:1', 'F5:3 -:1'], 8, True, 'r...r.r.').mix(dict(DESK2, snare=dict(db=-12, rev=.35)), -16, room=(3, .7))

# ------------------------------------------------------------------ Blue Window 88.1: a small jazz group
def trio(bpm, ch, tune, horn, solos, seed=1, sw=.33, brushes=False, choruses=3):
    s = Song(bpm, sw * 2 if False else sw, seed, .011, .5); N = len(ch); last = 38; pv = None; COMP = ['...x....x...', '.x.....x....', '......x..x..', 'x.......x...', '...x........']
    for c in range(choruses):
        for i, name in enumerate(ch):
            b = c * N + i; nx = ch[(i + 1) % N]; end = c == choruses - 1 and i == N - 1
            if end: s.note('upright', 'bass', b * 4, near(chord(name)[2], 34), 3.5, .8); s.chord('piano', 'piano', b * 4, voice(name, 62, 5, pv), 3.8, .55, .05); s.hit('ride', 'drums', b * 4, .5); continue
            last = walk(s, 'bass', b, name, nx, last)
            q = COMP[int(s.rng.integers(0, len(COMP)))] if c != 0 or i % 2 else 'x.......x...'; pv = comp(s, 'piano', 'piano', b, name, q, pv, 60, 4, .48, .55, strum=.012)
            for j in range(4):
                s.hit('ride', 'drums', b * 4 + j, .5 if j % 2 else .42, .3)
                if j % 2: s.hit('ride', 'drums', b * 4 + j + .5, .3, .3); s.hit('rFoot', 'drums', b * 4 + j, .45, -.3)
            if s.rng.random() < .55: s.hit('snare', 'snare', b * 4 + float(s.rng.choice([1.5, 2.5, 3.5, .5])), .22 + .2 * s.rng.random())
            if s.rng.random() < .3: s.hit('kickR', 'snare', b * 4 + float(s.rng.choice([0, 2.5, 3.5])), .3)
        if c in (0, choruses - 1): [s.line(horn, 'horn', (c * N + i) * 4, tune[i % len(tune)], .72) for i in range(N - (1 if c else 0))]; c and s.note(horn, 'horn', (c * N + N - 1) * 4, near(chord(ch[-1])[1][-1], 70), 3.4, .6)
        else: inst, lo, hi, busy = solos[(c - 1) % len(solos)]; solo(s, inst, 'solo', c * N, ch, lo, hi, .72, busy)
    return s
DESK3 = dict(bass=dict(db=-13, rev=.06, comp=.3), piano=dict(db=-17, rev=.14, pan=-.2), drums=dict(db=-22, rev=.12), snare=dict(db=-26, rev=.15), horn=dict(db=-14.5, rev=.22), solo=dict(db=-14.5, rev=.2, pan=.1))
def blue1(): return trio(138, ['Cm7', 'F13', 'Bbmaj7', 'Ebmaj7', 'Am7b5', 'D7b9', 'Gm6', 'G7b9', 'Cm7', 'F13', 'Dm7b5', 'G7b9', 'Cm7', 'D7b9', 'Gm6', 'Gm6'], ['G4:1.5 Bb4:.5 C5:1 D5:1', 'Eb5:1.5 D5:.5 A4:2', 'D5:1 C5:.5 Bb4:1.5 F4:1', 'G4:2.5 -:1.5', 'C5:1.5 Bb4:.5 A4:1 Eb4:1', 'F#4:.5 A4:.5 C5:1 Bb4:1 A4:1', 'G4:3 -:1', '-:2 B4:.5 D5:.5 F5:1', 'Eb5:1.5 D5:.5 C5:1 G4:1', 'A4:1 C5:.5 Eb5:1.5 D5:1', 'D5:1.5 C5:.5 Ab4:2', 'B4:.5 D5:.5 F5:1 Eb5:1 D5:1', 'C5:2 Eb5:1 G5:1', 'F#5:1.5 Eb5:.5 C5:1 A4:1', 'Bb4:1 A4:.5 G4:2.5', '-:4'], 'sax', [('vibes', 58, 84, .7)], 3).mix(DESK3, -17, room=(1.1, .5))
def blue2(): return trio(96, ['Fmaj7', 'D7b9', 'Gm9', 'C13', 'Am7', 'D7b9', 'Gm9', 'C7b9', 'Fmaj7', 'F9', 'Bbmaj7', 'Bbm6'], ['A4:2 C5:1 E5:1', 'Eb5:1.5 D5:.5 C5:1 A4:1', 'Bb4:2.5 A4:.5 G4:1', 'E4:1 G4:1 A4:2', 'C5:2 B4:1 G4:1', 'F#4:1 A4:1 C5:2', 'Bb4:1.5 D5:.5 F5:2', 'E5:1 Db5:1 Bb4:2', 'A4:3 C5:1', 'Eb5:2 D5:1 C5:1', 'D5:3 -:1', 'Db5:2 C5:1 G4:1'], 'trumpet', [('piano', 62, 88, .45)], 12, .33).mix(dict(DESK3, piano=dict(db=-16, rev=.16)), -17, room=(1.5, .5))
def blue3():                                             # in three, with a bowed bass line and vibes
    s = Song(148, .3, 21, .01, .5); ch = ['Dm9', 'Dm9', 'Bbmaj7', 'Bbmaj7', 'Gm9', 'Gm9', 'A7b9', 'A7b9', 'Dm9', 'Dm9', 'Ebmaj7', 'Ebmaj7', 'Em7b5', 'A7b9', 'Dm9', 'Dm9']; pv = None; tune = ['F5:2 E5:1', 'D5:1 A4:2', 'D5:2 C5:1', 'Bb4:3', 'Bb4:1 D5:1 F5:1', 'A5:2 G5:1', 'E5:1.5 F5:.5 E5:1', 'C#5:3', 'F5:1 A5:2', 'G5:1 E5:2', 'G5:2 D5:1', 'Bb4:3', 'Bb4:1 G4:1 E4:1', 'G4:1 Bb4:1 C#5:1', 'D5:3', '-:3']
    for b in range(56):
        c = ch[b % 16]; r = near(chord(c)[2], 38); s.note('upright', 'bass', b * 3, r, 1.8, .85); s.note('upright', 'bass', b * 3 + 2, r + (7 if 'b5' not in c else 6), .9, .65); pv = comp(s, 'piano', 'piano', b, c, '..x..x' if b % 2 else 'x..x..', pv, 60, 4, .45, .6, 3); s.hit('ride', 'drums', b * 3, .5, .3); s.hit('ride', 'drums', b * 3 + 1, .35, .3); s.hit('ride', 'drums', b * 3 + 1.5, .22, .3); s.hit('ride', 'drums', b * 3 + 2, .4, .3); s.hit('rFoot', 'drums', b * 3 + 1, .45, -.3)
        if b % 4 == 3: s.hit('snare', 'snare', b * 3 + 2.5, .3)
        if b < 16 or b >= 40: s.line('vibes', 'horn', b * 3, tune[b % 16], .75)
        elif b % 2 == 0:
            sc = [m for m in range(60, 85) if m % 12 in scale(c)]; k = int(s.rng.integers(3, len(sc) - 4)); way = int(s.rng.choice([-1, 1]))
            for j in range(int(s.rng.integers(5, 11))): k = int(np.clip(k + way * (1 if s.rng.random() < .8 else 2), 0, len(sc) - 1)); way = -way if s.rng.random() < .2 else way; s.note('sax', 'solo', b * 3 + j * .5, sc[k], .47, .7)
    return s.mix(DESK3, -17, fade=2.5, room=(1.3, .5))

# ------------------------------------------------------------------ Fuego 94.7
def montuno(s, b, c, pv, vel=.75):
    v = voice(c, 66, 3, pv); a, m, h = v; F = 'x.xx.x.x' if b % 2 == 0 else '.x.xx.x.'
    for i, x in enumerate(F):
        if x == 'x': n = [a + 12, a] if i % 3 == 0 else [m, h] if i % 3 == 1 else [h]; [s.note('pianoF', 'piano', b * 4 + i * .5, q, .42, vel) for q in n]
    return v
def salsa(bpm, plan, ch, brass, tune, seed=1, inst='trumpetF'):
    s = Song(bpm, 0, seed, .006, .5); pv = None; N = len(ch)
    for b, k, i, n in parts(plan):
        c, nx = ch[b % N], ch[(b + 1) % N]; pv = montuno(s, b, c, pv, .75 if k != 'v' else .55); r, g = near(chord(c)[2], 38), near(chord(nx)[2], 38)
        [s.note('ebass', 'bass', b * 4 + t, m, d, .9) for t, m, d in ((1.5, r + 7 if 'b5' not in c else r + 6, 1.2), (3, g, 1.4))] ; b == 0 and s.note('ebass', 'bass', 0, r, 1.3, .9)
        s.beat('congas', b, 'conga', 'o.o...o.', .5, -.3); s.beat('congas', b, 'congaS', '..x.....', .75, -.3); s.beat('congas', b, 'tumba', '......xx' if b % 2 else '......x.', .7, -.1); s.beat('perc', b, 'clave', '..x.x...' if b % 2 == 0 else 'x..x..x.', .65, .4); s.beat('perc', b, 'guiroS', 'x...x...', .12, .5)
        if k in 'bc': s.beat('perc', b, 'bell', 'x.xxx.xx' if False else 'x.x.x.x.', .38, .2); s.beat('perc', b, 'timbale', '...x....' if b % 2 else '........', .4, .5)
        else: s.beat('perc', b, 'bongoH', 'xoxoxoxo', .32, .3); s.beat('perc', b, 'shaker', 'xoxoxoxo', .22, -.5)
        if i == n - 1: [s.hit('timbale', 'perc', b * 4 + 2.5 + j * .25, .5 + j * .08, .4) for j in range(5)]
        if k == 'b': [s.line(q, 'brass', b * 4, brass[b % len(brass)], .85, u) for q, u in ((inst, 0), (inst, -4 if False else 0), ('bone', -12))]
        if k == 'v': s.line('trumpetF' if inst != 'trumpetF' else 'saxF', 'solo', b * 4, tune[b % len(tune)], .75)
        if k == 'c' and i % 4 == 0: solo(s, 'trumpetF', 'solo', b, [ch[(b + z) % N] for z in range(4)], 62, 82, .8, .8)
    return s
DESK4 = dict(piano=dict(db=-18.5, rev=.12, hp=220, pan=.15), bass=dict(db=-12, rev=.02, lp=2500, comp=.4), congas=dict(db=-13, rev=.14), perc=dict(db=-14.5, rev=.14), brass=dict(db=-13.5, rev=.22), solo=dict(db=-14.5, rev=.22, delay=(.75, .15)))
def fuego1(): return salsa(186, 'i4 v16 b8 c16 b8', ['Am7', 'Am7', 'Dm7', 'Dm7', 'G7', 'G7', 'Cmaj7', 'E7'], ['A4:.5 -:.5 C5:.5 E5:1 D5:.5 C5:1', 'A4:1 -:3', 'F5:.5 -:.5 E5:.5 D5:1 C5:.5 D5:1', '-:4', 'D5:.5 F5:.5 -:.5 G5:1.5 F5:1', 'D5:1 B4:.5 -:2.5', 'E5:1.5 D5:.5 C5:2', 'B4:.5 D5:.5 E5:1 G#5:1 -:1'], ['E5:1.5 D5:.5 C5:1 A4:1', '-:1 A4:.5 B4:.5 C5:2', 'D5:1.5 C5:.5 A4:1 F4:1', '-:4', 'B4:1.5 D5:.5 F5:1 E5:1', 'D5:2 -:2', 'G5:1 E5:1 C5:2', 'B4:1 G#4:1 E4:2'], 4).mix(DESK4, -16, room=(1.2, .6))
def fuego2():                                            # slower and lower: a dembow
    s = Song(94, 0, 6, .003); ch = ['Bm', 'G', 'D', 'F#7']; pv = None; tune = ['D5:.75 C#5:.75 B4:.5 F#4:1 -:1', 'B4:.5 D5:.5 E5:.75 D5:.75 B4:.5 -:1', 'A4:.75 D5:.75 F#5:.5 E5:1 D5:1', 'C#5:.75 A#4:.75 C#5:.5 F#4:1.5 -:.5']
    for b, k, i, n in parts('i4 a8 b8 c2 b6'):
        c = ch[b % 4]; pv = comp(s, 'nylon', 'guitar', b, c, 'x..x..x.x..x..x.', pv, 62, 3, .7, .35, strum=.02)
        if k != 'i': s.beat('kick', b, 'kick4', 'x...x...x...x...', .95) if k != 'c' else 0; s.beat('snare', b, 'snare', '...x..x....x..x.', .75); s.beat('snare', b, 'rim', '...x..x....x..x.', .5); s.beat('hats', b, 'hat', 'x.x.x.x.x.x.x.x.', .35, .3); bassline(s, 'sub', 'bass', b, c, 'r--r--r-r--r--f-', 35, .9)
        if k in 'ib': [s.line('trumpetF' if k == 'b' else 'nylon', 'lead', b * 4, tune[b % 4], .75, u) for u in ((0,) if k == 'i' else (0,))]
        if k == 'b': s.chord('stab', 'stabs', b * 4 + 2.5, [m + 12 for m in pv], .3, .6); s.beat('hats', b, 'shaker', 'xoxoxoxoxoxoxoxo', .25, -.4)
        if i == 0 and k in 'ab': s.hit('crash', 'hats', b * 4, .5)
    return s.mix(dict(kick=dict(db=-11), snare=dict(db=-14, rev=.12), hats=dict(db=-25), bass=dict(db=-11, duck=.4), guitar=dict(db=-16, rev=.18, hp=200), lead=dict(db=-15, rev=.28, delay=(.75, .3)), stabs=dict(db=-22, rev=.3)), -16)
def fuego3():                                            # a guitar song with bongos and guiro
    s = Song(126, 0, 14, .007, .5); ch = ['Em', 'Em', 'Am', 'Am', 'D7', 'D7', 'G', 'B7']; tune = ['B4:1 G4:.5 A4:.5 B4:2', 'E5:1.5 D5:.5 B4:2', 'C5:1 A4:.5 B4:.5 C5:2', 'E5:1.5 C5:.5 A4:2', 'F#4:1 A4:.5 C5:.5 D5:2', 'F#5:1.5 E5:.5 D5:1 C5:1', 'B4:1.5 D5:.5 G5:2', 'F#5:1 D#5:1 B4:2']
    for b, k, i, n in parts('i4 a16 b8 a8'):
        c = ch[b % 8]; v = voice(c, 64, 3, None); [s.note('guitarF', 'rhythm', b * 4 + j * .5, v[x], .5, .6 if j % 2 else .75, -.3) for j, x in enumerate((0, 1, 2, 1, 0, 1, 2, 1))]; bassline(s, 'ebass', 'bass', b, c, 'r--.f-o-' if b % 2 == 0 else 'r--.f-a->' .replace('>', '') + '>' + ch[(b + 1) % 8], 38, .85)
        s.beat('perc', b, 'bongoH', 'xoxoxo..', .5, .3); s.beat('perc', b, 'bongo', '......xx', .7, .3); s.beat('perc', b, 'guiro', 'x...x...', .1, -.4); s.beat('perc', b, 'shaker', 'xoxoxoxo', .5, -.4); s.beat('kick', b, 'kickR', 'x...x...', .6)
        if k != 'i': [s.line('guitarF', 'lead', b * 4, tune[b % 8], .85, u) for u in ((0,) if k == 'a' else (0, 12))]
    return s.mix(dict(rhythm=dict(db=-17, rev=.12, hp=150), lead=dict(db=-13.5, rev=.25, delay=(.5, .22), chorus=1), bass=dict(db=-12.5, lp=2200, comp=.3), perc=dict(db=-17, rev=.08), kick=dict(db=-18)), -16, fade=1.5)

# ------------------------------------------------------------------ Basement 105.5: four on the floor
def house(bpm, plan, ch, stab, bass, tune=None, seed=1, sw=.1, key='stab', lead='organ', acid=False):
    s = Song(bpm, sw, seed, .002); pv = None; N = len(ch)
    for b, k, i, n in parts(plan):
        c = ch[b % N]
        if k != 'k': pv = comp(s, key, 'stabs', b, c, stab[b % len(stab)], pv, 63, 4, .7, .28); s.chord('pad', 'pad', b * 4, pv, 4, .4, 0, .6) if k in 'bc' else 0
        if k != 'c': s.beat('kick', b, 'kick4', 'x...x...x...x...' if i < n - 1 or k == 'k' else 'x...x...x...x.xx', 1); s.beat('hats', b, 'hatO', '..x...x...x...x.', .4, .1) if k != 'k' or i >= 2 else 0
        if k in 'ab': s.beat('clap', b, 'clap', '....x.......x...', .8); s.beat('hats', b, 'hat', 'xoxoxoxoxoxoxoxo', .25, .3); bassline(s, 'sbass', 'bass', b, c, bass[b % len(bass)], 35, .85)
        if k == 'c' and i == n - 1: [s.hit('snare', 'clap', b * 4 + j * .25, .25 + j * .04) for j in range(16)]
        if k in 'ab' and i == 0: s.hit('crash', 'hats', b * 4, .5)
        if tune and k in 'bc': s.line(lead, 'lead', b * 4, tune[b % len(tune)], .7)
        if acid and k in 'abc':
            r = near(chord(c)[2], 47); P = '0.0c0.7a0.0c3.0a'; [s.note('stab', 'acid', b * 4 + j / 4, r + dict(a=10, c=12).get(x, 0 if not x.isdigit() else int(x)), .2, .45 + .5 * (np.sin((b * 16 + j) / 40) * .5 + .5)) for j, x in enumerate(P) if x != '.']
    return s
DESK5 = dict(kick=dict(db=-10, rev=.01), clap=dict(db=-16, rev=.15), hats=dict(db=-23, rev=.05), bass=dict(db=-12, duck=.7, drive=1.5), stabs=dict(db=-15.5, rev=.22, delay=(.75, .3), duck=.4, hp=180), pad=dict(db=-21, rev=.3, duck=.7, hp=250), lead=dict(db=-16, rev=.25, delay=(.75, .3), duck=.2), acid=dict(db=-16, drive=2.5, rev=.15, delay=(.75, .3), duck=.3))
def base1(): return house(122, 'k4 a8 b8 c4 b8 k4', ['Am9', 'Am9', 'Dm9', 'Em7'], ['..x..x....x..x..', '..x..x...x......'], ['..r-..r.o-..r.r.', '..r-..r.o-.rf-r.'], ['E5:.5 -:.25 E5:.5 D5:.25 C5:.5 -:2', '-:4', 'F5:.5 -:.25 E5:.5 C5:.25 A4:.5 -:2', 'B4:.5 D5:.5 E5:1 -:2'], 3).mix(DESK5, -15.5, room=(1.5, .5))
def base2(): return house(128, 'k4 a8 c4 b8 k2 b8', ['Fm', 'Fm', 'Fm', 'Ab'], ['x.....x.....x...', '...x.....x......'], ['.rrr.rrr.rrr.rro'], None, 6, 0, acid=True).mix(dict(DESK5, stabs=dict(db=-20, rev=.4, delay=(.75, .45), duck=.5, hp=300)), -15.5, room=(2.2, .5))
def base3(): return house(118, 'k2 a8 b8 c4 b8 k2', ['Bbmaj9', 'Am7', 'Gm9', 'C9'], ['x..x..x...x..x..', 'x..x..x.x.....x.'], ['r-.r..f-.r-.o-f.', 'r-.r..f-.r-.f-a.'], ['D5:.75 F5:.75 A5:.5 G5:1 F5:1', 'E5:.75 C5:.75 G5:.5 E5:2', 'D5:.75 F5:.75 Bb5:.5 A5:1 G5:1', 'E5:1 G5:1 Bb5:.5 A5:1.5'], 9, .16, 'piano', 'sax').mix(dict(DESK5, stabs=dict(db=-14.5, rev=.15, duck=.3, hp=200)), -15.5, room=(1.4, .5))

# ------------------------------------------------------------------ The Grate 92.1: loud guitars
def power(s, tr, b, root, d, vel=.9, pan=0, mute=False):
    for q in (0, 7, 12): s.note('guitarF', tr, b, root + q, d if not mute else .16, vel, pan)
def rock(bpm, plan, riff, ch, tune, drums, seed=1):
    """riff: for each bar a list of (beat, half steps above the bar's root, length, muted)"""
    s = Song(bpm, 0, seed, .006); N = len(ch)
    for b, k, i, n in parts(plan):
        r = near(chord(ch[k][b % len(ch[k])])[2], 42); R = riff[k][b % len(riff[k])]
        for (t, up, d, mu) in R: [power(s, tr, b * 4 + t, r + up, d, .9, 0, mu) for tr in (('gl', 'gr') if k != 'i' else ('gl',))]; s.note('ebass', 'bass', b * 4 + t, r + up - 12 + (12 if r + up < 40 else 0), d if not mu else .3, .9)
        if k != 'i' or i >= n - 1:
            P = drums[k]; s.beat('kick', b, 'kickR', P[0], .95); s.beat('snare', b, 'snareR', P[1] if i < n - 1 else P[1][:8] + 'x.xxxxxx', .9); s.beat('cym', b, 'rHatF' if k in 'a' else 'rHatO' if k == 'i' else 'crashS', P[2], .5 if k in 'aid' else .4, .3)
            if i == 0 and k != 'i': s.hit('crash', 'cym', b * 4, .8, -.3)
        if k in 'bc' and tune: s.line('guitarF', 'lead', b * 4, tune[b % len(tune)], .9)
    return s
def desk6(**o): return dict(dict(gl=dict(db=-13.5, amp=11, pan=-.8, rev=.12), gr=dict(db=-13.8, amp=14, pan=.8, rev=.12), lead=dict(db=-14, amp=10, rev=.25, delay=(.75, .22)), bass=dict(db=-13.5, drive=2, lp=2600, comp=.4), kick=dict(db=-12, rev=.12), snare=dict(db=-11.5, rev=.3), cym=dict(db=-17, rev=.2)), **o)
E8 = lambda up, n=8, st=0: [(st + i * .5, up, .45, True) for i in range(n)]
def grate1(): return rock(152, 'i4 a8 b8 a8 b8 c8', dict(i=[[(0, 0, 1.4, 0), (1.5, 3, .9, 0), (2.5, 5, 1.4, 0)], [(0, 0, 1.4, 0), (1.5, 3, .5, 0), (2, 7, .4, 0), (2.5, 5, 1.4, 0)]], a=[[(0, 0, .5, 0)] + E8(0, 6, .5) + [(3.5, 3, .45, 0)], [(0, 5, .5, 0)] + E8(5, 5, .5) + [(3, 3, .9, 0)]], b=[[(0, 0, 3.9, 0)]], c=[[(0, 0, 1.9, 0), (2, 0, 1.9, 0)]]), dict(i=['E'], a=['E'], b=['C', 'G', 'D', 'E'], c=['C', 'D', 'E', 'E']), ['E5:1.5 D5:.5 E5:1 G5:1', 'D5:2 B4:2', 'A4:1 D5:1 F#5:1 E5:1', 'E5:3 -:1'], dict(i=('x.......x.......', '........xxxxxxxx', 'x...x...x...x...'), a=('x.....x.x.....x.', '....x.......x...', 'x.x.x.x.x.x.x.x.'), b=('x.....x...x.....', '....x.......x...', 'x...x...x...x...'), c=('x.x...x.x.x...x.', '....x.......x...', 'x...x...x...x...')), 2).mix(desk6(), -15.5, room=(1.1, .5))
def grate2(): return rock(176, 'i4 a8 b8 a8 b8 c4 b8', dict(i=[E8(0)], a=[[(j * .5, 0, .45, 0) for j in range(8)]], b=[[(j * .5, 0, .48, 0) for j in range(8)]], c=[[(0, 0, 3.8, 0)]]), dict(i=['A'], a=['A', 'A', 'D', 'E'], b=['F', 'C', 'G', 'A'], c=['F', 'G', 'A', 'A']), ['C5:1 A4:.5 C5:.5 F5:2', 'E5:1.5 G5:.5 E5:2', 'D5:1 B4:1 G4:1 B4:1', 'C#5:1 E5:3'], dict(i=('x...x...x...x...', '................', 'x...x...x...x...'), a=('x.....x.x.....x.', '..x...x...x...x.', 'x.x.x.x.x.x.x.x.'), b=('x...x...x...x...', '..x...x...x...x.', 'x...x...x...x...'), c=('x.......x.......', '........x.......', 'x...............')), 5).mix(desk6(), -15.5, room=(.9, .5))
def grate3(): return rock(98, 'i4 a8 b8 a4 b8', dict(i=[[(0, 0, .9, 0), (1, 0, .4, 1), (1.5, 3, .4, 0), (2, 5, .9, 0), (3, 3, .45, 0), (3.5, -2, .45, 0)]], a=[[(0, 0, .9, 0), (1, 0, .4, 1), (1.5, 3, .4, 0), (2, 5, .9, 0), (3, 3, .45, 0), (3.5, -2, .45, 0)], [(0, 0, .9, 0), (1, 0, .4, 1), (1.5, 3, .4, 0), (2, 6, .45, 0), (2.5, 5, .9, 0), (3.5, 3, .4, 0)]], b=[[(0, 0, 1.9, 0), (2, 0, .9, 0), (3, 0, .9, 0)]]), dict(i=['D'], a=['D'], b=['Bb', 'F', 'C', 'D']), ['D5:1.5 F5:.5 G5:1 F5:1', 'C5:2 A4:2', 'G4:1 C5:1 E5:1.5 D5:.5', 'D5:2.5 -:1.5'], dict(i=('x.......x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.'), a=('x..x....x.x.....', '....X.......X...', 'x.x.x.x.x.x.x.x.'), b=('x..x..x...x.....', '....X.......X...', 'x...x...x...x...')), 8).mix(desk6(), -15.5, room=(1.3, .5))
STATIONS = dict(stoop=(stoop1, stoop2, stoop3), night=(night1, night2, night3), blue=(blue1, blue2, blue3), fuego=(fuego1, fuego2, fuego3), base=(base1, base2, base3), grate=(grate1, grate2, grate3))
if __name__ == '__main__':
    import sys, subprocess
    out = sys.argv[1]
    for n in sys.argv[2:]:
        y = globals()[n](); y = y.astype(np.float32); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', out + '/' + n + '.wav'], input=y.tobytes(), check=True); print(n, '%.1f s' % (len(y) / SR), 'loud %.1f' % average(y), 'peak %.2f' % np.abs(y).max(), flush=True)

# ------------------------------------------------------------------ the score: stems over the same eight chords, all at 100, in D minor. js/music.js decides who plays
SCORE = ['Dm9', 'Dm9', 'Bbmaj7', 'A7b9', 'Gm9', 'Dm9', 'Em7b5', 'A7b9']
def stem(play, n, desk, lufs, room=(1.8, .5), seed=1, swing=.16):
    """n bars that go round for ever: played twice, and the second time kept, so that every echo is already there"""
    s = Song(100, swing, seed, .005); [play(s, b, SCORE[b % 8], SCORE[(b + 1) % 8], b % n) for b in range(2 * n)]; L = int(n * 4 * .6 * SR); y = s.mix(desk, lufs, room=room, length=2 * n * 4 * .6 + .02)[L:2 * L]; return y.mean(1, keepdims=True), L / SR
def score():
    def bed(s, b, c, nx, i): s._p = voice(c, 57, 4, getattr(s, '_p', None)); s.chord('pad', 'pad', b * 4, s._p, 4.1, .55, 0, .5); s.note('cello', 'low', b * 4, near(chord(c)[2], 53), 3.9, .6)
    def keys(s, b, c, nx, i):
        T = {0: 'A4:.5 D5:.5 F5:1.5 E5:1.5', 1: '-:4', 2: 'D5:1 -:.5 A4:.5 Bb4:2', 3: '-:2 C#5:.5 E5:.5 G5:1', 5: 'F5:1.5 E5:.5 A4:2', 7: 'Bb4:.5 C#5:.5 E5:1 -:2'}
        i in T and s.line('vibes', 'vibes', b * 4, T[i], .6); i % 2 or s.chord('keys', 'keys', b * 4 + 2.5, voice(c, 62, 4), 1.4, .42, .02)
    def pulse(s, b, c, nx, i): bassline(s, 'upright', 'bass', b, c, ('r-.r..f-r-.r.a..' if i % 2 else 'r-.r..r-f-.s.f..') + '>' + nx, 37, .85)
    def tick(s, b, c, nx, i): s.beat('t', b, 'rHat', 'o.xoo.x.o.xoo.xo', .5, .2); s.beat('t', b, 'rFoot', '....x.......x...', .6, -.2); s.beat('t', b, 'shaker', '..o...o...o...o.', .5, -.4); s.beat('t', b, 'rim', '......x.....x...' if i % 2 else '..........x.....', .35)
    def wire(s, b, c, nx, i): p = [m for m in range(69, 82) if m % 12 in chord(c)[1]]; [s.note('violin', 'str', b * 4 + j * .25, p[-1 - (i % 2)], .22, .4 + .25 * (j % 4 == 0) + .2 * (i % 4) / 4, .2) for j in range(16)]; s.note('violin', 'str', b * 4, p[0], 3.8, .3, -.3)
    def drums(s, b, c, nx, i): s.beat('kick', b, 'kickR', 'x..x..x...x.x...' if i % 2 else 'x..x..x...x.....', .95); s.beat('snare', b, 'snareR', '....x..o.o..x..o' if i != 7 else '....x..o.xx.xxxx', .8); s.beat('hat', b, 'rHatF', 'x.xxx.xxx.xxx.xx', .55, .2); i % 4 or s.hit('crash', 'hat', b * 4, .5); s.beat('tom', b, 'cajon', 'x.xx.xx.x.xx.xx.', .6)
    def drive(s, b, c, nx, i): bassline(s, 'ebass', 'bass', b, c, ('rrorrrsrrrorfrsa' if i % 2 else 'rrorrrsrrrorrsfr') + '>' + nx, 38, .9, .45); s.note('sbass', 'syn', b * 4, near(chord(c)[2], 38), 1.4, .7)
    def stabs(s, b, c, nx, i):
        v = voice(c, 64, 3); P = {0: (0, 1.5), 1: (3.5,), 2: (0, .75, 1.5), 3: (2, 2.5, 3), 4: (0, 1.5), 5: (3.5,), 6: (0, 1.5, 3), 7: (0, .5, 1, 2.5)}[i]
        for t in P: [s.note(q, 'br', b * 4 + t, m, .34, .9, p) for q, m, p in zip(('bone', 'trumpetF', 'trumpetF'), (v[0] - 12, v[1], v[2]), (-.4, 0, .4))]
        i in (1, 5) and s.line('trumpetF', 'br', b * 4, 'A4:.5 D5:.5 F5:1 -:2', .6)
    D = dict; one = lambda *t, **o: {k: D(dict(db=-15, rev=.2), **o) for k in t}
    return dict(bed=stem(bed, 8, D(pad=D(db=-16, rev=.4, lp=2600), low=D(db=-17, rev=.3)), -24, (2.6, .5)), keys=stem(keys, 8, D(vibes=D(db=-15, rev=.4, delay=(.75, .3)), keys=D(db=-18, rev=.3)), -24, (2.4, .5)), pulse=stem(pulse, 8, D(bass=D(db=-13, rev=.08, comp=.3)), -22), tick=stem(tick, 4, one('t'), -28), wire=stem(wire, 8, one('str', rev=.45), -26, (2, .5)),
                drums=stem(drums, 8, D(kick=D(db=-11, rev=.08), snare=D(db=-12, rev=.2), hat=D(db=-20, rev=.1), tom=D(db=-18, rev=.15)), -19, swing=.08), drive=stem(drive, 8, D(bass=D(db=-13, drive=1.8, comp=.3), syn=D(db=-19)), -20, swing=.08), stabs=stem(stabs, 8, one('br', rev=.3), -21, swing=.08))
def stings():
    """a job done, a job lost, the cuffs, a new place"""
    R = {}
    s = Song(100, .16, 5); [s.line(q, 'br', 0, t, .85, u) for q, t, u in (('trumpetF', 'A4:.5 D5:.5 F5:.5 A5:.75 -:.25 G5:.5 A5:2', 0), ('trumpetF', 'F4:.5 A4:.5 D5:.5 F5:.75 -:.25 D5:.5 E5:2', 0), ('bone', 'D3:1.5 D3:.75 -:.25 Bb2:.5 A2:2', 12))]; s.line('upright', 'bass', 0, 'D2:1.5 A1:1 Bb1:.5 D2:2.5', .9); s.beat('dr', 0, 'snareR', 'x.xxx.x.x...x...', .4); s.hit('crash', 'dr', 3, .7); s.hit('kickR', 'dr', 3, .9); s.line('vibes', 'v', 3, 'A5:.25 F5:.25 D5:.25 E5:1.5', .6); R['done'] = s.mix(dict(br=dict(db=-14, rev=.3), bass=dict(db=-15), dr=dict(db=-17, rev=.2), v=dict(db=-19, rev=.4)), -18, .8, 1.6)
    s = Song(76, .1, 6); s.line('trumpet', 'br', 0, 'F5:1 E5:.5 Eb5:.5 D5:1 A4:2', .6); s.chord('piano', 'p', 0, voice('Dm6', 55, 4), 1.9, .6, .03); s.chord('piano', 'p', 2, voice('E7#9', 55, 4), 1, .55, .03); s.chord('piano', 'p', 3, voice('Dm9', 53, 5), 3, .5, .06); s.line('upright', 'b', 0, 'D2:1 C2:1 Bb1:1 A1:.5 D2:2', .8); s.hit('ride', 'd', 3, .4); R['fail'] = s.mix(dict(br=dict(db=-14, rev=.4), p=dict(db=-16, rev=.25), b=dict(db=-15), d=dict(db=-24, rev=.2)), -20, 1, 1.5)
    s = Song(100, 0, 7); s.line('bone', 'br', 0, 'D3:.5 Db3:.5 C3:2', .9); s.line('ebass', 'b', 0, 'D2:.5 Db2:.5 C2:2', .9); s.hit('kickR', 'd', 0, .9); s.hit('kickR', 'd', 1, 1); s.hit('crash', 'd', 1, .7); s.hit('snareR', 'd', 1, .8); R['busted'] = s.mix(dict(br=dict(db=-13, rev=.3), b=dict(db=-15), d=dict(db=-16, rev=.3)), -18, .8, 1.5)
    s = Song(100, .16, 8); s.line('vibes', 'v', 0, 'D5:.25 F5:.25 A5:.25 E6:1.5', .6); s.note('upright', 'b', 0, 38, 2, .7); R['new'] = s.mix(dict(v=dict(db=-15, rev=.4), b=dict(db=-18)), -24, .8, 1.5); return R
