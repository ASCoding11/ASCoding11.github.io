"""build.py <folder of downloads> [pack ...]: cuts the recordings into the game's sound packs (assets/sound/*.mp3) and writes index.json.

The recordings themselves are not in the repo (3 GB). credits/sound.md lists where each came from and get.py fetches them again.
Each pack is a function; `one` takes a named moment, `many` finds the cleanest separate hits in a longer take.
"""
import sys, os, json, glob, zlib, functools, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import *
D = sys.argv[1].rstrip('/') + '/'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/sound')
USED = {}
def src(q):
    f = sorted(glob.glob(D + q))
    if not f: raise SystemExit('nothing matches ' + q)
    USED.setdefault(PACK, set()).add(os.path.relpath(f[0], D)); return f[0]
def one(p, name, q, t, dur, lufs=-16, fi=.002, fo=None, **o):
    ts = t if isinstance(t, (list, tuple)) else [t]; x = load(src(q), p.ch)
    for k in ts: p.add(name, level(ops(trim(take(x, k, dur, fi, fo)) if name != 'lift' else take(x, k, dur, fi, fo), o), lufs))
def trim(y):
    """no silence before the sound"""
    e = env(y); k = int(np.argmax(e > e.max() - 26)); return y[max(0, k * int(SR * .005) - 90):]
def many(p, name, q, n, dur, lufs=-16, a=0, b=None, gap=.15, fi=.002, fo=None, floor=20, **o):
    x = load(src(q), p.ch); t = hits(x, n, dur, gap=gap, a=a, b=b, floor=floor)
    if len(t) < n: print('  %s: only %d of %d in %s' % (name, len(t), n, q))
    for k in t: p.add(name, level(ops(take(x, k, dur, fi, fo), o), lufs))
FF = 'ffsl/Prepared SFX Library/*/'

def gunshot(q, t, dur=.5, d=1.6, low=3, high=0, ch=1, lead=.004):
    """one shot from a microphone beside the gun: the crack kept, the body squeezed so it has weight, the low end lifted"""
    x = load(src(q), ch); y = take(x, t - lead, dur, .0015, dur * .7); y = filt(y, 'highpass', 32); y = shelf(y, 110, low); y = shelf(y, 3500, high, True) if high else y
    m = np.abs(y).max(1); a = S.lfilter([1 - np.exp(-1 / (.004 * SR))], [1, -np.exp(-1 / (.004 * SR))], m); th = a.max() * .16; g = np.where(a > th, np.maximum(a / th, 1) ** -.45, 1); y = y * g[:, None]
    return drive(y, d)
GUNS = {   # profile: recordings (file, shots in seconds), length, drive, low, high, pitch
    'pistol':   ([('X_39P*', (1.40, 6.44, 10.66)), ('A_42P*', (.94,))], .42, 1.6, 3, 5, 1),
    'revolver': ([('A_42P*', (.94, 5.0)), ('V_27P*', (.8, 6.21))], .55, 2.0, 5, 4, .92),
    'smg':      ([('G_31P*', (.31, 3.5, 6.72)), ('P_30P*', (.96, 4.38))], .30, 1.5, 2, 5, 1.03),
    'rifle':    ([('D_32P*', (.7, 5.64)), ('C_28P*', (.61, 6.02))], .40, 1.8, 3, 5, 1.04),
    'rifle2':   ([('C_28P*', (.61, 3.25, 6.02, 9.15))], .45, 2.0, 5, 4, .95),
    'shotgun':  ([('K_22P*', (.84, 7.44)), ('N_30P*', (1.69, 4.96))], .60, 2.2, 6, 4, .97),
    'shotgun2': ([('O_21P*', (.43, 3.46)), ('H_21P*', (.46, 3.07))], .65, 2.4, 7, 4, .9),
    'sniper':   ([('M_21P*', (1.03, 5.01, 9.15)), ('B_24P*', (1.3,))], .70, 2.2, 6, 5, .95),
    'mg':       ([('U_14P*', (3.57, 6.75, 10.21, 13.29))], .36, 2.0, 5, 4, .94),
}
def guns():
    p = Pack('guns', 1, '160k')
    for k, (rec, dur, d, low, high, r) in GUNS.items():
        for q, ts in rec:
            for t in ts: p.add('own.' + k, level(pitch(gunshot(FF + q, t, dur, d, low, high), r), -8.5, -1, .06))
    x = load(src('usc_guns/SUPPRESSED*with_silencer*')); 
    for t in hits(x, 4, .3): p.add('own.quiet', level(ops(take(x, t, .3), dict(hp=70, low=(160, 4))), -15, -1, .06))
    # the grenade launcher's thump and a rocket leaving, made from a big slow shot and shaped air
    for t in (.84, 7.44): p.add('own.gl', level(ops(gunshot(FF + 'K_22P*', t, .5, 1.6, 9), dict(lp=900, pitch=.62)), -10, -1, .06))
    n = int(1.4 * SR); e = np.minimum(1, np.arange(n) / 900) * np.exp(-np.arange(n) / (SR * .42)); w = rng.standard_normal((n, 1)); w = filt(w, 'bandpass', (180, 3800)) * e[:, None] * (1 + .3 * np.sin(np.arange(n) / SR * 190))[:, None]
    g = gunshot(FF + 'O_21P*', .43, .5, 2, 8); w[:len(g)] += g / np.abs(g).max() * np.abs(w).max() * 1.4; p.add('own.rl', level(w, -9, -1, .1))
    # somebody else's gun, heard from down the street: the crack gone, the city's walls in it
    for k, q, ts, lp in (('small', 'X_31P*', (1.08, 5.24), 1900), ('auto', 'G_20P*', (.34, 2.25), 1700), ('rifle', 'C_31P*', None, 1500), ('big', 'K_17P*', (.9, 7.05), 1100)):
        x = load(src(FF + q))
        for t in (ts or hits(x, 2, .6)): y = conv(take(x, t - .004, .5), room('street')).mean(1, keepdims=True)[:int(1.5 * SR)]; y = filt(filt(y, 'lowpass', lp), 'highpass', 60); p.add('far.' + k, level(take(y, 0, 1.4, .004, 1.0), -14, -2, .1))
    # a breath held behind the scope: in through the nose, out again through the lips, and the big one when there was no air left. Air through a throat: noise with a throat's resonances
    def breath(dur, peak, f, seed, soft=1.0):
        n = int(dur * SR); k = np.arange(n) / n; w = np.random.default_rng(seed).standard_normal((n, 1)); y = sum(g * filt(w, 'bandpass', (h * .8, h * 1.25)) for h, g in f); e = np.where(k < peak, np.sin(np.pi / 2 * np.minimum(1, k / peak)) ** 1.6, np.cos(np.pi / 2 * np.maximum(0, k - peak) / (1 - peak)) ** (1.5 * soft)); return y * e[:, None]
    for j in range(2):
        p.add('breath.in', level(breath(.62 + .06 * j, .72, ((900, .5), (1900, .8), (3400, .6), (5600, .25)), 40 + j), -30, -6, .2)); p.add('breath.out', level(breath(1.05 + .1 * j, .16, ((520, 1), (1350, .7), (2500, .35)), 50 + j, 1.3), -31, -6, .2))
        a = breath(.8, .1, ((600, 1), (1450, .9), (2700, .5)), 60 + j, 1.2); b = breath(.55, .6, ((800, .7), (1750, 1), (3100, .6)), 70 + j); p.add('breath.gasp', level(lay2(1.6, (a, 0, 1), (b, .92, .75)), -26, -4, .2))
    return p
def tails():
    p = Pack('tails', 2, '128k')
    for size, q, ts, lp in (('small', 'X_31P*', (1.08, 5.24), 6500), ('mid', 'D_24P*', (.54, 3.91), 5200), ('big', 'M_26P*', (1.13, 6.1), 4200)):
        for place, dur in (('street', 2.0), ('open', 2.4), ('room', .8), ('hall', 2.4)):
            x = load(src(FF + q))
            for t in ts[:2 if place != 'hall' else 1]:
                y = take(x, t - .004, .3, .001, .2); y = conv(y, room(place)); y = filt(filt(y, 'lowpass', lp), 'highpass', 55); dry = int(.004 * SR); y = take(y, 0, dur + .01, .012, dur * .6); p.add('tail.%s.%s' % (size, place), level(y, -16, -2, .15))
    return p
