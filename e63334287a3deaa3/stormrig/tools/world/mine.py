"""Wheal Sorrow, the mine of chapters 1 and 2: rooms and drifts carved out of rock, timbered, piped, lit and full of stolen
things. Writes the raw pieces for pack.mjs, and mine.json / mine.map.webp / mine.la.webp / mine.lb.webp (collision, places,
lamps, the baked light).      python mine.py <raw folder> <out folder> [quick]"""
import sys, time
from bits import *
import geo
from shapely.geometry import Polygon, LineString, Point, box as rect
from shapely.ops import unary_union
import shapely
from scipy import ndimage as nd
from PIL import Image
RAW, OUT = sys.argv[1], sys.argv[2]; QUICK = len(sys.argv) > 3; W = World('mine'); T0 = time.time(); g = np.random.default_rng(4)
def say(*a): print('%5.1fs' % (time.time() - T0), *a, flush=True)

# ---------------------------------------------------------------- the plan: open ground, its roof height, how arched it is
R_ = []                                                   # (shape, roof, arch)
def room(x0, z0, x1, z1, h, arch=1.2, r=1.2): s = rect(x0, z0, x1, z1).buffer(-r).buffer(r); R_.append((s, h, arch)); return s
def drift(pts, w, h, arch=.9): s = LineString(pts).buffer(w / 2, cap_style=2, join_style=1); R_.append((s, h, arch)); return s
HAUL = [tuple(p) for p in smooth([(10, -26.5), (10, -14), (9.6, -2), (9.4, 8), (11, 20), (10.4, 30), (10, 40)], 10)[:, :2]] if False else None
def curve(pts, n=8): return [tuple(p[[0, 2]]) for p in smooth([(x, 0, z) for x, z in pts], n)]
HAUL = curve([(10, -27), (10, -14), (9.4, -2), (9.2, 8), (10.8, 20), (10.4, 30), (10, 43)])
room(-13, -4, 1, 8, 4.7); room(-16.2, 4.6, -11.5, 10, 3.0, .8, .8); drift(HAUL, 4.6, 3.9); drift([(0, 2), (9, 2)], 3.9, 3.5)
room(-25, 17.4, -8, 32.5, 6.8); drift(curve([(-8.8, 25.5), (-1, 26.4), (10, 25)]), 3.6, 3.3)
drift(curve([(-14.4, 9), (-15.6, 13), (-17, 18.5)]), 2.0, 2.35, .5)
room(21.5, 17.5, 37, 32.5, 6.4); drift(curve([(10, 24.5), (16, 24.6), (22.5, 25)]), 3.6, 3.3)
drift(curve([(31.5, 18.5), (33, 12.6), (31, 7)]), 2.6, 2.8)
R_.append((Polygon([(22, -5), (25, -8.6), (32, -9), (39, -7), (41.5, -1), (40.5, 5), (36, 8.4), (28, 8), (23, 5.4)]).buffer(.6), 6.0, 2.0)); drift(curve([(9.4, -3), (15, -2), (23, -1)]), 3.4, 3.2)
room(21.5, -28.5, 37, -16.5, 3.9); drift([(10, -22.5), (22.5, -22.5)], 3.4, 3.1); drift(curve([(31.6, -17.5), (33, -12.6), (32, -8)]), 2.4, 2.7)
drift(curve([(-.3, -3.2), (1.0, -6.0), (4.2, -6.4), (9.4, -4.9)]), 2.0, 2.35, .5)   # the old drain: from beside the forge to across from the dive store
room(-10.5, -31, 2.5, -18, 4.5); drift([(10, -24), (1.5, -24)], 3.2, 3.1); drift(curve([(-7.6, -19), (-9.4, -11.6), (-8.2, -3)]), 2.0, 2.35, .5)
STOPE = Polygon([(10 + 20 * math.cos(a) * (1 + .05 * math.sin(3 * a)), 58.5 + 17 * math.sin(a) * (1 + .06 * math.cos(2 * a + 1))) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]); R_.append((STOPE, 15., 5.))
SHAFT = Point(10, 63.5).buffer(4.6)
OPEN = unary_union([s for s, _, _ in R_])

# ---------------------------------------------------------------- carve it
C = .42 if not QUICK else .7; X0, Y0, Z0 = -29., -4., -35.; NX, NY, NZ = int(75 / C), int(56 / C), int(116 / C); gx, gz = np.meshgrid(X0 + np.arange(NX) * C, Z0 + np.arange(NZ) * C, indexing='ij')
f2 = 1. / C; EDT = lambda m: nd.distance_transform_edt(m) * C - nd.distance_transform_edt(~m) * C
def mask(s): return shapely.contains_xy(s, gx, gz)
dist = np.full(gx.shape, -30.); roof = np.full(gx.shape, -50.)
for s, h, a in R_: d = EDT(mask(s)); r = h - a * np.clip(1 - d / 2.2, 0, 1.4) ** 2; roof = np.where(d > -1, np.maximum(roof, r), roof); dist = np.maximum(dist, d)
roof = np.where(roof < -10, 2.5, roof); roof = nd.gaussian_filter(roof, .8)
POOL = Polygon([(31.5, -4.2), (36, -5.6), (39.6, -3), (39.4, 2.4), (35.5, 5.4), (31.6, 4.4), (30.6, 0)]); pd = EDT(mask(POOL)); floor = .06 * fbm3(np.stack([gx / 3, gx * 0, gz / 3], -1), 3, 3); floor = floor - np.clip(pd / 1.1 + .15, 0, 1) * 2.4
sd = EDT(mask(SHAFT)); y = (Y0 + np.arange(NY) * C)[None, :, None]; D = np.maximum.reduce([np.broadcast_to(-dist[:, None, :], (NX, NY, NZ)), np.broadcast_to(y - roof[:, None, :], (NX, NY, NZ)), np.broadcast_to(floor[:, None, :] - y, (NX, NY, NZ))]).copy(); hole = np.maximum(-sd[:, None, :], 9 - y); D = np.minimum(D, np.broadcast_to(hole, D.shape))
near = np.abs(D) < 1.3; I = np.argwhere(near); P = np.column_stack([X0 + I[:, 0] * C, Y0 + I[:, 1] * C, Z0 + I[:, 2] * C]); up = np.clip((P[:, 1] - .15) / .8, 0, 1); n1 = fbm3(P / 2.7, 5, 3); n2 = np.abs(noise3(P / 1.15, 9)); st = np.abs((P[:, 1] * .55 + P[:, 0] * .16 + n1 * .6) % 1 - .5) * 2     # strata: ledges that dip to the east
D[near] += up * (.62 * n1 + .42 * (.35 - n2) + .20 * (st - .5)) + (1 - up) * .0
D[:2] = D[-2:] = 5; D[:, :2] = 5; D[:, :, :2] = D[:, :, -2:] = 5; D[:, -2:] = np.where(sd[:, None, :] > 0, -5, 5)
v, n, t = nets(D, (X0, Y0, Z0), C); cen = v[t].mean(1); keep = cen[:, 1] < Y0 + (NY - 3) * C; t = t[keep]; say('rock', len(v), len(t))
# loose bits of rock floating in the air (noise islands) go
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
k, lab = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(len(v),) * 2), False); big = np.bincount(lab).argmax(); t = t[lab[t[:, 0]] == big]
# where a body fits, and how high the roof is there
air = D < 0; yy = Y0 + np.arange(NY) * C; lo, hi = np.searchsorted(yy, .35), np.searchsorted(yy, 1.75); free = air[:, lo:hi].all(1); lb, k = nd.label(free); free = lb == lb[int((10 - X0) / C), int((10 - Z0) / C)]
ceil = np.full(free.shape, 50.)
for j in range(NY - 1, hi - 1, -1): ceil = np.where(~air[:, j], yy[j] - C * .5, ceil)
floorm = floor
G = .5; mx, mz = np.meshgrid(np.arange(X0, X0 + 75, G), np.arange(Z0, Z0 + 116, G), indexing='ij'); smp = lambda a, o=1: nd.map_coordinates(a.astype(float), [(mx - X0) / C, (mz - Z0) / C], order=o, mode='nearest'); wall = smp(EDT(free)) - .12; CE, FL = smp(np.where(free, ceil, 2.4)), smp(floorm)

def fl(x, z): return float(nd.map_coordinates(floor, [[(x - X0) / C], [(z - Z0) / C]], order=1)[0])
def side(x, z, ang, h=1.6):
    """Walk from x, z in a direction until the wall at height h: the place, its distance."""
    for s in np.arange(0, 14, .05):
        q = (x + math.sin(ang) * s, z + math.cos(ang) * s); i, j, k_ = int((q[0] - X0) / C + .5), int((h - Y0) / C + .5), int((q[1] - Z0) / C + .5)
        if D[i, j, k_] > -.02: return q[0], q[1], s
    return q[0], q[1], 14

# ---------------------------------------------------------------- timber, rails, pipes, lamps along the drifts
WARM = (1, .62, .28); LAMPS = []
def lampat(x, y, z, k=1., col=WARM, r=9., hang=.0, show=True, **kw):
    if show: W.add(lampcage(1., col).at(x, y, z), *( [tube([(x, y, z), (x, y + hang, z)], .008, 4, PLATE, BLACK, caps=False)] if hang else []))
    W.lamp(x, y - .2, z, col, k, r, show=1 if show else 0, **kw)
