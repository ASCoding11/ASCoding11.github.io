"""The coast's rock, mass by mass (land.py does the breaking up; places.py says where)."""
from places import *
import places


def flat2(x, z): return np.stack([x, 0 * x, z], -1)
def idw(pts, x, z, p=2.6): w = [1 / ((x - a) ** 2 + (z - b) ** 2 + 20) ** (p / 2) for a, b, _ in pts]; s = sum(w); return sum(k * h for k, (_, _, h) in zip(w, pts)) / s
def local(o, yaw, x, z): dx, dz = x - o[0], z - o[1]; c, s = math.cos(yaw), math.sin(yaw); return dx * c - dz * s, dx * s + dz * c     # across, along (yaw 0 looks along +Z)
def tide(y): return 2.8 * np.exp(-np.maximum(y, 0) / 2.6) - 1.7 * np.exp(-((y - 2.5) / 1.5) ** 2)     # the foot the waves have left: a shelf at the water, a nick above it
def pack(M): v, n, t, tone, turf = skin(M); return dict(v=v.astype(f4), n=n.astype(f4), t=t, tone=tone.astype(f4), turf=turf.astype(f4), lo=M.lo, cell=M.cell, D=M.D)


# ---------------------------------------------------------------- the mainland
def main_grids(plan):
    x = np.arange(-3000, 3001, 5.); z = np.arange(160, 2601, 5.); X, Z = np.meshgrid(x, z, indexing='ij'); d = plan(X, Z); q = flat2(X, Z)
    H = moor(X + 40 * fbm3(q / 160, 331, 2)) + 30 * (1 - np.exp(-np.maximum(d, 0) / 420)) + 9 * fbm3(q / 190, 332, 3) + 3.2 * fbm3(q / 52, 333, 3)
    for cx, cz, hw in COVES: w = np.exp(-((X - cx - .12 * (Z - cz)) / hw) ** 2 * 1.4) * (1 - step(70, 360, d)); H = H * (1 - w) + np.minimum(H, 4.2 + .17 * np.maximum(d, 0)) * w
    m = townmask(X, Z); gd_ = ground(X, Z); gd_ = gd_ - .55 - .75 * (1 - step(QUAY + .1, QUAY + 1.2, gd_)); H = np.where(m > 0, H * (1 - m) + np.minimum(gd_, H + 12) * m, H); yc = H * np.clip(.68 + .42 * fbm3(q / 74, 334, 3), .42, .93); bat = np.clip(.20 + .22 * fbm3(q / 58, 335, 2), .06, .42); G = lambda a: Grid2(-3000, 160, 5., a); return dict(H=G(H), yc=G(yc), bat=G(bat), m=G(m))
def mainland(plan, g, x0, x1, z0, z1, cell, seed=700, top=86, **k):
    def base(x, y, z): H, yc, b = g['H'](x, z), g['yc'](x, z), g['bat'](x, z); d = plan(x, z); return smin(d - b * np.maximum(y, 0) + tide(y) - .5 * np.maximum(0, y - yc), H - 1.4 - y, 3)
    def soil(x, y, z):
        H, yc, b, m = g['H'](x, z), g['yc'](x, z), g['bat'](x, z), g['m'](x, z); d = plan(x, z); e = d - b * yc - 1.2; hs = yc + (H - yc) * (1 - np.exp(-np.maximum(e, 0) / 17)); s = smin(e * .9, (hs - y) * .85, 3.4); t = np.minimum(d + 6, H - y); k_ = step(.45, .8, m); return s * (1 - k_) + t * k_
    lo, hi = (x0, -6, z0), (x1, top, z1)
    return carve(lo, hi, cell, base, soil, seed=seed, yaw=.35, pitch=.07, roll=-.05, size=(15, 10.5, 13), cut=(3, 3, 3), amp=(3.6, 1.4), sheet=1.7, towers=(1.6, 1.0), groove=(.5, 1.0, 8.), blocky=lambda x, y, z: 1 - step(.3, .7, g['m'](x, z)), **k)