def hits_():
    p = Pack('hits', 1, '112k'); B = 'usc_bullets/'
    many(p, 'rico', B + 'RICOCHET*Rifle_ricochets*', 6, .9, -17, gap=.3, hp=200)
    many(p, 'bullet.metal', B + 'IMPACT*metal_targets*', 6, .4, -16, hp=150)
    many(p, 'bullet.water', B + 'IMPACT*hitting_water*', 4, .6, -16)
    many(p, 'clang', 'dc/METAL_IMPACT*Big_Metal_Pail*', 4, .7, -16)
    for i in (1, 3, 4, 5): many(p, 'clang.big', 'dc/METAL_IMPACT*Clang_0%d*' % i, 1, 1.4, -16)
    many(p, 'can', 'usc_foley/R16-44*', 4, .8, -16, gap=.4)
    many(p, 'hubcap', 'dc/METAL_IMPACT*Hubcap*', 2, 2.0, -17, gap=1)
    many(p, 'pipe', 'dc/METAL_IMPACT*Pipe_Drop*', 3, 1.0, -17, gap=.8)
    for q in ('Shotglass', 'Coca_Cola'): many(p, 'glass.small', 'dc/GLASS*%s*' % q, 1, 1.0, -16, hp=200)
    one(p, 'glass.small', 'bsb/1591.flac', .07, 1.2, -16, hp=200)
    one(p, 'glass.big', 'bsb/0148.ogg', .0, 1.8, -14); one(p, 'glass.big', 'dc/GLASS*Coca_Cola*', .05, 1.1, -14, pitch=.8)
    many(p, 'punch', 'dc/FIGHT_IMPACT*Boxing*', 5, .25, -13, gap=.4, low=(140, 5)); many(p, 'punch', 'usc_fight/IMPACT*Fist_crack*', 2, .3, -13)
    many(p, 'slap', 'dc/FIGHT_IMPACT*Smacks_The_D*', 4, .16, -15, gap=.3)
    many(p, 'body.stone', 'usc_fight/BODYFALL*stone*', 3, .6, -15, gap=.4); many(p, 'body.wood', 'usc_fight/BODYFALL*wood*', 2, .8, -15, gap=.4); one(p, 'body.grass', 'dc/FIGHT_BODY*Grass*', .11, .8, -16)
    one(p, 'boom', 'dc/EXPLOSIONS*CU_Explosion*', .03, 4.1, -9, .001, 2.5, low=(90, 6), drive=1.8)
    # a second explosion of our own: eight big shots a few hundredths apart, slowed right down, with the street round it
    x = load(src(FF + 'K_17P*')); y = np.zeros((int(3 * SR), 1))
    for i in range(8): z = pitch(take(x, .9, .7), .28 + .05 * i); s = int((.012 * i * i) * SR); m = min(len(z), len(y) - s); y[s:s + m] += z[:m] * (1 - i * .08)
    y = conv(y, room('street')).mean(1, keepdims=True)[:int(3.6 * SR)]; p.add('boom', level(ops(take(y, 0, 3.5, .001, 2.4), dict(low=(80, 5), drive=2.2)), -9, -1))
    one(p, 'crash.big', 'dc/DESTR*Car_Crash_Metal_Glass*', 0, 2.4, -10, .001); many(p, 'crash.big', 'dc/DESTR*Tires_Screeching*', 2, 2.2, -10, a=7.5, gap=1.5)
    # bullets into stone, wood and earth: no free recording of these was clean enough, so each is laid together from recordings of other things:
    # a hand clap's first 20 ms (the strike), what the wall is made of, and the grit that comes down after it
    def bits(q, n, dur, **o): x = load(src(q)); return [x_ / np.abs(x_).max() for x_ in (ops(take(x, t, dur, .001), o) for t in hits(x, n, dur, gap=.2))]
    def lay(name, lufs, *parts):
        y = np.zeros((int(.7 * SR), 1))
        for w, at, g in parts: k = int(at * SR); m = min(len(w), len(y) - k); y[k:k + m] += w[:m] * g
        e = env(y); p.add(name, level(take(y, 0, (np.flatnonzero(e > e.max() - 42)[-1] + 2) * .005, .0005), lufs))
    sm = bits('dc/FIGHT_IMPACT*Smacks_The_D*', 4, .05, hp=900); st = bits('usc_fight/BODYFALL*stone*', 3, .12, hp=250, pitch=2.1); gr = bits('dc/FOOT*Running_Rocky_Road*', 5, .3, hp=1800, pitch=1.35); wd = bits('usc_doors/G31-10*', 3, .2, hp=180, pitch=1.9); cr = bits('dc/DESTR*Piano_Crash_Fall_Downstairs_N*', 4, .16, hp=700, pitch=1.6); dt = bits('usc_steps/R11-11*', 4, .22, lp=2600, pitch=.9); th = bits('dc/FIGHT_IMPACT*Boxing*', 4, .12, lp=500)
    for i in range(5): lay('bullet.stone', -16, (sm[i % 4], 0, 1), (st[i % 3], .001, .7), (gr[i], .03 + .012 * i, .28), (pitch(gr[(i + 2) % 5], 1.3), .16, .12))
    for i in range(4): lay('bullet.wood', -16, (sm[i], 0, .55), (wd[i % 3], .001, 1), (cr[i], .008, .45))
    for i in range(4): lay('bullet.dirt', -17, (th[i], 0, 1), (dt[i], .004, .8), (gr[i], .05, .1))
    # a bullet going by: the N of its shock wave (0.3 ms), the street's answer to it, and the air torn behind it
    for i in range(6):
        n = int(SR * (.00026 + .00005 * i)); c = np.zeros((int(.45 * SR), 1)); c[20:20 + n, 0] = np.linspace(1, -1, n); c = filt(c, 'highpass', 500); w = conv(c, room('street')).mean(1, keepdims=True)[:len(c)]; w = w / np.abs(w).max() * .13
        k = np.arange(len(c)) / SR; f = 3400 - 260 * i; z = rng.standard_normal((len(c), 1)); z = filt(filt(z, 'highpass', f * .55), 'lowpass', f * 1.5) * (np.minimum(1, k / .012) * np.exp(-k / (.035 + .008 * i)))[:, None]
        lay('whiz', -14, (c / np.abs(c).max(), 0, 1), (w, .002, 1), (z / np.abs(z).max(), .003, .22))
    return p