def props_along(path, w, h, every=3.8, start=1.6, skip=(), lag=.5):
    P_ = np.array(path); S = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P_, axis=0), axis=1))]; k = 0; at = [(float(np.interp(s, S, P_[:, 0])), float(np.interp(s, S, P_[:, 1]))) for s in np.arange(start, S[-1] - .6, every)]
    held = lambda q: q < len(at) and not any(abs(at[q][0] - a) < c and abs(at[q][1] - b) < c for a, b, c in skip)   # boards overhead lie on two sets: none where the next one is missing
    for no, s in enumerate(np.arange(start, S[-1] - .6, every)):
        x, z = np.interp(s, S, P_[:, 0]), np.interp(s, S, P_[:, 1]); e = .4; yaw = math.atan2(np.interp(s + e, S, P_[:, 0]) - np.interp(s - e, S, P_[:, 0]), np.interp(s + e, S, P_[:, 1]) - np.interp(s - e, S, P_[:, 1]))
        if any(abs(x - a) < c and abs(z - b) < c for a, b, c in skip): continue
        W.add(timberset(w, h).at(x, 0, z, yaw)); c, s_ = math.cos(yaw), math.sin(yaw)
        for q in (-1, 1): W.solid(x + c * q * (w / 2 + .02), z - s_ * q * (w / 2 + .02), -.2, h, .14, .14, yaw, mat='wood', nocol=0)
        if g.random() < lag:
            for q in np.arange(-w / 2 + .2, w / 2, .24):
                if g.random() < .8:
                    b = box(.20, .04, every + .3, PLANKS, tone(g.uniform(.5, .8), 1.05, .95, .82), bev=.006, grain=2); dy, r1, r2 = g.normal() * .02, g.normal() * .02, g.normal() * .06
                    if held(no + 1): ax, az = at[no + 1]; W.add(b.at((x + ax) / 2 + c * q, h + .27 + dy, (z + az) / 2 - s_ * q, math.atan2(ax - x, az - z), r1 * .3, r2))
        k += 1
JUN = [(9.4, 2, 2.2), (10.6, 25, 2.2), (9.6, -2.8, 2.0), (10, -22.8, 2.2), (10, 36.6, 1.3)]
props_along(HAUL, 3.7, 3.1, 3.9, 1.4, JUN); props_along([(1.4, 2), (7.6, 2)], 3.2, 2.85, 3.2, 1.2); props_along(curve([(-8, 25.6), (-1, 26.4), (8, 25.1)]), 2.9, 2.75, 3.6, 1.2); props_along(curve([(13, 24.5), (16, 24.6), (21.6, 25)]), 2.9, 2.75, 3.6, .8); props_along(curve([(12, -2.5), (15, -2), (22, -1)]), 2.8, 2.7, 3.6, 1.); props_along([(12.4, -22.5), (21.5, -22.5)], 2.8, 2.6, 3.6, 1.); props_along([(7.6, -24), (2, -24)], 2.7, 2.6, 3.2, 1.)
W.add(rails(HAUL + [(10, 47), (10, 53)])); W.add(rails(curve([(10.6, 19), (11.6, 23), (14.4, 24.6), (18, 24.7), (25, 25)])))
for z in (-25, -9.5, 13.5, 32.4): # pools of lamplight with dark between them: the drift is crossed from shadow to shadow
    x = np.interp(z, [p[1] for p in HAUL], [p[0] for p in HAUL]); lampat(x + .3, 2.95, z, .95, r=8.5)
lampat(9.3, 2.95, 2.6, 1.0, r=8); lampat(4.6, 2.7, 2, .8, r=7); lampat(-1, 2.55, 26.4, .8, r=7.5); lampat(17.4, 2.6, 24.6, .8, r=7.5); lampat(16.6, 2.5, -1.9, .7, r=7); lampat(16.4, 2.4, -22.5, .75, r=7); lampat(4.8, 2.4, -24, .6, r=6.5)
W.add(pipe([(7.6, 2.5, -27), (7.7, 2.5, -14), (7.1, 2.55, -5), (7.0, 2.55, -.4)], .09, 9, RUST, tone(.8), flange=3.2), pipe([(12.4, .55, 7), (12.9, .55, 14), (13.4, .55, 21)], .11, 9, RUST, tone(.7), flange=3))

# ---------------------------------------------------------------- the workshop: the bench, the broken engine part, the horn, a hidden corner
def b_solid(x, z, sx, sz, h, yaw=0, y0=0, **k): W.solid(x, z, y0, y0 + h, sx / 2, sz / 2, yaw, **k)
bx, _, _ = side(-10, 1.6, -math.pi / 2, 1.0); bx = max(bx, -13.2) + .62
W.add(bench(3.0, .9, .94).at(bx, 0, 1.6, math.pi / 2), vice().at(bx + .1, .94, .55, math.pi / 2), tools(2.4, 3).at(bx - .5, 1.35, 1.6, math.pi / 2)); b_solid(bx, 1.6, .9, 3.0, .94, mat='wood')
W.add(box(.34, .10, .24, PAINT, BRASS, bev=.02).at(bx - .1, .99, 2.4, 1.2), box(.5, .012, .36, PLASTER, paint(0xb9ab8c), bev=0).at(bx + .08, .948, 1.75, 1.7), cyl(.05, .12, seg=10, lay=PAINT, tint=CREAM).at(bx - .2, .94, 2.72), coil(.12, 3, .012).at(bx - .1, .94, .15), stool().at(bx + 1.5, 0, 3.4)); lampat(bx + .35, 2.7, 1.6, .85, r=6.5, hang=1.2)
W.spot('bench', bx + .82, 1.6, -math.pi / 2); W.add(horn().at(bx - .30, 1.62, 3.72, math.pi / 2 + .25)); W.spot('horn', bx + .3, 3.72, -math.pi / 2, 1.62)
@own(16)
def stormcoil(): # a storm engine's heart, stopped for good: copper as thick as a thumb, turn on turn round an iron core the size of a cow; one stretch is burnt black, one turn has sprung; in a timber cradle, its cable cut
    q = np.random.default_rng(11); IR = tone(.34, 1, .98, .95); LA = paint(0xc8703e); o = [lathe([(.36, -1.1), (.51, -1.1), (.51, 1.1), (.36, 1.1)], 24, PLATE, tone(.14))]
    for y_ in np.arange(-.95, .97, .070):
        b = math.exp(-((y_ - .36) / .17) ** 2); c = np.array(LA) * (1 - b) * q.uniform(.80, 1.06) + np.array(paint(0x17141a)) * b + np.array(paint(0x4a3c58)) * b * (1 - b) * .9; o.append(lathe([(.505, y_ - .034), (.560, y_ - .024), (.580, y_), (.560, y_ + .024), (.505, y_ + .034)], 26, PLATE if b < .4 else PAINT, c, sharp=80))
    for y_ in (-.72, -.16, .78): o.append(lathe([(.562, y_ - .056), (.592, y_ - .046), (.590, y_), (.592, y_ + .046), (.562, y_ + .056)], 26, PLASTER, paint(0x6e5c40), sharp=60))   # bands of tarred tape
    o.append(tube([(math.cos(a) * (.60 + .11 * max(0, math.sin(a * .5 + .3)) ** 6), .30 + .05 * math.sin(a), math.sin(a) * (.60 + .11 * max(0, math.sin(a * .5 + .3)) ** 6)) for a in np.linspace(0, 6.1, 26)], .021, 6, PAINT, paint(0x2a1d1c)))
    for s in (-1, 1): # the end plates, ribbed and bolted, and the shaft in its bearings
        o += [lathe([(.06, 1.06), (.70, 1.06), (.735, 1.08), (.735, 1.150), (.70, 1.170), (.47, 1.170), (.45, 1.150), (.23, 1.150), (.21, 1.215), (.15, 1.235), (.06, 1.235)], 26, PLATE, IR, sharp=40).rot(euler(0, 0 if s > 0 else math.pi, 0))] + [box(.030, .055, .24, PLATE, IR, bev=.004).at(0, 0, .345).rot(rotY(a)).at(0, s * 1.170, 0) for a in np.arange(8) / 8 * 2 * math.pi] + [cyl(.021, .030, seg=6, lay=PLATE, tint=tone(.6)).at(math.cos(a) * .63, 1.165 if s > 0 else -1.195, math.sin(a) * .63) for a in np.arange(10) / 10 * 2 * math.pi]
    o += [cyl(.055, 2.98, seg=12, lay=PLATE, tint=tone(.8), bev=.01).at(0, -1.47, 0)] + [lathe([(.05, y_), (.125, y_), (.125, y_ + .030), (.05, y_ + .030)], 18, PAINT, c) for y_, c in ((1.245, BRASS), (1.275, BLACK), (1.305, BRASS))]
    c = join(o).rot(rotX(math.pi / 2)).at(0, 1.12, 0); fr = [beam((s * .55, 0, z_), (s * .12, .52, z_), .13, lay=TIMBER, tint=DK) for s in (-1, 1) for z_ in (-.8, .8)] + [box(1.5, .16, .2, TIMBER, W1).at(0, .08, z_) for z_ in (-.8, .8)] + [box(.2, .14, 2.3, TIMBER, W1).at(s * .6, .22, 0) for s in (-1, 1)]
    for z_ in (-1.40, 1.40): fr += [box(.24, .11, .10, PLATE, IR, bev=.02).at(0, 1.08, z_), box(.17, .09, .09, PAINT, BRASS, bev=.02).at(0, 1.16, z_)] + [beam((s * .38, 0, z_), (s * .08, 1.04, z_), .07, .06, PLATE, IR) for s in (-1, 1)] + [cyl(.012, .05, seg=6).at(s * .075, 1.19, z_) for s in (-1, 1)]
    fr += [box(.13, .07, 2.42, TIMBER, DK, bev=.01).at(0, 1.90, 0)] + [box(.15, .05, .05, PLATE, IR, bev=.006).at(0, 1.95, z_) for z_ in (-1.1, 1.1)] + [join([lathe([(0, 0), (.040, 0), (.058, .012), (.058, .030), (.036, .042), (.052, .054), (.052, .072), (.032, .084), (.045, .096), (.043, .115), (.020, .125), (.018, .155), (0, .158)], 12, PAINT, paint(0x8d8674), sharp=50), cyl(.024, .018, seg=6, lay=PAINT, tint=BRASS).at(0, .150, 0)]).at(0, 1.93, z_) for z_ in (-.42, 0, .42)]
    fr += [tube([(.0, 2.09, z_), (.10 * s, 2.10, z_ + .03), (.30 * s, 1.92, z_ + .06), (.42 * s, 1.58, z_ + .02)], .013, 5, PAINT, BLACK) for s, z_ in ((1, -.42), (-1, 0), (1, .42))]
    fr += [box(.05, .10, .10, PAINT, BLACK, bev=.008).at(.17, 1.12, 1.29), tube(smooth([(.18, 1.10, 1.29), (.36, .96, 1.34), (.50, .40, 1.44), (.60, .05, 1.60), (1.0, .030, 1.95), (1.35, .030, 1.72), (1.20, .035, 1.40), (.95, .040, 1.58), (1.12, .055, 1.90), (1.52, .030, 1.98)], 3), .026, 6, PAINT, BLACK), cyl(.014, .07, seg=6, lay=PLATE, tint=LA).rot(rotX(math.pi / 2)).at(0, 0, 0).rot(rotY(1.35)).at(1.53, .030, 1.98)]; return join([c] + fr)
