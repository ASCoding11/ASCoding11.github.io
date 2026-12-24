"""Buildings: walls with real openings, sash windows, slate roofs that sag a little, chimneys, stairs, stone walls. Everything is made facing +Z,
standing on y = 0, and then put in its place. Plain pieces are always drawn; pieces in `fine` only near to."""
from bits import *
import shapely
from shapely.geometry import Polygon, box as sbox
WARM = [(1., .60, .26), (1., .66, .34), (1., .72, .42), (1., .54, .22), (.95, .74, .50)]; PANE = (.13, .145, .155); LIME = dict(white=tone(1.12, 1, 1, .97), cream=tone(1.08, 1.03, .98, .84), pink=tone(1.06, 1.08, .93, .86), blue=tone(1.0, .90, 1., 1.06), sea=tone(.98, .90, 1.02, .93), ochre=tone(1.02, 1.10, .96, .68), grey=tone(.86, .98, 1., 1.02)); SLATES = [tone(.92, .96, 1., 1.08), tone(.80, .98, 1., 1.06), tone(1.02, 1.04, 1., .96), tone(.88, .94, 1.02, 1.0)]; DOORS = [0x6d2318, 0x1f3b55, 0x24493a, 0x7a5a1c, 0x30363b, 0x54718a, 0x8a3b1a]


def sheet2(poly, lay, tint, z=0., uvs=1., flip=False):
    """A flat shape in the XY plane facing +Z (shapely polygon, may have holes)."""
    P, T, ids = [], [], {}
    for g in shapely.constrained_delaunay_triangles(poly).geoms:
        q = list(g.exterior.coords)[:3]; a, b, c = q; cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); k = []
        for p in q: key = (round(p[0], 4), round(p[1], 4)); k.append(ids.setdefault(key, len(ids)))
        if len(set(k)) == 3: T.append(tuple(k) if (cr > 0) != flip else tuple(k[::-1]))
    v = np.array([(x, y, z) for x, y in ids]); return Mesh(v, np.tile([0, 0, -1 if flip else 1], (len(v), 1)), v[:, :2] / TILE[lay] * uvs, T, lay, tint)
def plate(x0, y0, x1, y1, z, lay, tint, **k): return quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), lay, tint, **k)
def hole(x, y, w, h, arch=0.):
    """An opening: x is its middle, y its foot. arch: how far the head rises above the square part."""
    if arch <= 0: return [(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)]
    n = 7; a = np.linspace(0, math.pi, n); return [(x - w / 2, y), (x + w / 2, y)] + [(x + math.cos(t) * w / 2, y + h + math.sin(t) * arch) for t in a]
def wall(shape, holes, lay=STONE, tint=tone(1), t=.42, rl=None, rt=None, back=None, uvs=1.):
    """A wall whose outer face is at z = 0. shape: its outline [(x, y)]; holes: from hole(). Each opening gets sides t deep. back: also an inner face (lay, tint)."""
    P = Polygon(shape, []); H = [Polygon(h).buffer(0) for h in holes]; P = P.difference(shapely.union_all(H)) if H else P; gs = P.geoms if hasattr(P, 'geoms') else [P]; o = [sheet2(g, lay, tint, uvs=uvs) for g in gs]; rl = lay if rl is None else rl; rt = tint if rt is None else rt
    if back: o += [sheet2(g, back[0], back[1], -t, flip=True) for g in gs]
    for h in holes:
        for a, b in zip(h, h[1:] + h[:1]): o.append(quad((a[0], a[1], 0), (b[0], b[1], 0), (b[0], b[1], -t), (a[0], a[1], -t), rl, rt))      # faces into the opening
    return join(o)