def foley():
    p = Pack('foley', 1, '112k'); G = 'usc_guns/MECHANISM*'
    many(p, 'mech.slide', G + 'Slide_breech*', 3, .45, -16, gap=.5); many(p, 'mech.bolt', G + 'Cocking_bolt*', 3, .6, -16, gap=.8); many(p, 'mech.pump', G + 'Winchester*', 3, .5, -15, gap=.6, low=(200, 3))
    many(p, 'mech.magIn', G + 'Loading_a_clip*', 3, .3, -16); many(p, 'mech.magOut', G + 'Cocking_a_rifle*', 3, .25, -17); many(p, 'mech.shell', G + 'Loading_shotgun*', 5, .28, -17); many(p, 'mech.open', G + 'Pistol_revolvers*', 2, .3, -17); many(p, 'mech.spin', G + 'Spinning_the*', 2, .7, -18)
    for i in (1985, 1986, 1987): one(p, 'mech.hammer', 'bsb/%d.flac' % i, 0, .4, -18)
    many(p, 'mech.dry', G + 'Cock_and_fire*', 4, .12, -20, hp=300)
    for i in (1357, 1359): one(p, 'case.stone', 'bsb/%d.flac' % i, 0, .75, -22, hp=500)
    F = 'usc_steps/'; DF = 'dc/FOOTSTEPS*'
    many(p, 'step.stone', F + 'R27-45*', 8, .30, -20, hp=70); many(p, 'step.stone', F + 'R11-07*', 6, .28, -20, hp=70)
    many(p, 'step.wood', F + 'R30-17*', 6, .34, -20, gap=.4, hp=70); many(p, 'step.wood', F + 'R22-31*', 4, .34, -20, hp=70)
    many(p, 'step.metal', F + 'R11-41*', 8, .40, -20, gap=.3, hp=70)
    x = load(src('usc2/Red_Library_Metal/R16-43*'))      # a fire escape: a slotted iron floor that is loose somewhere, under every step
    for i, t in enumerate(hits(x, 5, .5)): p.add('iron', level(ops(take(x, t, .5, .002, .36), dict(pitch=.8 + .05 * i, hp=140, lp=3800)), -23))
    many(p, 'step.dirt', F + 'R19-19*', 8, .34, -21, hp=70); many(p, 'step.gravel', F + 'R11-03*', 8, .30, -20, hp=70)
    many(p, 'step.grass', DF + 'Leaves*', 8, .34, -23, fi=.01); many(p, 'step.water', DF + 'Puddle*', 8, .42, -19)
    many(p, 'step.heel', F + 'R11-35*', 8, .24, -21, hp=70); many(p, 'step.run', F + 'R11-13*', 6, .26, -19, hp=70)
    many(p, 'cloth', 'usc_foley/R17-26*', 6, .32, -24, fi=.02, hp=250)
    many(p, 'keys', 'dc/OBJECTS_KEYS*Keys_Drop*', 2, .9, -20, gap=.9); many(p, 'keys.jingle', 'dc/OBJECTS_KEYS*Jingling*', 3, .7, -21, gap=.6)
    many(p, 'coins', 'dc/OBJECTS_COIN*Spin_0[13]*', 2, .9, -21, gap=.4)
    for i in (1524, 1526): one(p, 'door.wood.open', 'bsb/%d.flac' % i, .05, .9, -18)
    one(p, 'door.wood.shut', 'bsb/1339.flac', 0, .75, -15); one(p, 'door.wood.shut', 'bsb/1501.flac', .15, .75, -15); one(p, 'door.wood.shut', 'dc/DOORS_WOOD*Close_Reverb*', .07, 1.3, -15)
    many(p, 'door.metal', 'usc_doors/G31-42*', 3, 1.1, -14, a=6, gap=.9); one(p, 'door.shop', 'dc/DOORS_WOOD*Bells*', .02, 2.4, -18, hp=250); many(p, 'lock', 'dc/MECHANICAL_LOCK*Combination*', 1, .45, -19)
    many(p, 'drawer', 'usc_foley/R16-38*', 4, .6, -18, gap=.6); many(p, 'rummage', 'usc_foley/R17-20*', 4, 1.0, -20, gap=.8)
    one(p, 'car.shut', 'bsb/1494.flac', .44, .9, -15); one(p, 'car.shut', 'dc/VEHICLES_DOOR*Car_Door_Close*', .01, .38, -15); one(p, 'car.open', 'bsb/1511.flac', .06, .7, -18); one(p, 'car.open', 'dc/VEHICLES_DOOR*Car_Door_Open*', .02, .28, -18)
    one(p, 'lift', 'dc/MACHINES_ELEVATOR*', 0, 15, -20, .02, .4)
    return p
def bed(name, q, ts, dur=26, lufs=-26, ch=2, rate='64k', **o):
    """a background that goes round for ever, in a file of its own. Several stretches of the same recording laid over each other: a crowd twice as thick, and nobody's words can be made out"""
    p = Pack(name, ch, rate, hz=32000); x = load(src(q), ch); y = sum(take(x, t - 1.6, dur + 1.6, .0001, .0001) for t in ts); y = ops(y, dict(dict(hp=60), **o))
    # evened out: a bang that would be heard every time round is held down
    e = S.sosfiltfilt(S.butter(2, 1.2 / (SR / 2), output='sos'), np.abs(y).mean(1)); m = np.median(e); y *= np.minimum(1, (m * 1.9 / np.maximum(e, 1e-6)) ** .8)[:, None]
    z, n = loop(y, 1.6, dur - .1); p.add(name, level(z, lufs, -3, 3), n); return p
NY = 'ny/'
BEDS = {
    'crowd': lambda: bed('crowd', NY + '63737*/*', (100, 240, 262, 286)), 'avenue': lambda: bed('avenue', NY + '58913*/*', (138, 170), hp=45), 'street': lambda: bed('street', NY + '33902*/*', (56,)),
    'calm': lambda: bed('calm', NY + '63719_73386/*', (12, 44)), 'night': lambda: bed('night', NY + '19153*/*', (378, 400), lufs=-28), 'park': lambda: bed('park', NY + '56398*/*', (24, 48)), 'birds': lambda: bed('birds', NY + '67840*/*', (30,), hp=900, lufs=-28),
    'river': lambda: bed('river', NY + '66548*/*', (84, 58)), 'rain': lambda: bed('rain', NY + '63719_73411/*', (42, 206)), 'downpour': lambda: bed('downpour', 'dc/RAIN*Heavy*', (8, 40)), 'platform': lambda: bed('platform', NY + '48073*/*', (6, 40)),
    'hall': lambda: bed('hall', NY + '21692*/*', (180, 60, 214)), 'hvac': lambda: bed('hvac', NY + '63727*/*', (18,), dur=15, ch=1, rate='64k'), 'bar': lambda: bed('bar', 'usc_amb/RESTAURANT*Busy_rest*', (3, 14), hp=90), 'wind': lambda: bed('wind', NY + '15590*/*', (122,), lp=2600),
    'play': lambda: bed('play', NY + '59760*/*', (118, 218, 300, 340)),
    # what one district has and the others haven't (js/citysound.js AIR)
    'market': lambda: bed('market', NY + '53316*/*', (194, 216, 236, 60)), 'kitchen': lambda: bed('kitchen', NY + '45099*/*', (106, 180, 262), hp=110), 'lunch': lambda: bed('lunch', NY + '57942*/*', (2, 30, 82, 180), hp=80), 'drive': lambda: bed('drive', NY + '56095*/*', (92, 196), hp=40),
    'shoes': lambda: shoes(), 'jazzdoor': lambda: door('jazzdoor', 'blue2', 96, 8, 1300), 'beatdoor': lambda: door('beatdoor', 'base1', 122, 4, 260), 'cables': lambda: cables(),
}
def shoes(dur=22):
    """hundreds of people in good shoes on stone, all going to work: nine walkers at a time, each with a step and a way of their own"""
    p = Pack('shoes', 2, '64k', hz=32000); r = np.random.default_rng(8); n = int(dur * SR); y = np.zeros((n, 2)); K = []
    for q, m, d in (('usc_steps/R11-35*', 10, .22), ('usc_steps/R27-45*', 8, .28), ('usc_steps/R11-07*', 6, .26)): x = load(src(q)); K.append([(lambda c: c / np.abs(c).max())(take(x, t, d, .001, d * .6)) for t in hits(x, m, d)])
    for w in range(int(dur * 1.5)):
        k = K[(0, 1, 1, 2)[w % 4]]; t0 = r.random() * dur; beat = .47 + r.random() * .1; go = 5 + r.random() * 4; a = r.random() * 2 - 1; near = .25 + r.random() ** 2 * .75; rate = .92 + r.random() * .16
        for j in range(int(go / beat)):
            u = j * beat / go; c = pitch(k[int(r.integers(len(k)))], rate) * near * np.sin(np.pi * u) ** .8 * (.7 + .3 * r.random()); i = int((t0 + j * beat + r.normal(0, .012)) * SR) % n; pan = np.clip(a + (u - .5) * 1.6 * (1 if w % 2 else -1), -1, 1); q = np.arange(i, i + len(c)) % n; y[q] += c * np.sqrt([(1 - pan) / 2, (1 + pan) / 2])
    y = filt(np.concatenate([y, y, y]), 'highpass', 90); pad = int(.12 * SR); p.add('shoes', level(y[n - pad:2 * n + pad], -25, -3, 3), n / SR); return p
def door(name, song, bpm, bar, lp):
    """one of our own pieces (songs.py) as the street gets it: through a shut door, eight bars that go round"""
    p = Pack(name, 1, '48k', hz=32000); b = 240 / bpm; import cut; x = cut.load(OUT + '/%s.mp3' % song); y, n = loop(x, bar * b, 8 * b, .05); z = filt(filt(y, 'lowpass', lp, 2), 'highpass', 38); z += filt(filt(y, 'bandpass', (lp, 3200)), 'lowpass', 2200) * .1; p.add(name, level(z, -22, -2, 3), n); return p
