"""The Hollin Coast: everything outdoors in chapters 3 to 5 and Patrol, and the end of chapter 2.   python coast.py <raw dir> <out dir> [quick]
land.py breaks the rock, masses.py shapes each piece of it, places.py says where things are; house.py, town.py, penny.py and ships.py
build on it. This file puts them together: levels of detail, openness and lamplight, the heights and distance boxes the game flies
against, how deep the sea is, and the named places. Slow steps are kept in $COAST_CACHE between runs."""
import sys, os, json, math, time, inspect
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import geo, land, masses, places
from geo import *
from masses import *
RAW, OUT = sys.argv[1], sys.argv[2]; QUICK = 'quick' in sys.argv; t0 = time.time()
def say(*a): print('%6.1f' % (time.time() - t0), *a, flush=True)
W = World('coast'); W.kits = {}; W.place = []; W.masts = []; os.makedirs(OUT, exist_ok=True); os.makedirs(RAW, exist_ok=True)
SRC = open(land.__file__).read() + open(places.__file__).read(); MS = open(masses.__file__).read(); GEOSRC = inspect.getsource(geo.nets)
def fsrc(*f): return ''.join(inspect.getsource(x) if callable(x) else repr(x) for x in f)
def keep(name, fn, *src): return cached(name, SRC + GEOSRC + ''.join(src), fn)

# ---------------------------------------------------------------- the rock
PLAN = keep('plan', plan_main); GR = keep('grids', lambda: main_grids(PLAN), fsrc(main_grids, idw))
def mainrock(): return pack(mainland(PLAN, GR, -1508, 1508, 566, 982, 2., loose=[k for k in scree(PLAN, 2600, 706, xr=(-1500, 1500), out=(-1, 12), r=(1.8, 5.8)) if not onquay(k[0], k[2], k[3])]))
def farrock(x0, x1): return pack(mainland(PLAN, GR, x0, x1, 176, 1010, 6., top=112, loose=[]))
MAIN = keep('main', mainrock, fsrc(mainland, mainrock, tide, main_grids)); say('mainland', len(MAIN['t']))
FARW = keep('farw', lambda: farrock(-2900, -1496), fsrc(mainland, farrock, main_grids)); FARE = keep('fare', lambda: farrock(1496, 2900), fsrc(mainland, farrock, main_grids))
PEN, PENH, PENP = keep('penny', penny, fsrc(penny, idw, tide, PSTEPS)); MER, MERH = keep('merrin', merrin, fsrc(merrin, idw, tide, GUT)); GAN = keep('gannet', gannet, fsrc(gannet, tide)); NED = keep('needle', lambda: pack(needle()), fsrc(needle, stack, tide)); say('islands')
SIS = [keep('sis%d' % i, lambda: pack(stack(ring(r, 11, 560 + i, .15, .9), H, 566 + i, cap=6, boulders=44, lean=(.08 - .05 * i, .06), J=(.4 + i * .5, .05, .04), size=(9.5, 12, 8.5), towers=(6, 1.8))), fsrc(stack, ring, tide), repr((r, H, 1))) for i, (x, z, r, H) in enumerate(SISTERS)]
MOD = {k: keep(k, lambda: model(k), fsrc(stack, ring, tide, fins, model), MS[MS.index("'%s': (" % k):].split('\n')[0]) for k in MODELS}; say('stacks')
def put(m, x=0, z=0, yaw=0, y=0, s=1.): R = rotY(yaw); return dict(m, v=(m['v'] * s) @ R.T + [x, y, z], n=m['n'] @ R.T)
def sub(m, k): u, inv = np.unique(m['t'][k], return_inverse=True); return dict(v=m['v'][u], n=m['n'][u], tone=m['tone'][u], turf=m['turf'][u], t=inv.reshape(-1, 3))
INST = []
for x, z, r, H, k, a in SKERRIES: n = 'sk%d' % k; r0, H0, _ = MODELS[n]; INST.append([n, x, -.25, z, a, round((r / r0 + H / H0) / 2, 3)])
for i, (x, z, r, H) in enumerate(TEETH): n = 'th%d' % (H < 12); r0, H0, _ = MODELS[n]; INST.append([n, x, -.3, z, round(-.35 + .5 * math.sin(i * 2.1), 2), round((r / r0 + H / H0) / 2, 3)])
for i, (x, z) in enumerate(MASTS): INST.append(['mbase', round(x, 2), 0, round(z, 2), round(1.3 * i + .4, 2), 1.])
g_ = np.random.default_rng(9)
for i in range(20):   # the broken rim of the reef, with ways through
    a = i / 20 * 2 * math.pi + g_.uniform(-.06, .06); r = 238 + g_.uniform(-12, 18); n = ['sk0', 'sk2', 'th0', 'sk2', 'th1', 'sk1'][g_.integers(6)]; y_, s_ = round(g_.uniform(0, 6.28), 2), round(g_.uniform(.62, 1.05), 2)
    if min(abs(math.remainder(a - q, 2 * math.pi)) for q in (0, 2.1, -2.1)) > .16: INST.append([n, round(ENGINE[0] + r * math.sin(a), 1), -1.5, round(ENGINE[1] + r * math.cos(a), 1), y_, s_])
def moormesh():
    """The moor behind the cliffs: one sheet, to be seen and to walk on."""
    c = 12.; x = np.arange(-2904, 2905, c); z = np.arange(300, 2600, c); X, Z = np.meshgrid(x, z, indexing='ij'); d = PLAN(X, Z); H = GR['H'](X, Z); yc = GR['yc'](X, Z); b = GR['bat'](X, Z); e = d - b * yc - 1.2; hs = yc + (H - yc) * (1 - np.exp(-np.maximum(e, 0) / 17)); m = step(.45, .8, GR['m'](X, Z)); y = hs * (1 - m) + H * m - .15; v = np.stack([X, y, Z], -1); gx, gz = np.gradient(y, c); n = unit(np.stack([-gx, np.ones_like(y), -gz], -1)); nx, nz = X.shape; i = np.arange(nx * nz).reshape(nx, nz); a, b_, c_, d_ = i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]; T = np.concatenate([np.stack([a, d_, c_], -1).reshape(-1, 3), np.stack([a, c_, b_], -1).reshape(-1, 3)]); V_ = v.reshape(-1, 3)
    return dict(v=V_.astype(f4), n=n.reshape(-1, 3).astype(f4), t=T, tone=np.full(len(V_), .5, f4), turf=np.ones(len(V_), f4))