# ---------------------------------------------------------------- the lighthouse island
def penny():
    ox, oz = PENNY; line = curve([(ox + a, oz + b) for a, b in PENNY_LINE], 5); plan = outline(line, 34, 1., (3.2, 17), 401); b = BH; inl = lambda x, z: np.minimum(np.minimum(x - (b['x0'] - 4.6), (b['x1'] + 6.4) - x), 88.4 - z)     # the notch the boathouse stands in
    tops = [(-332, 130, 24.2), (-300, 134, 23.6), (-268, 134, 21.5), (-236, 122, 15), (-216, 120, 8), (-250, 96, 13), (-262, 78, 8), (-276, 66, 5), (-352, 146, 20), (-376, 124, 13), (-386, 112, 7), (-352, 92, 15.5), (-330, 76, 10), (-318, 66, 5.5), (-300, 94, 19.5), (-318, 106, 22), (-282, 106, 21), (-312, 168, 17), (-280, 170, 15)]
    def H(x, z): return idw(tops, x, z) + 1.3 * n3(flat2(x, z), 19, 402) + .4 * n3(flat2(x, z), 6, 403)
    stairs = PSTEPS
    def cut(x, y, z):   # what is taken away: the notch, the steps
        v = np.minimum(inl(x, z), y - 3.2)
        for (ax, ay, az), (bx, by, bz) in zip(stairs[:-1], stairs[1:]):
            ex, ez = bx - ax, bz - az; L = math.hypot(ex, ez); u = ((x - ax) * ex + (z - az) * ez) / L; w = np.abs((x - ax) * ez - (z - az) * ex) / L; h = ay + (by - ay) * np.clip(u / L, 0, 1); v = np.maximum(v, np.minimum(np.minimum(1.75 - w, np.minimum(u + 1.4, L + 1.4 - u)), (y - h + .5)))
        return v
    H2 = Grid2.of(H, line[:, 0].min() - 34, line[:, 0].max() + 34, line[:, 1].min() - 34, line[:, 1].max() + 34, 1.5)
    def base(x, y, z): d = plan(x, z); r = smin(d - .22 * np.maximum(y, 0) + tide(y), H2(x, z) - .9 - y, 2.4); plat = np.minimum(np.minimum(np.minimum(x + 311, -286.5 - x), np.minimum(z - 57.5, 92 - z)), 3.4 - y); return np.maximum(np.minimum(r, -cut(x, y, z) + 0.), plat)
    def soil(x, y, z): d = plan(x, z); h = H2(x, z); e = d - .22 * h - 2.2 + 1.3 * n3(np.stack([x, y, z], -1), 9, 405); return np.minimum(smin(e, (h - y) * .9, 3.2), -cut(x, y, z) - .3)
    def blocky(x, y, z): return 1 - step(2.2, .2, np.maximum(0, -cut(x, y, z))) * .95      # cut faces are clean
    lo = (line[:, 0].min() - 15, -6, line[:, 1].min() - 15); hi = (line[:, 0].max() + 15, 30, line[:, 1].max() + 15)
    lo_ = [k for k in scree(plan, 190, 406, r=(1.1, 3.6)) if not (-312 < k[0] < -286 and k[2] < 92)]
    return pack(carve(lo, hi, 1.3, base, soil, seed=410, yaw=-.5, pitch=-.06, roll=.05, size=(9.5, 7, 8.5), cut=(3, 3, 3), amp=(3., 1.2), sheet=1.2, towers=(1.2, .8), groove=(.5, .75, 6.), blocky=blocky, loose=lo_)), H2, plan
PSTEPS = [(-290.2, FLOOR, 80.5), (-290.2, FLOOR, 85.0), (-289.6, 10.2, 95.5), (-292.4, 12.2, 99.0), (-300.5, 17.6, 104.5), (-304.0, 18.8, 106.0), (-309.0, 22.4, 114.5)]     # the way up from the boathouse