def cables(dur=20):
    """high over a river between stone towers: the wind makes the suspender ropes sing, each at a note of its own, and the note rises with every gust"""
    p = Pack('cables', 2, '64k', hz=32000); r = np.random.default_rng(31); n = int(dur * SR); k = np.arange(n) / SR; y = np.zeros((n, 2)); f = np.fft.rfftfreq(n, 1 / SR)
    slow = lambda hz: (lambda a: a / np.abs(a).max())(np.fft.irfft((f < hz) * (f > 0) * np.exp(2j * np.pi * r.random(len(f))), n)); gust = .55 + .45 * slow(.22)
    for i, h in enumerate((172, 231, 287, 344, 459, 611, 918)):
        c = np.cos(2 * np.pi * np.arange(3) / 3); band = np.fft.irfft(np.exp(-((f - h) / (h * .06)) ** 2) * np.exp(2j * np.pi * r.random(len(f))), n); band /= np.abs(band).max(); pan = r.random() * 1.6 - .8; y += (band * np.clip(gust + .35 * slow(.4), 0, 2) ** 2 / (1 + i * .35))[:, None] * np.sqrt([(1 - pan) / 2, (1 + pan) / 2])
    for c in range(2): w = np.fft.irfft((np.maximum(f, 40) / 200) ** -.8 * (f > 60) / (1 + (f / 1500) ** 4) * np.exp(2j * np.pi * r.random(len(f))), n); y[:, c] += w / np.abs(w).max() * gust * 1.5
    pad = int(.12 * SR); p.add('cables', level(np.concatenate([y[-pad:], y, y[:pad]]), -27, -3, 3), n / SR); return p
def loudest(q, a, b, dur, at=.4):
    x = load(src(q)); e = env(x, 50); k = int(a / .05) + int(np.argmax(e[int(a / .05):int(b / .05)])); return max(a, min(b - dur, k * .05 - dur * at))
def city(which='city'):
    """what a street needs from its first minute (city), and what comes later or seldom (far: sirens, trucks, aircraft, dogs, thunder)"""
    q_ = Pack(which, 1, '80k' if which == 'city' else '64k', hz=32000); FIRST = {'horn.far', 'horn', 'airbrake', 'pigeon', 'flap', 'subway', 'flag'}
    class p: ch = 1; add = staticmethod(lambda name, y, n=0: (name in FIRST) == (which == 'city') and q_.add(name, y, n))
    def ev(name, q, a, b, dur, lufs=-18, at=.4, fi=.5, fo=1.0, **o): (name in FIRST) == (which == 'city') and p.add(name, level(ops(take(load(src(q)), loudest(q, a, b, dur, at), dur, fi, fo), dict(dict(hp=60), **o)), lufs, -1.5, .4))
    N = NY + '63719_73383/*'; ev('siren.near', N, 12, 62, 15, fi=2, fo=4, at=.5, hp=250); N = NY + '63719_73409/*'; ev('siren.far', N, 0, 40, 16, fi=3, fo=5, at=.5, hp=250); ev('siren.far', NY + '56398*/*', 146, 184, 15, fi=3, fo=5, at=.5, hp=300)
    ev('horn.far', N, 80, 92, 3); ev('horn.far', N, 118, 134, 3.2); ev('horn.far', NY + '19153*/*', 758, 772, 2.6)
    for i in ('3593', '3594', '2721'): one(p, 'horn', 'bsb/%s.flac' % i, .0, 1.5, -14, hp=150)
    for i in ('0257', '0258', '0260'): one(p, 'horn', 'bsb/%s.ogg' % i, .0, .6, -14, hp=150)
    for a in (40, 122, 144): ev('airbrake', NY + '63719_73382/*', a, a + 9, 2.4, at=.2, fi=.1)
    ev('truck', NY + '63719_73382/*', 96, 118, 9, fi=1.5, fo=2.5); ev('caralarm', NY + '63719_73408/*', 18, 44, 12, fi=.4, fo=2, hp=250); ev('motorbike', NY + '63719_73408/*', 0, 14, 8, fi=.8, fo=2.5)
    ev('plane', NY + '63701_73367/*', 70, 102, 20, fi=6, fo=7, lp=2500); ev('heli', NY + '63701_73353/*', 108, 142, 18, fi=5, fo=6)
    ev('dog', NY + '56398*/*', 118, 134, 4, hp=250); one(p, 'pigeon', 'bsb/0840.flac', .0, 2.0, -20, .05, .5, hp=200); one(p, 'pigeon', 'bsb/0476.ogg', .3, 3.5, -20, .1, .8, hp=200)
    for a in (42, 48, 56): ev('bird', NY + '67840*/*', a, a + 7, 4.5, -20, hp=1200)
    many(p, 'flap', 'dc/WINGS*', 1, 1.6, -20, hp=200) if glob.glob(D + 'dc/WINGS*') else None
    for a in (62, 88): ev('ball', NY + '62776*/*', a, a + 14, 5, fi=.1, hp=90)
    ev('subway', NY + '48073*/*', 74, 100, 15, -16, fi=4, fo=5, at=.5); ev('subway', NY + '46717*/*', 156, 176, 13, -16, fi=3, fo=4, at=.5)
    many(p, 'thunder', 'usc_thunder/*Rolling*', 1, 9, -13, fo=5, gap=1); many(p, 'thunder', 'usc_thunder/*strong_distant*', 1, 5, -13, fo=3, gap=1)
    # a truck backs up to a cellar door on Stanton Street at five in the morning; a flag rope against its pole in an empty street
    ev('backing', NY + '31474*/*', 318, 334, 11, -20, fi=1.5, fo=3); ev('backing', NY + '31474*/*', 200, 216, 10, -20, fi=1.5, fo=3)
    r = np.random.default_rng(12); [p.add('flag', level(lay2(2.8, *[(ring([(740 * (1 + .03 * j), 1), (1890, .5), (3270, .25)], .22, seed=i), .1 + i * .52 + r.random() * .3, .35 + r.random() * .65) for i in range(4 + j)]), -22, -2, .2)) for j in range(2)]
    return q_
def cars():
    """engines (tools/sound/engine.py for the revs, real cars for ticking over), tyres, road, air, starts and the electronic siren"""
    import engine as En
    p = Pack('cars', 1, '96k'); pad = int(.12 * SR); rng = np.random.default_rng(3)
    def wrap(y): return np.concatenate([y[-pad:], y, y[:pad]])
    def idle(k, q, t, dur, **o): z, n = loop(ops(load(src(q)), dict(dict(hp=38), **o)), t, dur, .8); p.add('eng.%s.0' % k, level(z, -20, -2, .4), n)
    idle('four', 'bsb/0967.flac', 8, 4); idle('sport', 'bsb/1145.flac', 14, 4); idle('v8', 'usc_cars/*Sports_Car_Idle*', 16, 4, lp=5200, hp=30)
    for k, T in En.TYPES.items():
        for i, rpm in enumerate(T['rev']):
            if i == 0 and k in ('four', 'sport', 'v8'): continue
            y, n = En.engine(k, rpm, .25 if i == 0 else .8); p.add('eng.%s.%d' % (k, i), level(wrap(y), -20, -2, .4), n)
    x = load(src('bsb/2369.flac')); z, n = loop(ops(x, dict(hp=300)), .45, 1.1, .4); p.add('skid', level(z, -17, -2, .4), n)
    x = load(src('bsb/2371.flac')); z, n = loop(ops(x, dict(hp=300)), 5.0, 1.4, .4); p.add('skid', level(z, -17, -2, .4), n)
    def hiss(name, lo, hi, tilt, lufs, lump=.12):
        n = int(3.2 * SR); f = np.fft.rfftfreq(n, 1 / SR); m = (np.maximum(f, 20) / 200) ** -tilt * (f > lo) * (1 / (1 + (f / hi) ** 4)); y = np.fft.irfft(m * np.exp(2j * np.pi * rng.random(len(f))), n)      # (noise made in the frequency domain is a loop already)
        a = np.fft.irfft((np.fft.rfftfreq(n, 1 / SR) < 9) * np.exp(2j * np.pi * rng.random(len(f))), n); y *= 1 + lump * a / a.std(); p.add(name, level(wrap((y / np.abs(y).max())[:, None]), lufs, -2, .4), n / SR)
    hiss('road', 45, 1100, .75, -20, .2); hiss('tyre', 180, 2300, .28, -20, .12); hiss('air', 160, 2400, .55, -20, .25); hiss('wet', 900, 7000, .1, -22, .2)
    y, n = setts(); p.add('setts', level(wrap(y), -19, -2, .4), n)
    one(p, 'eng.start', 'bsb/1145.flac', .0, 1.7, -18, fo=.6, hp=60); one(p, 'eng.start', 'bsb/0967.flac', .0, 1.7, -18, fo=.6, hp=60)
    # the siren is an oscillator driving a horn loudspeaker, so an oscillator through that horn's narrow band is what it is
    def siren(name, dur, reps, lo, hi, up):
        n = int(round(dur * reps * SR)); t = np.arange(n) / SR; u = (t % dur) / dur; s_ = np.where(u < up, .5 - .5 * np.cos(np.pi * u / up), .5 + .5 * np.cos(np.pi * (u - up) / (1 - up))); f = lo * (hi / lo) ** s_; ph = np.cumsum(f) / SR; ph *= round(ph[-1]) / ph[-1]
        y = np.sin(2 * np.pi * ph); y = np.tanh(3 * y + .4); y = np.tile(y, 3)[:, None]; y = filt(filt(y, 'bandpass', (600, 3100), 2), 'highpass', 450, 1); y = y[n:2 * n]; p.add(name, level(wrap(y), -18, -2, .4), n / SR)
    siren('siren.wail', 4.6, 1, 640, 1420, .42); siren('siren.yelp', .34, 8, 680, 1380, .5)
    return p