W.add(stormcoil().at(-5.2, 0, 4.9, .5)); W.solid(-5.2, 4.9, 0, 1.85, .72, 1.3, .5, mat='metal'); W.spot('coil', -5.2, 4.9, .5, 1.1); W.lamp(-5.2, 2.0, 4.9, (.42, .62, 1.), .35, 6, show=0); W.add(tub(load=None).at(-1.9, 0, 6.6, 1.3)); b_solid(-1.9, 6.6, .8, 1.5, 1, 1.3, mat='metal')
g.random(64)
@own(2)
def forge(): # a smith's hearth, front toward +Z: brick with an iron rim, cinders, a heap of coals dark on top and hot underneath, an iron left in it; tongs on the rim, a fan to turn by hand, a hood
    from bits import t_tongs, t_hammer; q = np.random.default_rng(31); SO = tone(.42, 1, .97, .93); F_ = glow(1, .16, .014)
    o = [prism([(-.8, -.6), (.8, -.6), (.8, .6), (-.8, .6)], 0, .775, BRICK, side=BRICK), poly([(-.78, -.58), (.78, -.58), (.78, .58), (-.78, .58)], .786, GRAVEL, tone(.16))] + [box(1.70, .085, .055, PLATE, SO, bev=.008).at(0, .795, s * .612) for s in (-1, 1)] + [box(.055, .085, 1.24, PLATE, SO, bev=.008).at(s * .822, .795, 0) for s in (-1, 1)] + [cyl(.014, .012, seg=6, lay=PLATE, tint=tone(.7)).rot(OUT_).at(x, .795, .640) for x in np.linspace(-.76, .76, 7)]
    o += [box(.46, .36, .03, PLATE, SO, bev=.006).at(.22, .29, .605), box(.36, .27, .012, PAINT, paint(0x050505), bev=0).at(.22, .29, .618), lathe([(.30, 0), (.18, .045), (0, .075)], 12, GRAVEL, tone(.75, 1, .98, .95)).scale([1, 1, .55]).at(.22, 0, .74)]      # the ash hole
    for i in range(150): a, r_ = q.uniform(0, 6.283), .30 + .5 * q.random() ** 1.3; o.append(lump(q.uniform(.012, .040), i, GRAVEL, tone(q.uniform(.10, .34))).at(np.clip(math.cos(a) * r_ * 1.25, -.75, .75), .798, np.clip(math.sin(a) * r_, -.55, .55)))
    o.append(lathe([(.31, .78), (.27, .835), (.19, .880), (.10, .905), (0, .912)], 16, PLASTER, glow(1, .15, .010)).lit(.20).at(.02, 0, -.04))
    for r_, n_, y_ in ((.325, 24, .800), (.270, 21, .842), (.210, 17, .876), (.150, 13, .902), (.090, 8, .918), (.035, 4, .926)):
        for i in range(n_):
            a = (i + q.uniform(-.25, .25)) / n_ * 6.283; m = lump(q.uniform(.036, .050), 100 + i + n_ * 9, GRAVEL, tone(q.uniform(.07, .16)), .8); o.append((m.copy(c=np.tile(F_, (len(m.v), 1)), l=np.full(len(m.v), PLASTER)).lit(q.uniform(.03, .14)) if q.random() < .28 else m).at(.02 + math.cos(a) * r_, y_, -.04 + math.sin(a) * r_))
    P_ = [V(.04, .895, -.02), V(.07, .885, .13), V(.10, .872, .27), V(.17, .850, .98)]; o += [beam(P_[0], P_[1], .034, .016, PLASTER, glow(1, .56, .18), bev=.003).lit(.75), beam(P_[1], P_[2], .034, .016, PLASTER, glow(1, .20, .025), bev=.003).lit(.42), beam(P_[2], P_[3], .034, .016, PLATE, tone(.30), bev=.003)]
    o += [m.at(-.52, .770, .648) for m in t_tongs()[2]] + [m.at(-.68, .770, .648) for m in t_hammer()[2]] + [tube([(-.37, .770, .650), (-.37, .20, .665)], [.006, .008], 5, PLATE, tone(.4)), tube([(-.37, .775, .650), (-.39, .800, .650), (-.41, .775, .650)], .006, 5, PLATE, tone(.4))]
    o += [lathe([(.855, 1.735), (.875, 1.735), (.875, 1.800), (.850, 1.800), (.30, 2.35), (.24, 2.42), (.24, 3.18), (.265, 3.18), (.265, 3.26), (.24, 3.26), (.24, 4.6)], 12, RUST, tone(.5), sharp=30).at(0, 0, -.05), lathe([(.22, 4.6), (.22, 2.4), (.28, 2.33), (.835, 1.79), (.855, 1.735)], 12, GRAVEL, tone(.05), sharp=30).at(0, 0, -.05)] + [beam((s * .80, .83, -.58), (s * .63, 1.79, -.55), .045, .02, PLATE, SO) for s in (-1, 1)]
    fan = [lathe([(0, -.055), (.195, -.055), (.215, -.042), (.215, .042), (.195, .055), (0, .055)], 20, PAINT, GREEN, sharp=40).rot(LIE), lathe([(0, .055), (.05, .055), (.05, .085), (0, .085)], 10, PAINT, BLACK).rot(LIE), box(.10, .10, .30, PAINT, GREEN, bev=.01).at(0, .165, -.13), tube([(-.02, .165, -.26), (-.12, .160, -.30), (-.26, .120, -.30)], .042, 8, PLATE, SO)] + [beam((0, -.12, s * .10), (0, -.56, s * .20), .05, .03, PLATE, SO) for s in (-1, 1)] + [box(.10, .03, .52, PLATE, SO, bev=.004).at(0, -.545, 0), tube([(.07, 0, 0), (.13, 0, 0), (.13, .10, .11)], .011, 6, PLATE, SO), cyl(.017, .10, seg=8, lay=TIMBER, tint=ASH, bev=.004).rot(LIE).at(.13, .10, .11)]
    return join(o + [m.at(1.03, .56, -.06) for m in fan])