# ---------------------------------------------------------------- stacks
def stack(pts, H, seed, cell=1.2, bat=.10, lean=(.1, .1), cap=6.5, rough=(3, 14), size=(9.5, 11, 8.5), cut=(2, 3, 2), amp=(3.6, 1.5), towers=(5, 1.6), boulders=22, J=(.4, .05, .03), void=None, hfun=None, pad=16, soft=None, **k):
    """One rock standing in the sea round (0, 0)."""
    line = curve(pts); plan = outline(line, pad + 14, 1., rough, seed); hf = hfun or (lambda x, z: H - lean[0] * x - lean[1] * z)
    def base(x, y, z): d = smin(plan(x, z) - bat * np.maximum(y, 0) - .0014 * np.maximum(y, 0) ** 2 + tide(y), hf(x, z) - y, 3); return d if void is None else np.minimum(d, -void(x, y, z))
    def soil(x, y, z): s = smin(plan(x, z) - cap - .7 * bat * np.maximum(y, 0) + 1.4 * n3(np.stack([x, y, z], -1), 9, seed + 7), hf(x, z) + .4 - y + 1.4 * n3(flat2(x, z), 8, seed + 8), 4.5); return s if void is None else np.minimum(s, -void(x, y, z) - 1.5)
    top = max(H, float(np.max(hf(line[:, 0], line[:, 1])))) + towers[0] + 5; return carve((line[:, 0].min() - pad, -5.2, line[:, 1].min() - pad), (line[:, 0].max() + pad, top, line[:, 1].max() + pad), cell, base, soil if cap < 90 else None, seed=seed, yaw=J[0], pitch=J[1], roll=J[2], size=size, cut=cut, amp=amp, towers=towers, loose=scree(plan, boulders, seed + 5), **k)
def ring(r, n, seed, wob=.2, sq=1.):
    g = np.random.default_rng(seed); return [(math.sin(a) * r * k * sq, math.cos(a) * r * k) for a, k in ((i / n * 2 * math.pi, 1 + g.uniform(-wob, wob)) for i in range(n))]


def needle():
    N = NEEDLE; w, h = N['hole']; line = [(-46, -6), (-40, 11), (-22, 16), (0, 13), (24, 17), (41, 13), (49, -1), (42, -14), (22, -15), (0, -12), (-20, -15), (-38, -14)]
    def void(b, y, a): e = np.clip((y - 8) / (h - 8), 0, 1.4); half = np.where(y < 8, w + .10 * (8 - y), w * np.sqrt(np.clip(1 - e ** 2, 0, 1))); lift = .06 * a; return np.where(y < h + 3, half - np.abs(b - 1 - lift) + .0, -np.hypot(np.maximum(0, np.abs(b) - w * .4), y - h))
    hf = lambda b, a: 47 + 9 * np.exp(-((b + 30) / 13) ** 2) + 1.5 * np.exp(-((b - 4) / 15) ** 2) + 3 * np.exp(-((b - 34) / 9) ** 2) - .05 * b
    return stack(line, 58, 521, 1.2, .07, cap=6, size=(10, 9.5, 9), cut=(3, 3, 3), amp=(3.0, 1.2), towers=(3, 1.4), boulders=40, J=(.12, .05, .06), void=void, hfun=hf)