def ring(f, dec, dur=None, seed=1):
    """something small that rings: [Hz, loudness] of its parts, how long each lasts"""
    n = int((dur or dec * 5) * SR); k = np.arange(n) / SR; r = np.random.default_rng(seed); y = sum(g * np.sin(2 * np.pi * h * k + r.random() * 6) * np.exp(-k / (dec * (f[0][0] / h) ** .6)) for h, g in f); y[:40] *= np.linspace(0, 1, 40); return y[:, None]
def air(dur, lo, hi, up, down, seed=1):
    """compressed air: noise in a band with a rise and a fall"""
    n = int(dur * SR); k = np.arange(n) / SR; y = filt(np.random.default_rng(seed).standard_normal((n, 1)), 'bandpass', (lo, hi)); return y * (np.minimum(1, k / up) * np.exp(-np.maximum(0, k - up) / down))[:, None]
def lay2(dur, *parts):
    y = np.zeros((int(dur * SR), 1))
    for w, at, g in parts: k = int(at * SR); m = min(len(w), len(y) - k); y[k:k + m] += w[:m] / np.abs(w).max() * g
    return y
def places(which):
    """what single places sound like: recordings made there where there are any (the Williamsburg Bridge, the Library's fountain, Sixth Avenue's), others where not.
    Four packs, so that only what is near has to be loaded: bridge, bells, water, town (js/citysound.js NEED says who needs which)"""
    P4 = {k: Pack(k, 1, '64k' if k in ('bridge', 'bells') else '80k') for k in ('bridge', 'bells', 'water', 'town')}; HOME = dict(fountain='water', falls='water', lapping='water', gull='water', ferry='water', creak='water', halyard='water', bell='bells', peal='bells', train='bridge')
    class p: add = staticmethod(lambda name, y, n=0: P4[which].add(name, y, n))
    U = 'usc2/'; W = U + 'SSE_Library_'
    mine = lambda name: HOME.get(name.split('.')[0], 'town') == which
    def go(name, q, t, dur, lufs=-24, cross=1.2, **o):
        if not mine(name): return
        z, n = loop(ops(load(src(q)), dict(dict(hp=60), **o)), t, dur, cross); p.add(name, level(z, lufs, -2, 3), n)
    def cut(name, q, t, dur, lufs=-18, fi=.02, fo=.4, **o): mine(name) and p.add(name, level(ops(take(load(src(q)), t, dur, fi, fo), dict(dict(hp=60), **o)), lufs, -1.5, .4))
    go('fountain', NY + '56099*/*', 45, 13, hp=250); go('falls', NY + '58234*/*', 240, 12, hp=60); go('steam', W + 'WATER/STEAM*Steam_or_air*', 4, 6, hp=300); go('lapping', U + 'GOLD_TAPE_53*/G54-04*', 62, 15, hp=70)
    # trains on the bridge overhead, from the pavement under the Williamsburg Bridge and from its path
    B = NY + '39183*/*'; cut('train.bridge', B, 239, 32, -17, 4, 9); cut('train.bridge', B, 72, 36, -17, 6, 11);
    A_ = U + 'GOLD_TAPE_19*/'; C = U + 'Red_Library_Bells*/'
    for t in (8.7, 13.7, 22.7, 26.7): cut('bell', A_ + 'G19-15*', t, 4.4, -16, .004, 2.6, hp=90)
    for t in (10.0, 24.0): cut('bell.small', A_ + 'G20-07*', t, 3.6, -17, .01, 2, hp=140)
    cut('peal', C + 'R28-05*', 3, 21, -19, 2, 8, hp=120)
    G = U + 'Red_Library_Animals_Birds/'; [cut('gull', G + q, t, d, -19, .02, .3, hp=700) for q, t, d in (('R01-71*', 1.4, 1.6), ('R01-71*', 3.4, 1.7), ('R04-46*', 1.4, 1.7), ('R04-48*', 5.4, 2.0), ('R04-48*', 7.9, 5.0))]
    H = W + 'HORNS/*LA_Harbor*'; cut('ferry', H, 33.7, 3.6, -13, .05, .6, hp=80, pitch=.8); cut('ferry', H, 37.8, 3.2, -13, .05, .6, hp=80, pitch=.8)
    go('hoof', U + 'GOLD_TAPE_38*/G38-10*', 40, 14, hp=90)
    K_ = W + 'AMBIENCE/*playground*'; [cut('kids', K_, t, 8, -22, 1.2, 2.5, hp=200) for t in (22, 52, 80, 122)]
    cut('creak', W + 'BOATS/*against_dock*', 1.4, 7, -21, .3, 1.5); [cut('creak', NY + '66536*/*', t, 5, -21, .8, 1.8) for t in (10, 34)]
    R_ = U + 'Red_Library_Machines_1/R09-32*'; cut('rolldown', R_, 15.4, 8, -17, .02, 1); cut('rolldown', R_, 40, 9.5, -17, .3, .8)
    # wire rope against a hollow mast; the ticking post at a crossing; a bus that lets itself down to the kerb
    r = np.random.default_rng(11)
    for j in range(3 if which == 'water' else 0): p.add('halyard', level(lay2(2.6, *[(ring([(1130 * (1 + .02 * j), 1), (2740, .5), (4310, .3), (6120, .15)], .16, seed=i), .1 + i * .33 + r.random() * .13, .4 + r.random() * .6) for i in range(5 + j)]), -21, -2, .2))
    if which != 'town': return P4[which]
    # a loose cover under a wheel: two knocks, the second as the back wheels go over
    x = load(src('dc/METAL_IMPACT*Clang_03*')); t = hits(x, 1, .5)[0]; c = ops(take(x, t, .5, .001, .35), dict(pitch=.62, lp=2600)); c2 = pitch(c, 1.09)
    for d in (.19, .27): p.add('manhole', level(lay2(.9, (c, 0, 1), (c2, d, .7), (c, d + .06, .2)), -17, -1.5, .1))
    tock = lambda f: ring([(f, 1), (f * 2.7, .4)], .006, .06)
    z = lay2(1.0, *[(tock(880), i / 8 + .004, 1) for i in range(8)]); p.add('walk.tick', level(np.concatenate([z[-5292:], z, z[:5292]]), -22, -2, .3), 1.0)
    k = np.arange(int(.16 * SR)) / SR; bp = (np.sin(2 * np.pi * 1480 * k) * np.minimum(1, np.minimum(k, .16 - k) / .006))[:, None]
    p.add('kneel', level(lay2(4.2, (air(.7, 900, 7000, .02, .16, 2), 0, .8), (bp, .55, .3), (bp, .95, .3), (bp, 1.35, .3), (bp, 1.75, .3), (air(2.6, 500, 5200, .25, .7, 3), .7, 1), (air(.3, 1500, 8000, .01, .05, 4), 3.4, .5)), -18, -2, .3))
    # chess in the park: a weighted piece on a stone table, and the palm on the clock
    for j in range(4): f = 420 + 90 * j; p.add('chess', level(lay2(.5, (ring([(f, 1), (f * 2.3, .6), (f * 4.1, .35)], .018, .14, j), 0, 1), (air(.05, 1200, 6000, .001, .008, j), 0, .5), (ring([(1900, 1), (3300, .6)], .008, .06, j), .24 + .03 * j, .5), (air(.05, 700, 3000, .001, .012, j + 9), .24 + .03 * j, .6)), -21, -2, .1))
    # the drummers on upturned buckets in Times Square: our own eight bars, played with sticks on pails, a cajon and a tin
    import band as Bd
    Bd.INST = os.path.join(D, '../inst'); s = Bd.Song(116, .1, 4, .004); L = int(8 * 4 * 60 / 116 * SR); x = load(src('dc/METAL_IMPACT*Big_Metal_Pail*'), 2); pail = []
    for t in hits(x, 4, .3): y = take(x, t, .3, .001, .25); pail.append(filt(y / np.abs(y).max(), 'highpass', 300))
    for i in range(4): Bd._c[('pail', i)] = pail[i % len(pail)]
    for b in range(16):
        m = b % 8; s.beat('a', b, 'cajon', ['x..x..x...x..x..', 'x..x..x...x.xx..'][m % 2], .95); s.beat('b', b, 'snareR', '....x..o.o..x..o' if m not in (3, 7) else 'xoxxoxxoxoxxxxXX' if m == 7 else '....x..o.oxox.xx', .55, .3); s.beat('c', b, 'stick', 'xoxoxoxoxoxoxoxo', .4, -.4); s.beat('d', b, 'pail', '..x...x...x...x.' if m < 4 else 'x.oxo.x.x.oxo.x.', .42, -.2)
        m in (3, 7) and s.beat('e', b, 'tomR', '........x.x.....', .7); m in (5, 7) and s.beat('e', b, 'tomL', '............x.xx', .8)
    y = s.mix(dict(a=dict(db=-12, rev=.1), b=dict(db=-15, rev=.1), c=dict(db=-21, rev=.05), d=dict(db=-19, rev=.1), e=dict(db=-15, rev=.1)), -20, room=(.6, .5), length=2 * L / SR + .3).mean(1, keepdims=True); q = int(.12 * SR); p.add('buckets', level(y[L - q:2 * L + q], -20, -2, 3), L / SR)
    # the car wash: a hose, and wet bristles going round
    z, n = loop(ops(load(src(W + 'WATER/SPRAY*Fire_Hose*')), dict(hp=350)), 8, 8, 1); br, n2 = loop(ops(load(src(U + 'Red_Library_Foley*/R18-29*')), dict(hp=200)), 5, 8, 1); a = 1 + .55 * np.sin(2 * np.pi * np.arange(len(z)) / SR * 2)[:, None]; m = min(len(z), len(br)); y = z[:m] / np.abs(z).max() + br[:m] / np.abs(br).max() * a[:m] * .35; p.add('wash', level(y, -20, -2, 3), 8)
    return P4[which]