def mids(m): c = m['v'][m['t']].mean(1); return c, PLAN(c[:, 0], c[:, 2]), townmask(c[:, 0], c[:, 2])
c, d, tm = mids(MAIN); main_ = sub(MAIN, ((d < 58) | (tm > .02)) & (c[:, 2] < 968)); c, d, tm = mids(FARW); farw_ = sub(FARW, d < 66); c, d, tm = mids(FARE); fare_ = sub(FARE, d < 66)
MO = moormesh(); c, d, tm = mids(MO); moor_ = sub(MO, (d > np.where(np.abs(c[:, 0]) < 1490, 46, 50)) & ~((tm > .03) & (c[:, 2] < 948))); say('moor', len(moor_['t']))
ROCKS = {'main': main_, 'farw': farw_, 'fare': fare_, 'moor': moor_, 'penny': PEN, 'merrin': MER, 'gannet': put(GAN, *GANNET), 'needle': put(NED, NEEDLE['x'], NEEDLE['z'], NEEDLE['yaw'])}
for i, (x, z, r, H) in enumerate(SISTERS): ROCKS['sis%d' % i] = put(SIS[i], x, z)
def soup(ms): o = 0; V_, T_ = [], []; [(V_.append(m['v']), T_.append(m['t'] + o), (o := o + len(m['v']))) for m in ms]; return np.concatenate(V_), np.concatenate(T_)
RV, RT = soup(list(ROCKS.values()) + [put(MOD[n], x, z, a, y, s) for n, x, y, z, a, s in INST]); RR = Rays(RV, RT); say('all the rock', len(RT))
def top(x, z, y=200.):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); o = np.column_stack([x.ravel(), np.full(x.size, y), z.ravel()]); t = RR.dist(o, np.tile([0., -1, 0], (len(o), 1)), 1000); return np.where(t < 999, y - t, -30).reshape(x.shape)

# ---------------------------------------------------------------- what people built, and what floats
import penny as penny_, town, ships
from house import *
W.top = top; penny_.build(W, top); nh = town.build(W, top); say('houses', nh, 'parts', len(W.parts), 'boxes', len(W.boxes))
TPL = {}
def template(name, r, far=None): TPL[name] = (r[0], r[1], far or [m for m in r[0] if np.ptp(m.v, axis=0).max() > .9])     # things code makes copies of: always drawn, near only, far away
template('marigold', ships.marigold(), ships.marigold(True)[0]); template('launch', ships.launch()); template('lifeboat', ships.lifeboat()); template('buoy', ships.buoy()); template('chanlight', ships.chanlight()); [template('smack%d' % k, ships.smack(k)) for k in range(4)]; template('punt', ([ships.punt(CREAM)], [])); template('mast', ([W.mast], []), town.mastparts_far)
def kitted(k): n, x, y, z, a, sx, sy, sz = k[:8]; o = W.kits[n][0] or W.kits[n][1]; return join(o).scale((sx, sy, sz)).at(x, y, z, a)
gx, gz = GANNET
for i, (ms, p, r) in enumerate(ships.wreck()): W.moving('wreck%d' % i, (gx + p[0], p[1], gz + p[2]), *[m.rot(euler(0, r[1], r[2])) for m in ms], yaw=r[0])
for i, (n, x, z, a) in enumerate((('smack0', 372, 684, .72), ('smack1', 424, 699.0, 1.571), ('smack2', 466, 698.8, -1.571), ('smack3', 517, 678, -.72), ('smack1', 400, 668, .4), ('smack0', 448, 662, 2.9), ('smack2', 486, 650, .9), ('smack3', 366, 648, 2.2), ('smack0', 432, 636, -.6), ('smack1', 388, 632, 1.9), ('punt', 412, 698.6, 1.4), ('punt', 440.5, 697.8, -1.7), ('punt', 455, 680, .3), ('punt', 420, 678, 2.), ('punt', 344, 676, .8), ('punt', 500, 664, -2.2), ('punt', -291.2, 47.5, .4))): W.extra.setdefault('moored', []).append([n, x, z, a]); L_, B_ = (4.7, 1.5) if n != 'punt' else (1.8, .6); W.solid(x, z, -1, 1.1 if n != 'punt' else .5, B_, L_, a, mat='wood')

# ---------------------------------------------------------------- places in the air and on the water (the rest are set where things are built)
S = W.spot; PI = math.pi; ex, ez = ENGINE
def path(names, P, closed=None):
    """Spots along a flowing line, facing the way it goes."""
    for i, (n, p) in enumerate(zip(names, P)): a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; b = closed if closed and i == len(P) - 1 else b; S(n, p[0], p[2], math.atan2(b[0] - a[0], b[2] - a[2]), p[1])
GL = gutline(); gutpts = lambda x0, x1, y: [(float(a), y, float(b)) for a, b in GL[::3] if min(x0, x1) < a < max(x0, x1)][::1 if x1 < x0 else -1]
def flow(P, step=9.):
    """The same line as a list of points close together (a smooth curve through P)."""
    c = curve([tuple(p) for p in P], step, False); return [[round(float(v), 1) for v in q] for q in c]
