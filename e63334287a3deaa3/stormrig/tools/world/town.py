"""Porthveor: a fishing town in a bowl of hills round its harbour. The quay and its buildings, the square, five streets one above another with
steps between, the church, the mole and its light, Wheal Sorrow's engine houses, the storm engine's works."""
from house import *
from places import *
from signs import text
import bits, zlib

CAP = tone(1.06, 1.02, 1, .96); QS = tone(.82, 1.02, 1, .95); STEEL = tone(.62)
def rs(*a): return np.random.default_rng(zlib.crc32(repr(a).encode()))
def put(W, ms, fine, x, y, z, yaw=0): W.add(*[m.at(x, y, z, yaw) for m in ms if m is not None]); W.add(*[m.at(x, y, z, yaw) for m in fine if m is not None], fine=True)
def kit(W, name, make):
    """A thing that stands in many places is made once: make() -> (pieces, fine pieces, far pieces)."""
    if name not in W.kits: r = make(); W.kits[name] = tuple([m for m in l if m is not None] for l in ((r if isinstance(r, tuple) else ([r], [], []))))
    return name
def place(W, name, x, y, z, yaw=0, s=(1, 1, 1), tint=(.5, .5, .5), seed=0): W.place.append([name, float(x), float(y), float(z), float(yaw), *map(float, s), *map(float, tint), float(seed)])
def spread(W, name, off, x, y, z, yaw=0, **k):   # one of a pile: off = its place in the pile (dx, dy, dz, turn)
    c, s = math.cos(yaw), math.sin(yaw); place(W, name, x + off[0] * c + off[2] * s, y + off[1], z - off[0] * s + off[2] * c, yaw + (off[3] if len(off) > 3 else 0), **k)
def solid2(W, x, z, y0, y1, hx, hz, yaw, off=(0, 0), **k): c, s = math.cos(yaw), math.sin(yaw); return W.solid(x + off[0] * c + off[1] * s, z - off[0] * s + off[1] * c, y0, y1, hx, hz, yaw, **k)
def bld(W, x, y, z, yaw, w, d, h, seed, lod=0, lay=PLASTER, tint=None, lit=None, kind=None, base=3., **k):
    """A house from the kit in its place, with what stops you walking or flying through it."""
    g = rs('h', seed); st = 1 if h < 3.9 else 2 if h < 6.7 else 3; c = [n for n, q in TYPES.items() if (q[3].get('lay') == STONE) == (lay == STONE) and (1 if q[2] < 3.9 else 2 if q[2] < 6.7 else 3) == st and .84 < w / q[0] < 1.2] or [n for n, q in TYPES.items() if (q[3].get('lay') == STONE) == (lay == STONE) and .8 < w / q[0] < 1.28] or ['sb' if lay == STONE else 'hb']
    n = kind or c[g.integers(len(c))]; W0, D0, H0, _ = TYPES[n]; kit(W, n, lambda: (lambda r: (r[0], r[1], r[3]))(kithouse(n))); sx, sz = w / W0, d / D0; sy = min(1.12, max(.9, h / H0)); h = H0 * sy; rh = D0 / 2 * TYPES[n][3]['pitch'] * sy; top = h + rh; tint = tint if tint is not None else list(LIME.values())[g.integers(7)] if lay != STONE else tone(g.uniform(.85, 1.08), 1.03, 1, .95)
    place(W, n, x, y, z, yaw, (sx, sy, sz), tint, g.uniform(.01, .99))
    if lod == 0: solid2(W, x, z, y - base, y + h, w / 2, d / 2, yaw, mat='stone', cover=1); solid2(W, x, z, y + h - .2, y + top, w / 2 + .1, d / 4 + .1, yaw, (0, d / 4), ramp=[round(y + top + .1, 2), round(y + h, 2)], mat='slate'); solid2(W, x, z, y + h - .2, y + top, w / 2 + .1, d / 4 + .1, yaw, (0, -d / 4), ramp=[round(y + h, 2), round(y + top + .1, 2)], mat='slate')
    else: solid2(W, x, z, y - base, y + h + rh * .55, w / 2, d / 2, yaw, mat='stone')
    return top
def lampat(W, x, y, z, yaw=0, h=3.6, wall=False, k=1.0, r=13., **kw):
    n = 'lampw' if wall else 'lamp'; kit(W, n, lambda: ([lamppost(3.6, wall=wall)], [], farlamp(3.6, wall))); place(W, n, x, y + (h - 3.6 if wall else 0), z, yaw, (1, 1, 1) if wall else (1, h / 3.6, 1)); W.lamp(x, y + h, z, (1, .64, .30), k, r, show=1, **kw)
    if not wall: W.solid(x, z, y, y + h, .12, .12, mat='metal', nocol=0, see=1)
def along(P, step, start=0.):
    """Points every `step` metres along a line of (x, z): (x, z, yaw of travel, distance)."""
    P = [V(*p) for p in P]; o = []; s = start; acc = 0
    for a, b in zip(P[:-1], P[1:]):
        L_ = np.linalg.norm(b - a); d = (b - a) / L_
        while s <= acc + L_ + 1e-9: p = a + d * (s - acc); o.append((p[0], p[1], math.atan2(d[0], d[1]), s)); s += step
        acc += L_
    return o


# ---------------------------------------------------------------- the quay, the mole
def seawall(P, y0, y1, out=1, coping=.55, lay=ASHLAR, tint=QS, batter=.35):
    """A quay's face along a line of (x, z) (water on the left of travel if out = 1), leaning back a little, with a heavy stone edge."""
    P = [V(*p) for p in P]; P = [a + (b - a) * j / n for a, b in zip(P[:-1], P[1:]) for n in [max(1, math.ceil(np.linalg.norm(b - a) / 13.3))] for j in range(n)] + [P[-1]]; k = len(P); ns = []; o = []; s = 0.
    for a, b in zip(P[:-1], P[1:]): d = unit(b - a); ns.append(V(d[1], -d[0]) * out)
    nv = [unit(ns[max(0, i - 1)] + ns[min(k - 2, i)]) for i in range(k)]; nv = [n / max(.4, n @ ns[min(k - 2, i)]) for i, n in enumerate(nv)]
    for i in range(k - 1):
        a, b = P[i], P[i + 1]; A0, B0 = a + nv[i] * batter, b + nv[i + 1] * batter; L_ = np.linalg.norm(b - a); q = [(A0[0], y0, A0[1]), (B0[0], y0, B0[1]), (b[0], y1 - .32, b[1]), (a[0], y1 - .32, a[1])]; o.append(quad(*(q if out < 0 else [q[1], q[0], q[3], q[2]]), lay, tint))
        e0, e1 = a + nv[i] * .10, b + nv[i + 1] * .10; i0, i1 = a - nv[i] * coping, b - nv[i + 1] * coping; n = max(1, round(L_ / 1.9))
        for j in range(n):
            u0, u1 = j / n + .008 / L_ * 2, (j + 1) / n - .008 / L_ * 2; c = [e0 + (e1 - e0) * u0, e0 + (e1 - e0) * u1, i0 + (i1 - i0) * u1, i0 + (i1 - i0) * u0]; dy = .012 * math.sin((s + j) * 7.7); o.append(prism([tuple(p) for p in c], y1 - .34, y1 + .035 + dy, ASHLAR, tone(1.0 + .12 * math.sin((s + j) * 3.1), 1.02, 1, .96), caps=2))
        s += L_
    return join(o)
def quay(W):
    g = rs('quay'); ring_ = QEDGE + QBACK[::-1]; W.add(gridpoly([(a, b) for a, b in ring_], QUAY - .005, COBBLES, tone(.95, 1.0, 1, .98), 6.), seawall(QEDGE, -6, QUAY))
    # the flat behind the front, as far as the hill: yards and back lanes
    ts = np.linspace(-1.12, 1.12, 33); back_ = [(HX + (rise0(t) + 1.5) * math.sin(t), HZ + (rise0(t) + 1.5) * math.cos(t)) for t in ts]; W.add(gridpoly(back_ + QBACK[1:-1][::-1], QUAY - .03, COBBLES, tone(.86, 1.02, 1, .96), 9.))
    for z in np.arange(706, 758, 6.):
        xs = np.arange(312, 548, 2.); f = [x for x in xs if math.hypot(x - HX, z + 3 - HZ) < rise0(math.atan2(x - HX, z + 3 - HZ)) and (z >= 718 or x < np.interp(z, [688, 708, 718.5], [322, 346, 377]) or x > np.interp(z, [682, 707, 718.5], [541, 517, 486]))]
        for a, b in (((min(f), max(f)),) if z >= 718 else ((min(f), max([q for q in f if q < HX] or [0])), (min([q for q in f if q > HX] or [0]), max(f)))):
            if b - a > 2: W.solid((a + b) / 2, z + 3, -3, QUAY - .03, (b - a) / 2 + 1, 3.1, mat='stone', deck=2)
    for (a, b), (c, d) in zip(zip(QEDGE[:-1], QEDGE[1:]), zip(QBACK[:-1], QBACK[1:])):   # what you stand on: strips across from water to buildings
        A, B, C_, D_ = V(*a), V(*b), V(*c), V(*d); m = (A + B + C_ + D_) / 4; dx = unit(B - A); yaw = math.atan2(-dx[1], dx[0]); L_ = max(np.linalg.norm(B - A), np.linalg.norm(D_ - C_)); n = V(-dx[1], dx[0]); depth = max((C_ - A) @ n, (D_ - B) @ n); c0 = (A + B) / 2 + n * depth / 2; W.solid(c0[0], c0[1], -6, QUAY, L_ / 2 + .3, depth / 2, yaw, mat='stone', deck=1)
    for i, (x, z, yaw, s) in enumerate(along(QEDGE, 11.5, 5)):   # bollards, rings, ladders
        nx, nz = -math.cos(yaw), math.sin(yaw); px, pz = x + nx * 1.0, z + nz * 1.0; place(W, kit(W, 'bollard', lambda: ([lathe([(.20, 0), (.20, .04), (.13, .10), (.12, .42), (.21, .50), (.22, .58), (.15, .66), (0, .68)], 10, RUST, tone(.62), sharp=50)], [], [])), px, QUAY, pz); W.solid(px, pz, QUAY, QUAY + .66, .18, .18, mat='metal')
        if i % 3 == 1: place(W, kit(W, 'qladder', lambda: ([], [ladder(5.2, .5, PLATE, STEEL)], [])), x - nx * .42, -2.0, z - nz * .42, yaw + math.pi / 2)
    for x, z, yaw, s in along(QEDGE, 19, 12): nx, nz = -math.cos(yaw), math.sin(yaw); lampat(W, x + nx * 2.2, QUAY, z + nz * 2.2, h=4.2, k=1.35, r=17)
    # the foot of the walls: a kerb and a gutter along the buildings
    for a, b in zip(QBACK[:-1], QBACK[1:]):
        if abs(a[1] - 718.5) < .1 and abs(b[1] - 718.5) < .1: W.add(slab(a[0], QUAY - .1, 717.0, SQUARE[0], QUAY + .12, 718.6, STONE, CAP, bev=.02), slab(SQUARE[2], QUAY - .1, 717.0, b[0], QUAY + .12, 718.6, STONE, CAP, bev=.02))