def things():
    """small things people use: pages, a dripping pipe, a turnstile, a lift, locks, a phone, a radio set, a jeweller's glass case, an old alarm bell"""
    p = Pack('things', 1, '96k'); U = 'usc2/'; W = U + 'SSE_Library_'; r = np.random.default_rng(21)
    def put(name, y, lufs, win=.1): p.add(name, level(y, lufs, -1.5, win))
    for j in range(4):   # a page turned: paper is a rush of small creases, louder as it goes over
        n = int((.42 + .08 * j) * SR); k = np.arange(n) / n; c = np.convolve(r.random(n) ** 60, np.exp(-np.arange(300) / 60), 'same'); w = r.standard_normal(n) * (.25 + c / c.max()) * np.sin(np.pi * k) ** 1.4 * (1 + .8 * (np.abs(k - .62) < .07)); put('page', filt(w[:, None], 'bandpass', (1300, 7500)), -27)
    for j in range(4): n = int(.12 * SR); k = np.arange(n) / SR; f = (820 + 190 * j) * (1 + 5 * k); put('drip', (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k / .018) * np.minimum(1, k / .001))[:, None], -24)
    many(p, 'chair', 'usc_doors/G31-10*', 2, .5, -26, hp=160, lp=3500)
    # a turnstile: the beep, the bolt, the arm going round
    bp = lambda f, d: (lambda k: (np.sin(2 * np.pi * f * k) * np.minimum(1, np.minimum(k, d - k) / .004))[:, None])(np.arange(int(d * SR)) / SR)
    x = load(src('dc/METAL_IMPACT*Clang_01*')); cl = ops(take(x, hits(x, 1, .3)[0], .3, .001, .25), dict(lp=2600, hp=150)); put('turnstile', lay2(.95, (bp(1170, .11), 0, .3), (cl, .26, .9), (pitch(cl, 1.5), .42, .35), (pitch(cl, .8), .56, .7)), -21); put('swipe.bad', lay2(.6, (bp(930, .09), 0, .3), (bp(930, .09), .2, .3)), -24)
    # three notes before somebody speaks over the hall's loudspeakers (nobody does)
    put('chime', lay2(3.4, *[(ring([(f, 1), (f * 2, .35), (f * 3.01, .12)], .7, 2.2, i), i * .42, 1) for i, f in enumerate((783.99, 622.25, 698.46))]), -22, .4)
    x = load(src(W + 'BELLS/*Glass_bell*')); t = hits(x, 1, 1.6, a=8)[0]; put('lift.ding', take(ops(x, dict(hp=300)), t, 1.7, .001, 1.1), -21); one(p, 'lift.doors', 'dc/MACHINES_ELEV*', [5.6, 9.6], 2.6, -22, .1, .8, hp=60)
    many(p, 'pick', U + 'Red_Library_Doors/R09-44*', 5, .2, -27, gap=.3, hp=900); one(p, 'pick.open', U + 'Red_Library_Doors/R09-43*', 1.0, .9, -19, .002, .3, hp=90)
    g = load(src('dc/GLASS*Shotglass*')); c = load(src('dc/GLASS*Coca_Cola*')); a = take(g, hits(g, 1, 1)[0], 1.0); b = take(c, hits(c, 1, 1)[0], 1.1); put('case.break', lay2(1.8, (pitch(a, .72), 0, 1), (pitch(b, 1.25), .012, .8), (pitch(a, 1.35), .35, .22), (pitch(b, 1.7), .62, .12)), -13)
    z, n = loop(ops(load(src(W + 'ALARMS/*Old_style*')), dict(hp=180)), 1.6, 2.2, .4); p.add('alarm.bell', level(z, -16, -2, 1), n)
    # a telephone that shivers on a table, one that has a message, and one that takes a picture
    k = np.arange(int(.34 * SR)) / SR; m = np.sign(np.sin(2 * np.pi * 172 * k)) * .4 + np.sin(2 * np.pi * 344 * k) * .5; bz = filt((m * (1 + .4 * r.standard_normal(len(k))) * np.minimum(1, np.minimum(k / .03, (.34 - k) / .05)))[:, None], 'bandpass', (140, 2600)); put('phone.buzz', lay2(1.0, (bz, 0, 1), (bz, .48, 1)), -25)
    put('phone.msg', lay2(.9, (ring([(1046.5, 1), (2093, .2), (4186, .06)], .13, .5), 0, .8), (ring([(1568, 1), (3136, .2)], .17, .7), .11, 1)), -25)
    put('shutter', lay2(.3, (air(.03, 1800, 9000, .0008, .005, 5), 0, 1), (ring([(2100, 1), (3400, .6)], .006, .05), .002, .5), (air(.04, 900, 6000, .0008, .009, 6), .075, .8), (ring([(1300, 1), (2600, .4)], .008, .06), .077, .5)), -20)
    for j in range(2): put('squelch', filt(air(.24 + .1 * j, 500, 3200, .003, .5, 7 + j) * np.linspace(1, .5, int((.24 + .1 * j) * SR))[:, None], 'highpass', 420), -25)
    for j in range(3): n = int(1.1 * SR); y = r.standard_normal(n) * (.12 + (np.convolve(r.random(n) > .9992, np.exp(-np.arange(500) / 90), 'same') > .2) * r.random(n)); put('crackle', filt(take(y[:, None], 0, 1.1, .02, .3), 'bandpass', (500, 3300)), -29)
    k = np.arange(int(3.12 * SR)) / SR; y = sum(g * np.sin(2 * np.pi * h * k) for h, g in ((120, 1), (240, .5), (360, .55), (600, .3), (1080, .2), (2040, .08))) * (1 + .05 * np.sin(2 * np.pi * 2 * k)); put('tube', y[:, None], -30, 1); p.i['tube'][0].append(2.5)      # a fluorescent tube that hums (goes round)
    return p