W.add(forge().at(-3.4, 0, -2.7)); b_solid(-3.4, -2.7, 1.6, 1.2, .85, mat='stone'); W.solid(-2.38, -2.78, 0, .85, .19, .26, mat='metal'); W.add(pail().at(-2.42, 0, -1.72, .7)); W.solid(-2.42, -1.72, 0, .46, .2, .2, mat='wood'); W.lamp(-3.4, 1.15, -2.7, (1, .36, .08), .55, 6, show=0, fire=1); W.spot('forge', -3.4, -2.7, 0, .9)
W.add(join([box(.18, .16, .5, PLATE, tone(.8), bev=.03).at(0, .68, 0), box(.12, .16, .26, PLATE, tone(.7), bev=.02).at(0, .52, 0), box(.24, .10, .34, PLATE, tone(.7), bev=.02).at(0, .42, 0), cyl(.24, .38, .22, seg=12, lay=TIMBER, tint=W1, bev=.02)]).at(-5.4, 0, -1.6, .6)); W.solid(-5.4, -1.6, 0, .76, .22, .22, mat='metal')
W.add(rack(2.0, 1.95, .45, 4, seed=2).at(-9.9, 0, -3.35, .05), crate(.8).at(.42, 0, -1.0, .2), crate(.62).at(.38, .69, -.95, .6), barrel().at(-1.95, 0, -3.25), sack().at(-1.45, 0, -3.35, .4)); b_solid(-9.9, -3.35, 2.0, .45, 1.95, .05, mat='wood'); b_solid(.42, -1.0, .85, .85, 1.2, .2, mat='wood'); W.solid(-1.95, -3.25, 0, .88, .28, .28, mat='wood')
# the corner behind the canvas: where the Kettle gets built
def canvas(w, h, seed=0): # an old sail hung on iron rings, its top edge on y = 0: it sags between the rings, no two folds alike, they run together and slant toward the foot; patched, a rope sewn into the hem; darker the deeper a fold is, on either side
    c = np.array(paint(0x8f8160)); q = np.random.default_rng(seed); nx, ny = 61, 20; X = np.linspace(0, 1, nx)[None]; Y = np.linspace(0, 1, ny)[:, None]; p = q.uniform(0, 6.283, 8); RI = 6
    u = X + Y * (.035 * np.sin(5.1 * X + p[0]) + .02) + .012 * np.sin(9 * Y + p[1]) * Y; F1 = np.sin(2 * math.pi * (5.2 * u + .55 * np.sin(6.283 * (u * 1.15) + p[2]))); F2 = np.sin(2 * math.pi * (11.3 * u + .4 * np.sin(6.283 * (u * 1.9 + .2 * Y)) ) + p[3]); amp = (.55 + .45 * np.sin(6.283 * u * 1.7 + p[4])) * (.35 + .65 * Y ** .8)
    k = np.sign(F1) * np.abs(F1) ** .8 * amp + .28 * F2 * (1 - .75 * Y) * (.6 + .4 * np.sin(4 * u + p[5])); sag = .075 * np.abs(np.sin(math.pi * X * RI)) ** 1.5 * (1 - Y) ** 2; hem = 1 - .035 * (1 + np.sin(6.283 * X * 1.3 + p[6])) - .012 * F1
    P_ = np.stack([(X - .5) * w * (.90 + .10 * Y) + .02 * F2 * Y * .5 + 0 * Y, -sag - Y * h * hem, .088 * k], -1); d = np.clip(.5 + .62 * k, 0, 1); f = folded(P_, c, PLASTER, dark=1.45 * (1 - d) ** 1.3); b = folded(P_, c, PLASTER, dark=1.45 * d ** 1.3); low = np.clip(.55 + (f.v[:, 1:2] + h) * .8, .55, 1) * (.86 + .14 * np.repeat(np.sin(np.linspace(0, 9, ny) + p[7]), nx)[:, None]); f = f.copy(c=f.c * low); b = b.copy(c=b.c * low, n=-b.n, t=b.t[:, ::-1])
    if f.n[len(f.n) // 2, 2] < 0: f, b = f.copy(n=-f.n, t=f.t[:, ::-1]), b.copy(n=-b.n, t=b.t[:, ::-1])
    o = [f, b, tube(P_[-1] + [0, .006, 0], .013, 5, TIMBER, tone(.6))] + [tube([(P_[0, int(round(i / RI * (nx - 1))), 0] + math.cos(a) * .010, .030 + math.sin(a) * .044, P_[0, int(round(i / RI * (nx - 1))), 2] * .5 + math.cos(a) * .044) for a in np.linspace(0, 6.283, 11)], .0045, 4, PLATE, tone(.5), caps=False) for i in range(RI + 1)]
    for j0, j1, i0, i1, t_ in ((8, 13, 33, 44, 1.10), (13, 17, 10, 18, .72)): # two patches, and the big stitches round them
        S_ = P_[j0:j1, i0:i1]; dy, dx = np.gradient(S_, axis=0), np.gradient(S_, axis=1); N_ = unit(np.cross(dx, dy)); N_ = np.where(N_[..., 2:] < 0, -N_, N_); m = folded(S_ + N_ * .006, c * t_, PLASTER, dark=1.45 * (1 - d[j0:j1, i0:i1]) ** 1.3); o.append(m if m.n[0, 2] > 0 else m.copy(n=-m.n, t=m.t[:, ::-1]))
    return join(o + [rope((w * .46, .02, .03), (w * .49, -1.25, .09), .011, .0, 6)])
W.add(tube([(-11.6, 2.55, 4.3), (-11.5, 2.6, 8.6)], .03, 6, RUST), canvas(1.8, 2.47, 2).at(-11.54, 2.555, 7.5, math.pi / 2)); W.solid(-11.55, 7.5, 0, 2.5, .06, .85, mat='cloth', nocol=0)
W.spot('stand', -14.2, 7.2, math.pi / 2); W.spot('standAt', -12.9, 7.1, -math.pi / 2); lampat(-13.6, 2.35, 5.7, .5, r=5); W.add(box(1.5, .10, 1.5, PLANKS, DK, bev=.02).at(-14.2, .05, 7.2), beam((-15.2, 0, 6.4), (-15.2, 2.3, 6.4), .12, lay=TIMBER), beam((-15.2, 0, 8.0), (-15.2, 2.3, 8.0), .12, lay=TIMBER), beam((-15.2, 2.25, 6.2), (-15.2, 2.25, 8.2), .14, lay=TIMBER), chain((-15.1, 2.2, 6.8), (-14.6, 1.75, 7.0)), chain((-15.1, 2.2, 7.6), (-14.6, 1.75, 7.4)))
W.moving('gate', (1.75, 0, 2), bars(3.5, 2.75, .14, .017).rot(rotY(math.pi / 2)), box(.1, .35, .28, PAINT, BLACK).at(0, 1.05, .1)); W.spot('gate', 1.75, 2, math.pi / 2)

# ---------------------------------------------------------------- the boiler house
def boiler(): # a Cornish boiler lying on brick, fire doors toward +Z
    r, Ln = 1.35, 6.2; b = [lathe([(0, -.0), (r - .06, 0), (r, .06), (r, Ln - .06), (r - .06, Ln), (0, Ln)], 28, PLATE, tone(.8)).rot(rotX(math.pi / 2)).at(0, 1.75, -Ln)] + [lathe([(r + .002, y_ - .06), (r + .025, y_ - .06), (r + .025, y_ + .06), (r + .002, y_ + .06)], 28, RUST, tone(.8)).rot(rotX(math.pi / 2)).at(0, 1.75, -Ln) for y_ in (.15, 1.6, 3.1, 4.6, Ln - .15)]
    b += [slab(-1.75, 0, -Ln, -1.0, 1.75, 0, BRICK), slab(1.0, 0, -Ln, 1.75, 1.75, 0, BRICK), slab(-1.75, 0, -.35, 1.75, .55, .1, BRICK)] + [join([lathe([(.0, 0), (.30, 0), (.33, .02), (.33, .06), (.29, .07), (0, .06)], 16, PAINT, BLACK).rot(rotX(math.pi / 2)), Mesh(*disc(.20, .072), lay=PLASTER, tint=glow(1, .30, .05)).lit(.9)] + [box(.40, .035, .02, PLATE, tone(.5), bev=0).at(0, y_, .085) for y_ in np.arange(-.15, .2, .075)] + [box(.10, .05, .04, PLATE).at(-.36, 0, .05)]).at(s * .55, 1.35, 0) for s in (-1, 1)]
    b += [cyl(.34, .5, seg=16, lay=PLATE, tint=tone(.8), bev=.03).at(0, 3.0, -2.0), pipe([(0, 3.4, -2.0), (0, 4.4, -2.0), (0, 4.4, -7.4)], .16, 12, RUST, tone(.8), flange=1.6), valve(.16).rot(rotX(-math.pi / 2)).at(.0, 3.75, -1.2), pipe([(0, 3.2, -1.2), (0, 3.72, -1.2)], .05), gauge(.13).at(0, 2.55, .06), pipe([(-1.0, 2.6, .05), (-1.0, 3.3, .05), (-.3, 3.3, -.4)], .03, 6, PAINT, BRASS)]; return join(b)
for x, z in ((-20.6, 24.4), (-15.2, 24.4)): W.add(boiler().at(x, 0, z)); W.solid(x, z - 3.1, 0, 3.15, 1.75, 3.15, mat='metal'); W.lamp(x, 1.35, z + .75, (1, .30, .06), .95, 8.5, show=0, fire=1)
W.spot('fire0', -20.6, 25.6, math.pi, 1.3); W.spot('fire1', -15.2, 25.6, math.pi, 1.3)
g.random(450); q_ = np.random.default_rng(21); top_ = lambda r: .84 * (1 - r) ** .85 + .02
for i in range(560): # house coal, broken: the big lumps roll down to the foot of the heap, a few have rolled further
    a, r_ = q_.uniform(0, 6.283), math.sqrt(q_.random()) * (1.0 if i < 510 else 1.22); s_ = q_.uniform(.045, .085) + .10 * q_.random() ** 3 * (.4 + r_); W.add(lump(s_, i, GRAVEL, tone(q_.uniform(.09, .20)), .78, .25 * q_.random()).at(-22.4 + math.cos(a) * r_ * 1.9, (top_(r_) if r_ < 1 else .0) + s_ * .22, 30.0 + math.sin(a) * r_ * 1.36))
W.add(lathe([(r * 1.9, top_(r) - .05) for r in (1.0, .85, .7, .5, .3, .12, 0)], 22, GRAVEL, tone(.10)).scale([1, 1, .72]).at(-22.4, 0, 30.0)); W.solid(-22.4, 30.0, 0, .55, 1.4, .95, mat='gravel')
W.add(tub(load='coal').at(-20.0, 0, 30.9, -1.15), barrel().at(-9.6, 0, 30.9), barrel().at(-10.3, 0, 31.3), drum().at(-9.4, 0, 20.0)); b_solid(-20.0, 30.9, .85, 1.5, 1, -1.15, mat='metal'); W.solid(-9.95, 31.1, 0, .88, .62, .45, mat='wood'); W.solid(-9.4, 20.0, 0, .9, .3, .3, mat='metal')
for x, z, yw in ((-24.2, 20, math.pi / 2), (-8.9, 29.2, -math.pi / 2), (-13.0, 31.9, math.pi), (-24.2, 27, math.pi / 2)): W.add(prism([(-.45, -.35), (.45, -.35), (.45, .35), (-.45, .35)], -.1, 5.2, BRICK).at(x, 0, z, yw)); W.solid(x, z, 0, 5.2, .45, .35, yw, mat='stone')
def plates(n=3, w=.95, h=1.25): return join([join([box(w, h, .03, PLATE, tone(1.15), bev=.008)] + [cyl(.022, .02, .014, seg=6, lay=PLATE, tint=tone(1.3)).rot(rotX(math.pi / 2)).at(a * (w / 2 - .06), b, .012) for a in (-1, 1) for b in np.arange(-h / 2 + .08, h / 2, .16)]).rot(rotX(-.20 - .04 * i)).at(.10 * i, h / 2 * .97, .08 * i) for i in range(n)])
W.add(plates(3).at(-23.9, 0, 25.5, math.pi / 2)); W.spot('plate', -23.0, 25.5, -math.pi / 2); W.solid(-23.9, 25.5, 0, 1.2, .25, .6, mat='metal'); W.moving('plateA', (-23.45, .64, 25.5), box(.95, 1.25, .035, PLATE, tone(1.5, 1.05, 1, .92), bev=.01).rot(rotX(-.16)), yaw=math.pi / 2)
lampat(-11.6, 3.4, 27.0, .75, r=8.5, hang=1.6); W.add(locker(tint=GREEN).at(-9.15, 0, 22.4, -math.pi / 2)); b_solid(-9.15, 22.4, .8, .95, 2.05, mat='metal', hide=1); W.spot('hide0', -9.15, 22.4, -math.pi / 2)
W.spot('crawlN', -14.2, 9.4, 0)

# ---------------------------------------------------------------- the winding room
def winder(): # a drum as tall as a man between two timber frames, a flywheel, a rope to the roof
    o = [lathe([(0, -1.0), (1.15, -1.0), (1.2, -.94), (1.2, -.86), (.92, -.84), (.92, .84), (1.2, .86), (1.2, .94), (1.15, 1.0), (0, 1.0)], 28, PLATE, tone(.8)).rot(rotZ(math.pi / 2)).at(0, 1.7, 0)] + [lathe([(.925, y_ - .035), (.965, y_), (.925, y_ + .035)], 24, TIMBER, tone(.7), sharp=90).rot(rotZ(math.pi / 2)).at(0, 1.7, 0) for y_ in np.arange(-.78, .8, .075)]
    fw = [lathe([(1.35, -.09), (1.5, -.09), (1.5, .09), (1.35, .09), (1.35, -.09)], 32, PAINT, RED).rot(rotZ(math.pi / 2)), cyl(.18, .3, seg=14, lay=PAINT, tint=RED).at(0, -.15, 0).rot(rotZ(math.pi / 2))] + [box(.09, 1.4, .13, PAINT, RED, bev=.02).at(0, .75, 0).rot(rotX(a)) for a in np.arange(6) / 6 * 6.283]
    o += [join(fw).at(-1.75, 1.7, 0), cyl(.09, 4.0, seg=12).rot(rotZ(math.pi / 2)).at(2.0, 1.7, 0)] + [join([beam((x, 0, -1.3), (x, 1.75, -.15), .26, lay=TIMBER), beam((x, 0, 1.3), (x, 1.75, .15), .26, lay=TIMBER), box(.3, .3, .6, PLATE, tone(.7), bev=.04).at(x, 1.72, 0), box(.32, .22, 3.2, TIMBER, DK).at(x, .1, 0)]) for x in (-1.3, 1.3)] + [rope((.2, 2.62, -.0), (.2, 5.7, -3.4), .028)]
    return join(o)
W.add(winder().at(30.4, 0, 27.6)); W.solid(30.4, 27.6, 0, 2.9, 1.95, 1.4, mat='metal'); W.add(box(1.2, 1.5, .9, PAINT, GREEN, bev=.05).at(26.2, .75, 30.6), valve(.16).at(26.2, 1.25, 30.1, math.pi), gauge(.11).at(25.85, 1.2, 30.14, math.pi), gauge(.11).at(26.55, 1.2, 30.14, math.pi), pipe([(26.2, 1.5, 30.7), (26.2, 5.5, 30.7)], .10, 10, RUST, flange=1.4)); W.solid(26.2, 30.6, 0, 1.5, .6, .45, mat='metal')
def trestle(w=1.3): return join([beam((s * w / 2, .72, 0), (s * w / 2 + .06 * s, 0, q * .32), .07, lay=TIMBER) for s in (-1, 1) for q in (-1, 1)] + [box(w + .3, .09, .14, TIMBER, W1).at(0, .76, 0)])
W.add(trestle().at(34.6, 0, 29.6, .1), trestle().at(34.6, 0, 30.4, .1), box(1.7, .05, 1.1, PLANKS, W1).at(34.6, .83, 30.0, .1)); b_solid(34.6, 30.0, 1.7, 1.2, .85, .1, mat='wood'); W.spot('winch', 34.4, 28.9, 0); W.moving('winchA', (34.6, 1.06, 29.95), lathe([(0, -.22), (.19, -.22), (.19, -.18), (.11, -.17), (.11, .17), (.19, .18), (.19, .22), (0, .22)], 18, PAINT, ORANGE).rot(rotZ(math.pi / 2)), lathe([(.112, -.155), (.15, -.15), (.15, .15), (.112, .155)], 16, TIMBER, tone(1.1)).rot(rotZ(math.pi / 2)), box(.50, .06, .34, PLATE, tone(1.0), bev=.01).at(0, -.2, 0), *[box(.05, .36, .28, PLATE, tone(1.0), bev=.02).at(s * .25, -.02, 0) for s in (-1, 1)], tube([(.27, 0, 0), (.38, 0, 0), (.38, .2, .1), (.46, .2, .1)], .015, 6), yaw=.2)
W.add(rack(2.2, 1.9, .45, 4, seed=5).at(23.4, 0, 31.6, math.pi), crate(.95).at(35.6, 0, 20.0, .1), crate(.8).at(35.5, .81, 20.05, .5), crate(.9).at(34.5, 0, 19.3, -.2), coil(.34, 5, .03).at(24.6, 0, 19.2), coil(.3, 4, .03).at(25.5, 0, 19.0, 1), drum(tint=RED).at(36.2, 0, 26.2), drum(tint=NAVY).at(36.2, 0, 25.5)); b_solid(23.4, 31.6, 2.2, .45, 1.9, mat='wood'); b_solid(35.6, 20.0, 1, 1, 1.55, .1, mat='wood'); b_solid(34.5, 19.3, .95, .95, .8, -.2, mat='wood'); W.solid(36.2, 25.85, 0, .9, .32, .65, mat='metal')
lampat(30.4, 4.7, 23.0, 1.1, r=10.5, hang=1.2); lampat(34.4, 2.9, 31.2, .6, r=6.5); W.add(locker(tint=NAVY).at(22.6, 0, 20.4, math.pi / 2)); b_solid(22.6, 20.4, .8, .95, 2.05, mat='metal', hide=1); W.spot('hide1', 22.6, 20.4, math.pi / 2)

# ---------------------------------------------------------------- the dive store and the sump: green light from under the water
for i in range(6): W.add(box(1.7, .05, .28, PLANKS, tone(.7), bev=.008, grain=0).at(28.2 + i * .0, .02, -1.2 + i * .31, .02 * g.normal()))
def jetty(x0, x1, z, w=1.7):
    o = [box(.27, .05, w, PLANKS, tone(g.uniform(.6, .95), 1.05, .97, .85), bev=.008, grain=2).at(x, .14 + g.normal() * .004, z, g.normal() * .02) for x in np.arange(x0 + .15, x1, .29)]; o += [box(x1 - x0, .14, .12, TIMBER, DK).at((x0 + x1) / 2, .04, z + s * (w / 2 - .15)) for s in (-1, 1)] + [cyl(.09, 3.0, .08, seg=8, lay=TIMBER, tint=tone(.45)).at(x, -2.5, z + s * (w / 2 + .04)) for x in np.arange(x0 + .6, x1 + .1, 1.7) for s in (-1, 1)]; return join(o)
W.add(jetty(30.0, 37.6, .4)); W.solid(33.8, .4, -.1, .165, 3.8, .85, mat='wood', deck=1); W.add(rack(1.5, 1.5, .5, 2, stuff=0).at(36.9, .16, 1.0 - 1.5, -math.pi / 2).at(0, 0, 0)); 
for i, q in enumerate((-.45, 0, .45)): 
    if i != 1: W.add(helmetball(.95).at(36.9, .345, -.5 + q, -math.pi / 2 + .1 * i))
W.solid(36.9, -.5, .16, 1.7, .25, .75, mat='wood'); W.spot('helmet', 35.9, -.5, math.pi / 2, .16); W.moving('helmetA', (36.88, 1.585, -.5), helmetball(1.0), yaw=-math.pi / 2)
def airpump(): return join([box(1.1, .62, .6, PAINT, NAVY, bev=.03).at(0, .36, 0), cyl(.16, .5, seg=14, lay=PAINT, tint=BRASS, bev=.02).at(-.25, .66, 0), cyl(.16, .5, seg=14, lay=PAINT, tint=BRASS, bev=.02).at(.25, .66, 0), beam((-.7, 1.35, 0), (.7, 1.35, 0), .05, lay=PLATE), lathe([(.42, -.03), (.48, -.03), (.48, .03), (.42, .03), (.42, -.03)], 24, PAINT, RED).rot(rotX(math.pi / 2)).at(0, .8, .40)] + [box(.03, .84, .03, PAINT, RED).at(0, 0, 0).rot(rotZ(a)).at(0, .8, .40) for a in (0, 1.05, 2.1)])
W.add(airpump().at(26.6, 0, 4.0, math.pi)); b_solid(26.6, 4.0, 1.2, .7, 1.3, mat='metal'); W.add(pipe([(26.1, .5, 3.9), (25, .1, 3.0), (28, .06, 2.4), (31, .2, 1.0)], .03, 6, PAINT, RED))
for i, x in enumerate((24.2, 24.9, 25.6)): W.add(tube([(x, 2.1, 6.0), (x, 1.75, 6.05)], .012, 4, PLATE), join([lathe([(0, .0), (.23, .02), (.26, .5), (.24, .95), (.17, 1.15), (0, 1.2)], 12, PLASTER, paint(0x6d5a3a)).scale([1, 1, .55]), *[tube([(s * .22, 1.08, 0), (s * .36, .7, .03), (s * .38, .32, .02)], [.075, .07, .06], 8, PLASTER, paint(0x6d5a3a)) for s in (-1, 1)], *[tube([(s * .11, .05, 0), (s * .13, -.45, .02), (s * .13, -.62, .04)], [.10, .09, .08], 8, PLASTER, paint(0x6d5a3a)) for s in (-1, 1)]]).at(x, .72, 6.05, math.pi + .1 * i))
W.add(beam((23.7, 2.15, 6.0), (26.2, 2.15, 6.0), .08, lay=TIMBER), beam((23.7, 0, 6.0), (23.7, 2.2, 6.0), .1, lay=TIMBER), beam((26.2, 0, 6.0), (26.2, 2.2, 6.0), .1, lay=TIMBER)); b_solid(24.95, 6.05, 2.5, .4, 2.1, mat='cloth')
W.add(crate(.9).at(24.0, 0, -6.4, .3), crate(.7).at(24.9, 0, -6.9, -.2), barrel(wet=.5).at(28.6, 0, -7.6), barrel().at(29.3, 0, -7.7), coil(.36, 5, .035).at(29.2, 0, 5.8), ladder(2.6).at(30.9, -2.1, 2.6, -math.pi / 2, .15)); b_solid(24.0, -6.4, .95, .95, .8, .3, mat='wood'); b_solid(24.9, -6.9, .7, .7, .62, -.2, mat='wood'); W.solid(28.95, -7.65, 0, .88, .62, .3, mat='wood')
lampat(27.2, 3.5, .8, .8, r=8.5, hang=1.4); lampat(36.6, 2.7, 1.1, .75, r=7.5, hang=2.0); W.lamp(35.6, -1.5, -2.6, (.10, .85, .62), .8, 8.5, show=0, water=1); W.lamp(36.4, -1.5, 3.0, (.10, .85, .62), .6, 7.5, show=0, water=1); W.extra['pool'] = dict(y=-.18, pts=[[round(a, 2), round(b, 2)] for a, b in list(POOL.buffer(1.4).exterior.coords)[:-1:2]])
W.add(locker(tint=GREEN).at(23.6, 0, 3.6, math.pi / 2)); b_solid(23.6, 3.6, .8, .95, 2.05, mat='metal', hide=1); W.spot('hide2', 23.6, 3.6, math.pi / 2)

# ---------------------------------------------------------------- the prisoners, and the bottles
for i, z in enumerate((-26.4,)): pass
W.add(slab(27.6, 0, -28.6, 27.95, 3.7, -24.4, STONE), slab(27.6, 0, -20.6, 27.95, 3.7, -16.4, STONE), box(.36, .5, 4.2, TIMBER, DK).at(27.77, 3.1, -22.5)); W.solid(27.77, -26.5, 0, 3.7, .18, 2.1, mat='stone'); W.solid(27.77, -18.5, 0, 3.7, .18, 2.1, mat='stone')
W.moving('cell', (27.77, 0, -22.5), bars(3.75, 2.85, .13, .017).rot(rotY(math.pi / 2)), box(.12, .4, .3, PAINT, BLACK).at(0, 1.05, .0)); W.spot('cell', 26.2, -22.5, math.pi / 2); W.spot('p0', 31.0, -23.6, -math.pi / 2); W.spot('p1', 32.6, -21.4, -1.9); W.spot('p2', 30.4, -20.6, -1.2)
for x, z, y_ in ((35.4, -26.6, 0), (35.4, -23.2, 0), (31.6, -27.6, math.pi / 2)): W.add(bunk().at(x, 0, z, y_ + math.pi / 2)); b_solid(x, z, .8, 2.0, .55, y_, mat='cloth')
W.add(barrel().at(28.8, 0, -17.6), stool().at(24.0, 0, -25.6), box(.9, .05, .7, PLANKS, W1).at(23.4, .74, -26.6), join([box(.07, .72, .07, TIMBER, DK).at(23.4 + a * .38, .36, -26.6 + b * .28) for a in (-1, 1) for b in (-1, 1)]), cyl(.04, .1, seg=8, lay=PAINT, tint=CREAM).at(23.2, .77, -26.5)); b_solid(23.4, -26.6, .95, .75, .77, mat='wood'); W.solid(28.8, -17.6, 0, .88, .29, .29, mat='wood')
lampat(24.6, 2.9, -22.5, .7, (1, .72, .34), r=7); lampat(32.4, 2.9, -22.6, .42, (.85, .85, .5), r=7)
for x, z, y_, n_, gp in ((-9.6, -26.4, math.pi / 2, 5, -1), (-9.6, -22.6, math.pi / 2, 5, 2), (-5.4, -30.0, 0, 6, -1), (-.4, -30.0, 0, 5, 1)): W.add(bottlerack(n_, gap=gp).at(x, 0, z, y_)); b_solid(x, z, n_ * .3 + .3, .45, 1.45, y_, mat='metal')
W.spot('bottle', -8.6, -22.6, -math.pi / 2); W.moving('bottleA', (-9.6, .07, -22.6), bottle(1.4, .125, ORANGE)); W.add(crate(.9).at(-3.6, 0, -24.6, .1), crate(.9).at(-3.7, 0, -25.6, -.05), crate(.8).at(-3.65, .81, -25.1, .3), crate(.95).at(.6, 0, -19.6, .2), barrel().at(-.6, 0, -19.4), sack().at(-1.6, 0, -19.3)); b_solid(-3.65, -25.1, .95, 1.95, 1.5, mat='wood'); b_solid(.6, -19.6, 1, 1, .85, .2, mat='wood'); W.solid(-.6, -19.4, 0, .88, .3, .3, mat='wood')
lampat(-4, 3.4, -22.4, .8, (1, .7, .36), r=8, hang=.9); lampat(-6.6, 3.2, -28.2, .5, (.55, .75, 1.), r=6.5, hang=1.2); W.add(locker(tint=RED).at(1.75, 0, -28.2, -math.pi / 2)); b_solid(1.75, -28.2, .8, .95, 2.05, mat='metal', hide=1); W.spot('hide3', 1.75, -28.2, -math.pi / 2); W.spot('crawlS', -8.2, -4.4, math.pi)
# boards over the way out of the workshop: loose, if you know
W.moving('boards', (-7.9, 0, -4.0), *[box(.26, 1.9, .04, PLANKS, tone(g.uniform(.6, .95), 1.05, .95, .8), bev=.008).at(x, .98 + g.normal() * .04, 0, 0, 0, g.normal() * .04) for x in np.arange(-.95, 1.0, .275)], box(2.1, .12, .05, TIMBER, DK).at(0, .55, .045), box(2.1, .12, .05, TIMBER, DK).at(0, 1.45, .045)); W.moving('boardsN', (-14.3, 0, 9.7), *[box(.26, 1.9, .04, PLANKS, tone(g.uniform(.6, .95), 1.05, .95, .8), bev=.008).at(x, .98, 0, 0, 0, g.normal() * .04) for x in np.arange(-.95, 1.0, .275)], box(2.1, .12, .05, TIMBER, DK).at(0, .6, -.045), box(2.1, .12, .05, TIMBER, DK).at(0, 1.4, -.045))

g2 = np.random.default_rng(9); W.moving('boardsE', (-.3, 0, -4.1), *[box(.26, 1.9, .04, PLANKS, tone(g2.uniform(.6, .95), 1.05, .95, .8), bev=.008).at(x, .98 + g2.normal() * .04, 0, 0, 0, g2.normal() * .04) for x in np.arange(-.95, 1.0, .275)], box(2.1, .12, .05, TIMBER, DK).at(0, .5, .045), box(2.1, .12, .05, TIMBER, DK).at(0, 1.5, .045))

# ---------------------------------------------------------------- the iron door, and the great stope with the lift
for s in (-1, 1): W.add(slab(10 + s * 1.95 - .35, -.2, 36.6, 10 + s * 1.95 + .35, 4.2, 37.4, ASHLAR) if s < 0 else slab(10 + 1.6, -.2, 36.6, 10 + 2.3 + .35, 4.2, 37.4, ASHLAR)); W.solid(10 + s * 2.1, 37, 0, 4.2, .5, .4, mat='stone')
W.add(slab(7.4, 3.25, 36.6, 12.6, 4.3, 37.4, ASHLAR)); W.moving('irondoor', (10, 0, 37), box(3.25, 3.25, .14, PLATE, tone(.10), bev=.02).at(0, 1.63, 0), *[box(3.25, .16, .20, RUST, tone(.34), bev=.02).at(0, y_, 0) for y_ in (.35, 1.63, 2.95)], *[cyl(.035, .22, .025, seg=6, lay=PLATE).rot(rotX(math.pi / 2)).at(x, y_, -.11) for x in np.arange(-1.45, 1.5, .29) for y_ in (.35, 1.63, 2.95)], join([valve(.34), box(.1, .1, .1, PLATE, tone(.4))]).at(0, 1.2, -.24, math.pi)); W.spot('irondoor', 10, 35.4, 0); lampat(10.2, 2.95, 35.1, .7, (1, .35, .2), r=6)
def liftguide(y1=50):
    o = [box(.16, y1, .16, PLATE, tone(.7), bev=.02).at(x, y1 / 2, z) for x in (-1.75, 1.75) for z in (-1.75, 1.75)]; o += [beam((a[0] * 1.75, y_, a[1] * 1.75), (b[0] * 1.75, y_ + q, b[1] * 1.75), .07, lay=RUST, bev=.008) for y_ in np.arange(6, y1, 6) for a, b in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))) for q in (0, 3)]; return join(o)