MOLE = [(541, 674), (539, 650), (531, 626), (516, 604), (496, 588), (474, 578)]; ARM = [(314, 646), (322, 622), (338, 602), (360, 590)]
def pier(W, P, wd, y, para, lay=ASHLAR):
    """A stone pier along a line: the walk, both faces, a parapet on the weather side (para = +1 left of travel)."""
    C_ = curve(P, 5, False); d = unit(np.gradient(C_, axis=0)); n = np.column_stack([d[:, 1], -d[:, 0]]); L_, R_ = C_ + n * wd / 2, C_ - n * wd / 2; W.add(join([quad((L_[i][0], y, L_[i][1]), (R_[i][0], y, R_[i][1]), (R_[i + 1][0], y, R_[i + 1][1]), (L_[i + 1][0], y, L_[i + 1][1]), STONE, tone(.92)) for i in range(len(C_) - 1)]).copy(), seawall([tuple(p) for p in L_], -7, y, 1, .7), seawall([tuple(p) for p in R_], -7, y, -1, .5))
    e = L_ if para > 0 else R_; s = para
    for i in range(len(C_) - 1):
        a, b = e[i] - n[i] * s * .55, e[i + 1] - n[i + 1] * s * .55; W.add(dry((a[0], y, a[1]), (b[0], y, b[1]), 1.45, .8, ASHLAR, tone(.88, 1.02, 1, .95))); m = (a + b) / 2; yaw = math.atan2(b[0] - a[0], b[1] - a[1]); W.solid(m[0], m[1], y - 1, y + 1.55, .42, np.linalg.norm(b - a) / 2 + .1, yaw, mat='stone', cover=1); c = (C_[i] + C_[i + 1]) / 2; W.solid(c[0], c[1], -7, y, wd / 2, np.linalg.norm(C_[i + 1] - C_[i]) / 2 + .35, yaw, mat='stone', deck=1)
    return C_, n
def mole(W):
    C_, n = pier(W, MOLE, 8., 4.4, 1); x, z = MOLE[-1]; W.add(cyl(6.6, 11.4, 6.2, 20, ASHLAR, QS, caps=0).at(x, -7, z), cyl(6.35, .36, 6.35, 20, ASHLAR, CAP, bev=.05).at(x, 4.06, z)); W.solid(x, z, -7, 4.42, 4.6, 4.6, .3, mat='stone', deck=1); W.solid(x, z, -7, 4.42, 4.6, 4.6, .3 + math.pi / 4, mat='stone', deck=1)
    for i in range(9): a = -2.4 + i * .42; b = a + .42; q = lambda t: (x + math.sin(t) * 5.9, 4.4, z + math.cos(t) * 5.9); W.add(dry(q(a + 2.1), q(b + 2.1), 1.3, .7, ASHLAR, tone(.88)))
    light(W, x - 1.2, 4.42, z - .6, (1., .22, .10), 'molelight'); W.spot('moleEnd', x + 3.2, z - 1.5, math.pi, 4.42)
    C2, n2 = pier(W, ARM, 6.4, 3.9, 1); x, z = ARM[-1]; W.add(cyl(5.2, 10.9, 4.9, 18, ASHLAR, QS, caps=0).at(x, -7, z), cyl(5.0, .36, 5.0, 18, ASHLAR, CAP, bev=.05).at(x, 3.56, z)); W.solid(x, z, -7, 3.92, 4.2, 4.2, 0, mat='stone', deck=1); light(W, x, 3.92, z, (.16, 1., .42), 'armlight')
    for i, (x, z, yaw, s) in enumerate(along([tuple(p) for p in C_], 26, 16)): lampat(W, x - n[0][0] * 0 + math.cos(yaw) * 2.6 * 1, 4.4, z - math.sin(yaw) * 2.6 * 1, h=4., k=1.2, r=15)
def light(W, x, y, z, col, name):
    g = glow(*col); W.add(lathe([(1.55, 0), (1.5, .3), (1.25, .35), (1.05, 5.0), (1.25, 5.05), (1.35, 5.25), (1.35, 5.4), (0, 5.4)], 12, PLASTER, LIME['white'], sharp=30).at(x, y, z), lathe([(1.12, 2.0), (1.09, 3.2)], 12, PAINT, RED if col[0] > .5 else GREEN).at(x, y, z), lathe([(.55, 5.4), (.55, 6.4)], 8, PLASTER, g, glow=1.).at(x, y, z), lathe([(.75, 6.4), (.72, 6.5), (.35, 6.95), (.08, 7.0), (.05, 7.5), (0, 7.5)], 10, PAINT, BLACK).at(x, y, z))
    for i in range(8): a = i * math.pi / 4; W.add(beam((x + math.sin(a) * .57, y + 5.4, z + math.cos(a) * .57), (x + math.sin(a) * .57, y + 6.4, z + math.cos(a) * .57), .05, .05, PAINT, BLACK, bev=0))
    W.solid(x, z, y, y + 6.6, 1.1, 1.1, mat='stone', cover=1); W.lamp(x, y + 5.9, z, col, 1.6, 20, show=1, big=1, name=name)


# ---------------------------------------------------------------- the front, the square, the streets
def fishmarket(W):
    x0, x1, z0, z1 = 379., 409., 719., 731.; o = []; h = 4.0
    for x in np.linspace(x0 + .4, x1 - .4, 8):
        for z in (z0 + .4, z1 - .4): o.append(lathe([(.17, 0), (.17, .25), (.11, .34), (.095, h - .5), (.16, h - .30), (.20, h - .22), (.20, h)], 10, PAINT, GREEN, sharp=50).at(x, 0, z)); W.solid(x, z, QUAY, QUAY + h, .14, .14, mat='metal')
    for z in (z0 + .4, z1 - .4): o.append(box(x1 - x0, .34, .24, TIMBER, tone(.7), bev=.02).at((x0 + x1) / 2, h + .15, z))
    for x in np.linspace(x0 + .4, x1 - .4, 8):
        o += [beam((x, h + .1, z0 + .3), (x, h + 2.75, (z0 + z1) / 2), .14, .18), beam((x, h + .1, z1 - .3), (x, h + 2.75, (z0 + z1) / 2), .14, .18), box(.12, .2, z1 - z0 - .6, TIMBER, tone(.8), bev=0).at(x, h + .42, (z0 + z1) / 2)]
        for z, s in ((z0 + .4, 1), (z1 - .4, -1)): o.append(beam((x, h - .75, z), (x, h + .1, z + s * .85), .08, .08, PAINT, GREEN))
    c = ((x0 + x1) / 2, h + .32, (z0 + z1) / 2); o.append(roof(x1 - x0, z1 - z0, 2.75, .7, .4, SLATE, SLATES[1], .10, .14, 7, hip=.14).at(*c)); W.add(*[m.at(0, QUAY, 0) for m in o])
    for s in (1, -1):   # boards under the slates: whoever stands below would look out through them (made by hand, so that nothing else throws its dice differently)
        P, U, T = [], [], []
        for x in np.linspace(-15.4, 15.4, 8): sg = .10 * (1 - (x / 15.4) ** 2); P += [(x * .86, 2.85 - sg, 0), (x, .10 - .7 * 2.75 / 6 - sg * .5, s * 6.7)]; U += [(0, x / TILE[PLANKS]), (7.4 / TILE[PLANKS], x / TILE[PLANKS])]
        for i in range(0, 14, 2): q = [(i, i + 1, i + 3), (i, i + 3, i + 2)]; T += [k[::-1] for k in q] if s > 0 else q
        W.add(Mesh(P, [(0, -6., -s * 2.75)] * 16, U, T, PLANKS, tone(.55, 1.04, .97, .88)).at(c[0], QUAY + c[1], c[2]))
    r2 = roof(12, 2.4, .8, .3, .2, SLATE, SLATES[0], .02, .1, 3).at(c[0], QUAY + h + 3.65, c[2]); W.add(r2, *[plate(-6, 0, 6, .75, 0, PLASTER, glow(1., .60, .30), glow=.30).at(c[0], QUAY + h + 2.95, c[2] + s * 1.2, 0 if s > 0 else math.pi) for s in (-1, 1)], *[box(.07 if i % 3 else .16, .78, .07, PAINTWOOD, tone(.75), bev=0, faces=59).at(c[0] - 6 + i * 12 / 18, QUAY + h + 3.32, c[2] + s * 1.22) for s in (-1, 1) for i in range(19)], *[box(12.1, .06, .08, PAINTWOOD, tone(.75), bev=0).at(c[0], QUAY + h + y, c[2] + s * 1.22) for s in (-1, 1) for y in (2.98, 3.36)])
    W.solid(c[0], c[2] - 3.1, QUAY + h, QUAY + h + 3.1, 15.3, 3.3, ramp=[round(QUAY + h + .1, 2), round(QUAY + h + 3.1, 2)], mat='slate'); W.solid(c[0], c[2] + 3.1, QUAY + h, QUAY + h + 3.1, 15.3, 3.3, ramp=[round(QUAY + h + 3.1, 2), round(QUAY + h + .1, 2)], mat='slate')
    W.add(text('FISH MARKET', .66, PAINT, CREAM, w=1.).rot(rotY(math.pi)).at(c[0], QUAY + h + .55, z0 - .64), box(8.6, 1.02, .06, PAINTWOOD, NAVY, bev=.01).at(c[0], QUAY + h + .88, z0 - .59), *[box(*q, .075, PAINTWOOD, CREAM, bev=.01).at(c[0] + dx, QUAY + h + .88 + dy, z0 - .605) for q, dx, dy in (((8.7, .07), 0, .50), ((8.7, .07), 0, -.50), ((.07, 1.05), -4.33, 0), ((.07, 1.05), 4.33, 0))], *[beam((c[0] + s, QUAY + h + 1.2, z0 - .54), (c[0] + s, QUAY + h + .62, z0 + .55), .045, lay=PAINT, tint=BLACK) for s in (-3.6, 0, 3.6)])
    g = rs('fish')
    for i, x in enumerate((384, 391, 398, 405)):   # stone slabs, boxes of ice and fish
        W.add(box(3.2, .14, 1.3, STONE, tone(1.12), bev=.03).at(x, QUAY + .84, 726.6), *[box(.3, .78, 1.0, STONE, tone(.9), bev=.02).at(x + s * 1.2, QUAY + .39, 726.6) for s in (-1, 1)]); W.solid(x, 726.6, QUAY, QUAY + .92, 1.6, .65, mat='stone', cover=1)
        for j in range(3): place(W, kit(W, 'fish%d' % (j % 2), lambda: ([], [fishbox(np.random.default_rng(4 + j))], [])), x - 1 + j * .95, QUAY + .91, 726.6 + g.normal() * .08, g.normal() * .1)
    for x in (386.5, 394, 401.5): W.lamp(x, QUAY + 3.5, 725, (1, .70, .40), 1.1, 11, show=1); W.add(shade().at(x, QUAY + h + .32, 725))
    W.add(wall([(-15, 0), (15, 0), (15, h + .3), (-15, h + .3)], [hole(-9, 1.0, 1.1, 1.5), hole(9, 1.0, 1.1, 1.5), hole(0, 0, 2.4, 2.8, .5)], STONE, tone(.95), .4, back=(PLASTER, LIME['cream'])).at(394, QUAY, z1 - .05, 0)); W.solid(386.4, z1 - .25, QUAY - 2, QUAY + h, 7.4, .24, mat='stone', cover=1); W.solid(401.6, z1 - .25, QUAY - 2, QUAY + h, 7.4, .24, mat='stone', cover=1)
    W.spot('fishmarket', 394, 721.6, math.pi, QUAY)