def setts():
    """tyres over Belgian block at 8 m/s: a stone every 28 cm under two axles, none as high as the next, and what is loose in the car. Faster is the same, quicker (js/motor.js)"""
    r = np.random.default_rng(17); n = int(3.36 * SR); y = np.zeros((n, 1)); N = 96
    for ax in (0, .34):
        for i in range(N):
            at = int(((i + r.normal(0, .13)) / N * 3.36 + ax * .035) * SR); g = (.35 + r.random() ** 2) * (1.6 if r.random() < .08 else 1); m = int(.09 * SR); k = np.arange(m) / SR
            c = np.sin(2 * np.pi * (74 + 30 * r.random()) * k) * np.exp(-k / .022) + .55 * np.sin(2 * np.pi * (150 + 90 * r.random()) * k) * np.exp(-k / .012); w = r.standard_normal(m); w = filt(w[:, None], 'bandpass', (380, 2600))[:, 0]; c = c * .55 + w / np.abs(w).max() * np.exp(-k / .011) * 1.5
            if r.random() < .22: c += .16 * np.sin(2 * np.pi * (2300 + 1500 * r.random()) * k) * np.exp(-k / .012)
            q = np.arange(at, at + m) % n; y[q, 0] += c * g * np.minimum(1, k / .0015)
    return y, n / SR
def block():
    """what tells one neighborhood from the next: a delivery bicycle's bell, a skateboard, a rack of coats pushed over a sidewalk, a jackhammer two blocks off, glasses at the tables outside"""
    p = Pack('block', 1, '56k', hz=32000); r = np.random.default_rng(29)
    for j in range(2): a = ring([(2350 + 260 * j, 1), (3010 + 260 * j, .6), (5480, .3)], .11, .5, j); p.add('bikebell', level(lay2(1.1, *[(a, .01 + i * .055 + (.34 if i > 3 else 0), 1 - .08 * i) for i in range(8 if j else 4)]), -21, -2, .2))
    # a skateboard goes by: urethane on concrete, a click at every joint, and the tail knocked down
    n = int(4.4 * SR); k = np.arange(n) / SR; y = filt(r.standard_normal((n, 1)), 'bandpass', (240, 2100))[:, 0]; y /= np.abs(y).max(); y *= (.6 + .4 * np.sin(2 * np.pi * 19 * k + 2 * np.sin(5 * k))); t = .3
    while t < 3.6:
        for d in (0, .085): c = np.sin(2 * np.pi * 310 * k[:2600]) * np.exp(-k[:2600] / .008) + ring([(1700, 1)], .004, 2600 / SR + .001)[:2600, 0] * .6; i = int((t + d) * SR); y[i:i + 2600] += c * .8
        t += .36 + .02 * r.random()
    p.add('skate', level((y * np.sin(np.pi * np.minimum(1, k / 4.3)) ** 1.3)[:, None], -22, -2, .4))
    # a rolling rack: loose steel and four bad wheels
    x = load(src('usc_doors/G31-01*')); z = ops(take(x, 1.0, 4.2, .6, 1.6), dict(hp=260, pitch=1.12)); n = len(z); k = np.arange(n) / SR; w = filt(r.standard_normal((n, 1)), 'bandpass', (150, 900)); z = z / np.abs(z).max() + w / np.abs(w).max() * (.35 * np.sin(np.pi * np.arange(n) / n) * (1 + .5 * np.sin(2 * np.pi * 7.3 * k)))[:, None]; p.add('rack', level(z, -22, -2, .4))
    # a jackhammer: eighteen blows a second, in bursts, dulled by two blocks of houses
    n = int(6 * SR); y = np.zeros((n, 1)); bl = lay2(.05, (air(.045, 700, 3000, .0005, .008, 3), 0, .5), (ring([(118, 1), (236, .5), (590, .4)], .012, .05), 0, 1))
    for a, b in ((.1, 2.5), (3.0, 4.2), (4.5, 5.6)):
        t = a
        while t < b: i = int(t * SR); m = min(len(bl), n - i); y[i:i + m] += bl[:m] * (.8 + .3 * r.random()); t += 1 / 18 + r.normal(0, .001)
    p.add('hammer', level(filt(conv(y, room('street')).mean(1, keepdims=True)[:n], 'lowpass', 1700), -23, -2, .4))
    g = load(src('dc/GLASS*Shotglass*')); t = hits(g, 3, .5)
    for j in range(3): c = take(g, t[j % len(t)], .5, .001, .4); p.add('glasses', level(lay2(1.0, (pitch(c, 1.15), 0, 1), (pitch(c, 1.32 + .08 * j), .05 + .03 * j, .5), *([(pitch(c, .95), .45, .35)] if j else [])), -25, -2, .2))
    return p
