"""engine.py: engines worked out cylinder by cylinder, as loops at a few speeds each (the game blends between them).

Every firing sends a pressure pulse down its own header; the pulses meet in the exhaust, which rings like a pipe, and a
silencer takes the top off. Uneven header lengths and firing gaps are what make a V8 burble and a four buzz, so those are the
numbers that matter here. On top: the intake's breath, the valves' tick, and for a diesel the knock of each combustion.
A loop is a whole number of engine cycles, so it goes round without a seam.
"""
import numpy as np
from scipy import signal as S
from cut import SR, filt, shelf
TYPES = {   # cylinders, firing offsets in degrees of 720, header spread, pipe m, silencer Hz, knock, intake, valves, roughness, low end dB, revs of the loops
    'four':   dict(fire=[0, 180, 360, 540], spread=.10, pipe=2.9, mute=1500, knock=0, intake=.35, valve=.10, rough=.10, low=2, rev=(850, 2000, 3500, 5600)),
    'sport':  dict(fire=[0, 120, 240, 360, 480, 600], spread=.13, pipe=2.1, mute=3000, knock=0, intake=.55, valve=.12, rough=.09, low=3, rev=(950, 2400, 4400, 7200)),
    'v8':     dict(fire=[0, 90, 180, 270, 360, 450, 540, 630], bank=[0, 1, 1, 0, 1, 0, 0, 1], spread=.42, pipe=2.6, mute=2000, knock=0, intake=.40, valve=.08, rough=.16, low=6, rev=(700, 1700, 3100, 5200)),
    'diesel': dict(fire=[0, 120, 240, 360, 480, 600], spread=.12, pipe=3.6, mute=1100, knock=.9, intake=.5, valve=.16, rough=.13, low=5, rev=(620, 1100, 1700, 2400)),
    'bike':   dict(fire=[0, 270], spread=.22, pipe=1.3, mute=3400, knock=0, intake=.45, valve=.2, rough=.14, low=3, rev=(1150, 2800, 5000, 8000)),
    'boat':   dict(fire=[0, 90, 180, 270, 360, 450, 540, 630], bank=[0, 1, 1, 0, 1, 0, 0, 1], spread=.36, pipe=1.8, mute=1000, knock=.1, intake=.25, valve=.05, rough=.2, low=6, rev=(650, 1400, 2500, 3900)),
}
def ring(x, delay, back, damp):
    """a pipe: what comes out goes back in, upside down and a little duller"""
    d = max(1, int(delay * SR)); b = np.zeros(d + 2); a = np.zeros(d + 2); b[0] = 1; a[0] = 1; a[d] = back * (1 - damp); a[d + 1] = back * damp; return S.lfilter(b, a, x)
def engine(kind, rpm, load, secs=1.5, seed=1):
    T = TYPES[kind]; r = np.random.default_rng(seed + int(rpm)); cyc = 120 / rpm; k = max(2, round(secs / cyc)); n = int(round(k * cyc * SR)); N = 3 * n; ex = np.zeros((2, N)); kn = np.zeros(N); hz = rpm / 120 * len(T['fire'])
    nc = len(T['fire']); amp = 1 + r.normal(0, T['spread'] * .5, nc); late = r.normal(0, T['spread'] * .008, nc); jit = r.normal(0, 1, (k, nc)); aj = r.normal(0, 1, (k, nc)); bank = T.get('bank', [0] * nc)
    L = int(SR * min(.03, .9 / hz * 1.6)); t = np.arange(L) / SR; rise = .0009 + .0009 * (1 - load); dec = .0042 - .002 * min(1, rpm / 7000)
    for c in range(3 * k):
        for i, deg in enumerate(T['fire']):
            q = c % k; at = (c + deg / 720) * cyc + late[i] * cyc * 6 + jit[q, i] * T['rough'] * .0012; s = int(at * SR)
            if s < 0 or s + L >= N: continue
            rr = np.random.default_rng(seed * 1000 + q * 50 + i); own = np.random.default_rng(seed * 77 + i);      # (most of a cylinder's rasp is the same every time it fires: that is what makes it a note and not a hiss)
            puff = np.minimum(1, t / rise) * np.exp(-t / dec) - .35 * np.exp(-t / (dec * 2.6)) * np.minimum(1, t / (rise * 4)); hiss = S.lfilter([.3], [1, -.7], own.standard_normal(L) + .25 * rr.standard_normal(L)) * np.exp(-t / (dec * 1.2)) * (.06 + .26 * load)
            ex[bank[i], s:s + L] += (puff + hiss) * amp[i] * (1 + aj[q, i] * T['rough'] * .5)
            if T['knock']: kn[s:s + L] += rr.standard_normal(L) * np.exp(-t / .0011) * T['knock'] * (1 + aj[q, i] * .3)
    y = ring(ex[0], T['pipe'] * 2 / 480, .52 + .12 * load, .35) + ring(ex[1], T['pipe'] * 2.23 / 480, .5 + .12 * load, .35)
    y = np.tanh(y / np.abs(y).max() * (1.1 + 1.3 * load)); y = y[:, None]; y = filt(y, 'lowpass', min(9000, T['mute'] * (.6 + .6 * load) * (.8 + rpm / 9000)), 1); y = shelf(y, 130, T['low']); y = filt(y, 'highpass', 32)
    y /= np.sqrt((y ** 2).mean()); per = np.tile(r.standard_normal(n), 3)[:, None]; ph = np.arange(N) / SR
    br = filt(per, 'bandpass', (260 + rpm * .05, 1500 + rpm * .35), 1); br *= (1 + .8 * np.sin(2 * np.pi * hz * ph))[:, None]; y += br / np.sqrt((br ** 2).mean()) * T['intake'] * (.05 + .13 * load) * min(1.3, .35 + rpm / 4500)
    if T['knock']: z = filt(kn[:, None], 'bandpass', (900, 4800), 1); y += z / np.sqrt((z ** 2).mean() + 1e-9) * T['knock'] * .55
    v = np.zeros(N); step = cyc / (nc * 2)
    for i in range(int(N / SR / step)): v[int(i * step * SR)] = 1 + .5 * np.sin(i * 2.4)
    v = filt(np.convolve(v, np.exp(-np.arange(260) / 40) * np.sin(np.arange(260) * .62))[:N][:, None], 'highpass', 1500); y += v / np.sqrt((v ** 2).mean() + 1e-9) * T['valve'] * (.8 - .5 * load)
    return y[n:2 * n], n / SR                                 # the middle one of three rounds: every tail has wrapped