GUT = [(-575, -276), (-640, -266), (-705, -244), (-775, -236), (-845, -256), (-910, -270), (-975, -258), (-1040, -240), (-1080, -234)]
def gutline(): return curve(GUT, 12, False)
def merrin():
    line = curve([(-612, -262), (-628, -222), (-672, -196), (-742, -184), (-820, -190), (-892, -200), (-962, -196), (-1018, -206), (-1046, -240), (-1026, -286), (-968, -306), (-900, -316), (-830, -310), (-760, -300), (-690, -306), (-640, -296)]); plan = outline(line, 40, 1.5, (6, 26), 601); gl = gutline()
    def fn(x, z):
        best = np.full(x.shape, 1e9)
        for (ax, az), (bx, bz) in zip(gl[:-1], gl[1:]): ex, ez = bx - ax, bz - az; t = np.clip(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1); best = np.minimum(best, np.hypot(x - ax - ex * t, z - az - ez * t))
        return best
    gd = Grid2.of(fn, line[:, 0].min() - 40, line[:, 0].max() + 40, line[:, 1].min() - 40, line[:, 1].max() + 40, 1.5)
    tops = [(-630, -240, 40), (-690, -210, 52), (-760, -204, 58), (-830, -214, 63), (-900, -222, 56), (-970, -218, 49), (-1026, -224, 36), (-660, -286, 44), (-730, -284, 56), (-800, -286, 61), (-870, -296, 58), (-940, -294, 60), (-1000, -276, 42)]
    H2 = Grid2.of(lambda x, z: idw(tops, x, z, 3) + 4 * fbm3(flat2(x, z) / 34, 602, 3), line[:, 0].min() - 40, line[:, 0].max() + 40, line[:, 1].min() - 40, line[:, 1].max() + 40, 2.)
    def slot(x, z, cx, cz, yaw, w): a, b = local((cx, cz), yaw, x, z); return w - np.abs(a), b
    def void(x, y, z):
        P = np.stack([x, y, z], -1); w = 15.5 + .07 * y + 3.0 * n3(P, 33, 603) - 5.5 * np.exp(-((y - 45) / 9) ** 2) * step(0, 1, 1 - np.abs(x + 800) / 60); v = w - gd(x, z)
        a, b = slot(x, z, -742, -200, .18, 8.5); v = np.maximum(v, np.minimum(np.minimum(a + .12 * (y - 14), y - 13), 60 - np.abs(b)))              # a notch through the north wall
        a, b = slot(x, z, -905, -300, -.30, 9.5); v = np.maximum(v, np.minimum(np.minimum(a + .06 * y, 45 - np.abs(b)), 60 - y))                          # and one to the sea through the south wall
        for cx, cy, cz, yaw, rx, ry in ((-842, 24, -300, .15, 11, 13), (-978, 15, -210, -.2, 9, 14)): a, b = local((cx, cz), yaw, x, z); v = np.maximum(v, np.minimum((1 - np.hypot(a / rx, (y - cy) / ry)) * min(rx, ry), 46 - np.abs(b)))      # holes you can fly through
        br = np.minimum(np.minimum(7.5 - np.abs(x + 690 + .2 * (z + 250)), y - 36 - .012 * gd(x, z) * 0 + .014 * (gd(x, z) - 0) ** 2), 50 - y)                    # a bridge of rock left standing over the Gut
        ch = 13 - np.hypot(np.hypot((x + 960) * .9, (y - 41) * 1.1), (z + 262) * .62)                                                                                    # and a great block jammed in it
        return np.where((br > 0) | (ch > 0), np.minimum(v, -np.maximum(br, ch)), v)
    def base(x, y, z): return np.minimum(smin(plan(x, z) - .13 * np.maximum(y, 0) + tide(y), H2(x, z) - 1.2 - y, 3), -void(x, y, z) + tide(y) * .5)
    def soil(x, y, z): h = H2(x, z); e = np.minimum(plan(x, z) - .13 * h - 3, -void(x, y, z) - 2.6) + 1.5 * n3(np.stack([x, y, z], -1), 11, 605); return smin(e, (h - y) * .85, 3.6)
    both = Grid2(gd.x0, gd.z0, gd.cell, np.minimum(plan(*np.meshgrid(gd.x0 + np.arange(gd.a.shape[0]) * 1.5, gd.z0 + np.arange(gd.a.shape[1]) * 1.5, indexing='ij')), gd.a - 17)); lo_ = scree(both, 210, 606, r=(1.5, 4.6), out=(-1, 7))
    return pack(carve((-1066, -6, -336), (-590, 76, -160), 1.6, base, soil, seed=620, yaw=-.2, pitch=.10, roll=.05, size=(12, 11, 10), cut=(3, 3, 3), amp=(3.6, 1.4), sheet=1.8, towers=(3.2, 1.4), groove=(.55, .95, 9.), loose=lo_)), H2
def gannet():
    line = curve([(-54, -10), (-50, 16), (-34, 32), (-4, 37), (28, 34), (50, 20), (57, -4), (44, -26), (16, -34), (-18, -32), (-42, -26)]); plan = outline(line, 34, 1., (4, 18), 541)
    def hf(x, z): u = step(9, 13, -z + 2.5 * np.sin(x * .13)); return 9.2 * (1 - u) + (38 - .30 * (-z - 11) - .05 * np.abs(x - 6)) * u
    def base(x, y, z): return smin(plan(x, z) - .12 * np.maximum(y, 0) + tide(y), hf(x, z) - y, 2.)
    def soil(x, y, z): return np.where(z < -13, smin(plan(x, z) - 8, hf(x, z) - .2 - y + 1.2 * n3(flat2(x, z), 8, 543), 4), -9)
    return pack(carve((-74, -5.2, -52), (76, 48, 56), 1.25, base, soil, seed=544, yaw=.1, pitch=.30, roll=.04, size=(14, 6.5, 11), cut=(3, 2, 3), amp=(3.0, 1.2), sheet=1.5, towers=(2, 1), groove=(.5, .8, 6), loose=scree(plan, 70, 545)))