W.add(liftguide().at(10, 0, 63.5)); [W.solid(10 + a * 1.75, 63.5 + b * 1.75, 0, 12, .1, .1, mat='metal') for a in (-1, 1) for b in (-1, 1)]; W.spot('lift', 10, 63.5, math.pi)
def cage(): return join([box(3.1, .12, 3.1, PLATE, tone(.8), bev=.02).at(0, .06, 0), box(3.1, .10, 3.1, PLATE, tone(.7), bev=.02).at(0, 2.75, 0), box(.5, .3, .5, RUST, bev=.03).at(0, 2.95, 0), tube([(0, 3.1, 0), (0, 3.6, 0)], .04, 6)] + [box(.09, 2.7, .09, RUST).at(a * 1.5, 1.4, b * 1.5) for a in (-1, 1) for b in (-1, 1)] + [bars(2.95, 2.6, .19, .014, frame=False).rot(rotY(y_)).at(*p) for y_, p in ((0, (0, .1, 1.5)), (math.pi / 2, (1.5, .1, 0)), (math.pi / 2, (-1.5, .1, 0)))])
W.moving('cage', (10, 0, 63.5), cage())
def container(c=ORANGE, w=2.44, h=2.6, l=6.1): # a shipping box off a wreck
    o = []; k = np.arange(0, l, .28); m = []; [m.extend([(z, 0), (z + .07, .036), (z + .14, .036), (z + .21, 0)]) for z in k if z + .28 < l + .01]; m = np.array(m)
    for s in (-1, 1): P_ = [quad((s * (w / 2 - a[1]), .15, a[0] - l / 2), (s * (w / 2 - b[1]), .15, b[0] - l / 2), (s * (w / 2 - b[1]), h - .1, b[0] - l / 2), (s * (w / 2 - a[1]), h - .1, a[0] - l / 2), PAINT, c) for a, b in zip(m[:-1], m[1:])]; o += [q if s < 0 else q.copy(n=-q.n, t=q.t[:, ::-1]) for q in P_]
    o += [box(w, .05, l, PAINT, c).at(0, h - .03, 0), box(w, .14, l, PLATE, tone(.6)).at(0, .08, 0), box(w - .1, h - .2, .05, PAINT, c).at(0, h / 2, -l / 2 + .05)] + [box(.15, h, .15, PAINT, c, bev=.02).at(a * (w / 2 - .06), h / 2, b * (l / 2 - .06)) for a in (-1, 1) for b in (-1, 1)] + [box(w / 2 - .06, h - .2, .05, PAINT, c).at(s * w / 4, h / 2, l / 2 - .03) for s in (-1, 1)] + [cyl(.02, h - .2, seg=6, lay=PLATE).at(x, .1, l / 2 + .02) for x in (-.75, -.3, .3, .75)]; return join(o)