WALL, DOOR, WIN = 2., 3., 4.     # marks for the game (js/mat.js): this wall, this door, this window is coloured house by house
def sash(w, h, on=None, z=0., bars=(2, 3), fr=WHITE, k=1., arch=0., mark=0):
    """A window: a painted board with the panes laid on it, cheap and right from any distance. on: glow colour, or None for dark glass."""
    g = .07; o = [sheet2(Polygon(hole(0, 0, w, h, arch)), PAINTWOOD, fr, z)]; nx, ny = bars; iw, ih = (w - g * 2) / nx, (h - g * 2) / ny
    for i in range(nx):
        for j in range(ny):
            e = .016 if 1 else 0; mid = .022 if ny > 1 and j in (ny // 2 - 1, ny // 2) else 0; x0, y0 = -w / 2 + g + i * iw + e, g + j * ih + e; x1, y1 = x0 + iw - 2 * e, y0 + ih - 2 * e
            o.append(plate(x0, y0, x1, y1, z + .012, PAINT, PANE, glow=min(1, k * (.75 + .35 * j / max(1, ny - 1))), wet=WIN + mark) if mark else plate(x0, y0, x1, y1, z + .012, PLASTER, glow(*on), glow=k * (.75 + .35 * j / max(1, ny - 1))) if on else plate(x0, y0, x1, y1, z + .012, PAINT, PANE, wet=1.))
    return join(o)
def sash3(w, h, bars=(2, 3), fr=WHITE):   # the same window's real frame, for close to
    o = [box(.09, h, .07, PAINTWOOD, fr, bev=.008).at(s * (w / 2 - .04), h / 2, .05) for s in (-1, 1)] + [box(w, .08, .07, PAINTWOOD, fr, bev=.008).at(0, y, .05) for y in (.04, h - .04)] + [box(w - .1, .055, .06, PAINTWOOD, fr, bev=.006).at(0, h / 2, .06)]
    o += [box(.028, h - .12, .035, PAINTWOOD, fr, bev=.004).at(-w / 2 + .07 + i * (w - .14) / bars[0], h / 2, .035) for i in range(1, bars[0])] + [box(w - .12, .028, .035, PAINTWOOD, fr, bev=.004).at(0, .07 + j * (h - .14) / bars[1], .035) for j in range(1, bars[1])]; return join(o)
def door(w=.92, h=2.0, col=DOORS[0], lite=None):
    o = [plate(-w / 2, 0, w / 2, h, 0, PAINTWOOD, paint(col), flip=True)] + [box(w - .16, .11, .035, PAINTWOOD, paint(col, .9), bev=.01).at(0, y, .015) for y in (.3, 1.0, h - .22)]
    o.append(cyl(.03, .05, seg=8, lay=PAINT, tint=BRASS, bev=.01).rot(rotX(math.pi / 2)).at(w / 2 - .10, 1.02, .0)); return join(o)
def roof(w, d, h, over=.28, side=.16, lay=SLATE, tint=SLATES[0], sag=.07, t=.13, n=4, ridge=tone(.7, 1, .95, .9), g=None, hip=0.):
    """A slate roof over w x d, its ridge along X, h high. sag: how far the old timbers have settled."""
    hd = d / 2 + over; sl = math.hypot(h, d / 2); drop = over * h / (d / 2); xs = np.linspace(-w / 2 - side, w / 2 + side, n + 1); sg = lambda x: sag * (1 - (x / (w / 2 + side)) ** 2); o = []
    for s in (1, -1):
        P, N, U, T = [], [], [], []; nn = unit(V(0, d / 2, s * h))
        for i, x in enumerate(xs):
            y = h - sg(x); xr = x * (1 - hip); P += [(xr, y, 0), (x, -drop - sg(x) * .5, s * hd)]; N += [nn, nn]; U += [(x * s / TILE[lay], sl * 1.15 / TILE[lay]), (x * s / TILE[lay], 0)]
        for i in range(n): a = i * 2; q = [(a, a + 1, a + 3), (a, a + 3, a + 2)]; T += q if s > 0 else [x_[::-1] for x_ in q]
        M = Mesh(P, N, U, T, lay, tint); o += [M.at(0, t, 0)]; b = [(xs[0], -drop, s * hd), (xs[-1], -drop, s * hd)]
        o.append(quad((b[0][0], b[0][1] - .02, b[0][2]), (b[1][0], b[1][1] - .02, b[1][2]), (b[1][0], b[1][1] + t, b[1][2]), (b[0][0], b[0][1] + t, b[0][2]), lay, tone(.5)) if s > 0 else quad((b[1][0], b[1][1] - .02, b[1][2]), (b[0][0], b[0][1] - .02, b[0][2]), (b[0][0], b[0][1] + t, b[0][2]), (b[1][0], b[1][1] + t, b[1][2]), lay, tone(.5)))
    if not hip:
        for s in (1, -1):
            x = xs[-1 if s > 0 else 0]; e = h - sg(x)
            for q in (1, -1): a, b, c, d_ = (x, -drop, q * hd), (x, e, 0), (x, e + t, 0), (x, -drop + t, q * hd); o.append(quad(a, b, c, d_, PAINTWOOD, WHITE if g is None else g) if (s * q) > 0 else quad(b, a, d_, c, PAINTWOOD, WHITE if g is None else g))
            o.append(quad((x, -drop, hd), (x, -drop, -hd), (x, -drop + .01, -hd), (x, -drop + .01, hd), lay, tint))
    o.append(tube([(x * (1 - hip), h + t - .01 - sg(x), 0) for x in xs], .10, 5, SLATE, ridge, caps=False)); return join(o)
def chimney(w=.95, d=.6, h=1.6, lay=STONE, tint=tone(.9), pots=2):
    o = [box(w, h, d, lay, tint, bev=0, faces=51).at(0, h / 2, 0), box(w + .16, .12, d + .16, STONE, tone(.7), bev=.02).at(0, h - .02, 0)]
    for i in range(pots): o.append(cyl(.125, .42, .10, seg=7, lay=PAINT, tint=paint(0x9c5a3a), caps=0).at((i - (pots - 1) / 2) * w / max(1, pots) * .95, h + .02, 0))
    return join(o)


def house(w, d, h, seed=0, lay=PLASTER, tint=None, pitch=.82, lit=.5, near=True, front=None, dormer=None, chim=None, stone=tone(.95, 1.03, 1, .95), base=3., frame=WHITE, doorc=None, doorx=None, slate=None, backwin=True, kit=False, hood=True):
    """One house: w across the front, d deep, h to the eaves. Returns (pieces always drawn, fine pieces, how high the ridge is, the plain far version)."""
    g = np.random.default_rng(seed); tint = tint if tint is not None else list(LIME.values())[g.integers(7)]; o, f, q = [], [], []; rh = d / 2 * pitch; st = max(1, round(h / 2.7)); sh = h / st; nw = max(1, int((w - .8) / 2.1)); xs = [(-w / 2 + (i + .5) * w / nw) for i in range(nw)]; dx = xs[g.integers(nw)] if doorx is None else doorx; doorc = doorc or DOORS[g.integers(len(DOORS))]; ww, wh = g.uniform(.86, 1.05), g.uniform(1.15, 1.4); slate = slate or SLATES[g.integers(4)]; nwin = [0]
    def mk(m): return m.damp(WALL) if kit else m
    def wid(): nwin[0] += 1; return nwin[0] if kit else 0
    def face(L_, hh, wins, door_=None, gab=0., deep=.22):
        shp = [(-L_ / 2, -base), (L_ / 2, -base), (L_ / 2, hh)] + ([(0, hh + gab)] if gab else []) + [(-L_ / 2, hh)]; hs = [hole(x, y, a, b) for x, y, a, b in wins] + ([hole(door_, 0, 1.0, 2.08)] if door_ is not None else []); r = [mk(wall(shp, hs, lay, tint, deep, STONE if lay == STONE else lay, tint))]; e = []
        p = [mk(plain([(-L_ / 2, -base), (L_ / 2, -base), (L_ / 2, hh)] + ([(0, hh + gab)] if gab else []) + [(-L_ / 2, hh)], lay, tint))]
        for x, y, a, b in wins:
            on = WARM[g.integers(5)] if g.random() < lit else None; bars = (2, 4) if b > 1.25 else (2, 2); gk = g.uniform(.55, 1.); wi = wid(); r.append(sash(a, b, on, -deep + .02, bars, frame, gk, mark=wi).at(x, y, 0)); p.append(plate(x - a / 2, y, x + a / 2, y + b, .05, PAINT, PANE, glow=gk * .9, wet=WIN + wi) if kit else plate(x - a / 2, y, x + a / 2, y + b, .05, PLASTER, glow(*on), glow=gk * .92) if on else plate(x - a / 2, y, x + a / 2, y + b, .05, PAINT, (.18, .19, .20), wet=.8)); r.append(box(a + .26, .10, .20, STONE, stone, bev=0, faces=29).at(x, y - .05, .04))
            if lay != STONE: r.append(plate(x - a / 2 - .12, y + b, x + a / 2 + .12, y + b + .20, .012, ASHLAR, stone))
            e.append(sash3(a, b, bars, frame).at(x, y, -deep + .02))
        if door_ is not None:
            p.append(plate(door_ - .5, 0, door_ + .5, 2.08, .05, PAINT, paint(doorc), wet=DOOR if kit else 0)); dm = door(1.0, 2.08, doorc); r += [(dm.damp(DOOR) if kit else dm).at(door_, 0, -deep + .03), box(1.4, .17, .55, STONE, stone, bev=.02, faces=55).at(door_, -.02, .2), plate(door_ - .66, 2.08, door_ + .66, 2.32, .012, ASHLAR, stone)]
            if g.random() < .45 and hood: e += [roof(1.5, 1.1, .42, .06, .05, SLATE, slate, 0, .06, 1).at(door_, 2.42, .46), beam((door_ - .6, 1.95, .02), (door_ - .6, 2.38, .7), .07), beam((door_ + .6, 1.95, .02), (door_ + .6, 2.38, .7), .07)]
        return r, e, p
    fw = []
    for s in range(st):
        y = s * sh + (.95 if s == 0 else .72)
        for x in xs:
            if s == 0 and abs(x - dx) < .75: continue
            fw.append((x, y, ww, min(wh, sh - .95) if s else wh * .95))
    bw = [(x, s * sh + .9, ww * .9, wh * .9) for s in range(st) for x in xs[::2] if s or not base > 2] if backwin else []
    for (L_, wins, dr, gab, tr) in ((w, fw, dx, 0, (0, 0, d / 2, 0)), (w, bw, None, 0, (0, 0, -d / 2, math.pi)), (d, [(g.uniform(-.8, .8), (st - 1) * sh + .8, .7, 1.0)] if g.random() < .6 else [], None, rh, (w / 2, 0, 0, math.pi / 2)), (d, [(g.uniform(-.8, .8), (st - 1) * sh + .8, .7, 1.0)] if g.random() < .6 else [], None, rh, (-w / 2, 0, 0, -math.pi / 2))):
        r, e, p = face(L_, h, wins, dr, gab); o += [m.at(*tr) for m in r]; f += [m.at(*tr) for m in e]; q += [m.at(*tr) for m in p]
    if lay != STONE:   # dressed corners
        for sx in (-1, 1):
            for sz in (-1, 1): o.append(box(.34, h + .3, .34, ASHLAR, stone, bev=0, faces=(1 if sx > 0 else 2) | (16 if sz > 0 else 32)).at(sx * (w / 2 - .155), h / 2 - .15, sz * (d / 2 - .155)))
    o.append(roof(w, d, rh, tint=slate, sag=g.uniform(.02, .12), g=stone if g.random() < .5 else None).at(0, h, 0)); hd = d / 2 + .28; dr_ = .28 * rh / (d / 2)
    for sg in (1, -1): q.append(quad((-sg * (w / 2 + .16), h - dr_ + .13, sg * hd), (sg * (w / 2 + .16), h - dr_ + .13, sg * hd), (sg * (w / 2 + .16), h + rh + .12, 0), (-sg * (w / 2 + .16), h + rh + .12, 0), SLATE, slate, two=False))
    for sx in ([-1, 1] if g.random() < .55 else [[-1, 1][g.integers(2)]]) if chim is None else chim:
        q.append(box(.62, 1.75 + rh * .22, .95, STONE, tone(.8), bev=0, faces=55).at(sx * (w / 2 - .33), h + rh * .80 + .85, 0)); o.append(chimney(.62, g.uniform(.8, 1.15), 1.35 + rh * .22, [STONE, BRICK][g.integers(2)], tone(g.uniform(.75, 1.05)), 2).at(sx * (w / 2 - .33), h + rh * .80, 0))
    if (g.random() < .35 if dormer is None else dormer) and pitch > .7:
        for x in ([-w / 4, w / 4] if w > 6.5 else [0.]):
            on = WARM[g.integers(5)] if g.random() < lit else None; wi = wid(); y = h + .35; z = d / 2 - .75; q.append(plate(x - .5, y, x + .5, y + 1.25, z + .02, PAINT, PANE, glow=.8, wet=WIN + wi) if kit else plate(x - .5, y, x + .5, y + 1.25, z + .02, PLASTER, glow(*on), glow=.8) if on else plate(x - .6, y, x + .6, y + 1.3, z + .02, lay, tint)); q.append(quad((x - .74, y + 1.09, z + .12), (x + .74, y + 1.09, z + .12), (x + .3, y + 1.70, z - 2.0), (x - .3, y + 1.70, z - 2.0), SLATE, slate)); o += [mk(wall([(-.62, 0), (.62, 0), (.62, 1.15), (0, 1.62), (-.62, 1.15)], [], lay, tint)).at(x, y, z), sash(.8, .95, on, .02, (2, 2), frame, .8, mark=wi).at(x, y + .15, z)]
            for s in (-1, 1): o.append(quad((x + s * .62, y, z), (x + s * .62, y, z - 1.4), (x + s * .62, y + 1.15, z - 1.4), (x + s * .62, y + 1.15, z), SLATE, slate, two=True))
            o.append(roof(1.24, 1.9, .47, .04, .1, SLATE, slate, 0, .07, 1).rot(rotY(math.pi / 2)).at(x, y + 1.15, z - .75) if False else join([quad((x - .74, y + 1.09, z + .12), (x, y + 1.70, z + .12), (x, y + 1.70, z - 2.1), (x - .74, y + 1.09, z - 1.5), SLATE, slate, two=True), quad((x, y + 1.70, z + .12), (x + .74, y + 1.09, z + .12), (x + .74, y + 1.09, z - 1.5), (x, y + 1.70, z - 2.1), SLATE, slate, two=True)]))
    if near:
        for sz in (1,): f += [tube([(-w / 2 - .1, h - .10, sz * (d / 2 + .30)), (w / 2 + .1, h - .16, sz * (d / 2 + .30))], .06, 6, PAINT, BLACK), pipe([(w / 2 - .25, h - .16, d / 2 + .28), (w / 2 - .25, h - .45, d / 2 + .06), (w / 2 - .25, .1, d / 2 + .06)], .04, 6, PAINT, BLACK)]
    return o, f, h + rh, q
def plain(shp, lay, tint): return sheet2(Polygon(shp), lay, tint)
def stairs(w, n, rise, run, lay=STONE, tint=tone(1), sides=True, down=1.):
    """n steps going up toward +Z from the origin, solid under."""
    o = []
    for i in range(n): y, z = (i + 1) * rise, i * run; o += [quad((-w / 2, y - rise, z), (-w / 2, y, z), (w / 2, y, z), (w / 2, y - rise, z), lay, tone(.8)) , poly([(-w / 2, z), (w / 2, z), (w / 2, z + run), (-w / 2, z + run)], y, lay, tint)]
    if sides:
        P = [(0, -down)] + sum([[(i * run, i * rise), (i * run, (i + 1) * rise)] for i in range(n)], []) + [(n * run, n * rise), (n * run, -down)]
        s = sheet2(Polygon(P), lay, tint); o += [s.rot(rotY(-math.pi / 2)).at(-w / 2, 0, 0), s.copy(n=-s.n, t=s.t[:, ::-1]).rot(rotY(-math.pi / 2)).at(w / 2, 0, 0)]
    return join(o)
def dry(a, b, h=1.1, t=.45, lay=STONE, tint=tone(.95), cap=True, foot=.6):
    """A stone wall from a to b (x, y, z), following the slope."""
    a, b = V(a), V(b); d = b - a; L_ = math.hypot(d[0], d[2]); s = V(-d[2], 0, d[0]) / L_ * t / 2; U0 = V(0, -foot, 0); U1 = V(0, h, 0); o = [quad(a + s + U0, b + s + U0, b + s + U1, a + s + U1, lay, tint), quad(b - s + U0, a - s + U0, a - s + U1, b - s + U1, lay, tint), quad(a - s + U0, a + s + U0, a + s + U1, a - s + U1, lay, tint), quad(b + s + U0, b - s + U0, b - s + U1, b + s + U1, lay, tint)]
    k = 1.35 if cap else 1; c = V(0, .10 if cap else 0, 0); o += [quad(a + s * k + U1 + c, b + s * k + U1 + c, b - s * k + U1 + c, a - s * k + U1 + c, lay, tone(1.05))]
    if cap: o += [quad(a + s * k + U1, b + s * k + U1, b + s * k + U1 + c, a + s * k + U1 + c, lay, tone(1.)), quad(b - s * k + U1, a - s * k + U1, a - s * k + U1 + c, b - s * k + U1 + c, lay, tone(1.))]
    return join(o)
def lamppost(h=3.6, col=(1., .66, .30), wall=False):
    """A cast-iron quay lamp, or its head on a wall bracket. The flame is at y = h."""
    o = [] if wall else [lathe([(.16, 0), (.16, .10), (.11, .16), (.085, .5), (.06, .9), (.045, 1.0), (.04, h - .42), (.07, h - .40), (.07, h - .34), (.03, h - .30)], 8, PAINT, BLACK, sharp=50)]
    if wall: o.append(tube(smooth([(0, h - .1, -.55), (0, h - .55, -.35), (0, h - .42, 0), (0, h - .30, 0)], 4), .022, 5, PAINT, BLACK))
    g = glow(*col); o += [lathe([(.10, h - .28), (.17, h + .14)], 4, PLASTER, g, sharp=10, glow=1.), lathe([(.04, h - .31), (.115, h - .30), (.115, h - .27), (.04, h - .27)], 8, PAINT, BLACK), lathe([(.21, h + .13), (.21, h + .16), (.09, h + .30), (.05, h + .31), (.03, h + .40), (0, h + .42)], 8, PAINT, BLACK, sharp=50)]
    for i in range(4): a = i * math.pi / 2; o.append(beam((math.sin(a) * .10, h - .28, math.cos(a) * .10), (math.sin(a) * .175, h + .14, math.cos(a) * .175), .018, .018, PAINT, BLACK, bev=0))
    return join(o)
# ---------------------------------------------------------------- a kit of houses: each type is made once and stands in many places, in its own colours
TYPES = {   # width, depth, height of the eaves, how it differs
    'ha': (5.8, 6.8, 5.2, dict(seed=1, pitch=.86, chim=[1], dormer=False)), 'hb': (6.6, 7.2, 5.5, dict(seed=5, pitch=.80, chim=[-1, 1], dormer=False)), 'hc': (7.2, 7.4, 5.3, dict(seed=9, pitch=.84, chim=[-1], dormer=True)), 'hd': (7.9, 7.6, 5.7, dict(seed=12, pitch=.78, chim=[-1, 1], dormer=False)),
    'he': (6.2, 7.4, 7.9, dict(seed=17, pitch=.74, chim=[1], dormer=False)), 'hf': (7.4, 7.8, 7.7, dict(seed=23, pitch=.76, chim=[-1, 1], dormer=True)), 'hg': (8.6, 6.6, 3.3, dict(seed=31, pitch=.95, chim=[-1, 1], dormer=True)),
    'sa': (6.0, 6.9, 5.2, dict(seed=41, lay=STONE, pitch=.84, chim=[-1], dormer=False)), 'sb': (7.0, 7.4, 5.5, dict(seed=44, lay=STONE, pitch=.80, chim=[1, -1], dormer=True)), 'sc': (8.0, 7.6, 5.4, dict(seed=52, lay=STONE, pitch=.82, chim=[-1, 1], dormer=False)), 'sd': (6.8, 7.6, 7.8, dict(seed=57, lay=STONE, pitch=.76, chim=[1], dormer=False)), 'se': (7.6, 6.4, 3.2, dict(seed=63, lay=STONE, pitch=.98, chim=[1], dormer=True)) }
def kithouse(k): w, d, h, o = TYPES[k]; o = dict(o); return house(w, d, h, tint=tone(1.), kit=True, base=3.6, slate=SLATES[len(k) and (ord(k[1]) + ord(k[0])) % 4], **o)
def farlamp(h, wall=False):
    o = [box(.30, .40, .30, PLASTER, glow(1., .66, .30), bev=0, glow=1., faces=51).at(0, h - .06, 0), box(.36, .14, .36, PAINT, BLACK, bev=0).at(0, h + .22, 0)]; return o + ([] if wall else [box(.11, h - .2, .11, PAINT, BLACK, bev=0, faces=51).at(0, h / 2 - .1, 0)])