def fins(beds, lean, seed, foot=(7.5, 9.), top=19, boulders=16, cell=.8):
    """Upturned beds: thin slabs that lean toward +x. beds: (place across, thickness, height, where its point is, how fast it falls off each way)."""
    c, s = math.cos(lean), math.sin(lean)
    def base(x, y, z):
        u = x * c - y * s; d = np.full(x.shape, -40., f4)
        for u0, t, h, a0, kl, kr in beds: a = z - a0; rag = .7 * np.abs(((z * 1.0 + u0) / 2.3) % 1 - .5); d = np.maximum(d, np.minimum(t * .5 * (1 + .25 * np.sin(z * .5 + u0)) - np.abs(u - u0), (h - rag - np.where(a > 0, kr, kl) * np.abs(a) - y) * .75))
        return np.maximum(d, np.minimum((1 - np.hypot(x / foot[0], z / foot[1])) * min(foot) + tide(y) * .5, .7 + .5 * np.sin(x * .7) * np.sin(z * .6) - y))
    ring_ = outline(curve(ring(1, 12, seed, .1)) * [foot[0], foot[1]], 16, 1., (1, 4), seed); hx = max(foot[0] + 4, max(b[0] / c + b[2] * s / c for b in beds) + 4)
    return pack(carve((-foot[0] - 7, -5.2, -foot[1] - 7), (hx, top, foot[1] + 7), cell, base, None, seed=seed, yaw=.06, pitch=.05, roll=-lean, size=(2.7, 6.5, 5.2), cut=(2, 2, 2), amp=(.75, .45), sheet=.35, warp=(1.1, .35), towers=(.9, .5), groove=(.45, .22, 2.6), loose=scree(ring_, boulders, seed + 5, r=(.8, 2.2), out=(-1, 5))))
MODELS = {   # single rocks used several times: outline, height and how they are broken
    'sk0': (14, 17, dict(pts=ring(14, 9, 801, .24), seed=811, cap=99, lean=(.35, -.2), size=(7.5, 6, 7), cut=(2, 2, 2), amp=(2.4, 1.1), towers=(3, 1.2), boulders=34, J=(.7, .30, .1))),
    'sk1': (18, 29, dict(pts=ring(18, 10, 802, .2, .8), seed=822, cap=6, lean=(.2, .1), size=(9, 8, 8), towers=(5, 1.5), boulders=36, J=(.2, .12, -.1))),
    'sk2': (12, 12, dict(pts=ring(12.5, 9, 803, .3, 1.25), seed=833, cap=99, lean=(-.35, .25), size=(6.5, 4.5, 6), cut=(2, 2, 2), amp=(2.0, 1.0), towers=(2.4, 1), boulders=30, J=(1.1, -.34, .12))),
    'sk3': (19, 37, dict(pts=ring(19, 10, 804, .17, .85), seed=844, cap=6.5, lean=(.12, -.1), towers=(6, 1.8), boulders=30, J=(.5, .04, .06))),
    'th0': (7.5, 15, dict(fins=dict(beds=[(-.6, 2.3, 16., .4, .95, 2.9), (-3.6, 1.8, 10.5, -2.2, 1.9, 1.15), (2.0, 1.7, 9.5, 2.6, 1.0, 2.4), (-6.0, 1.5, 5.6, 1.5, .8, 1.5), (4.3, 1.4, 5.0, -1.8, 1.4, .9)], lean=.46, seed=855))),
    'th1': (7, 10, dict(fins=dict(beds=[(-1.2, 1.9, 10.8, -1.6, 2.3, .85), (1.4, 1.6, 8.2, 1.8, .8, 1.9), (-3.8, 1.7, 6.8, 1.0, 1.2, 1.6), (3.6, 1.3, 4.6, -.6, .9, .9)], lean=.62, seed=866, foot=(7, 8.2), top=14, boulders=18))),
    'mbase': (17, 8.6, dict(pts=ring(18, 10, 807, .16), seed=877, cap=99, size=(8, 5, 7), cut=(2, 2, 2), amp=(2.2, 1.0), towers=(1.2, .8), boulders=44, J=(.3, .05, .04), hfun=lambda x, z: 8.6 - 2.6 * step(9, 15, np.hypot(x, z)))) }
def model(k):
    m = model_(k); return m if MODELS[k][2].get('cap', 99) < 90 else dict(m, turf=0 * m['turf'])     # nothing grows on the low ones: the sea goes over them
def model_(k): r, H, o = MODELS[k]; o = dict(o); return fins(**o['fins']) if 'fins' in o else pack(stack(o.pop('pts'), H, o.pop('seed'), **o))