W.add(container(NAVY).at(-4.6, 0, 52.5, .5), container(GREEN).at(25.2, 0, 54.0, -.25), container(RED).at(24.8, 2.6, 54.3, -.2)); b_solid(-4.6, 52.5, 2.44, 6.1, 2.6, .5, mat='metal'); b_solid(25.2, 54.0, 2.44, 6.1, 5.2, -.25, mat='metal')
for x, z, k_, y_ in ((18.5, 46.6, 1.1, .2), (19.6, 46.9, .9, .5), (0, 46.5, 1.2, -.2), (-6.5, 63, 1.2, .3), (-6.0, 64.3, 1.0, .8), (26.5, 63.5, 1.2, 0), (25.2, 65.2, 1.0, .4)): W.add(crate(k_).at(x, 0, z, y_)); b_solid(x, z, k_, k_, k_ * .87, y_, mat='wood', tag='break')
W.add(tub(load='ore').at(10.0, 0, 50.2, 0), tub(load=None).at(3.4, .4, 45.6, .9, 0, 1.5)); b_solid(10, 50.2, .85, 1.5, 1.0, mat='metal'); b_solid(3.4, 45.6, 1.4, 1.2, .85, .9, mat='metal')
for x, z, k_ in ((-2.2, 47.6, .9), (22.4, 48.2, 1.1), (28.2, 59, 1.4), (-8.2, 58.6, 1.5), (-3.6, 69.2, 1.3), (23.6, 70, 1.2), (1.4, 73.2, .9), (17.6, 73.0, 1.0)): q = rock(k_, int(k_ * 100 + x), ROCK, tone(1.0)); W.add(q.at(x, .1 * k_, z)); W.solid(x, z, 0, .75 * k_, .72 * k_, .72 * k_, mat='stone')
for a in np.arange(8) / 8 * 6.283 + .3: # ribs of timber and iron up the walls
    x, z, d_ = side(10, 58, a, 3.0); x -= math.sin(a) * .35; z -= math.cos(a) * .35
    if z > 45: W.add(beam((x, -.2, z), (x - math.sin(a) * 1.2, 8.5, z - math.cos(a) * 1.2), .38, .34, TIMBER, tone(.7), bev=.04), beam((x - math.sin(a) * .1, 5.4, z - math.cos(a) * .1), (x - math.sin(a) * 4.2, 9.2, z - math.cos(a) * 4.2), .26, .26, TIMBER, tone(.65), bev=.03)); W.solid(x, z, 0, 7, .22, .22, a, mat='wood')