def shade(drop=.55, k=1., col=(1., .72, .42), tint=GREEN):
    """An enamel lamp shade hanging from y = 0."""
    return join([tube([(0, 0, 0), (0, -drop, 0)], .008, 4, PLATE, BLACK, caps=False), lathe([(.04, -drop + .06), (.05, -drop), (.09, -drop - .05), (.24, -drop - .17), (.25, -drop - .185)], 14, PAINT, tint, sharp=60), lathe([(.24, -drop - .18), (.08, -drop - .06), (.03, -drop - .04)], 14, PAINT, WHITE, sharp=60), lathe([(0, -drop - .22), (.035, -drop - .205), (.05, -drop - .165), (.03, -drop - .10), (0, -drop - .09)], 8, PLASTER, glow(*col), glow=k)])
def fishbox(g, full=True):
    o = [box(.72, .20, .44, PAINTWOOD, [paint(0xc9bfa6), paint(0x3f6470), paint(0xb8552c)][g.integers(3)], bev=.008, faces=59).at(0, .10, 0), box(.66, .02, .38, PLASTER, tone(1.15, .95, 1, 1.05), bev=0, faces=4).at(0, .165, 0)]
    if full: o += [rock(.09, int(g.integers(9)), PAINT, paint(0x9fb0b6, 1.2), .35, 1).scale((1.9, 1, .55)).at(g.uniform(-.2, .2), .18, -.12 + k * .08, g.normal() * .2) for k in range(4)]
    return join(o)
def pot(r=.27, h=.38):   # a lobster pot: withies round a flat bottom
    o = [cyl(r, .035, seg=10, lay=TIMBER, tint=DK)]
    for i in range(8): a = i / 8 * 2 * math.pi; o.append(tube([(math.cos(a) * r * .97, .02, math.sin(a) * r * .97), (math.cos(a) * r, h * .5, math.sin(a) * r), (math.cos(a) * r * .72, h * .85, math.sin(a) * r * .72), (math.cos(a) * r * .28, h, math.sin(a) * r * .28)], .010, 3, TIMBER, W1, caps=False))
    for y, q in ((.14, .99), (.26, .97), (h, .29)): o.append(tube([(math.cos(t) * r * q, y, math.sin(t) * r * q) for t in np.linspace(0, 2 * math.pi, 11)], .009, 3, TIMBER, DK, caps=False))
    return join(o)
NETS = [paint(0x4a767a, 1.2), paint(0x9a6a45, 1.2), paint(0x6d7658, 1.25)]
def netrail(W, x, z, yaw, L_=7.):
    """Nets hung on rails to dry."""
    g = rs('net', x, z); o = []
    for s in (-1, 0, 1): o.append(box(.11, 2.3, .11, TIMBER, W1).at(s * L_ / 2, 1.15, 0))
    o.append(box(L_ + .3, .09, .09, TIMBER, W1).at(0, 2.25, 0)); c = NETS[g.integers(2)]; f = []
    for s in (-1, 1):   # bunched thick near the rail, thinning to single net below
        A = hung(L_ - .5, 1.25, int(x * 7) + s + 9, 9, .09, 49, 6, .97, .35) * [1, 1, s] + [0, 2.31, s * .05]; q = folded(A if s > 0 else A[:, ::-1], c, TIMBER, None, .5 - .5 * np.sin(np.linspace(0, 9 * math.pi * 2, 49))[None].repeat(6, 0)); o += [q, q.copy(n=-q.n, t=q.t[:, ::-1])]; f.append(netmesh(hung(L_ - .4, 2.0, int(x * 5) + s + 3, 7, .10, 45, 15, .97, .16) * [1, 1, s] + [0, 2.32, s * .08], c * np.array(.75), .012))
    put(W, o, f, x, QUAY, z, yaw); solid2(W, x, z, QUAY, QUAY + 2.2, L_ / 2, .18, yaw, mat='cloth', see=0, cover=1)
def stall(W, x, z, yaw, col, seed):
    g = rs('stall', seed); o = [box(2.6, .07, 1.1, PLANKS, tone(1.0), bev=.01, grain=0).at(0, .88, 0), box(2.5, .55, .04, PLANKS, tone(.8), bev=0, grain=1).at(0, .58, .5)]; n = 8
    for a in (-1, 1):
        for b in (-1, 1): o.append(box(.07, 2.4 if b < 0 else 2.05, .07, PAINTWOOD, WHITE, bev=.008).at(a * 1.28, 1.2 if b < 0 else 1.02, b * .52))
    for i in range(n): x0, x1 = -1.4 + i * 2.8 / n, -1.4 + (i + 1) * 2.8 / n; c = col if i % 2 else CREAM; o += [quad((x0, 2.02, .95), (x1, 2.02, .95), (x1, 2.45, -.62), (x0, 2.45, -.62), PAINT, c, two=True), quad((x0, 1.80, .96), (x1, 1.80, .96), (x1, 2.02, .95), (x0, 2.02, .95), PAINT, c, two=True)]
    f = [fishbox(g, i % 2 == 0).at(-.85 + i * .85, .915, g.normal() * .05, g.normal() * .1) for i in range(3)]; nm = kit(W, 'stall%d' % seed, lambda: (o, f, [m for m in o if np.ptp(m.v, axis=0).max() > 1.5])); place(W, nm, x, QUAY, z, yaw); solid2(W, x, z, QUAY, QUAY + 1.0, 1.35, .58, yaw, mat='wood', cover=1)
def bunting(a, b, sag=.9, n=16):
    a, b = V(a), V(b); u = np.linspace(0, 1, n + 1); P = a + np.outer(u, b - a); P[:, 1] -= np.sin(u * math.pi) * sag; d = unit(b - a); o = [tube(P, .012, 3, TIMBER, tone(.5), caps=False)]; cs = [ORANGE, CREAM, NAVY, CREAM, paint(0x2f7d74), CREAM]
    for i in range(n): p, q = P[i], P[i + 1]; m = (p + q) / 2; o.append(Mesh([p + (q - p) * .1, p + (q - p) * .9, m - [0, .42, 0]] * 2, [[d[2], 0, -d[0]]] * 3 + [[-d[2], 0, d[0]]] * 3, np.zeros((6, 2)), [(0, 1, 2), (3, 5, 4)], PAINT, cs[i % 6]))
    return join(o)
def crane(W, x, z, yaw):
    """The quay crane: a cast post, a timber jib out over the water."""
    o = [cyl(1.15, .5, 1.0, 14, STONE, CAP, bev=.05), cyl(.34, 3.0, .26, 12, PAINT, NAVY).at(0, .5, 0), beam((0, 3.1, -.6), (0, 7.6, 5.4), .24, .3, PAINTWOOD, NAVY), beam((0, 3.4, 0), (0, 5.2, -1.1), .16, .16, PAINT, NAVY), rope((0, 5.2, -1.1), (0, 7.55, 5.3), .025), rope((0, 5.2, -1.1), (0, 3.0, -1.6), .025), box(1.1, 1.1, .9, PLATE, tone(.8), bev=.03).at(0, 1.5, -1.0), cyl(.30, .9, seg=12, lay=RUST, tint=tone(.8)).rot(rotZ(math.pi / 2)).at(.45, 2.6, .55), rope((0, 7.5, 5.4), (0, 3.4, 5.4), .022), box(.2, .34, .14, PLATE, STEEL, bev=.03).at(0, 3.2, 5.4), tube([(0, 3.05, 5.4), (.06, 2.9, 5.4), (.02, 2.78, 5.4), (-.08, 2.82, 5.4)], .02, 6, PLATE, STEEL)]
    put(W, o, [], x, QUAY, z, yaw); solid2(W, x, z, QUAY, QUAY + 3.4, .7, .9, yaw, mat='metal', cover=1); c, s = math.cos(yaw), math.sin(yaw); W.lamp(x + 5.2 * s, QUAY + 7.2, z + 5.2 * c, (1, .7, .4), .9, 14, show=1)
def flatroofed(W, x, z, yaw, w, d, h, seed, sign=None, roofname=None, tint=None, lay=STONE):
    """A taller building with a lead roof and a parapet: somewhere for a lamp-man to stand."""
    y = QUAY; o, f, top, q = house(w, d, h, seed, lay=lay, tint=tint or tone(.95, 1.02, 1, .95), pitch=.001, chim=[-1], dormer=False, lit=.7, hood=not sign); o = [m for m in o]; o += [box(w + .3, .22, d + .3, ASHLAR, CAP, bev=.03).at(0, h + .06, 0)]
    for (a, b, L_, yy) in ((0, d / 2, w, 0), (0, -d / 2, w, math.pi), (w / 2, 0, d, math.pi / 2), (-w / 2, 0, d, -math.pi / 2)): o += [box(L_ + .1, .85, .30, lay, tint or tone(.95), bev=.02).at(0, h + .6, 0).at(a - math.sin(yy) * .12, 0, b - math.cos(yy) * .12, yy) if yy in (0, math.pi) else box(.30, .85, L_ + .1, lay, tint or tone(.95), bev=.02).at(a * (1 - .24 / w), h + .6, b)]
    o += [box(w - .5, .06, d - .5, PLATE, tone(1.0, .9, 1, 1.1), bev=0, faces=4).at(0, h + .16, 0)]
    if sign: o += [box(min(w - .6, .52 * len(sign) + .8), .72, .07, PAINTWOOD, NAVY, bev=.01).at(0, 2.95, d / 2 + .05), text(sign, .40, PAINT, CREAM).at(0, 2.75, d / 2 + .095)]
    q += [box(w + .1, .85, d + .1, lay, tint or tone(.95), bev=0, faces=51).at(0, h + .6, 0), box(w - .2, .06, d - .2, PLATE, tone(1.0, .9, 1, 1.1), bev=0, faces=4).at(0, h + .3, 0)]; nm = kit(W, 'u%d' % seed, lambda: (o, f, q)); place(W, nm, x, y, z, yaw); solid2(W, x, z, y - 3, y + h + .19, w / 2, d / 2, yaw, mat='stone', cover=1)
    for (a, b, hx, hz) in ((0, d / 2 - .1, w / 2, .16), (0, -d / 2 + .1, w / 2, .16), (w / 2 - .1, 0, .16, d / 2), (-w / 2 + .1, 0, .16, d / 2)): solid2(W, x, z, y + h, y + h + 1.02, hx, hz, yaw, (a, b), mat='stone', cover=1)
    if roofname: c, s = math.cos(yaw), math.sin(yaw); W.spot(roofname, x + (d / 2 - 1.2) * s, z + (d / 2 - 1.2) * c, yaw, y + h + .19)