GATES = [(-262, 24, -8), (-14, 15, -140), (-96, 9, -352), (-420, 17, -330), (-598, 25, -272), (-845, 15, -256), (-1064, 13, -237), (-566, 44, 18)]; path(['gate%d' % i for i in range(8)], GATES, (-320, 40, 70))
BUOYS = [(-246, 0, -56), (-214, 0, -104), (-150, 0, -118), (-92, 0, -132), (-222, 0, -236), (-68, 0, -292), (-160, 0, -318), (-196, 0, -8)]; path(['buoy%d' % i for i in range(8)], BUOYS)
CHASE = [(486, 0, 556), (300, 0, 400), (112, 0, 140), (14, 0, -150), (-128, 0, -356), (-420, 0, -330), (-592, 0, -273), (-720, 0, -242), (-862, 0, -260), (-1006, 0, -250)]; path(['chase%d' % i for i in range(10)], CHASE, (-1132, 0, -226)); S('launchStop', -1132, -226, -1.4, 0)
W.extra['flow'] = dict(gates=flow([(-300, 16, 40)] + GATES[:5] + gutpts(-615, -835, 19) + [GATES[5]] + gutpts(-855, -1050, 13.5) + GATES[6:7] + [(-1120, 22, -130), (-900, 40, -30)] + GATES[7:] + [(-318, 40, 66)]), chase=flow(CHASE[:7] + gutpts(-610, -1070, 0) + [(-1132, 0, -226)]))
S('gannet', gx - 1, gz + 15, 0, 11.5); S('gannetHover', gx - 24, gz + 96, 2.9, 24); S('stormCall', 40, -400, PI, 72)
for i, p in enumerate(((-300, 34, 20), (-120, 40, -120), (-420, 20, -330), (-690, 62, -330), (-1080, 16, -236), (-900, 84, 640), (-690, 20, 760), (-172, 26, 690), (430, 30, 560), (712, 26, 380), (946, 24, 690), (150, 58, -390))): S('patrol%d' % i, p[0], p[2], math.atan2(-p[0], -p[2]), p[1])
W.extra['needle'] = dict(x=NEEDLE['x'], z=NEEDLE['z'], yaw=round(NEEDLE['yaw'], 4), w=30, h=35)

# ---------------------------------------------------------------- what stops you: heights, distances
VK = .2     # metres a step
def dist8(D, cell, out):
    """A field that is positive inside -> true metres to the skin, positive in the air, sampled every `out` metres."""
    S_ = D > 0; di = nd.distance_transform_edt(S_, sampling=cell); do = nd.distance_transform_edt(~S_, sampling=cell); d = np.where(S_, -di + cell / 2, do - cell / 2); w = np.clip((np.abs(d) - cell * .5) / cell, 0, 1); d = d * w - np.clip(D, -2 * cell, 2 * cell) * (1 - w); k = out / cell; n = [int((s - 1) / k) + 1 for s in D.shape]; g = np.stack(np.meshgrid(*[np.arange(a) * k for a in n], indexing='ij'), 0); d = nd.map_coordinates(d, g, order=1, mode='nearest'); return np.clip(np.round(d / VK), -60, 60).astype(np.int8)     # nothing needs to know more than 12 m ahead
VOLS = []; VD = []
def vol(name, m, out, box=None, **kw):
    D = m['D']; lo = np.array(m['lo'], float); c = m['cell']
    if box: a = [max(0, int((box[0][i] - lo[i]) / c)) for i in range(3)]; b = [min(D.shape[i], int((box[1][i] - lo[i]) / c) + 2) for i in range(3)]; D = D[a[0]:b[0], a[1]:b[1], a[2]:b[2]]; lo = lo + np.array(a) * c
    q = dist8(D, c, out); VD.append(q); VOLS.append(dict(name=name, lo=[round(float(x), 3) for x in lo], cell=out, n=list(q.shape), **kw)); return q
def build_vols():
    X = np.arange(-1508, 1508, 188.5)
    for i, x in enumerate(X):   # the cliffs, a stretch at a time, as deep into the land as they need
        xs = np.linspace(x, x + 188.5, 30); zz = [560 + np.argmax(PLAN(np.full(210, q), 560 + np.arange(210) * 2.) > 0) * 2 for q in xs]; a, b = min(zz) - 22, max(zz) + 44
        if 250 < x + 94 < 640: a, b = min(a, 590), max(b, 720)
        vol('main%d' % i, MAIN, 3., ((x, -6, max(566, a)), (x + 191, 90, min(980, b))))
    vol('penny', PEN, 2.); vol('merrin', MER, 3.); vol('gannet', GAN, 2.2, at=[*GANNET, 0, 0, 1]); vol('needle', NED, 2.4, at=[NEEDLE['x'], NEEDLE['z'], round(NEEDLE['yaw'], 4), 0, 1]); [vol('sis%d' % i, SIS[i], 2.4, at=[x, z, 0, 0, 1]) for i, (x, z, r, H) in enumerate(SISTERS)]; [vol(k, MOD[k], 1.9, model=1) for k in MODELS]