for x, y_, z, k_ in ((1.5, 7.2, 50.5, 1.2), (19.5, 7.2, 51.5, 1.2), (-4.0, 6.4, 62.5, 1.0), (24.0, 6.6, 64, 1.0), (10, 6.5, 45.5, .9)): lampat(x, y_, z, k_ * 2.4, r=17, hang=2.2)
W.lamp(10, 20, 63.5, (.55, .72, 1.), 26., 34, show=0, dir=[0, -1, 0], half=.40); W.spot('hermit', 13, 71.0, math.pi); W.spot('stopeIn', 10, 44, 0); W.spot('shaftTop', 10, 63.5, 0, 48)
for i, (x, z, y_) in enumerate(((-4, 47.6, .6), (23.0, 46.0, -.8), (-7.5, 66.5, 2.2), (27.4, 67.6, -2.2), (3.0, 73.4, 2.9), (18.0, 74.0, -2.9))): W.spot('sp%d' % i, x, z, y_)

# ---------------------------------------------------------------- odds and ends on the floor, and stones under the walls
wd = smp(EDT(free)); rim = np.argwhere((wd > .12) & (wd < .55)); g.shuffle(rim); n_ = 0
for i, j in rim[:520]:
    x, z = mx[i, j] + g.uniform(-.2, .2), mz[i, j] + g.uniform(-.2, .2); r_k = abs(g.normal()) * .13 + .06
    if POOL.buffer(.8).contains(Point(x, z)) or 34.5 < z < 39: continue
    W.add(rock(r_k, int(g.integers(12)), ROCK, tone(g.uniform(.8, 1.2)), n=1).at(x, r_k * .2, z, g.uniform(0, 6.28)), fine=True); n_ += 1