def front(W):
    fishmarket(W)
    # the west wing: net lofts and cottages
    def wing(a, b, items, seed):
        a, b = V(*a), V(*b); d = unit(b - a); n = V(-d[1], d[0]); yaw = math.atan2(-n[0], -n[1]); s = 0.
        for i, (w, dp, h, k) in enumerate(items):
            if k is None: s += w; continue
            p = a + d * (s + w / 2) + n * (dp / 2 + .1); k = dict(k); fr = k.pop('flat', None)
            if fr: flatroofed(W, p[0], p[1], yaw, w, dp, h, seed + i, **fr)
            else: bld(W, p[0], QUAY, p[1], yaw, w, dp, h, seed + i, **{'lit': .65, **k})
            s += w + .02
    wing(QBACK[1], QBACK[2], [(1, 0, 0, None), (7.4, 8, 5.6, dict(lay=STONE, tint=tone(.95), dormer=True)), (6.2, 7.5, 5.2, {}), (3.2, 0, 0, None), (9.4, 8, 6.4, dict(flat=dict(sign='ICE HOUSE', roofname='roof0'))), (2, 0, 0, None)], 40)
    wing(QBACK[2], QBACK[3], [(1.2, 0, 0, None), (6.6, 7.5, 5.4, {}), (7.0, 7.5, 7.8, {}), (5.8, 7, 5.2, dict(lay=STONE, tint=tone(1.0))), (2.4, 0, 0, None), (8.2, 8, 5.4, dict(dormer=True))], 50)
    wing(QBACK[4], QBACK[5], [(3.4, 0, 0, None), (7.2, 8, 5.4, dict(lay=STONE, tint=tone(.92))), (9.0, 8.5, 6.6, dict(flat=dict(sign='CHANDLER', roofname='roof3', lay=PLASTER, tint=LIME['cream']))), (6.0, 7, 5.2, {}), (3, 0, 0, None)], 60)
    wing(QBACK[5], QBACK[6], [(1.5, 0, 0, None), (7.6, 8, 5.2, dict(dormer=True)), (6.4, 7.5, 5.4, {}), (3, 0, 0, None), (9.5, 8.5, 4.4, dict(lay=STONE, tint=tone(.8), lit=0))], 70)
    # east of the square: the harbour office and the inn
    flatroofed(W, 463.6, 724.0, math.pi, 11.0, 10.6, 8.6, 81, 'HARBOUR OFFICE', 'roof1'); bld(W, 476.6, QUAY, 723.6, math.pi, 12.4, 9.8, 5.8, 82, tint=LIME['white'], lit=.95, dormer=True, chim=[-1, 1])
    W.add(box(7.4, .62, .07, PAINTWOOD, paint(0x5e1f18), bev=.01).at(476.6, QUAY + 2.98, 718.62), text('THE LEAD LINE', .38, PAINT, paint(0xd8a848)).rot(rotY(math.pi)).at(476.6, QUAY + 2.79, 718.575)); lampat(W, 473.0, QUAY + .3, 718.1, math.pi, 3.3, True, .9, 10); lampat(W, 480.4, QUAY + .3, 718.1, math.pi, 3.3, True, .9, 10)
    # behind the market and the wings, a lane at the quay's own height
    for i, (x, w) in enumerate(((383, 7.2), (391, 6.6), (399, 7.4))): bld(W, x, QUAY, 739.4, math.pi, w, 7, 5.4, 90 + i, lod=1, lit=.4)
    W.add(gridpoly([(377, 718.6), (411, 718.6), (411, 731.2), (377, 731.2)], QUAY + .01, STONE, tone(1.02, 1.0, 1, .98), 4.))     # the market's flagstones
def square(W):
    x0, z0, x1, z1 = SQUARE; g = rs('sq'); W.add(gridpoly([(x0 - .2, z0 - .55), (x1 + .2, z0 - .55), (x1 + .2, z1 + .4), (x0 - .2, z1 + .4)], QUAY, COBBLES, tone(1.05, 1.02, 1, .96), 5.)); W.add(gridpoly([(436 + math.sin(a) * 5.4, 734.5 + math.cos(a) * 5.4) for a in np.arange(20) * math.pi / 10], QUAY + .012, STONE, tone(1.05, 1.0, 1, .98), 3.)); W.solid((x0 + x1) / 2, (z0 + z1) / 2, -3, QUAY, (x1 - x0) / 2 + .4, (z1 - z0) / 2 + .6, mat='stone', deck=1)
    for a, b, c, d in ((x0 - .1, z0 + 11.5, x0 + 1.3, z1), (x1 - 1.3, z0 + 11, x1 + .1, z1), (x0, z1 - 1.3, 430.2, z1 + .1), (435.8, z1 - 1.3, x1, z1 + .1)): W.add(slab(a, QUAY - .1, b, c, QUAY + .13, d, STONE, CAP, bev=.02))
    HPI = math.pi / 2; bld(W, x0 - 3.7, QUAY, 740.0, HPI, 8.6, 7.2, 5.6, 101, tint=LIME['pink'], lit=.7); bld(W, x0 - 3.7, QUAY, 748.0, HPI, 7.2, 7.2, 7.8, 102, lay=STONE, tint=tone(1.0), lit=.7)
    flatroofed(W, x1 + 4.4, 740.2, -HPI, 10.6, 8.6, 8.0, 104, 'STORM BOARD', 'roof2', LIME['grey'], PLASTER); bld(W, x1 + 3.8, QUAY, 749.6, -HPI, 7.6, 7.4, 5.4, 105, tint=LIME['blue'], lit=.6)
    for i, (x, w, t) in enumerate(((418.8, 7.6, 'cream'), (426.3, 6.8, 'white'), (439.4, 7.0, 'ochre'), (446.6, 7.0, 'sea'), (453.6, 6.6, 'white'))): bld(W, x, QUAY, z1 + 3.9, math.pi, w, 7.6, [5.6, 7.8, 5.4, 5.6, 7.6][i], 110 + i, tint=LIME[t], lit=.7)
    # the middle: a granite cross-base with a ship's bell and an iron lamp
    cx, cz = 436., 734.5; o = [prism([(math.sin(a) * r, math.cos(a) * r) for a in np.arange(8) * math.pi / 4 + .39], y, y + .24, STONE, tone(1.02 - .05 * i), caps=2) for i, (r, y) in enumerate(((2.6, 0), (2.05, .24), (1.5, .48)))]
    o += [prism([(-.62, -.62), (.62, -.62), (.62, .62), (-.62, .62)], .72, 1.95, ASHLAR, CAP, caps=2), box(1.5, .16, 1.5, ASHLAR, CAP, bev=.04).at(0, 2.0, 0)] + [box(.16, 1.5, .16, TIMBER, tone(.6)).at(s * .55, 2.8, 0) for s in (-1, 1)] + [box(1.5, .16, .18, TIMBER, tone(.6)).at(0, 3.55, 0), lathe([(.02, .62), (.10, .60), (.17, .5), (.20, .25), (.30, .03), (.31, 0), (.27, .01), (.17, .25)], 14, PAINT, BRASS, sharp=60).at(0, 2.78, 0), roof(1.7, .7, .3, .1, .05, SLATE, SLATES[1], 0, .06, 1).at(0, 3.62, 0)]
    put(W, o, [], cx, QUAY, cz, .2); W.solid(cx, cz, QUAY, QUAY + .24, 2.3, 2.3, .2, mat='stone'); W.solid(cx, cz, QUAY, QUAY + .48, 1.85, 1.85, .2, mat='stone'); W.solid(cx, cz, QUAY, QUAY + 2.1, 1.1, 1.1, .2, mat='stone', cover=1)
    for x, z in ((419, 721.5), (453, 721.5), (418.8, 746.6), (452.8, 747)): lampat(W, x, QUAY, z, h=4., k=1.4, r=17)
    for i, (x, z, a, c) in enumerate(((424.5, 741.5, .3, ORANGE), (428.6, 727.6, 2.6, NAVY), (445.4, 742.6, -.5, paint(0x2f7d74)), (447.0, 728.8, -2.4, ORANGE))): stall(W, x, z, a, c, i)
    for a, b in (((x0, 8.2, 737), (436, 7.0, 734.5)), ((436, 7.0, 734.5), (x1, 9.2, 738)), ((419, 8.4, z1), (436, 7.0, 734.5)), ((436, 7.0, 734.5), (452, 8.4, z1)), ((409, 7.2, 720), (436, 7.0, 734.5)), ((436, 7.0, 734.5), (458.4, 9.4, 721))): W.add(bunting(a, b, 1.0), shadow=False)
    for x, z, a in ((421, 733.5, .4), (450.5, 734.6, -.2)): put(W, [box(1.9, .07, .45, TIMBER, W1).at(0, .46, 0), box(1.9, .4, .06, TIMBER, W1).at(0, .78, -.2)] + [box(.10, .46, .4, STONE, tone(.8)).at(s * .75, .23, 0) for s in (-1, 1)], [], x, QUAY, z, a); solid2(W, x, z, QUAY, QUAY + .9, .95, .26, a, mat='wood', cover=1)
def shed():
    """A tarred lean-to with a slate roof."""
    o = [box(2.9, 2.0, 2.2, PLANKS, tone(.42, 1, 1, 1.04), bev=.02).at(0, 1.0, 0), box(.8, 1.7, .05, PAINTWOOD, tone(.75, .9, 1, 1.1), bev=.01).at(-.5, .86, 1.12), quad((-1.65, 1.98, 1.4), (1.65, 1.98, 1.4), (1.65, 2.75, -1.25), (-1.65, 2.75, -1.25), SLATE, SLATES[1]), quad((1.65, 1.93, 1.4), (-1.65, 1.93, 1.4), (-1.65, 2.70, -1.25), (1.65, 2.70, -1.25), PLANKS, tone(.5)), box(2.9, .62, .06, PLANKS, tone(.42), bev=0).at(0, 2.2, -1.08)]; return o, [], o[2:3] + [box(2.9, 2.2, 2.2, PLANKS, tone(.42), bev=0, faces=59).at(0, 1.1, 0)]
def thorn(seed):
    """A thorn tree bent by the wind off the sea (it leans to +z): a dense crown, combed one way, ragged at the edge."""
    g = np.random.default_rng(seed); P = np.array([(0, -.6, 0), (.05, .7, .05), (-.1, 1.4, .35), (.1, 2.1, .95), (0, 2.7, 1.7)]) + g.normal(size=(5, 3)) * .06; o = [tube(P, np.array([.20, .16, .12, .09, .05]), 6, TIMBER, tone(.5, 1, 1, .95))]; C, R = [], []
    for i in range(3): a, b = P[2 + (i % 2)], P[3] + g.normal(size=3) * [.9, .3, .5]; o.append(tube([a, (a + b) / 2 + [0, .12, 0], b], .045, 4, TIMBER, tone(.5), caps=False))
    for i in range(7): u = i / 6; C.append(V(g.normal() * .62 * (1 - .4 * u), 2.15 + 1.05 * math.sin(u * 2.2) * .8 + g.normal() * .14, -.35 + 2.5 * u + g.normal() * .18)); R.append(g.uniform(.62, .90) * (1.05 - .35 * u))
    lv = [rock(r * .74, int(g.integers(99)), GRASS, tone(g.uniform(.09, .14), 1.0, 1.04, .72), .74, 1).at(*c, g.uniform(0, 6)) for c, r in zip(C, R)]
    def tufts(n, s0, s1):
        v, nn, c, t = [], [], [], []; w = np.array(R) ** 2; w /= w.sum()
        for _ in range(n):
            k = g.choice(len(R), p=w); d = unit(g.normal(size=3) + [0, .35, 0]); p = C[k] + d * R[k] * [1, .74, 1] * g.uniform(.86, 1.12); l = unit(d * .55 + g.normal(size=3) * .55 + [0, .15, .55]); b = unit(np.cross(l, d + g.normal(size=3) * .3)); s = g.uniform(s0, s1); q = len(v); v += [p + l * s, p - l * s * .45 + b * s * .42, p - l * s * .45 - b * s * .42]; nn += [unit(d + [0, .25, 0])] * 3; e = np.array(tone(g.uniform(.45, .92) * (.72 + .34 * max(0, d[1])), 1.0, g.uniform(.98, 1.08), g.uniform(.6, .8))); c += [e * 1.1, e * .8, e * .8]; t += [(q, q + 1, q + 2), (q, q + 2, q + 1)]
        return Mesh(v, nn, np.array(v)[:, [0, 1]] / TILE[GRASS] + np.array(v)[:, [2, 2]] * .3, t, GRASS, np.array(c))
    return o + lv + [tufts(720, .10, .24)], [], [tube(P[[0, 2, 4]], np.array([.20, .13, .06]), 3, TIMBER, tone(.5, 1, 1, .95), caps=False)] + [rock(r, 5 + i, GRASS, tone(.30, 1.0, 1.04, .72), .74, 0).at(*c) for i, (c, r) in enumerate(zip(C[::2], R[::2]))] + [tufts(26, .45, .75)]