build_vols(); say('volumes', sum(q.size for q in VD) // 1000, 'K cells')
def at_vol(v, q, P):   # as SR.W reads it
    a = v.get('at'); P = np.asarray(P, float)
    if a: d = P - [a[0], a[3], a[1]]; c, s = math.cos(a[2]), math.sin(a[2]); P = np.column_stack([d[:, 0] * c - d[:, 2] * s, d[:, 1], d[:, 0] * s + d[:, 2] * c]) / a[4]
    f = (P - v['lo']) / v['cell']; o = np.full(len(P), 1e3); ok = ((f >= 0) & (f < np.array(v['n']) - 1)).all(1); o[ok] = nd.map_coordinates(q.astype(f4), f[ok].T, order=1) * VK * (a[4] if a else 1); return o
ALLV = [(v, q) for v, q in zip(VOLS, VD) if not v.get('model')] + [(dict(VOLS[[v['name'] for v in VOLS].index(n)], at=[x, z, a, y, s]), VD[[v['name'] for v in VOLS].index(n)]) for n, x, y, z, a, s in INST]
def clear(P): P = np.atleast_2d(np.asarray(P, float)); return np.min([at_vol(v, q, P) for v, q in ALLV], 0)
B = BOUNDS; HC = 6.; hx, hz = np.arange(B['x0'], B['x1'] + 1, HC), np.arange(B['z0'], B['z1'] + 1, HC); HX_, HZ_ = np.meshgrid(hx, hz, indexing='ij'); o = np.column_stack([HX_.ravel(), np.full(HX_.size, -3.), HZ_.ravel()]); up = np.tile([0., 1, 0], (len(o), 1)); hit = RR.hit(o, up); t_ = RR.dist(o, up, 500); inside = (hit >= 0) & (RR.fn[np.maximum(hit, 0), 1] > 0); solid = np.where(inside, -3 + t_, -99).reshape(HX_.shape)
sc = 2.; sx, sz = np.arange(B['x0'], B['x1'], sc) + sc / 2, np.arange(B['z0'], B['z1'], sc) + sc / 2; SX, SZ = np.meshgrid(sx, sz, indexing='ij'); o = np.column_stack([SX.ravel(), np.full(SX.size, -1.2), SZ.ravel()]); up = np.tile([0., 1, 0], (len(o), 1)); hit = RR.hit(o, up); wet = ~((hit >= 0) & (RR.fn[np.maximum(hit, 0), 1] > 0)).reshape(SX.shape); far_ = nd.distance_transform_edt(wet, sampling=sc); say('sea map')
q = flat2(SX, SZ); reef = 1 - step(205, 262, np.hypot(SX - ex, SZ - ez)); bed = 1.1 + .52 * np.minimum(far_, 16) + .20 * np.maximum(0, np.minimum(far_, 90) - 16) + 1.6 * fbm3(q / 60, 71, 3) * np.clip(far_ / 30, 0, 1); harb = 1 - step(60, 92, np.hypot(SX - HX, SZ - HZ + 4)); bed = np.minimum(bed, 25) * (1 - harb) + np.minimum(bed, 5.5) * harb; bed = bed * (1 - reef) + np.minimum(bed, 6 + 1.2 * n3(q, 24, 72)) * reef; slip = np.maximum(0, 1 - np.maximum(np.abs(SX + 300) - 4.2, 0) / 3) * (SZ < 62) * (SZ > 26); bed = np.where(slip > .99, np.clip((62 - SZ) * .222 - 4.6, 0, 9), bed); bed = np.where(wet, np.clip(bed, .15, 25), 0)
# coves: a beach runs out under the water
for cx, cz, hw in COVES: k = np.exp(-((SX - cx) / (hw * .8)) ** 2) * (1 - step(20, 120, np.abs(SZ - cz + 20))); bed = np.where(wet, bed * (1 - .62 * k), 0)
# the swell runs toward +z. How open each place is to it (it creeps round corners, and never gets far into the harbour), and where the water is always
# white: against rock, most on the side the sea hits, and in long tails down the swell from both flanks
def sweep():
    n = bed.shape[1]; E = np.ones(bed.shape[0]); ex_ = np.zeros_like(bed); F = np.zeros(bed.shape[0]); front = np.zeros_like(bed); wake = np.zeros_like(bed)
    XX, ZZ = np.meshgrid(sx, sz, indexing='ij'); hb = np.hypot(XX - HX, ZZ - HZ); calm = 1 - .90 * step(128, 96, hb) * step(566, 596, ZZ); fill = 1 - math.exp(-sc / 150)     # the harbour is still; elsewhere the swell bends in behind a rock and is itself again a few hundred metres on
    for k in range(n): E = nd.gaussian_filter1d(E, 2.4, mode='nearest'); E = (E + (1 - E) * fill) * np.minimum(1, calm[:, k] ** (sc / 14.)) * wet[:, k]; ex_[:, k] = E
    gl_ = gutline(); gd_ = np.full(bed.shape, 1e9)
    for (ax, az), (bx, bz) in zip(gl_[:-1], gl_[1:]): ux, uz = bx - ax, bz - az; t = np.clip(((XX - ax) * ux + (ZZ - az) * uz) / (ux * ux + uz * uz), 0, 1); gd_ = np.minimum(gd_, np.hypot(XX - ax - ux * t, ZZ - az - uz * t))
    ex_ = np.where((gd_ < 24) & (XX > -1056) & (XX < -604), np.clip(ex_, .22, .45), ex_)      # what gets into the Gut from both its ends
    ex_ = nd.gaussian_filter(ex_, 1.2) / np.maximum(nd.gaussian_filter(wet.astype(float), 1.2), .05) * wet
    for k in range(n - 1, -1, -1): F = np.maximum((~wet[:, k]).astype(float), nd.gaussian_filter1d(F, .7, mode='nearest') * .84); front[:, k] = F * wet[:, k]
    ring_ = np.exp(-(far_ / 3.4) ** 1.2) * wet; F = np.zeros(bed.shape[0])
    for k in range(n): F = np.maximum(ring_[:, k] * np.minimum(1, ex_[:, k] * 1.5) * (far_[:, k] < 7), nd.gaussian_filter1d(F, .62, mode='nearest') * .972 * wet[:, k]); wake[:, k] = F
    surf = np.exp(-np.maximum(bed - .3, 0) / 1.3) * (far_ < 60) * wet; return ex_, np.clip(ring_ * (.30 + .75 * ex_) + front * ex_ * .8 + wake * .5 + surf * (.12 + .6 * ex_), 0, 1) * wet
EX, FOAM = sweep(); say('swell and foam')
g_ = np.random.default_rng(4); gx_, gz_ = np.gradient(nd.gaussian_filter(far_, 1.)); cand = np.argwhere(wet & (far_ > 1.5) & (far_ < 4.5) & (EX > .45) & (bed > 1.2) & (gz_ < -.25)); g_.shuffle(cand); BRK = []; used = np.zeros((260, 260), bool)     # where a swell bursts on the rock: x, z, which way the rock throws it, how hard
for i, k in cand:
    c = (int(i * sc // 13), int(k * sc // 13))
    if used[c]: continue
    used[c] = 1; l = math.hypot(gx_[i, k], gz_[i, k]) + 1e-6; BRK.append([round(float(sx[i]), 1), round(float(sz[k]), 1), round(float(gx_[i, k] / l), 2), round(float(gz_[i, k] / l), 2), round(float(EX[i, k] * min(1, bed[i, k] / 5 + .35)), 2)])
say('breakers', len(BRK)); half = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2).mean((1, 3)); g8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('uint8').T
sheet_ = np.zeros((bed.shape[1] * 5 // 2, bed.shape[0]), 'uint8'); sheet_[:bed.shape[1]] = g8(bed / 25); sheet_[bed.shape[1]:bed.shape[1] * 2] = g8(FOAM); sheet_[bed.shape[1] * 2:, :bed.shape[0] // 2] = g8(half(EX))
Image.fromarray(sheet_).convert('RGB').save(OUT + '/coast.sea.webp', quality=86, method=6); BED = Grid2(sx[0], sz[0], sc, bed.astype(f4))
mn = nd.minimum_filter(solid, 3, mode='nearest'); rel = solid - mn; cov = nd.minimum_filter((clear(np.column_stack([HX_.ravel(), np.maximum(solid.ravel(), 0), HZ_.ravel()])) < 900).reshape(HX_.shape), 3, mode='nearest'); safe = np.where((rel > 3.2) & cov, mn, solid - .2);     # on a cliff the distance boxes stop you, and the height map keeps out of the way (the lowest point near by); on a slope with no box it is the ground itself
hf = np.where(safe > -1.5, safe, -BED(HX_, HZ_)); hf = np.where((hf > -1.5) & (mn < -90), -2.5, hf)
def under(m, y): return np.where(m, np.minimum(hf, y), hf)
for b in W.boxes:   # nothing of the ground may stand up through a floor, a street or a flight of steps
    if not b.get('deck'): continue
    dx, dz = HX_ - b['x'], HZ_ - b['z']; c, s = math.cos(b.get('yaw', 0)), math.sin(b.get('yaw', 0)); lx, lz = dx * c - dz * s, dx * s + dz * c; e_ = 8.5 if b['deck'] == 1 else 4.; m = (np.abs(lx) < b['hx'] + e_) & (np.abs(lz) < b['hz'] + e_); y = b['y1'] if not b.get('ramp') else min(b['ramp']); hf = under(m, y - .7)
hf = under((HX_ > -316) & (HX_ < -283) & (HZ_ > 26) & (HZ_ < 96), 2.2); say('heights', round(float(hf.min()), 1), round(float(hf.max()), 1)); h16 = np.clip(np.round((hf + 40) / .05), 0, 65535).astype(int).T; Image.fromarray(np.dstack([h16 >> 8, h16 & 255, 0 * h16]).astype('uint8')).save(OUT + '/coast.hf.webp', lossless=True, exact=True, quality=100, method=6)
# every volume, slice after slice, three slices to a picture's red, green and blue, in one tall sheet 1024 wide
flat = np.concatenate([q.transpose(2, 1, 0).reshape(-1) for q in VD]); offs = np.cumsum([0] + [q.size for q in VD]); u = (flat.astype(np.int16) + 128).astype('uint8')
def packed():
    """Lay the slices out as tiles so that neighbours stay neighbours: that is what makes the picture small."""
    W_ = 1024; tiles = []; x = y = rowh = 0
    for vi, q in enumerate(VD):
        nx, ny, nz = q.shape
        for k in range(0, nz, 3):
            if x + nx > W_: x = 0; y += rowh; rowh = 0
            tiles.append((vi, k, x, y)); x += nx; rowh = max(rowh, ny)
        VOLS[vi]['at0'] = [t for t in tiles if t[0] == vi][0][2:]
    H_ = y + rowh; im = np.full((H_, W_, 3), 255, 'uint8')
    for vi, k, x, y in tiles:
        q = (VD[vi].astype(np.int16) + 128).astype('uint8'); nx, ny, nz = q.shape
        for c in range(3):
            if k + c < nz: im[y:y + ny, x:x + nx, c] = q[:, :, k + c].T
    return im
Image.fromarray(packed()).save(OUT + '/coast.vol.webp', lossless=True, exact=True, quality=100, method=6)
for v, q in zip(VOLS, VD): v['at0'] = [int(a) for a in v['at0']]
bad = []
for n, s in W.spots.items():
    d = clear([s[0], s[1] + 1.0, s[2]])[0]; need = 9 if n.startswith(('gate', 'patrol')) else 6 if n.startswith(('chase', 'gannetHover', 'stormCall', 'launchStop', 'ferry', 'gb')) else 2.5 if n.startswith(('buoy', 'boat', 'lifeboat', 'false')) else .5
    if d < need: bad.append((n, s, round(float(d), 1)))
say('spots too close to rock:', bad)
for nm, Q in W.extra['flow'].items(): Q = np.array(Q); d = clear(Q + [0, 2.5 if nm == 'chase' else 0, 0]); i = d.argmin(); say(nm, 'length', round(float(np.linalg.norm(np.diff(Q, axis=0), axis=1).sum())), 'closest', round(float(d.min()), 1), 'at', Q[i].round())

# ---------------------------------------------------------------- light and openness
S_ = join([W.solidmesh()] + [kitted(k) for k in W.place] + [W.mast.at(*m) for m in W.masts]); allv = np.concatenate([RV, S_.v]); allt = np.concatenate([RT, S_.t + len(RV)]); RAY = Rays(allv, allt); say('rays over', len(allt))
BHB = (X0_, X1_, Z0_, Z1_) = (BH['x0'], BH['x1'], BH['z0'], BH['z1']); SUN = unit(V(-.62, .23, .34))     # the evening through the boathouse's west windows: the island really stands in the way of it, and nobody will mind
shellm = join([m for m, f, _ in W.parts if abs(m.v.mean(0)[0] + 300) < 22 and 24 < m.v.mean(0)[2] < 96]); doorsm = join([m.at(*W.dyn[k]['p']) for k in ('doorL', 'doorR') for m in W.dyn[k]['ms']]); RO = Rays(shellm.v, shellm.t); sd = join([shellm, doorsm]); RS = Rays(sd.v, sd.t)
def bake(name, lo, n, cell, lamps, R, room=False, amb=(.0, .0, .0)):
    nx, ny, nz = n; P = np.stack(np.meshgrid(*[lo[i] + (np.arange(n[i]) + .5) * cell for i in range(3)], indexing='ij'), -1).reshape(-1, 3); sol = np.zeros(len(P), bool)
    for b in W.boxes:
        if b.get('ramp') or b.get('mat') not in ('stone', 'slate') or b['hx'] < .1: continue
        dx, dz = P[:, 0] - b['x'], P[:, 2] - b['z']; c, s = math.cos(b.get('yaw', 0)), math.sin(b.get('yaw', 0)); sol |= (np.abs(dx * c - dz * s) < b['hx']) & (np.abs(dx * s + dz * c) < b['hz']) & (P[:, 1] > b['y0']) & (P[:, 1] < b['y1'])
    air = ~sol; A = P[air]; jit = ball(6) * .16; E = np.zeros((len(A), 3)); Dv = np.zeros((len(A), 3))
    for l in lamps:
        p = V(*l['p']); d = p - A; r2 = (d ** 2).sum(1); q = np.nonzero(r2 < l['r'] ** 2)[0]
        if not len(q): continue
        dd = d[q]; ds = np.sqrt(r2[q]); vis = np.zeros(len(q))
        for j in jit[:3 if QUICK else 6]: to = p + j - A[q]; ln = np.linalg.norm(to, axis=1); vis += R.dist(A[q], to / ln[:, None], 60) > ln - .36
        w = (1 - (ds / l['r']) ** 4) ** 2; k = l['k'] * 5.2 * w / (ds ** 2 + .9) * vis / (3 if QUICK else 6)
        if l.get('dir'): c = (-(dd / ds[:, None]) @ V(*l['dir'])); k = k * (np.clip((c - math.cos(l['half'])) / (1 - math.cos(l['half'])) * 3, 0, 1) * .93 + .07)
        E[q] += np.outer(k, l['col']); Dv[q] += dd / ds[:, None] * (k * (V(*l['col']) @ [.3, .55, .15]))[:, None]
    sky = [np.ones(len(A)), np.ones(len(A))]
    if room:
        inn = (A[:, 0] > X0_ - .3) & (A[:, 0] < X1_ + .3) & (A[:, 2] > Z0_ - .4) & (A[:, 2] < Z1_ + .4) & (A[:, 1] < FLOOR + BH['ridge']); q = np.nonzero(inn)[0]; dirs = ball(96)
        for i, Q in enumerate((RS, RO)):
            v = np.zeros(len(q))
            for d in dirs: v += (Q.dist(A[q], np.tile(d, (len(q), 1)), 80) > 79) * (1. if d[1] > -.05 else .45)
            sky[i][q] = np.clip(v / len(dirs) * 1.6, 0, 1)
        cols = np.zeros(len(q)); g = np.random.default_rng(3)
        for _ in range(6 if QUICK else 16): d = unit(SUN + g.normal(size=3) * .035); cols += RS.dist(A[q], np.tile(d, (len(q), 1)), 60) > 59
        k = cols / (6 if QUICK else 16) * 1.55; E[q] += np.outer(k, [1., .52, .20]); Dv[q] += SUN * k[:, None] * .62; e = sky[0][q]; E[q] += np.outer(e, [.34, .42, .56]) * .55
    grid = np.zeros((len(P), 3)); have0 = air.reshape(n).astype(float)
    def spread(full, times=3):
        F_ = full.reshape(*n, -1).copy(); have = have0.copy()
        for _ in range(times): w = nd.uniform_filter(have, 3) * 27; s_ = np.stack([nd.uniform_filter(F_[..., c] * have, 3) * 27 for c in range(F_.shape[-1])], -1); new = (have == 0) & (w > .5); F_[new] = s_[new] / w[new][:, None]; have = np.where(new, 1, have)
        return F_
    bounce = np.zeros_like(E); dirs = ball(24 if QUICK else 44)
    for it in range(1 if QUICK or not room else 3):
        grid[air] = E + bounce; F_ = spread(grid); acc = np.zeros_like(E)
        for d in dirs: dd = np.tile(d, (len(A), 1)); t_ = R.dist(A, dd, 24); hp = A + dd * np.maximum(0, t_ - .35)[:, None]; hit = t_ < 23.5; uvw = ((hp - lo) / cell - .5).T; acc += np.stack([nd.map_coordinates(F_[..., c], uvw, order=1, mode='constant') for c in range(3)], -1) * hit[:, None]
        bounce = acc / len(dirs) * V(.40, .34, .29) * 1.5
    tot = E + bounce + V(*amb); lum = E @ [.3, .55, .15]; coh = Dv / np.maximum(lum + (bounce @ [.3, .55, .15]) * .8 + .012, 1e-6)[:, None]; coh /= np.maximum(1, np.linalg.norm(coh, axis=1, keepdims=True)); fa = np.zeros((len(P), 3)); fb = np.zeros((len(P), 3)); fs = np.ones((len(P), 2)); fa[air] = np.sqrt(np.clip(tot / 4, 0, 1)); fb[air] = coh; fs[air] = np.column_stack(sky); fa, fb, fs = spread(fa), spread(fb), spread(fs)
    ed = np.ones(n); ed[0] = ed[-1] = 0; ed[:, 0] = ed[:, -1] = 0; ed[:, :, 0] = ed[:, :, -1] = 0; fade = np.minimum(1, nd.distance_transform_edt(ed) / 3.) if not room else ed; fa *= fade[..., None]; fs = np.where(ed[..., None] > 0, fs, 1.)     # nothing outside the box
    def sheet(a, ch=3): cols = max(1, math.ceil(math.sqrt(nz * ny / nx))); per = math.ceil(nz / cols); im = np.zeros((per * ny, cols * nx, 3), 'uint8'); q = (np.clip(a, 0, 1) * 255 + .5).astype('uint8'); [im.__setitem__((slice((k % per) * ny, (k % per + 1) * ny), slice((k // per) * nx, (k // per + 1) * nx), slice(0, q.shape[3])), q[:, :, k].transpose(1, 0, 2)) for k in range(nz)]; return Image.fromarray(im), per
    a_, per = sheet(fa); a_.save(f'{OUT}/coast.{name}a.webp', quality=92, method=6); sheet(fb * .5 + .5)[0].save(f'{OUT}/coast.{name}b.webp', quality=88, method=6)
    if room: sheet(fs)[0].save(f'{OUT}/coast.{name}s.webp', quality=92, method=6)
    say('light', name, n, 'peak', round(float(tot.max()), 2)); return dict(name=name, x=lo[0], y=lo[1], z=lo[2], nx=nx, ny=ny, nz=nz, cell=cell, per=per, room=int(room))
near = lambda l, x0, x1, z0, z1: x0 < l['p'][0] < x1 and z0 < l['p'][2] < z1
LIGHTS = [bake('bh', (-311., 3.6, 50.), (44, 24, 68), .5, [l for l in W.lamps if near(l, -312, -285, 40, 90)], RAY, True), bake('quay', (330., 2., 684.), (142, 12, 52), 1.5, [l for l in W.lamps if near(l, 325, 560, 676, 775)], RAY)]

# ---------------------------------------------------------------- write (pack.mjs): rock in stretches, the rest in cells, kits with their places, moving parts by name
def brec(name, kind, v, n, uv, tint, mat, lists, **k):
    """A piece for the one big shared buffer: its corners and up to three lists of triangles over them, finest first."""
    r = dict(name=name, n=len(v), kind=kind, batch=1, at={}, **k); idx = np.concatenate([l[0].reshape(-1) for l in lists]) if len(lists) else []; r['lists'] = [dict(n=int(l[0].size), e=l[1], w=l[2]) for l in lists]
    for a, arr in (('pos', v), ('nrm', n), ('uv', uv), ('tint', tint), ('mat', mat), ('idx', idx)): arr = np.asarray(arr, 'u4' if a == 'idx' else 'f4'); r['at'][a] = [len(W.blob), int(arr.size)]; W.blob += arr.tobytes()
    W.recs.append(r)
def lie(v):
    """What lies on the ground (the third colour): 1 sand and shingle in the coves, 0 fields inland, .5 neither."""
    x, y, z = v.T; d = PLAN(x, z); s = np.zeros(len(v)); f = step(60, 120, d) * (1 - step(.02, .3, townmask(x, z))) * step(70, 130, np.hypot(x - WHEAL[0], z - WHEAL[1])) * step(.40, .56, .5 + .9 * fbm3(flat2(x, z) / 340, 901, 2)) * (1 - step(620, 900, d))
    for cx, cz, hw in COVES: s = np.maximum(s, np.exp(-((x - cx) / (hw * .95)) ** 4) * (1 - step(30, 85, np.abs(z - cz - 6))) * (1 - step(3.4, 5.4, y)))
    return np.clip(.5 + .5 * s - .5 * f * (s < .05), 0, 1)
def rockrec(name, m, ao, e, w, cut=None, q=.02): brec(name, 'rock', m['v'], m['n'], [], np.column_stack([np.clip(m['tone'], 0, 1), np.clip(m['turf'], 0, 1), lie(m['v']) if name in ('main', 'farw', 'fare', 'moor') else np.full(len(ao), .5), np.clip(ao, 0, 1)]), [], [(m['t'], 0, 0)], e=e, w=w, q=q, **({'cut': cut} if cut else {}))
def aof(m, R, rays=36, reach=11.): return .25 * openness(R, m['v'], m['n'], 16, 2.2, .06) + .75 * openness(R, m['v'], m['n'], 20 if QUICK else rays, reach, .06)
ROCKLOD = dict(main=((.24, .85, 2.6, 7.), (.14, .3, .6, .4), dict(o=[-1508, 0], s=[94.25, 1e5])), penny=((.15, .6, 2., 5.), (.12, .3, .6, .4), dict(o=[-400, 0], s=[60, 1e5])), merrin=((.21, .8, 2.4, 6.), (.13, .3, .6, .4), dict(o=[-1070, -248], s=[80, 400])), gannet=((.15, .6, 2., 5.), (.12, .3, .6, .4), None), needle=((.15, .6, 2., 5.), (.12, .3, .6, .4), None), farw=((1.2, 3.), (.5, 1.), None), fare=((1.2, 3.), (.5, 1.), None), moor=((.45, 1.3), (.5, 1.), dict(o=[-2904, 0], s=[726, 1e5])))
for name, m in ROCKS.items(): e, w, cut = ROCKLOD.get(name, ((.15, .6, 2., 5.), (.12, .3, .6, .4), None)); rockrec(name, m, aof(m, RAY) if name != 'moor' else np.ones(len(m['v'])), e, w, cut, .05 if name in ('farw', 'fare', 'moor') else .02)
for k, m in MOD.items(): rockrec('m_' + k, m, aof(m, Rays(m['v'], m['t']), 36, 9.), (.15, .6, 2., 5.) if k[0] != 't' else (.09, .4, 1.3, 3.5), (.12, .3, .6, .4), None, .01)
say('rock written')
def matof(m): w = np.asarray(m.w); mark = np.where(w > 1.5, w, 0); return np.column_stack([m.l, np.where(w > 1.5, 0, np.clip(w, 0, 1) * 255), np.clip(m.g, 0, 1) * 255, np.where(mark == 2, 255, np.where(mark == 3, 254, np.where(mark >= 4, mark - 4, 0)))])
BX = np.array([[b['x'], b['z'], b['y0'], b['y1'], b['hx'], b['hz'], b.get('yaw', 0)] for b in W.boxes if b['y1'] - b['y0'] > .5])
def covered(P, pad=.12):
    """Which points stand inside something solid."""
    o = np.zeros(len(P), bool)
    for x, z, y0, y1, hx, hz, a in BX: dx, dz = P[:, 0] - x, P[:, 2] - z; c, s = math.cos(a), math.sin(a); o |= (np.abs(dx * c - dz * s) < hx + pad) & (np.abs(dx * s + dz * c) < hz + pad) & (P[:, 1] + .25 > y0) & (P[:, 1] + .25 < y1)
    return o
def paving(R, h, a, reach):
    """Paving is cut in big squares: a corner takes the middle value of the ground round it, not the dark under the crate or the house it happens to end beneath."""
    i = np.flatnonzero([ny > .95 and (round(x, 2), round(z, 2)) in PAVED for (x, y, z), ny in zip(h.v, h.n[:, 1])])
    if not len(i): return a
    g = np.random.default_rng(3); n = 14; P = np.repeat(h.v[i], n, 0); off = g.normal(size=(len(P), 2)) * 1.5; off[::n] = 0; P[:, 0] += off[:, 0]; P[:, 2] += off[:, 1]; v = openness(R, P, np.tile([0., 1, 0], (len(P), 1)), 14, reach, .05); v[covered(P)] = np.nan; v = v.reshape(-1, n)
    with np.errstate(all='ignore'): import warnings; warnings.simplefilter('ignore'); m = np.nanpercentile(v, 45, axis=1)
    a = a.copy(); a[i] = np.where(np.isfinite(m), m, .62); return a
def prop(name, kind, ms, R, fine=(), far=(), rays=32, reach=(3.2, 1.7), floor=0., simplify=None, q=.002, fe=0., **k):
    """One piece from up to three heaps of parts: always drawn, drawn close to, drawn far off (simplify: made from the first heap's big parts instead)."""
    rays = 14 if QUICK else rays; heaps = [wrapuv(join(h)) if len(h) else None for h in (ms, fine, far)]; aos = [np.maximum(floor, openness(R, h.v, h.n, rays, reach[1] if i == 1 else reach[0], .012, t=h.t)) if h is not None else None for i, h in enumerate(heaps)]; off = 0; T_ = []; aos = [paving(R, h, a, reach[0]) if kind == 'cell' and h is not None else a for h, a in zip(heaps, aos)]
    if len(far):
        def mean(h, a, up): t = h.t; c = np.cross(h.v[t[:, 1]] - h.v[t[:, 0]], h.v[t[:, 2]] - h.v[t[:, 0]]); A = np.linalg.norm(c, axis=1); k = ((h.n[t].mean(1)[:, 1] > .3) == up) & (h.v[t][:, :, 1].max(1) > .3) & (h.g[t].max(1) < .01); return (a[t[k]].mean(1) * A[k]).sum() / max(1e-6, A[k].sum())
        for up in (False, True): m0, m2 = mean(heaps[0], aos[0], up), mean(heaps[2], aos[2], up); aos[2] = np.where((heaps[2].n[:, 1] > .3) == up, np.clip(aos[2] * np.clip(m0 / max(m2, .05), .4, 1.25), 0, 1), aos[2]) if m0 > .02 and m2 > .02 else aos[2]
    for h in heaps: T_.append(h.t + off if h is not None else np.zeros((0, 3), int)); off += len(h.v) if h is not None else 0
    if simplify: big = np.concatenate([np.full(len(m.t), np.ptp(m.v, axis=0).max() > simplify[0]) for m in ms]); T_[2] = T_[0][big]
    H = [(h, a) for h, a in zip(heaps, aos) if h is not None]; brec(name, kind, np.concatenate([h.v for h, a in H]), np.concatenate([h.n for h, a in H]), np.concatenate([h.uv for h, a in H]), np.concatenate([np.column_stack([np.clip(h.c, 0, 1), np.clip(a, 0, 1)]) for h, a in H]), np.concatenate([matof(h) for h, a in H]), [(T_[0], 0, 0), (T_[1], 0, 0), (T_[2], simplify[1] if simplify else fe, .02)], q=q, **k)
indoors = lambda c: X0_ - 1.2 < c[0] < X1_ + 1.2 and Z0_ - 1.2 < c[2] < Z1_ + 1.2
def cells(ms, sz): o = {}; [o.setdefault((lambda c: 'b%d' % int((c[2] - 60) // 8) if indoors(c) else '%d_%d' % ((c[0] + 1500) // sz, (c[2] + 1650) // sz))(m.v.mean(0)), []).append(m) for m in ms]; return o
CM, CF = cells([m for m, f, s in W.parts if not f], 40), cells([m for m, f, s in W.parts if f], 40)
for k in sorted(set(CM) | set(CF)): inn = k[0] == 'b'; prop('c' + k, 'cell', CM.get(k, []), RAY, CF.get(k, []), simplify=(2.3, .09), reach=(1.6, 1.5) if inn else (3.2, 2.2), x=dict(room=int(inn)))
def alone(ms, ground=True):   # a thing's own shade, standing on open ground
    m = join(ms); v, t = m.v, m.t
    if ground: v = np.vstack([v, [(-60, -.02, -60), (60, -.02, -60), (60, -.02, 60), (-60, -.02, 60)]]); t = np.vstack([t, np.array([(0, 2, 1), (0, 3, 2)]) + len(m.v)])
    return Rays(v, t)
for k, (o, f, q) in W.kits.items(): prop('k_' + k, 'kit', o, alone(list(o) + list(f)), f, q, reach=(3.0, 1.6))
say('props written')
for k, (o, f, q) in TPL.items(): prop('dyn_' + k, 'dyn', o, alone(list(o) + list(f), False), f, q, reach=(2.4, 1.6), floor=.3, fe=0 if k == 'mast' else .07, x=dict(piv=[0, 0, 0], yaw=0))
for k, d in W.dyn.items():   # parts that stand in the world at the start: their shade there
    m = join(d['ms']); w = m.rot(rotY(d['yaw'])).at(*d['p']); h = wrapuv(m); gh_ = d.get('ghost'); near = [q for q, _, _ in W.parts if np.linalg.norm(q.v - V(d['p']), axis=1).min() < 7] if gh_ else 0; ao = np.maximum(.35, openness(alone(near + [w], False) if gh_ else RAY, w.v, w.n, 24, 1.6, .015, t=w.t)); z_ = np.zeros((0, 3), int); brec('dyn_' + k, 'dyn', h.v, h.n, h.uv, np.column_stack([np.clip(h.c, 0, 1), ao]), matof(h), [(h.t, 0, 0), (z_, 0, 0), (z_, 0, 0)], q=.002, x=dict(piv=[round(float(c), 3) for c in d['p']], yaw=d['yaw'], **(dict(hide=1) if gh_ else {})))
W.write(RAW)
nz_ = lambda l: {k: ([round(float(c), 3) for c in x] if isinstance(x, (list, tuple)) else x) for k, x in l.items()}
json.dump(dict(coast=1, bounds=BOUNDS, hf=dict(x0=B['x0'], z0=B['z0'], cell=HC, nx=len(hx), nz=len(hz)), sea=dict(x=B['x0'], z=B['z0'], sx=len(sx) * sc, sz=len(sz) * sc, nx=len(sx), nz=len(sz), brk=BRK), vk=VK, vols=VOLS, inst=INST, kits=[[q[0]] + [round(v, 3) for v in q[1:]] for q in W.place], masts=W.masts, lights=LIGHTS, zones=[dict(x0=X0_ - .3, x1=X1_ + .3, z0=Z0_ - .2, z1=Z1_ + .3, y0=FLOOR - 1, y1=FLOOR + 9.6, indoor=True, name='boathouse')], nav=dict(x0=318, x1=546, z0=656, z1=764), boxes=W.boxes, lamps=[nz_(l) for l in W.lamps], spots=W.spots, moored=W.extra.pop('moored'), extra=W.extra), open(OUT + '/coast.json', 'w'), separators=(',', ':'))
say('done', [(f, os.path.getsize(OUT + '/' + f) // 1024) for f in sorted(os.listdir(OUT)) if f.startswith('coast.') and 'glb' not in f])