def shops():
    """what is heard in the shops one can go into, and in the tram's cabin: scissors, clippers, a spray gun, a till, a ratchet, a grinder, a compressor. None of it is on a recording free
    enough to use, so all but the metal, the hiss and the coins is made here"""
    p = Pack('shops', 1, '64k', hz=32000); r = np.random.default_rng(12); W = 'usc2/SSE_Library_'
    def put(name, y, lufs, win=.2): p.add(name, level(y, lufs, -1.5, win))
    # clippers: a coil pulls an arm 120 times a second; the pitch gives a little when they go into the hair
    for dur, dip in ((3.4, .05), (2.6, .08)):
        k = np.arange(int(dur * SR)) / SR; cut = np.clip(np.sin(2 * np.pi * .55 * k), 0, 1); f = 120 * (1 - dip * cut); ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(g * np.sin(h * ph + h) for h, g in ((1, .5), (2, 1), (3, .5), (4, .6), (6, .4), (9, .3), (14, .22), (21, .12)))
        y += filt(r.standard_normal((len(k), 1)), 'bandpass', (2500, 8000))[:, 0] * (.12 + .3 * cut) * (1 + np.sin(ph)); y *= np.minimum(1, np.minimum(k / .04, (dur - k) / .06)); put('clippers', filt(y[:, None], 'highpass', 110), -25, .4)
    # scissors: two blades along each other, and the click where they meet
    for j in range(3):
        P_ = []; t = .02
        for i in range(4 + j): n = int(.085 * SR); k = np.arange(n) / n; sl = filt(r.standard_normal((n, 1)), 'bandpass', (3800, 9500)) * (k ** 1.5 * (1 - k) ** .3)[:, None]; P_ += [(sl, t, .5), (ring([(4200 + 300 * j, 1), (6900, .7), (9100, .3)], .009, .07, i), t + .08, .6)]; t += .2 + .05 * r.random() + (.35 if i == 2 else 0)
        put('scissors', lay2(t + .2, *P_), -28)
    # a spray gun: the trigger, the air, and the hand going over the door and back
    x = ops(load(src(W + 'WATER/STEAM*Steam_or_air*')), dict(hp=900)); z = take(x, 5, 3.0, .03, .12); k = np.arange(len(z)) / SR; z = z / np.abs(z).max() * (.55 + .45 * np.abs(np.sin(2 * np.pi * .42 * k + .4)))[:, None] * (1 - .92 * ((k > 1.28) & (k < 1.44)))[:, None]; tr = ring([(1500, 1), (3100, .6)], .008, .06); put('spray', lay2(3.1, (tr, 0, .5), (z, .03, 1), (tr, 3.0, .3)), -20, .4)
    # a till: the key, the bell, the drawer against its stop and what is in it
    x = load(src(W + 'BELLS/*Glass_bell*')); b = pitch(take(ops(x, dict(hp=400)), hits(x, 1, 1.6, a=8)[0], 1.5, .001, 1), 1.45); d = load(src('usc_foley/R16-38*')); d = take(d, hits(d, 1, .5)[0], .5); c = load(src('dc/OBJECTS_COIN*Spin_01*')); c = take(c, hits(c, 1, .5)[0], .5)
    for j in range(2): put('till', lay2(1.6, (ring([(900, 1), (2100, .7)], .01, .08, j), 0, .5), (b, .09, .55), (pitch(d, 1.1 - .1 * j), .12, .9), (pitch(c, 1.2), .24 + .05 * j, .35)), -20)
    # the garage: a ratchet, a grinder on a wing, the compressor that comes on by itself
    x = load(src('usc2/Red_Library_Metal/R08-55*')); cl = take(x, hits(x, 1, .06)[0], .06, .0008, .05)
    for j in range(2):
        P_ = []; t = 0
        for s in range(3 + j):
            for i in range(9): P_.append((ops(pitch(cl, 2.1 + .1 * r.random()), dict(hp=1200)), t, .5 + .3 * r.random())); t += .026 + .004 * abs(i - 4)
            t += .22 + .08 * r.random()
        put('ratchet', lay2(t + .1, *P_), -23)
    k = np.arange(int(3.2 * SR)) / SR; on = np.clip(np.minimum(k / .35, (3.2 - k) / .5), 0, 1); load_ = np.clip(np.sin(2 * np.pi * .5 * k - .6), 0, 1); ph = 2 * np.pi * np.cumsum(560 * on ** .6 * (1 - .16 * load_)) / SR; y = sum(g * np.sin(h * ph) for h, g in ((1, .7), (2, .6), (3, .3), (5, .16))) + filt(r.standard_normal((len(k), 1)), 'bandpass', (2200, 9000))[:, 0] * (.12 + 1.5 * load_); put('grinder', (y * on)[:, None], -22, .4)
    k = np.arange(int(7 * SR)) / SR; on = np.clip(np.minimum(k / .4, (6.6 - k) / .2), 0, 1); ph = 2 * np.pi * np.cumsum(23.5 * on ** .5) / SR; y = np.maximum(0, np.sin(ph)) ** 5 * filt(r.standard_normal((len(k), 1)), 'bandpass', (90, 900))[:, 0] * 3 + .5 * np.sin(2 * ph) + .3 * np.sin(5 * ph) + .06 * np.sin(12 * ph); put('compressor', lay2(7.6, ((y * on)[:, None], 0, 1), (air(.7, 900, 7000, .01, .16, 4), 6.6, .7)), -23, .4)
    # the tram's cabin: the haul rope through the hanger, eight wheels on a rope, a floor that ticks; and the rattle when the wheels go over a tower's saddle
    n = int(8 * SR); f = np.fft.rfftfreq(n, 1 / SR); y = np.fft.irfft((np.maximum(f, 40) / 100) ** -1.1 * (f > 34) / (1 + (f / 900) ** 4) * np.exp(2j * np.pi * r.random(len(f))), n); y /= np.abs(y).max(); k = np.arange(n) / SR; y += .1 * np.sin(2 * np.pi * 97 * k + 1.5 * np.sin(2 * np.pi * .25 * k)) + .06 * np.sin(2 * np.pi * 194 * k) + .03 * np.sin(2 * np.pi * 611 * k + 2 * np.sin(2 * np.pi * .375 * k))
    for i in range(7): c = ring([(1250 + 400 * r.random(), 1), (2900, .5)], .012, .09, i)[:, 0]; q = (int(r.random() * n) + np.arange(len(c))) % n; y[q] += c * .12
    pad = int(.12 * SR); y = y[:, None]; p.add('tram', level(np.concatenate([y[-pad:], y, y[:pad]]), -22, -2, 3), n / SR); x = load(src('usc2/Red_Library_Metal/R16-43*')); h = [take(x, t, .35, .002, .25) for t in hits(x, 4, .35)]
    put('tram.tower', lay2(3.4, *[(ops(pitch(h[i % 4], .7), dict(lp=2400)), .01 + i * .3 + .03 * r.random(), .5 + .5 * np.sin(np.pi * (i + .5) / 8)) for i in range(8)], *[(np.sin(2 * np.pi * 52 * np.arange(int(.2 * SR)) / SR)[:, None] * np.exp(-np.arange(int(.2 * SR)) / SR / .06)[:, None], .01 + i * .3, .6) for i in range(8)]), -18, .4)
    return p
def rotor():
    """a helicopter close by, the same from far off (only the blades' beat gets that far), and what you hear in the seat: the beat through the floor and the turbine's whine"""
    p = Pack('rotor', 1, '80k'); Q = 'usc2/SSE_Library_AIRCRAFT/*hover*'; x = load(src(Q)); f = lambda name, y, t, d, lufs: (lambda z, n: p.add(name, level(z, lufs, -2, 1), n))(*loop(y, t, d, 1))
    f('rotor.near', ops(x, dict(hp=40, low=(110, 3))), 41, 10, -18); f('rotor.far', ops(x, dict(hp=35, lp=420, low=(90, 5))), 24, 7, -20)
    y = ops(load(src('usc_heli/G36-05*')), dict(hp=35, lp=900, low=(80, 4))); z, n = loop(y, 18, 10, 1); k = np.arange(len(z)) / SR; w = sum(g * np.sin(2 * np.pi * h * k + .15 * np.sin(2 * np.pi * .5 * k + h)) for h, g in ((1240, 1), (1870, .4), (2480, .5), (3720, .22), (5210, .1))); w = w[:, None] * .035 * np.abs(z).max(); p.add('rotor.in', level(z + w, -20, -2, 1), n)
    r = np.random.default_rng(5)
    for j in range(4): n = int(.7 * SR); k = np.arange(n) / SR; th = np.sin(2 * np.pi * np.cumsum(62 + 60 * np.exp(-k / .05)) / SR) * np.exp(-k / .11); sp = filt(r.standard_normal((n, 1)), 'bandpass', (500, 5500))[:, 0] * np.minimum(1, k / .03) * np.exp(-k / .16); p.add('hull', level((th * (.8 + .1 * j) + sp * .5)[:, None], -16, -1.5, .1))
    return p
PACKS = dict(shops=shops, block=block, **{k: functools.partial(places, k) for k in ('bridge', 'bells', 'water', 'town')}, rotor=rotor, things=things, cars=cars, guns=guns, tails=tails, hits=hits_, foley=foley, city=city, far=functools.partial(city, 'far'), **BEDS)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); ix = os.path.join(OUT, 'index.json'); X = json.load(open(ix)) if os.path.exists(ix) else {}
    for k in sys.argv[2:] or PACKS:
        PACK = k; p = PACKS[k](); X[k] = p.write(OUT)
        print('%-7s %5.1f s  %3d clips  %5.0f KB   %s' % (k, X[k]['len'], sum(map(len, X[k]['clips'].values())), os.path.getsize('%s/%s.mp3' % (OUT, k)) / 1000, ' '.join('%s:%d' % (n, len(c)) for n, c in X[k]['clips'].items())))
        X[k]['from'] = sorted(USED.get(k, [])); X[k]['v'] = zlib.crc32(open('%s/%s.mp3' % (OUT, k), 'rb').read()) % 100000   # (a changed pack gets a new address, so no browser keeps the old one)
    import fcntl
    with open('/tmp/sound-index.lock', 'w') as l:      # several builds may run side by side
        fcntl.flock(l, fcntl.LOCK_EX); Y = json.load(open(ix)) if os.path.exists(ix) else {}; Y.update({k: X[k] for k in sys.argv[2:] or PACKS}); open(ix + '.new', 'w').write(json.dumps(Y, separators=(',', ':'))); os.replace(ix + '.new', ix)      # (whole or not at all: another build may be reading it)