def tree(W, x, y, z, g): i = int(g.integers(3)); s = g.uniform(.8, 1.55); place(W, kit(W, 'thorn%d' % i, lambda: thorn(70 + i)), x, y, z, g.normal() * .35, (s, s * g.uniform(.85, 1.1), s), tone(g.uniform(.85, 1.15), g.uniform(.95, 1.12), 1.03, g.uniform(.8, .95)))
LANES = [(0.017, 0), (-.52, 1), (.55, 1)]
def streets(W):
    g = rs('st'); front_ = .7; n = 0; W.extra['smoke'] = []
    for li, L_ in enumerate(LEVELS):
        tm = [.96, .92, .86, .74, .58][li]; ts = np.linspace(-tm, tm, 41); pts = np.array([at_level(L_, t) for t in ts]); u = np.column_stack([np.sin(ts), np.cos(ts)]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
        gaps = [np.interp(t, ts, s) for t, frm in LANES if li >= frm]
        for i in range(len(ts) - 1):   # the roadway, with a wall on the downhill side
            a0, a1, b0, b1 = pts[i] - u[i] * 5.2, pts[i] + u[i] * front_, pts[i + 1] - u[i + 1] * 5.2, pts[i + 1] + u[i + 1] * front_; y = L_ + .05; W.add(quad((a1[0], y, a1[1]), (b1[0], y, b1[1]), (b0[0], y, b0[1]), (a0[0], y, a0[1]), COBBLES, tone(.92)) if False else quad((b0[0], y, b0[1]), (a0[0], y, a0[1]), (a1[0], y, a1[1]), (b1[0], y, b1[1]), COBBLES, tone(.92)))
            m = (pts[i] + pts[i + 1]) / 2 - (u[i] + u[i + 1]) / 2 * 2.2; yaw = (ts[i] + ts[i + 1]) / 2; W.solid(m[0], m[1], L_ - 5, L_ + .05, (s[i + 1] - s[i]) / 2 + .5, 3.2, yaw, mat='stone', deck=1); sm = (s[i] + s[i + 1]) / 2
            if not any(abs(sm - q) < 2.4 for q in gaps): W.add(dry((a0[0], L_, a0[1]), (b0[0], L_, b0[1]), .85, .42, STONE, tone(.9), foot=3.4)); m = (a0 + b0) / 2; W.solid(m[0], m[1], L_ - 3.4, L_ + .95, (s[i + 1] - s[i]) / 2, .22, yaw, mat='stone', cover=1)
            else: W.add(dry((a0[0], L_ - .9, a0[1]), (b0[0], L_ - .9, b0[1]), .9, .42, STONE, tone(.9), foot=2.4, cap=False))
        q = 1.5; run = 0
        while q < s[-1] - 7:
            w = g.uniform(5.4, 8.2); t = np.interp(q + w / 2, s, ts); k = slope(np.array(t))
            near_ = [abs(q + w / 2 - c) for c in gaps]
            if near_ and min(near_) < w / 2 + 2.0: q += .8; run = 0; continue
            if g.random() < (.13 if run < 2 else .46) + .05 * li or 2.35 / k < 8.6:
                gap = g.uniform(3.4, 9.5) + li * .8; c = front_ + g.uniform(2.4, 5.2); t = np.interp(q + gap / 2, s, ts); px, pz = np.interp(q + gap / 2, s, pts[:, 0]) + math.sin(t) * c, np.interp(q + gap / 2, s, pts[:, 1]) + math.cos(t) * c; r_ = g.random(); q += gap; run = 0
                yg = min(L_, float(W.top(px, pz)))
                if r_ < .55: tree(W, px, yg - .1, pz, g)
                elif r_ < .78: place(W, kit(W, 'shed', shed), px, yg - .05, pz, t + math.pi + g.normal() * .1, (g.uniform(.85, 1.15),) * 3, tone(g.uniform(.8, 1.05), 1.02, 1, .96)); W.solid(px, pz, L_ - 1, L_ + 2.2, 1.5, 1.2, t + math.pi, mat='wood')
                if gap > 5: e = 2.2; a0 = V(np.interp(q - gap + .4, s, pts[:, 0]), np.interp(q - gap + .4, s, pts[:, 1])); a1 = V(np.interp(q - .4, s, pts[:, 0]), np.interp(q - .4, s, pts[:, 1])); u_ = V(math.sin(t), math.cos(t)) * (front_ + .3); W.add(dry((a0[0] + u_[0], L_, a0[1] + u_[1]), (a1[0] + u_[0], L_, a1[1] + u_[1]), 1.05, .4, STONE, tone(.92), foot=.6)) if li < 4 else None
                continue
            d = min(8.2, 2.35 / k - 1.5) * g.uniform(.88, 1.0); r_ = g.random(); st = 3 if li < 3 and r_ < .20 else 1 if r_ > .86 else 2; h = [0, 2.8, 5.3, 7.7][st] * g.uniform(.96, 1.06); px, pz = np.interp(q + w / 2, s, pts[:, 0]), np.interp(q + w / 2, s, pts[:, 1]); c = front_ + d / 2 + g.uniform(0, .35); stone_ = g.random() < .36
            turned = st == 2 and g.random() < .27 and w > 5.8; c += g.uniform(0, .9) if li < 4 else 0
            top = bld(W, px + math.sin(t) * c, L_ + .04, pz + math.cos(t) * c, t + math.pi + (math.pi / 2 * (1 if g.random() < .5 else -1) if turned else 0), *((d, w) if turned else (w, d)), h, 200 + n, lod=1 if li else 0, lay=STONE if stone_ else PLASTER, tint=tone(g.uniform(.85, 1.08), 1.03, 1, .95) if stone_ else None, lit=.55, base=3.4); n += 1; q += w + .02; run += 1
            if n % 5 == 0: W.extra['smoke'].append([round(px + math.sin(t) * c + math.cos(t) * (w / 2 - .4), 1), round(L_ + top + 1.2, 1), round(pz + math.cos(t) * c - math.sin(t) * (w / 2 - .4), 1)])
            if n % 4 == 0: lampat(W, px - math.sin(t) * -.35, L_ + .3, pz - math.cos(t) * -.35, t + math.pi, 3.1, True, .8, 10)
    for t, frm in LANES:   # the steps up between the streets
        lv = [QUAY] + LEVELS
        for i in range(frm, len(LEVELS)):
            if abs(t) > [.96, .92, .86, .74, .58][i]: continue
            a = V(*at_level(lv[i], t)) + V(math.sin(t), math.cos(t)) * (front_ - .2) if i else V(433., SQUARE[3] + .3); b = V(*at_level(lv[i + 1], t)) - V(math.sin(t), math.cos(t)) * 5.0; run_ = np.linalg.norm(b - a); yw = math.atan2(b[0] - a[0], b[1] - a[1]); H_ = lv[i + 1] - lv[i] + .05; k = round(H_ / .175); W.add(stairs(3.0, k, H_ / k, run_ / k, STONE, tone(1.02), True, 1.6).at(a[0], lv[i], a[1], yw)); m = (a + b) / 2; W.solid(m[0], m[1], lv[i] - 2, lv[i + 1] + .05, 1.5, run_ / 2, yw, ramp=[lv[i], round(lv[i + 1] + .05, 2)], mat='stone', deck=1)
            for s_ in (-1, 1): e = V(math.cos(yw), -math.sin(yw)) * 1.72 * s_; W.add(dry((a[0] + e[0], lv[i], a[1] + e[1]), (b[0] + e[0], lv[i + 1], b[1] + e[1]), .8, .34, STONE, tone(.9), foot=1.6)); solid2(W, m[0], m[1], lv[i] - 2, lv[i + 1] + .8, .17, run_ / 2, yw, (1.72 * s_, 0), ramp=[lv[i] + .85, lv[i + 1] + .85], mat='stone')
            mid = a + (b - a) * .06; lampat(W, mid[0] + math.cos(yw) * 2.1, lv[i], mid[1] - math.sin(yw) * 2.1, h=3.6, k=1., r=12)
    return n
def church(W):
    t = .30; x, z = at_level(37.5, t); y = float(ground(np.array(x), np.array(z))) + .1; yaw = t + math.pi; ST = tone(1.02, 1.0, 1., .98); D_ = SLATES[1]; o = []; f = []
    lan = lambda x_, y_, w=.8, h=2.6: hole(x_, y_, w, h, w * .75)
    def lancet(x_, y_, z_, w=.8, h=2.6, k=.5): return join([sheet2(Polygon(hole(0, 0, w, h, w * .75)), PLASTER, glow(1., .62, .30)).lit(k).at(x_, y_, z_), box(.06, h + .4, .05, STONE, CAP, bev=0).at(x_, y_ + h / 2 + .2, z_ + .03), box(w, .06, .05, STONE, CAP, bev=0).at(x_, y_ + h * .55, z_ + .03)])
    L_, w_ = 19., 8.4; wins = [-6.6, -2.4, 1.8, 6.0]
    for s in (1, -1):
        r = [wall([(-L_ / 2, -4), (L_ / 2, -4), (L_ / 2, 4.6), (-L_ / 2, 4.6)], [lan(a, 1.2) for a in wins], STONE, ST, .4)] + [lancet(a, 1.2, -.34) for a in wins] + [box(.7, 4.6, .8, STONE, ST, bev=.03).at(a, 2.1, .3) for a in (-8.8, -4.5, -.3, 3.9, 8.2)]
        o += [m.at(0, 0, w_ / 2).rot(rotY(0 if s > 0 else math.pi)) for m in r]
    for s in (1, -1): o.append(wall([(-w_ / 2, -4), (w_ / 2, -4), (w_ / 2, 4.6), (0, 9.4), (-w_ / 2, 4.6)], [lan(0, 1.8, 2.2, 3.0)] if s < 0 else [], STONE, ST, .4).at(s * L_ / 2, 0, 0, s * math.pi / 2)); o.append(lancet(0, 1.8, -.34, 2.2, 3.0, .7).at(s * L_ / 2, 0, 0, s * math.pi / 2) if s < 0 else None)
    o.append(roof(L_, w_, 4.8, .3, .25, SLATE, D_, .05, .16, 5).at(0, 4.6, 0)); tx = L_ / 2 + 2.4
    for i in range(4): a = i * math.pi / 2; o += [wall([(-2.8, -4), (2.8, -4), (2.8, 15), (-2.8, 15)], [hole(0, 10.4, 1.5, 2.4, .9)] + ([lan(0, .0, 1.5, 2.3)] if i == 0 else []), STONE, ST, .5).at(0, 0, 2.8).rot(rotY(a)).at(tx, 0, 0)] + [box(.10, .16, .5, SLATE, D_, bev=0).at(0, 0, 0)] + [quad((-.75, 10.5 + j * .5, 2.35), (.75, 10.5 + j * .5, 2.35), (.75, 10.75 + j * .5, 2.6), (-.75, 10.75 + j * .5, 2.6), SLATE, tone(.6), two=True).rot(rotY(a)).at(tx, 0, 0) for j in range(5)] + [box(5.9, .8, .4, STONE, ST, bev=.02).at(0, 15.3, 2.72).rot(rotY(a)).at(tx, 0, 0)] + [box(.75, .5, .42, STONE, ST, bev=.02).at(q, 15.9, 2.72).rot(rotY(a)).at(tx, 0, 0) for q in (-1.9, 0, 1.9)]
    for a in (-1, 1):
        for b in (-1, 1): o.append(lathe([(.42, 0), (.42, 1.2), (.5, 1.25), (.5, 1.4), (0, 3.0)], 6, STONE, ST, sharp=20).at(tx + a * 2.75, 15.2, b * 2.75))
    o += [box(5.4, .1, 5.4, SLATE, D_, bev=0, faces=4).at(tx, 15.2, 0), tube([(tx, 15, 0), (tx, 19.4, 0)], .05, 6, PLATE, STEEL), box(1.0, .5, .03, PAINT, BRASS, bev=0).at(tx + .1, 19.0, 0)]
    o = [m for m in o if m is not None and not (len(m.v) < 40 and np.ptp(m.v[:, 0]) < .12 and abs(m.v[:, 1]).max() < .2)]; put(W, o, f, x, y, z, yaw); solid2(W, x, z, y - 4, y + 7, L_ / 2, w_ / 2, yaw, mat='stone'); solid2(W, x, z, y - 4, y + 16, 2.9, 2.9, yaw, (tx, 0), mat='stone'); g = rs('grave')
    for i in range(34): a, b = g.uniform(-15, 15), g.uniform(6.5, 13) * (1 if g.random() < .8 else -1); c, s = math.cos(yaw), math.sin(yaw); X, Z = x + a * c + b * s, z - a * s + b * c; W.add(prism([(-.32, -.06), (.32, -.06), (.32, .06), (-.32, .06)], -.5, g.uniform(.6, 1.1), STONE, tone(g.uniform(.7, 1.1)), caps=2).rot(euler(0, g.normal() * .07, g.normal() * .07)).at(X, float(ground(np.array(X), np.array(Z))), Z, yaw + g.normal() * .1), fine=True)
    W.extra['church'] = [round(x, 1), round(y, 1), round(z, 1)]; return x, z, y
def clutter(W):
    g = rs('clutter')
    def on(ms, x, z, a=0, solid=None, y=QUAY, fine=True):
        W.add(*[m.at(x, y, z, a) for m in (ms if isinstance(ms, list) else [ms])], fine=fine)
        if solid: W.solid(x, z, y, y + solid[2], solid[0], solid[1], a, mat=solid[3] if len(solid) > 3 else 'wood', cover=1)
    for x, z, a in ((366.5, 701.6, .1), (491, 706, -.3)): netrail(W, x, z, a)
    for x, z in ((412.6, 706.5), (375.0, 712.4), (500.5, 704.6)):   # stacks of pots
        for i in range(9): spread(W, kit(W, 'pot', lambda: ([], [pot(.29, .40)], [])), ((i % 3) * .60 - .6, (i // 3) * .40, ((i // 3) % 2) * .08, i * 1.1), x, QUAY, z, .3)
        W.solid(x, z, QUAY, QUAY + 1.2, .95, .35, .3, mat='wood', cover=1)
    for x, z, n in ((388.5, 707.2, 3), (418.0, 709.4, 4), (450.5, 708.0, 3), (463.0, 712.6, 5), (483.6, 711.0, 3), (352.0, 699.0, 3), (520.0, 694.0, 4)):
        for i in range(n): a = g.uniform(-.4, .4); s = g.uniform(.75, 1.0); p = [(0, 0, 0), (1.0, 0, .1), (.45, .8, .05), (-1., 0, .15), (.1, 0, 1.0)][i]; spread(W, kit(W, 'crate', lambda: ([], [crate(.9, tint=tone(1.)).damp(WALL)], [])), (*p, g.uniform(-.2, .2)), x, QUAY, z, a, s=(s / .9,) * 3, tint=tone(g.uniform(.75, 1.1), 1.03, .97, .86))
        W.solid(x, z + .1, QUAY, QUAY + (.85 if n < 3 else 1.5), 1.05 if n > 2 else .5, .55, 0, mat='wood', cover=1)
    for x, z in ((396.6, 711.2), (430, 714.6), (456, 714.4), (508, 697.6)):
        for i in range(3): place(W, kit(W, 'barrel', lambda: ([], [barrel()], [])), x + (i % 2) * .62, QUAY, z + (i // 2) * .6, i * 1.3)
        W.solid(x + .3, z + .3, QUAY, QUAY + .9, .55, .55, mat='wood', cover=1)
    for x, z in ((417.5, 752.6), (455.6, 733.4)): tree(W, x, QUAY, z, g)
    for _ in range(46):      # thorns on the slopes round the town, more of them in the folds of the ground
        t = g.uniform(-1.35, 1.35); r = g.uniform(205, 330); x, z = HX + r * math.sin(t), HZ + r * math.cos(t); y = float(W.top(x, z)); tree(W, x, y - .15, z, g) if 6 < y < 60 else None
    for x, z in ((405, 704.5), (470, 706.5), (384, 703.8)): place(W, kit(W, 'nets', lambda: ([], [netheap(np.random.default_rng(3), mark=WALL)], [])), x, QUAY, z, g.uniform(0, 6), tint=NETS[int(x) % 3]); place(W, kit(W, 'coil', lambda: ([], [coil(.34, 4)], [])), x + 1.6, QUAY, z + .7)
    crane(W, 440.5, 704.2, math.pi)
    for x, z, a in ((398, 713.4, .5), (466, 709.2, 2.2)):   # hand barrows
        on([box(1.5, .06, .75, PLANKS, tone(.9), grain=0).at(0, .55, 0), box(2.7, .07, .07, TIMBER, W1).at(-.3, .52, .33), box(2.7, .07, .07, TIMBER, W1).at(-.3, .52, -.33), lathe([(.30, -.03), (.34, -.03), (.34, .03), (.30, .03), (.30, -.03)], 14, RUST, tone(.7)).rot(rotX(math.pi / 2)).at(.7, .34, .42), lathe([(.30, -.03), (.34, -.03), (.34, .03), (.30, .03), (.30, -.03)], 14, RUST, tone(.7)).rot(rotX(math.pi / 2)).at(.7, .34, -.42)], x, z, a, (.8, .45, .7))
def townspots(W):
    PI = math.pi; S = W.spot; q = QUAY; S('quayLand', 397, 705.6, 0, q)
    for i in range(6): x = 384.6 + i * 3.9; S('hostage%d' % i, x, 714.9, PI, q); S('holder%d' % i, x + 1.15, 715.9, PI, q)
    S('square', 436, 729.6, 0, q)
    for i, (x, z, a) in enumerate(((421.5, 737.5, 2.4), (450.2, 738.4, -2.4), (430.6, 746.5, 3.0), (442.6, 747.6, -2.9), (418.2, 729.2, 1.9), (453.6, 731.6, -1.9), (433.6, 749.6, PI), (440.4, 722.0, PI))): S('sq%d' % i, x, z, a, q)
    for i, (x, z, a) in enumerate(((472.0, 716.0, PI), (474.4, 716.4, PI), (469.6, 716.3, 2.9), (477.4, 716.0, -2.9), (481.2, 716.3, PI), (484.0, 715.4, -2.6))): S('crew%d' % i, x, z, a, q)
    S('falseLight', 487, 556, 1.2, 0); S('harbourMouth', 418, 572, 0, 0)
    for i, (x, z, a) in enumerate(((388, 540, .25), (428, 520, 0), (468, 534, -.3))): S('gb%d' % i, x, z, a, 0)
    for i, (x, z, a) in enumerate(((404, 696.6, PI / 2), (452, 696.6, PI / 2), (492, 690.4, PI / 2 + .42))): S('boat%d' % i, x, z, a, 0)
    for i, (x, z, a) in enumerate(((424.4, 704.6, PI - .15), (426.6, 705.3, PI + .2), (422.6, 706.2, 2.7), (428.4, 706.4, -2.7))): S('dawn%d' % i, x, z, a, q)
    S('dawnCam', 418.6, 699.0, .72, q + 1.9); S('ferryStart', 962, 300, -1.06, 0); S('ferryTeeth', 742, 422, -1.06, 0); S('ferrySafe', 640, 366, -.62, 0); S('ferryBerth', 486, 640, .35, 0)


# ---------------------------------------------------------------- Wheal Sorrow, above the sea
def ragged(L_, top, g, d1, d0):
    """The top of a wall that has fallen in, right to left: steps of whole courses, lowest somewhere in the middle, a gable's stump left standing."""
    n = max(6, int(L_ / .85)); e = np.sort(np.r_[0, 1, g.uniform(.04, .96, n - 1)]); u = (e[:-1] + e[1:]) / 2; m = g.uniform(.3, .7); dip = g.uniform(1.6, 3.6); h = top - (d0 + (d1 - d0) * u) - dip * np.exp(-((u - m) / .22) ** 2) + 1.1 * np.exp(-((u - m + .34) / .10) ** 2) + g.normal(size=n) * .22; h = np.round(h / .42) * .42; P = []
    for a, b, y in zip(e[:-1], e[1:], h): P += [(L_ / 2 - L_ * a, y), (L_ / 2 - L_ * b, y - .06)]
    return P
def enginehouse(w, d, h, seed, roofed=True, lit=0., boil=True):
    """A pumping engine's house: thick granite walls, tall arched openings, the chimney at its corner, stone below and brick above."""
    g = np.random.default_rng(seed); ST = tone(g.uniform(.85, 1.0), 1.03, 1, .95); o = []; br = (BRICK, tone(1.15, 1.08, .92, .82))
    def arched(x, y, ww, hh): return hole(x, y, ww, hh, ww * .42)
    drop = g.uniform(.2, 3.4, 4)
    F = {0: [arched(0, 0, 2.6, 3.4), arched(0, 7.2, 1.6, 2.2)], 1: [arched(-1.6, .4, 1.2, 2.0), arched(1.7, 5.4, 1.2, 2.0), arched(-1.2, 9.6, 1.1, 1.7)], 2: [arched(0, 1.2, 1.4, 2.6), arched(0, 7.6, 1.4, 2.2)], 3: [arched(1.2, .4, 1.2, 2.0), arched(-1.4, 5.6, 1.2, 2.0)]}
    for i, (L_, off) in enumerate(((w, d / 2), (d, w / 2), (w, d / 2), (d, w / 2))):
        gab = i in (0, 2) and True; top = h; rag = [] if roofed else ragged(L_, top, g, drop[i], drop[(i + 1) % 4]); shp = [(-L_ / 2, -3), (L_ / 2, -3)] + ([(L_ / 2, top)] + ([(0, top + 3.0)] if gab else []) + [(-L_ / 2, top)] if roofed else rag); r = [wall(shp, F[i], STONE, ST, .9, BRICK, br[1], back=(STONE, tone(.55)))]
        for hx in F[i]: x_ = (hx[0][0] + hx[1][0]) / 2; ww = hx[1][0] - hx[0][0]; y_ = max(p[1] for p in hx) - ww * .42; pts = [(x_ + math.cos(t) * (ww / 2 + .02), y_ + math.sin(t) * ww * .42) for t in np.linspace(0, math.pi, 9)]; out = [(x_ + math.cos(t) * (ww / 2 + .38), y_ + math.sin(t) * (ww * .42 + .36)) for t in np.linspace(math.pi, 0, 9)]; r.append(sheet2(Polygon(pts + out).buffer(0), BRICK, br[1], .02))
        if lit: r += [sheet2(Polygon(hx), PLASTER, glow(1., .52, .20), -.85).lit(lit) for hx in F[i]]
        o += [m.at(0, 0, off).rot(rotY(i * math.pi / 2)) for m in r]
    if roofed: o.append(roof(d, w, 3.0, .3, .2, SLATE, SLATES[1], .06, .16, 4).rot(rotY(math.pi / 2)).at(0, h, 0))
    cx, cz = -w / 2 - .6, -d / 2 + 1.2; H_ = h + (7 if roofed else 5.5); o += [lathe([(1.75, -3), (1.5, H_ * .62), (1.56, H_ * .62), (1.56, H_ * .62 + .2)], 14, STONE, ST, sharp=50).at(cx, 0, cz), lathe([(1.42, H_ * .62 + .2), (1.12, H_ - .6), (1.30, H_ - .55), (1.34, H_), (.85, H_ + .02), (.85, H_ - 2)], 14, BRICK, br[1], sharp=50).at(cx, 0, cz)]; return o, (cx, cz, H_)
def wheal(W, gh):
    """Three engine houses, the shaft's headframe, the tip."""
    X, Z = WHEAL
    for i, (x, z, yaw, w, d, h, rf, lt) in enumerate(((X - 34, Z + 6, 2.7, 7.2, 9.6, 13.5, False, 0), (X + 6, Z + 40, 3.3, 8.0, 10.8, 14.5, True, .8), (X + 58, Z + 18, 3.7, 7.0, 9.0, 12.5, False, 0))):
        y = min(float(gh(np.array(x + a), np.array(z + b))) for a in (-4, 4) for b in (-4, 4)); o, (cx, cz, H_) = enginehouse(w, d, h, 900 + i, rf, lt); put(W, o, [], x, y, z, yaw); solid2(W, x, z, y - 3, y + h, w / 2, d / 2, yaw, mat='stone'); solid2(W, x, z, y - 3, y + H_, 1.4, 1.4, yaw, (cx, cz), mat='stone')
        if rf: W.lamp(x, y + 4, z, (1, .52, .2), 1., 14, show=0); c, s = math.cos(yaw), math.sin(yaw); W.extra.setdefault('smoke', []).append([round(x + cx * c + cz * s, 1), round(y + H_ + .5, 1), round(z - cx * s + cz * c, 1), 1])
    sx, sz = X + 2, Z + 14; y = float(gh(np.array(sx), np.array(sz))) + .1; W.extra['shaft'] = [sx, round(y, 2), sz]; o = []; TB = tone(.62, 1.05, .97, .85)   # the headframe over the shaft
    for a in (-1, 1):
        for b in (-1, 1): o.append(beam((a * 2.6, -1, b * 2.6), (a * 1.1, 12.5, b * 1.1), .34, .34, TIMBER, TB))
        for y0, y1, q0, q1 in ((0, 4, 2.6, 2.1), (4, 8.2, 2.1, 1.62), (8.2, 12, 1.62, 1.15)): o += [beam((a * q0, y0, -q0), (a * q1, y1, q1), .16, .16, TIMBER, TB), beam((-q0, y0, a * q0), (q1, y1, a * q1), .16, .16, TIMBER, TB), beam((a * q1, y1, -q1), (a * q1, y1, q1), .20, .20, TIMBER, TB), beam((-q1, y1, a * q1), (q1, y1, a * q1), .20, .20, TIMBER, TB)]
    o += [beam((0, 12.4, 1.0), (0, -1, 9.5), .34, .34, TIMBER, TB), lathe([(1.25, -.10), (1.45, -.10), (1.45, .10), (1.25, .10), (1.25, -.10)], 20, RUST, tone(.7)).rot(rotZ(math.pi / 2)).at(.35, 12.8, 0), lathe([(1.25, -.10), (1.45, -.10), (1.45, .10), (1.25, .10), (1.25, -.10)], 20, RUST, tone(.7)).rot(rotZ(math.pi / 2)).at(-.35, 12.8, 0)] + [beam((s * .35, 12.8 - 1.35 * math.cos(a), -1.35 * math.sin(a)), (s * .35, 12.8 + 1.35 * math.cos(a), 1.35 * math.sin(a)), .06, .06, RUST, tone(.7)) for s in (-1, 1) for a in np.arange(4) * math.pi / 4]
    o += [lathe([(2.4, -4), (2.4, .7), (3.0, .7), (3.0, -2)], 18, STONE, tone(.9), sharp=30), cyl(2.3, .05, seg=18, lay=PLATE, tint=tone(.02), caps=2).at(0, -2.6, 0)]; put(W, o, [], sx, y, sz, .3); W.solid(sx, sz, y - 3, y + .7, 2.6, 2.6, mat='stone')
    for a in (-1, 1): solid2(W, sx, sz, y, y + 12.5, .3, .3, .3, (a * 1.9, 1.9), mat='wood'); solid2(W, sx, sz, y, y + 12.5, .3, .3, .3, (a * 1.9, -1.9), mat='wood')
    W.lamp(sx, y + 4.4, sz + 1.4, (1, .62, .28), 1.2, 16, show=1); W.add(lampcage(1.).at(sx, y + 4.8, sz + 1.4)); W.spot('shaftTop', sx, sz, math.pi, y + 1); W.spot('wheal', sx + 1, sz - 16, math.pi, float(gh(np.array(sx + 1), np.array(sz - 16)))); W.spot('kettleFall', X + 48, 628, math.pi, 0); W.spot('lifeboat0', X + 78, 606, -1.9, 0)


# ---------------------------------------------------------------- the storm engine out on the reef
mastparts = []; mastparts_far = []
def mastmesh(seed=0):
    """A steel mast 62 m tall on four legs, a copper coil and three rings near the top, a crown of rods. Its foot is at the origin."""
    o = []; ST = tone(.72, .98, 1., 1.04); CU = tone(1.12, 1.42, .92, .62); H_ = 52.; w = lambda y: 4.6 * (1 - y / H_) ** 1.25 + .85
    ys = [0, 7, 13.5, 19.5, 25, 30, 34.6, 39, 43, 46.8, 50.2]
    for a in (-1, 1):
        for b in (-1, 1): o.append(tube([(a * w(y), y, b * w(y)) for y in ys], [.34 - .017 * i for i in range(len(ys))], 6, PLATE, ST, caps=False))
    for i, (y0, y1) in enumerate(zip(ys[:-1], ys[1:])):
        for r in range(4):
            R = rotY(r * math.pi / 2); p, q = w(y0), w(y1); o += [beam(R @ V(-p, y0, p), R @ V(q, y1, q), .16, .16, PLATE, ST, bev=0, faces=51), beam(R @ V(p, y0, p), R @ V(-q, y1, q), .16, .16, PLATE, ST, bev=0, faces=51), beam(R @ V(-q, y1, q), R @ V(q, y1, q), .20, .20, PLATE, ST, bev=0, faces=51)]
    IRON = paint(0x23292e); GLAZE = paint(0x6b2f1c, 1.1); BONE = paint(0xcfc5ae); ring_ = lambda r, t, y, n=30, k=7, c=CU: tube([(math.cos(a) * r, y, math.sin(a) * r) for a in np.linspace(0, 2 * math.pi, n + 1)], t, k, PLATE, c, caps=False)
    def sheds(r0, r1, h, n, c, seg=14):   # a glazed insulator: skirts one under another
        P = [(r0 * .6, 0)]
        for k in range(n): a = k / n; r = r0 + (r1 - r0) * a; y = h * a; e = h / n; P += [(r * .62, y + e * .08), (r, y + e * .30), (r * .97, y + e * .44), (r * .66, y + e * .92)]
        return lathe(P + [(r1 * .6, h)], seg, PAINT, c, sharp=48)
    # a deck at the head of the lattice, railed, with the warning lamps
    o += [cyl(3.5, .16, seg=8, lay=PLATE, tint=ST).at(0, 43.2, 0), cyl(1.9, 1.5, 3.3, 8, PLATE, ST, caps=0).at(0, 41.7, 0)]; c8 = [(math.cos(a) * 3.4, math.sin(a) * 3.4) for a in (np.arange(9) + .5) * math.pi / 4]
    for a, b in zip(c8[:-1], c8[1:]): o += [beam((a[0], 43.3, a[1]), (a[0], 44.5, a[1]), .07, .07, PLATE, ST, bev=0, faces=51)] + [beam((a[0], y, a[1]), (b[0], y, b[1]), .05, .05, PLATE, ST, bev=0, faces=51) for y in (43.9, 44.5)]
    for k in range(4): a = k * math.pi / 2 + .39; o += [cyl(.17, .34, .12, 8, PLASTER, glow(1., .24, .07), glow=1.).at(math.cos(a) * 3.4, 44.55, math.sin(a) * 3.4)]
    # the coil: brown glaze under it, copper round it, bone-white glaze above
    o += [sheds(1.75, 1.35, 3.0, 5, GLAZE).at(0, 43.3, 0), cyl(1.12, 7.6, .74, 12, PAINT, IRON, caps=2).at(0, 46.2, 0), tube([(math.cos(t) * (1.74 - .0068 * t), 46.6 + t * .0924, math.sin(t) * (1.74 - .0068 * t)) for t in np.linspace(0, 11.5 * 2 * math.pi, int(11.5 * 13))], .17, 5, PLATE, CU, caps=False), sheds(1.05, .78, 2.5, 5, BONE, 12).at(0, 53.6, 0)]
    for a in range(4): t = a * math.pi / 2 + .5; o.append(beam((math.cos(t) * 1.86, 46.2, math.sin(t) * 1.86), (math.cos(t) * 1.34, 53.9, math.sin(t) * 1.34), .13, .22, TIMBER, tone(.42), bev=0, faces=51))
    # the great ring and the small one, on spokes, and the ball with its rods
    o += [ring_(3.9, .46, 56.6, 32, 9), ring_(2.35, .30, 58.9, 26, 8), cyl(.42, 4.6, .30, 10, PAINT, IRON, caps=0).at(0, 55.8, 0)]
    for k in range(6): a = k * math.pi / 3 + .2; o.append(beam((math.cos(a) * .3, 56.6, math.sin(a) * .3), (math.cos(a) * 3.6, 56.6, math.sin(a) * 3.6), .13, .20, PAINT, IRON, bev=0, faces=51))
    for k in range(4): a = k * math.pi / 2; o.append(beam((math.cos(a) * .3, 58.9, math.sin(a) * .3), (math.cos(a) * 2.2, 58.9, math.sin(a) * 2.2), .10, .14, PAINT, IRON, bev=0, faces=51))
    o += [lathe([(0, 60.0), (.62, 60.15), (1.08, 60.7), (1.18, 61.25), (1.08, 61.8), (.62, 62.35), (0, 62.5)], 16, PLATE, CU, sharp=60), cyl(.09, 4.2, .02, 6, PLATE, ST).at(0, 62.3, 0)]
    for i in range(8): a = i * math.pi / 4; o.append(cyl(.05, 2.7, .015, 5, PLATE, ST).rot(rotX(.86)).rot(rotY(a)).at(math.sin(a) * .85, 61.9, math.cos(a) * .85))
    for a in (-1, 1): o.append(tube([(a * (w(y) + .28), y, -w(y) - .1) for y in (.4, 6, 13, 20, 28, 36, 41.6)] + [(a * 1.2, 43.4, -1.2)], .13, 5, PLATE, tone(.18), caps=False))      # the feed, up two of the legs
    # the works between the legs: a transformer with its fins, a door, a red lamp
    o += [box(3.0, 2.7, 2.5, PAINT, paint(0x39434a), bev=.06).at(0, 1.6, 0), box(1.6, 1.5, .1, PAINT, paint(0x1d2226), bev=.02).at(0, 1.7, 1.3), lathe([(0, 0), (.16, .02), (.16, .1), (0, .12)], 10, PLASTER, glow(1., .32, .10), glow=1.).rot(rotX(math.pi / 2)).at(.9, 2.7, 1.27), ladder(43, .5, PLATE, ST).at(0, .3, 2.2) if False else ladder(26, .5, PLATE, ST).at(0, .3, 2.9)]
    o += [box(.06, 2.1, .42, PAINT, paint(0x39434a), bev=0, faces=63).at(a * 1.72, 1.6, -.9 + k * .3) for a in (-1, 1) for k in range(7)] + [sheds(.24, .17, .9, 4, GLAZE, 8).at(a * .85, 2.95, -.5) for a in (-1, 0, 1)]; mastparts[:] = o
    # from a long way off: the same outline with a sixth of the work
    F_ = [tube([(a * w(y), y, b * w(y)) for y in (0, 13.5, 25, 34.6, 43, 50.2)], [.36, .32, .28, .25, .22, .19], 3, PLATE, ST, caps=False) for a in (-1, 1) for b in (-1, 1)]
    for y0, y1 in zip(ys[:-1], ys[1:]):
        for r in range(4):
            R = rotY(r * math.pi / 2); p, q = w(y0), w(y1); t = .10
            for a, b in ((V(-p, y0, p), V(q, y1, q)), (V(p, y0, p), V(-q, y1, q)), (V(-q, y1, q), V(q, y1, q))): n = unit(np.cross(b - a, [0, 0, 1])) * t; F_.append(quad(R @ (a + n), R @ (a - n), R @ (b - n), R @ (b + n), PLATE, ST, two=True))
    F_ += [cyl(3.5, .2, seg=8, lay=PLATE, tint=ST).at(0, 43.2, 0), cyl(1.9, 1.5, 3.3, 6, PLATE, ST, caps=0).at(0, 41.7, 0), cyl(1.5, 2.9, 1.2, 8, PAINT, GLAZE, caps=0).at(0, 43.3, 0), lathe([(1.86, 46.2), (1.90, 46.6), (1.38, 53.5), (1.0, 53.7), (.7, 56.2)], 9, PLATE, CU, sharp=40), ring_(3.9, .46, 56.6, 16, 4), ring_(2.35, .30, 58.9, 12, 4), cyl(.42, 4.6, .30, 5, PAINT, IRON, caps=0).at(0, 55.8, 0), lathe([(0, 60.0), (1.08, 60.6), (1.18, 61.25), (1.08, 61.9), (0, 62.5)], 8, PLATE, CU, sharp=60), cyl(.10, 4.2, .02, 3, PLATE, ST, caps=0).at(0, 62.3, 0), box(3.0, 2.7, 2.5, PAINT, paint(0x39434a), bev=0).at(0, 1.6, 0)]
    F_ += [box(6.8, .16, .16, PAINT, IRON, bev=0).at(0, 56.6, 0, k * math.pi / 3 + .2) for k in range(3)] + [cyl(.2, .4, .2, 4, PLASTER, glow(1., .24, .07), glow=1.).at(math.cos(a) * 3.4, 44.55, math.sin(a) * 3.4) for a in np.arange(4) * math.pi / 2 + .39]; mastparts_far[:] = F_; return join(o)
def engineworks(W):
    ex, ez = ENGINE; W.mast = mastmesh(); CP = tone(.86, 1, 1, 1.02)
    for i, (x, z) in enumerate(MASTS):
        yaw = math.atan2(ex - x, ez - z); top = 8.8; W.masts.append([round(x, 3), top, round(z, 3), round(yaw, 4)]); W.solid(x, z, 1, top, 6.4, 6.4, yaw, mat='stone', deck=1); W.solid(x, z, top, top + 22, 3.2, 3.2, yaw, mat='metal', name='mast%d' % i); W.solid(x, z, top + 22, top + 43, 1.8, 1.8, yaw, mat='metal', name='mast%d' % i); W.solid(x, z, top + 43, top + 63, 2.4, 2.4, yaw, mat='metal', name='mast%d' % i); W.spot('mast%d' % i, x, z, yaw, top + 50)
        o = [prism([(-6.4, -6.4), (6.4, -6.4), (6.4, 6.4), (-6.4, 6.4)], 1, top, CONCRETE, CP, caps=2)] + [box(1.7, .8, 1.7, CONCRETE, tone(.75), bev=.06).at(a * 5.0, top - .1, b * 5.0) for a in (-1, 1) for b in (-1, 1)] + [ladder(9.5, .6, RUST, tone(.8)).at(0, -.6, 6.5), box(4.2, 2.9, 3.0, CORRUG, tone(.8), bev=.02).at(-4.0, top + 1.3, -4.2) if False else None]
        for a in (-1, 1): o.append(tube(smooth([(a * 1.1, top + 1.6, 1.0), (a * 2.2, top + .6, 3.6), (a * 3.0, top - .3, 6.7), (a * 3.2, 2, 7.6), (a * 3.0, -4, 10)], 5), .22, 7, PLATE, tone(.25), caps=False))      # cables as thick as an arm, down into the sea
        for a in (-1, 1): o += [dry((a * 6.2, top, -6.2), (a * 6.2, top, 6.2), .01, .1)] if False else [tube([(a * 6.2, top + 1.05, -6.2), (a * 6.2, top + 1.05, 6.2)], .035, 5, RUST, tone(.8))] + [cyl(.035, 1.05, seg=5, lay=RUST, tint=tone(.8)).at(a * 6.2, top, q) for q in np.linspace(-6, 6, 7)]
        # a switch house in brick, two tanks on their saddles, a stage for boats on the lee side
        fine = []; o += [box(2.7, 2.5, 2.3, BRICK, tone(1.05, 1.05, .95, .88), bev=.02).at(-4.4, top + 1.25, 3.6), box(3.1, .16, 2.7, CONCRETE, tone(.7), bev=.03).at(-4.4, top + 2.58, 3.6), box(.9, 1.9, .06, PAINTWOOD, tone(.5, .7, 1, 1.05), bev=.01).at(-3.9, top + .95, 4.77), box(.62, .62, .05, PLASTER, glow(1., .62, .26), glow=1., bev=0).at(-5.05, top + 1.55, 4.76)]
        for q in (-1, 1): o += [lathe([(0, -2.5), (.55, -2.42), (.95, -2.1), (.95, 2.1), (.55, 2.42), (0, 2.5)], 14, PLATE, paint(0x5b6a68), sharp=40).rot(rotZ(math.pi / 2)).at(.2, top + 1.25, -4.5 + (q - 1) * 0 + (0 if q < 0 else 2.15) - .55)] + [box(.35, .7, 1.5, CONCRETE, tone(.8), bev=.02).at(.2 + e * 1.5, top + .35, -4.5 + (0 if q < 0 else 2.15) - .55) for e in (-1, 1)]
        o += [box(3.4, .14, 5.2, PLANKS, tone(.72), grain=2, bev=.02).at(8.6, 3.3, 0)] + [beam((8.6 + a * 1.5, -5, b * 2.3), (8.6 + a * 1.5, 4.3 if a > 0 else 3.3, b * 2.3), .28, .28, TIMBER, tone(.55)) for a in (-1, 1) for b in (-1, 0, 1)] + [quad((6.42, top - .02 - 5.6 * k / 9, -2.4 + k * .52), (7.5, top - .02 - 5.6 * k / 9, -2.4 + k * .52), (7.5, top - .02 - 5.6 * k / 9, -1.88 + k * .52), (6.42, top - .02 - 5.6 * k / 9, -1.88 + k * .52), PLATE, tone(.5), two=True) for k in range(9)]
        fine += [coil(.5, 5).at(4.6, top, 4.4), box(.9, .7, .6, PAINTWOOD, paint(0x3f6470), bev=.01).at(5.2, top + .35, 2.8), box(.9, .7, .6, PAINTWOOD, tone(.8), bev=.01).at(5.3, top + 1.05, 2.8, .2)]
        solid2(W, x, z, top, top + 2.6, 1.45, 1.25, yaw, (-4.4, 3.6), mat='stone'); solid2(W, x, z, top, top + 2.2, 2.6, 2.0, yaw, (.2, -4.0), mat='metal'); solid2(W, x, z, 2.8, 3.37, 1.7, 2.6, yaw, (8.6, 0), mat='wood', deck=1); W.lamp(x - 5.05 * math.cos(yaw) + 5.1 * math.sin(yaw), top + 1.6, z + 5.05 * math.sin(yaw) + 5.1 * math.cos(yaw), (1, .62, .26), .7, 9, show=1)
        put(W, [q for q in o if q is not None], fine, x, 0, z, yaw); W.lamp(x + math.sin(yaw) * 1.3 + math.cos(yaw) * .9, top + 2.6, z + math.cos(yaw) * 1.3 - math.sin(yaw) * .9, (1, .3, .1), 1.2, 16, show=1, name='mast%d' % i)
    W.spot('engine', ex, ez, 0, 0); W.spot('rise', ex, ez, 0, -6); W.spot('eyeIn', ex - 4, ez + 300, math.pi, 44)
def build(W, gh): quay(W); mole(W); front(W); square(W); n = streets(W); church(W); clutter(W); townspots(W); wheal(W, gh); engineworks(W); return n