say('props', len(W.parts), 'parts', n_, 'stones')

# ---------------------------------------------------------------- light and openness
S = W.solidmesh(); rockm = Mesh(v, n, np.zeros((len(v), 2)), t); allm = join([rockm, S]); RAY = Rays(allm.v, allm.t); say('rays over', len(allm.t))
VC = .75 if not QUICK else 1.2; vx0, vy0, vz0 = -28.5, -2.6, -34.5; nx, ny, nz = int(71 / VC), int(19.5 / VC), int(114 / VC); cx = np.stack(np.meshgrid(vx0 + (np.arange(nx) + .5) * VC, vy0 + (np.arange(ny) + .5) * VC, vz0 + (np.arange(nz) + .5) * VC, indexing='ij'), -1).reshape(-1, 3)
inair = nd.map_coordinates(D, ((cx - [X0, Y0, Z0]) / C).T, order=1, mode='nearest') < .12; A = cx[inair]; say('light cells', inair.sum(), 'of', len(cx), (nx, ny, nz)); E = np.zeros((len(A), 3)); Dv = np.zeros((len(A), 3)); jit = ball(6) * .16
def direct(P_, shadows=6):
    e = np.zeros((len(P_), 3)); dv = np.zeros((len(P_), 3))
    for l in W.lamps:
        p = V(*l['p']); d = p - P_; r2 = (d ** 2).sum(1); q = np.nonzero(r2 < l['r'] ** 2)[0]
        if not len(q): continue
        dd = d[q]; dist_ = np.sqrt(r2[q]); vis = np.zeros(len(q))
        for j in jit[:shadows]: to = p + j - P_[q]; ln = np.linalg.norm(to, axis=1); vis += RAY.dist(P_[q], to / ln[:, None], 60) > ln - .30
        w = (1 - (dist_ / l['r']) ** 4) ** 2; k_ = l['k'] * 5.2 * w / (dist_ ** 2 + .9) * vis / shadows
        if l.get('dir'): c = (-(dd / dist_[:, None]) @ V(*l['dir'])); k_ = k_ * np.clip((c - math.cos(l['half'])) / (1 - math.cos(l['half'])) * 3, 0, 1) * (dist_ ** 2 + .9) / 60
        e[q] += np.outer(k_, l['col']); dv[q] += dd / dist_[:, None] * (k_ * (V(*l['col']) @ [.3, .55, .15]))[:, None]
    return e, dv
E, Dv = direct(A); say('direct'); grid = np.zeros((len(cx), 3)); dirs = ball(40)
def spread(full):   # fill the cells inside rock from their neighbours, so light does not leak dark at the walls
    F_ = full.reshape(nx, ny, nz, -1).copy(); have = inair.reshape(nx, ny, nz).astype(float)
    for _ in range(3): w = nd.uniform_filter(have, 3) * 27; s_ = np.stack([nd.uniform_filter(F_[..., c] * have, 3) * 27 for c in range(F_.shape[-1])], -1); new = (have == 0) & (w > .5); F_[new] = s_[new] / w[new][:, None]; have = np.where(new, 1, have)
    return F_
bounce = np.zeros_like(E); ALB = V(.30, .26, .235)
for it in range(1 if QUICK else 2):
    grid[inair] = E + bounce; F_ = spread(grid); acc = np.zeros_like(E)
    for d in dirs: dd = np.tile(d, (len(A), 1)); t_ = RAY.dist(A, dd, 30); hp = A + dd * np.maximum(0, t_ - .35)[:, None]; hit = t_ < 29; uvw = ((hp - [vx0, vy0, vz0]) / VC - .5).T; acc += np.stack([nd.map_coordinates(F_[..., c], uvw, order=1, mode='nearest') for c in range(3)], -1) * hit[:, None]
    bounce = acc / len(dirs) * ALB * 1.6; say('bounce', it)
tot = E + bounce + V(.016, .019, .026); lum = E @ [.3, .55, .15]; coh = Dv / np.maximum(lum + (bounce @ [.3, .55, .15]) * .8 + .012, 1e-6)[:, None]; ln = np.linalg.norm(coh, axis=1, keepdims=True); coh = coh / np.maximum(1, ln); fa = np.zeros((len(cx), 3)); fb = np.zeros((len(cx), 3)); fa[inair] = np.sqrt(np.clip(tot / 4, 0, 1)); fb[inair] = coh; fa, fb = spread(fa), spread(fb)
im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8').transpose(2, 1, 0, 3).reshape(nz * ny, nx, 3)); os.makedirs(OUT, exist_ok=True)
# one long strip would be too tall for a texture-sized canvas: lay the slices out in columns
def sheet(a): cols = math.ceil(nz * ny / 2000); per = math.ceil(nz / cols); o = np.zeros((per * ny, cols * nx, 3), 'uint8'); q = (np.clip(a, 0, 1) * 255 + .5).astype('uint8').transpose(2, 1, 0, 3); [o.__setitem__((slice((k % per) * ny, (k % per + 1) * ny), slice((k // per) * nx, (k // per + 1) * nx)), q[k]) for k in range(nz)]; return Image.fromarray(o), per
a_, per = sheet(fa); a_.save(OUT + '/mine.la.webp', quality=92, method=6); sheet(fb * .5 + .5)[0].save(OUT + '/mine.lb.webp', quality=88, method=6)

# ---------------------------------------------------------------- write
ao = openness(RAY, v, n, 24 if QUICK else 56, 2.6, .03); wetm = np.clip(1 - np.abs(v[:, 1] + .2) / .7, 0, 1) * np.clip(1 - np.abs(np.hypot(v[:, 0] - 35.5, v[:, 2])) / 9, 0, 1); tr = np.clip(.5 + .28 * fbm3(v / 4.2, 21, 2), 0, 1)
RT = np.column_stack([tr, np.full(len(v), .5), .5 + .5 * wetm]); rm = Mesh(v, n, np.zeros((len(v), 2)), t, ROCK, RT); cell = 17; key = (np.floor((v[t].mean(1)[:, 0] + 40) / cell) * 100 + np.floor((v[t].mean(1)[:, 2] + 40) / cell)).astype(int); key = np.where(v[t].mean(1)[:, 1] > 17, 9999, key)
def subset(M, tri, ao_): u, inv = np.unique(tri, return_inverse=True); return M.copy(**{a: getattr(M, a)[u] for a in ('v', 'n', 'uv', 'l', 'c', 'w', 'g')}, t=inv.reshape(-1, 3)), ao_[u]
for k in np.unique(key): m, a = subset(rm, t[key == k], ao); W.rec('rock%d' % k, m, a, 'rock', simp=dict(k=.42, e=.055, n=.12))
for fine in (False, True):
    ms = [m for m, f, _ in W.parts if f == fine]; cells = {}; cp = 9   # smaller than the rock's: what cannot be seen from where you stand is not drawn (see.js)
    for m in ms: c = m.v.mean(0); cells.setdefault((int((c[0] + 40) // cp), int((c[2] + 40) // cp)), []).append(wrapuv(m))
    for (i, j), l in cells.items(): m = join(l); W.rec(('fine' if fine else 'prop') + '%d_%d' % (i, j), m, openness(RAY, m.v, m.n, 14 if QUICK else 36, 1.5, .012, t=m.t), 'fine' if fine else 'prop', fine=fine)
for k, d in W.dyn.items(): m = wrapuv(join(d['ms'])); w = m.rot(rotY(d['yaw'])).at(*d['p']); W.rec('dyn_' + k, m, np.maximum(.35, openness(RAY, w.v, w.n, 24, 1.0, .015, t=w.t)), 'dyn', piv=d['p'], yaw=d['yaw'])
W.write(RAW)
q8 = lambda a, s, o=0: np.clip(np.round(a / s + o), 0, 255).astype('uint8'); Image.fromarray(np.dstack([q8(wall, .05, 128), q8(CE, .2), q8(FL, .02, 200)]).transpose(1, 0, 2)).save(OUT + '/mine.map.webp', lossless=True, exact=True)
json.dump(dict(cave=dict(x0=X0, z0=Z0, cell=G, nx=mx.shape[0], nz=mx.shape[1]), vol=dict(x=vx0, y=vy0, z=vz0, nx=nx, ny=ny, nz=nz, cell=VC, per=per), boxes=W.boxes, lamps=[{k: (([round(float(c), 3) for c in x] if isinstance(x, (list, tuple)) else x)) for k, x in l.items()} for l in W.lamps], spots=W.spots, extra=W.extra), open(OUT + '/mine.json', 'w'), separators=(',', ':'))
say('done', [(f, os.path.getsize(OUT + '/' + f) // 1024) for f in ('mine.json', 'mine.map.webp', 'mine.la.webp', 'mine.lb.webp')])
