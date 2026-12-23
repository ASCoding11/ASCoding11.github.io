"""build.py <folder of downloads> [pack ...]: cuts the recordings into the game's sound packs (assets/sound/*.mp3) and writes index.json.

The recordings themselves are not in the repo (3 GB). credits/sound.md lists where each came from and get.py fetches them again.
Each pack is a function; `one` takes a named moment, `many` finds the cleanest separate hits in a longer take.
"""
import sys, os, json, glob, zlib, numpy as np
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
def bed(name, q, ts, dur=26, lufs=-26, ch=2, rate='88k', **o):
    """a background that goes round for ever, in a file of its own. Several stretches of the same recording laid over each other: a crowd twice as thick, and nobody's words can be made out"""
    p = Pack(name, ch, rate); x = load(src(q), ch); y = sum(take(x, t - 1.6, dur + 1.6, .0001, .0001) for t in ts); y = ops(y, dict(dict(hp=60), **o))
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
}
def loudest(q, a, b, dur, at=.4):
    x = load(src(q)); e = env(x, 50); k = int(a / .05) + int(np.argmax(e[int(a / .05):int(b / .05)])); return max(a, min(b - dur, k * .05 - dur * at))
def city():
    p = Pack('city', 1, '96k'); f = dict(fi=.6)
    def ev(name, q, a, b, dur, lufs=-18, at=.4, fi=.5, fo=1.0, **o): p.add(name, level(ops(take(load(src(q)), loudest(q, a, b, dur, at), dur, fi, fo), dict(dict(hp=60), **o)), lufs, -1.5, .4))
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
    return p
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
    one(p, 'eng.start', 'bsb/1145.flac', .0, 1.7, -18, fo=.6, hp=60); one(p, 'eng.start', 'bsb/0967.flac', .0, 1.7, -18, fo=.6, hp=60)
    # the siren is an oscillator driving a horn loudspeaker, so an oscillator through that horn's narrow band is what it is
    def siren(name, dur, reps, lo, hi, up):
        n = int(round(dur * reps * SR)); t = np.arange(n) / SR; u = (t % dur) / dur; s_ = np.where(u < up, .5 - .5 * np.cos(np.pi * u / up), .5 + .5 * np.cos(np.pi * (u - up) / (1 - up))); f = lo * (hi / lo) ** s_; ph = np.cumsum(f) / SR; ph *= round(ph[-1]) / ph[-1]
        y = np.sin(2 * np.pi * ph); y = np.tanh(3 * y + .4); y = np.tile(y, 3)[:, None]; y = filt(filt(y, 'bandpass', (600, 3100), 2), 'highpass', 450, 1); y = y[n:2 * n]; p.add(name, level(wrap(y), -18, -2, .4), n / SR)
    siren('siren.wail', 4.6, 1, 640, 1420, .42); siren('siren.yelp', .34, 8, 680, 1380, .5)
    return p
PACKS = dict(cars=cars, guns=guns, tails=tails, hits=hits_, foley=foley, city=city, **BEDS)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); ix = os.path.join(OUT, 'index.json'); X = json.load(open(ix)) if os.path.exists(ix) else {}
    for k in sys.argv[2:] or PACKS:
        PACK = k; p = PACKS[k](); X[k] = p.write(OUT)
        print('%-7s %5.1f s  %3d clips  %5.0f KB   %s' % (k, X[k]['len'], sum(map(len, X[k]['clips'].values())), os.path.getsize('%s/%s.mp3' % (OUT, k)) / 1000, ' '.join('%s:%d' % (n, len(c)) for n, c in X[k]['clips'].items())))
        X[k]['from'] = sorted(USED[k]); X[k]['v'] = zlib.crc32(open('%s/%s.mp3' % (OUT, k), 'rb').read()) % 100000   # (a changed pack gets a new address, so no browser keeps the old one)
    import fcntl
    with open('/tmp/sound-index.lock', 'w') as l:      # several builds may run side by side
        fcntl.flock(l, fcntl.LOCK_EX); Y = json.load(open(ix)) if os.path.exists(ix) else {}; Y.update({k: X[k] for k in sys.argv[2:] or PACKS}); json.dump(Y, open(ix, 'w'), separators=(',', ':'))
