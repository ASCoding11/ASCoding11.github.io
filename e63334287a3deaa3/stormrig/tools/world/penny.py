"""The Penny Light: the tower with its copper cap, the keeper's cottage and the storm mast on top of the island; below, the boathouse where
Kit works, with everything in it, its doors and its slip."""
from house import *
from places import *
from signs import text
from masses import PSTEPS
from ships import punt, oar, ringbuoy, railing
import bits, zlib, geo
X0, X1, Z0, Z1, F = BH['x0'], BH['x1'], BH['z0'], BH['z1'], BH['y']; EV, RG = BH['eave'], BH['ridge']; XC = (X0 + X1) / 2; WT = .55
OUTW = tone(1.0, 1.03, 1, .95); LIMEW = tone(1.62, .985, 1., 1.03); BRD = tone(.80, 1.06, .97, .84); OAK = tone(.62, 1.08, .96, .80); TEAL = paint(0x1f4a55, 1.15); IRON = tone(.42); STEEL = tone(1.15); CLOTH = PLASTER; HPI = math.pi / 2
def crv(pts, n=5): return smooth(pts, n)
def g_(k): return np.random.default_rng(zlib.crc32(k.encode()))


# ---------------------------------------------------------------- small things
def mug(c=WHITE): return join([lathe([(.036, 0), (.040, .01), (.040, .085), (.034, .085), (.033, .02), (0, .018)], 12, PAINT, c, sharp=50), tube([(.038, .068, 0), (.066, .060, 0), (.066, .032, 0), (.038, .020, 0)], .006, 5, PAINT, c, caps=False)])
def kettle_(c=paint(0x2d5a4d)): return join([lathe([(0, 0), (.10, 0), (.115, .02), (.105, .09), (.065, .135), (.03, .14), (0, .145)], 16, PAINT, c), cyl(.014, .025, seg=8, lay=PAINT, tint=BLACK, bev=.005).at(0, .145, 0), tube(crv([(.09, .05, 0), (.15, .09, 0), (.175, .135, 0)], 3), [.020, .019, .017, .016, .015, .014, .012], 7, PAINT, c), tube(crv([(-.075, .115, 0), (-.05, .21, 0), (.05, .21, 0), (.075, .115, 0)], 4), .008, 6, PAINT, BLACK, caps=False)])
def deskl(col=(1., .74, .42), k=1.):   # a bent bench lamp, its shade tipped forward
    return join([cyl(.075, .025, .07, 12, PAINT, BLACK, bev=.006), tube(crv([(0, .02, 0), (0, .30, -.03), (0, .46, .06), (0, .47, .17)], 4), .009, 6, PAINT, BRASS), lathe([(.03, .09), (.045, .085), (.095, .0), (.10, -.01)], 14, PAINT, GREEN, sharp=60).rot(rotX(.55)).at(0, .42, .20), lathe([(.094, .0), (.04, .078), (.0, .08)], 14, PAINT, WHITE, sharp=60).rot(rotX(.55)).at(0, .42, .20), lathe([(0, .0), (.028, .012), (.03, .04), (0, .06)], 8, PLASTER, glow(*col), glow=k).rot(rotX(.55)).at(0, .425, .20)])
def spool(r=.10, h=.14, c=COPPER): return join([cyl(r, .018, seg=14, lay=TIMBER, tint=PALE), cyl(r * .82, h - .036, seg=14, lay=PAINT, tint=c, caps=0).at(0, .018, 0), cyl(r, .018, seg=14, lay=TIMBER, tint=PALE).at(0, h - .018, 0)] + [lathe([(r * .82, y - .004), (r * .835, y), (r * .82, y + .004)], 14, PAINT, c) for y in np.linspace(.03, h - .03, 6)])
def paper(w=.6, h=.42, seed=0, col=paint(0xddd3b8), ink=paint(0x33465a), kind='suit'):
    """A drawing, lying flat (its top toward -Z)."""
    g = np.random.default_rng(seed); o = [quad((-w / 2, .0, h / 2), (w / 2, .0, h / 2), (w / 2, .0, -h / 2), (-w / 2, .0, -h / 2), PLASTER, col)]
    def ln(P, r=.0016):
        P = [V(p[0] * w / 2, .0015, -p[1] * h / 2) for p in P]
        for a, b in zip(P[:-1], P[1:]): d = unit(b - a); n = V(-d[2], 0, d[0]) * r; o.append(quad(a - n, b - n, b + n, a + n, PAINT, ink)); m = o[-1]; o[-1] = m if m.n[0][1] > 0 else m.copy(n=-m.n, t=m.t[:, ::-1])
    if kind == 'suit':
        B = [(0, .86), (.06, .80), (.07, .66), (.10, .60), (.26, .52), (.31, .34), (.30, .02), (.27, -.10)], [(.17, .46), (.15, .16), (.13, .02), (.16, -.12), (.14, -.44), (.15, -.82), (.05, -.86), (.05, -.44), (.01, -.14)]
        for s in (-1, 1): [ln([(s * x * .9, y) for x, y in P]) for P in B]
        for i in range(7): y = g.uniform(-.7, .8); s = g.choice([-1, 1]); ln([(s * .2, y), (s * .5, y + .1), (s * .86, y + .1)], .001); [ln([(s * .56, y + .02 - .06 * k), (s * g.uniform(.72, .9), y + .02 - .06 * k)], .0008) for k in range(2)]
    elif kind == 'chart':
        c = np.cumsum(g.normal(size=(26, 1)), 0) * .06; c -= c.mean(); ln([(-.95 + i * .076, -.1 + float(c[i, 0]) + .2 * math.sin(i * .4)) for i in range(26)], .002); ln([(-.95 + i * .076, .12 + float(c[i, 0]) * .8 + .2 * math.sin(i * .4)) for i in range(26)], .0008); ln([(-.95 + i * .076, .34 + float(c[i, 0]) * .6 + .16 * math.sin(i * .4)) for i in range(26)], .0008)
        for i in range(5): x, y, r = g.uniform(-.8, .8), g.uniform(.2, .8), g.uniform(.04, .10); ln([(x + math.cos(t) * r * h / w, y + math.sin(t) * r) for t in np.linspace(0, 6.28, 9)], .0012)
        for i in range(7): t = i / 7 * 6.28; ln([(.7, -.6), (.7 + math.cos(t) * .22 * h / w, -.6 + math.sin(t) * .22)], .0008)
    else:
        for i in range(4): r = .7 - i * .16; ln([(math.cos(t) * r * h / w, math.sin(t) * r) for t in np.linspace(0, 6.283, 25)], .0014)
        for t in np.arange(6) * math.pi / 3: ln([(math.cos(t) * .2 * h / w, math.sin(t) * .2), (math.cos(t) * .9 * h / w, math.sin(t) * .9)], .0008)
    ln([(-.97, -.95), (.97, -.95), (.97, .95), (-.97, .95), (-.97, -.95)], .0012); return join(o)
def books(n, seed, h=.22):
    g = np.random.default_rng(seed); o = []; x = 0
    for i in range(n): w = g.uniform(.022, .05); hh = h * g.uniform(.75, 1.05); o.append(box(w, hh, .15, PLASTER, [paint(0x5b2a22), paint(0x27404e), paint(0x4d4a2c), paint(0x7a6a48), paint(0x33302d)][g.integers(5)], bev=.004).at(x + w / 2, hh / 2, 0, 0, 0, -.12 if i == n - 1 else 0)); x += w + .003
    return join(o)
def jacket(c=paint(0xb58a52)):   # a cork lifejacket on its peg, back at z = 0
    o = [box(.075, .20, .05, TIMBER, tuple(np.array(c) * (1 - .04 * (i % 2))), bev=.015).at(x, y, .045) for y in (-.18, -.42) for i, x in enumerate((-.17, -.085, 0, .085, .17))]; return join(o + [box(.045, .30, .012, PLASTER, paint(0xd7cbb0), bev=0).at(s * .12, -.03, .03) for s in (-1, 1)] + [box(.40, .035, .012, PLASTER, paint(0xd7cbb0), bev=0).at(0, y, .075) for y in (-.18, -.42)])
def drape(w, h, c, seed=0, folds=5, out=.07, lay=PLASTER):
    """A coat or a cloth hanging from pegs: folds down its length. Back at z = 0, top at y = 0."""
    g = np.random.default_rng(seed); nx, ny = folds * 4 + 1, 8; X = np.linspace(-1, 1, nx); Y = np.linspace(0, 1, ny); P = np.zeros((ny, nx, 3)); ph = g.uniform(0, 6)
    for j, y in enumerate(Y): ww = w / 2 * (.34 + .66 * min(1, y * 3.2) ** .6) * (1 + .10 * y); f = out * (.35 + .65 * y) * (.5 + .5 * np.cos(X * folds * math.pi + ph + y * .7)); P[j] = np.column_stack([X * ww, np.full(nx, -y * h) - .04 * np.abs(X) * (1 - y), .02 + f * np.sqrt(np.maximum(0, 1 - X ** 4)) + .03 * y])
    dy, dx = np.gradient(P, axis=0), np.gradient(P, axis=1); N = unit(np.cross(dy, dx)); N = np.where(N[..., 2:] < 0, -N, N); i = np.arange(ny * nx).reshape(ny, nx); a, b, c_, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); T = np.concatenate([np.column_stack([a, b, c_]), np.column_stack([a, c_, d])]); return Mesh(P.reshape(-1, 3), N.reshape(-1, 3), P.reshape(-1, 3)[:, :2] / 2.5, T, lay, c)
def chair(c=DK):
    o = [box(.42, .035, .42, PLANKS, tone(.85), bev=.012, grain=0).at(0, .45, 0)] + [beam((s * .18, .44, q * .17), (s * .20, 0, q * .20), .038, lay=TIMBER, tint=c) for s in (-1, 1) for q in (-1, 1)] + [beam((s * .18, .45, -.19), (s * .17, .98, -.27), .034, lay=TIMBER, tint=c) for s in (-1, 1)]; return join(o + [box(.40, .07, .025, TIMBER, c, bev=.01).at(0, .93, -.262, 0, .14), box(.36, .05, .02, TIMBER, c, bev=.008).at(0, .74, -.232, 0, .14)] + [cyl(.012, .38, seg=6, lay=TIMBER, tint=c, caps=0).rot(rotZ(HPI)).at(.19, y, .19) for y in (.15, .27)])
def hoist(y0, y1, hook=True):
    """A chain hoist hanging from y1 down to y0."""
    o = [chain((0, y1, 0), (0, y1 - .35, 0)), box(.17, .22, .12, PAINT, YEL, bev=.03).at(0, y1 - .46, 0), cyl(.10, .06, seg=14, lay=PLATE, tint=STEEL, bev=.012).rot(rotX(HPI)).at(0, y1 - .46, .06), chain((.03, y1 - .56, 0), (.02, y0 + .12, 0)), rope((-.07, y1 - .50, .09), (-.05, y0 + .35, .10), .006, 0, 5, PLATE, IRON), rope((.07, y1 - .50, .09), (-.05, y0 + .35, .10), .006, 0, 5, PLATE, IRON)]
    return join(o + ([box(.06, .10, .05, PLATE, IRON, bev=.015).at(.02, y0 + .09, 0), tube([(.02, y0 + .05, 0), (.07, y0 + .0, 0), (.05, y0 - .06, 0), (-.01, y0 - .07, 0), (-.05, y0 - .02, 0)], [.016, .017, .016, .013, .007], 7, PLATE, IRON)] if hook else []))
def pendant(W, x, y, z, k=1.0, r=9., tint=GREEN, col=(1., .72, .42), drop=1.2, half=None):
    """A big enamel shade on a cable from the timbers; the lamp's light is at y."""
    W.add(join([tube([(0, .22, 0), (0, .22 + drop, 0)], .010, 5, PAINT, BLACK, caps=False), lathe([(.035, .30), (.045, .22), (.06, .17), (.10, .13), (.215, .01), (.225, -.012)], 20, PAINT, tint, sharp=60), lathe([(.217, -.012), (.205, .01), (.09, .12), (.03, .15)], 20, PAINT, WHITE, sharp=60), lathe([(0, -.055), (.032, -.045), (.045, -.005), (.03, .06), (0, .09)], 10, PLASTER, glow(*col), glow=1.)]).at(x, y, z)); W.lamp(x, y - .06, z, col, k, r, dir=[0, -1, 0] if half else None, half=half, show=1, room=1)
def shelfrow(w, seed, d=.24, brackets=True):
    """A wall shelf with tins, jars and boxes: its back at z = 0."""
    g = np.random.default_rng(seed); o = [box(w, .03, d, PLANKS, tone(.75), bev=.006, grain=0).at(0, 0, d / 2)] + [beam((x, -.02, .02), (x, -.02, d - .04), .025, lay=RUST, tint=IRON) for x in (-w / 2 + .15, w / 2 - .15)] + [beam((x, -.20, .02), (x, -.02, d - .06), .02, lay=RUST, tint=IRON) for x in (-w / 2 + .15, w / 2 - .15)]; x = -w / 2 + .10
    while x < w / 2 - .1:
        k = g.integers(6); s = g.uniform(.8, 1.15)
        if k == 0: r = .05 * s; o.append(join([cyl(r, .13 * s, seg=12, lay=PAINT, tint=[RED, GREEN, CREAM, NAVY][g.integers(4)], bev=.006), lathe([(r + .001, .04), (r + .001, .09)], 12, PLASTER, CREAM)]).at(x, .015, d * .5 + g.normal() * .015)); sp = .125
        elif k == 1: r = .042 * s; o.append(join([cyl(r, .12, seg=10, lay=PAINT, tint=paint(0x88a59a), bev=.01, wet=.8), cyl(r * .85, .03, seg=10, lay=PAINT, tint=BRASS).at(0, .118, 0)]).at(x, .015, d * .5)); sp = .10
        elif k == 2: o.append(box(.17 * s, .10 * s, .17, PLANKS, tone(1.1), bev=.006).at(x + .03, .015 + .05 * s, d * .5, g.normal() * .1)); sp = .21
        elif k == 3: o.append(spool(.055 * s, .09, [COPPER, BRASS][g.integers(2)]).at(x, .015, d * .5)); sp = .13
        elif k == 4: n = g.integers(2, 5); o.append(books(n, int(g.integers(99)), .19).at(x - .03, .015, d * .5)); sp = .05 * n + .02
        else: o.append(lathe([(0, 0), (.045, 0), (.05, .02), (.05, .07), (.012, .13), (.010, .20), (0, .20)], 10, PAINT, [paint(0x4a2a12), paint(0x1f3a2c)][g.integers(2)], wet=.8).at(x, .015, d * .5)); sp = .12
        x += sp + .015
    return join(o)


# ---------------------------------------------------------------- the boathouse
def leaf(s):
    """One big door, 3.5 m by 6.4: ledged and braced boards, two small windows, iron straps. Hinge at the origin; s = +1: it reaches toward +X. Its outer face looks to -Z."""
    w, h = 3.48, 6.38; hs = [hole(1.05, 2.5, .62, .8), hole(2.4, 2.5, .62, .8)]; T_ = .075; sh = [(.02, .03), (w, .03), (w, h), (.02, h)]
    o = [wall(sh, hs, PLANKS, tone(1), T_, PAINTWOOD, TEAL, back=(PLANKS, BRD), uvs=1.)]; o[0].c[:] = np.where((o[0].l == PLANKS)[:, None] & (o[0].n[:, 2:] > .5), np.array(TEAL), o[0].c); o[0] = o[0].copy(l=np.where((o[0].l == PLANKS) & (o[0].n[:, 2] > .5), PAINTWOOD, o[0].l), uv=np.where(((o[0].l == PLANKS) & (o[0].n[:, 2] > .5))[:, None], o[0].uv * TILE[PLANKS] / TILE[PAINTWOOD], o[0].uv))
    o += [box(.05, h - .03, .02, PAINTWOOD, tuple(np.array(TEAL) * .72), bev=0, faces=16).at(x, h / 2 + .02, .0) for x in np.arange(.42, w, .44)]
    o += [box(w - .02, .20, .055, TIMBER, OAK).at(w / 2, y, -T_ - .02) for y in (.35, 2.15, 3.62, h - .4)] + [beam((.15, .45, -T_ - .02), (w - .15, 2.05, -T_ - .02), .18, .05, TIMBER, OAK, up=(0, 0, 1)), beam((.15, 3.72, -T_ - .02), (w - .15, h - .5, -T_ - .02), .18, .05, TIMBER, OAK, up=(0, 0, 1))] + [box(.17, h - .05, .055, TIMBER, OAK).at(x, h / 2 + .02, -T_ - .02) for x in (.10, w - .09)]
    for x in (1.05, 2.4): o += [box(.035, .8, .04, PAINTWOOD, WHITE, bev=.006).at(x, 2.9, -.03), box(.62, .035, .04, PAINTWOOD, WHITE, bev=.006).at(x, 2.9, -.03)]
    for y in (.75, 3.62, 5.7): o += [box(1.9, .11, .018, RUST, IRON, bev=.004).at(.95, y, .012), cyl(.035, .22, seg=8, lay=RUST, tint=IRON).at(.0, y - .11, .03)]
    o += [box(.05, .42, .05, RUST, IRON, bev=.01).at(w - .22, 1.15, -T_ - .09), box(.03, .05, .06, RUST, IRON, bev=.006).at(w - .22, 1.33, -T_ - .06), box(.03, .05, .06, RUST, IRON, bev=.006).at(w - .22, .97, -T_ - .06), tube([(math.cos(t) * .07 + w - .3, 1.15 + math.sin(t) * .07, .03) for t in np.linspace(0, 6.283, 13)], .010, 5, RUST, IRON, caps=False)]
    M = join(o)   # made facing +Z, hinge at the left; turn it to face -Z
    M = M.rot(rotY(math.pi)); return M if s < 0 else M.scale((-1, 1, 1))
def shell(W):
    """Walls, roof, floor, slip: what stands there from any distance."""
    L_, wd = Z1 - Z0, X1 - X0; zc = (Z0 + Z1) / 2; h = EV + .15; ST = (STONE, OUTW); WIN = [(66.6, 1.25, 1.35, 1.75), (71.2, 1.55, 1.6, 1.5), (76.6, 1.35, 1.7, 1.9)]
    ww = [hole(z - zc, y, w, hh) for z, y, w, hh in WIN]; ew = [hole(zc - z, y, w, hh) for z, y, w, hh in ((66.4, 1.25, 1.35, 1.75), (70.2, 1.05, 1.9, 1.75), (76.6, 1.45, 1.35, 1.4))] + [hole(zc - 80.35, 0, 1.0, 2.1)]
    W.add(wall([(-L_ / 2 - WT, -3), (L_ / 2 + WT, -3), (L_ / 2 + WT, h), (-L_ / 2 - WT, h)], ww, *ST, WT, STONE, tone(1.05), back=(STONE, LIMEW)).at(X0 - WT, F, zc, -HPI), wall([(-L_ / 2 - WT, -3), (L_ / 2 + WT, -3), (L_ / 2 + WT, h), (-L_ / 2 - WT, h)], ew, *ST, WT, STONE, tone(1.05), back=(STONE, LIMEW)).at(X1 + WT, F, zc, HPI))
    gx = wd / 2 + WT; gab = [(-gx, -3), (gx, -3), (gx, EV), (0, RG + .1), (-gx, EV)]; W.add(wall([(-gx, -3), (gx, -3), (gx, 3.2), (-gx, 3.2)], [], *ST, WT, back=(STONE, LIMEW)).at(XC, F, Z1 + WT, 0), wall([(-gx, 3.2), (gx, 3.2), (gx, EV), (0, RG + .1), (-gx, EV)], [hole(0, 5.9, 1.3, 1.1, .5)], PLANKS, tone(.55), .10, back=(PLANKS, BRD)).at(XC, F, Z1 + WT - .1, 0), box(wd, .16, .5, TIMBER, OAK).at(XC, F + 3.2, Z1 + .24))
    # the front gable: granite piers to either side of the doors, boards above them
    dw, dh = 7.04, 6.42; W.add(wall([(-gx, -3), (gx, -3), (gx, EV), (-gx, EV)], [[(-dw / 2, -3.2), (dw / 2, -3.2), (dw / 2, EV + .2), (-dw / 2, EV + .2)]], *ST, WT, back=(STONE, LIMEW)).at(XC, F, Z0 - WT, math.pi)); yb = lambda x: EV + (RG + .1 - EV) * (1 - abs(x) / gx); W.add(wall([(-gx, EV), (-dw / 2 - .0, EV), (-dw / 2, dh), (dw / 2, dh), (dw / 2, EV), (gx, EV), (0, RG + .1)], [], PLANKS, tone(.60, 1, 1, .98), .12, back=(PLANKS, BRD)).at(XC, F, Z0 - WT + .02, math.pi), box(dw + .7, .26, WT + .1, TIMBER, OAK).at(XC, F + dh + .13, Z0 - WT / 2), *[box(.24, dh + 3, .34, TIMBER, OAK).at(XC + s * (dw / 2 + .10), F + dh / 2 - 1.5, Z0 - WT / 2 - .06) for s in (-1, 1)])
    W.add(poly([(X0 - WT, Z0 - WT), (X1 + WT, Z0 - WT), (X1 + WT, Z0), (X0 - WT, Z0)], F, STONE, tone(.9)))
    # roof: slates outside, boards and rafters inside
    W.add(roof(L_ + 2 * WT, wd + 2 * WT, RG - EV + .1, .42, .30, SLATE, SLATES[1], .06, .16, 8, g=TEAL).rot(rotY(HPI)).at(XC, F + EV + .08, zc))
    for s in (-1, 1): a, b = V(XC + s * gx, F + EV - .0, 0), V(XC, F + RG + .02, 0); q = [(a[0], a[1], Z0 - WT), (a[0], a[1], Z1 + WT), (b[0], b[1], Z1 + WT), (b[0], b[1], Z0 - WT)]; m = quad(*q, PLANKS, tone(.62, 1.06, .97, .86)); W.add(m if m.n[0][1] < 0 else m.copy(n=-m.n, t=m.t[:, ::-1]), fine=True)
    k = (RG - EV) / gx; ys = lambda x: EV + (gx - abs(x)) * k
    for z in np.arange(Z0 + .6, Z1, .82):
        for s in (-1, 1): W.add(beam((XC + s * gx, F + EV - .10, z), (XC, F + RG - .10, z), .075, .15, TIMBER, OAK, up=(0, 0, 1), faces=51), fine=True)
    for z in (64.4, 67.9, 71.4, 74.9, 78.4, 81.4):   # king-post trusses
        T_ = [beam((X0 - .2, F + EV, z), (X1 + .2, F + EV, z), .24, .30, TIMBER, OAK, up=(0, 0, 1)), beam((XC, F + EV + .1, z), (XC, F + RG - .2, z), .20, .20, TIMBER, OAK)] + [beam((XC + s * (gx - .5), F + EV + .16, z), (XC + s * .1, F + RG - .36, z), .20, .24, TIMBER, OAK, up=(0, 0, 1)) for s in (-1, 1)] + [beam((XC + s * .08, F + EV + .5, z), (XC + s * 2.7, F + ys(2.7) - .42, z), .14, .16, TIMBER, OAK, up=(0, 0, 1)) for s in (-1, 1)] + [box(.10, .5, .32, RUST, IRON, bev=.008).at(XC, F + EV + .1, z)]
        W.add(*T_, fine=True)
    for s in (-1, 1):
        for x in (1.6, 3.6): W.add(beam((XC + s * x, F + ys(x) - .24, Z0), (XC + s * x, F + ys(x) - .24, Z1), .15, .17, TIMBER, OAK), fine=True)
    # floor: flags, boards where people stand, the rails of the cradle running out and down the slip
    W.add(gridpoly([(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)], F, COBBLES, tone(.74, 1.0, 1., 1.0), 2.2), poly([(X0, 79.6), (X1 - 1.2, 79.6), (X1 - 1.2, Z1), (X0, Z1)], F + .012, PLANKS, tone(.85, 1.05, .97, .86))); W.solid(XC, (Z0 + Z1) / 2 - .6, F - 5, F, gx, L_ / 2 + 1.2, mat='stone', deck=1)
    for s in (-1, 1): W.add(box(.09, .06, 17.0, PLATE, tone(1.35), bev=.01, faces=47 & ~8).at(XC + s * .72, F + .012, 70.0))
    W.add(box(2.6, .025, 2.4, PLATE, tone(.62), bev=.008, faces=~8 & 63).at(XC, F + .012, 74.3), *[cyl(.022, .02, seg=8, lay=PLATE, tint=IRON).at(XC + a * 1.2, F + .022, 74.3 + b * 1.1) for a in (-1, 1) for b in (-1, 0, 1)])
    # windows: real openings with their bars; one pane in three has a glint of glass
    for x, s, L in ((X0 - WT * .55, -1, WIN), (X1 + WT * .55, 1, ((66.4, 1.25, 1.35, 1.75), (70.2, 1.05, 1.9, 1.75), (76.6, 1.45, 1.35, 1.4)))):
        for z, y, w, hh in L: W.add(sash3(w, hh, (3, 3), WHITE).at(x, F + y, z, s * HPI)); W.add(box(w + .3, .07, .34, TIMBER, PALE, bev=.015).at(x - s * .42, F + y - .02, z, HPI), fine=True); W.add(box(w + .5, .22, .10, TIMBER, OAK).at((X0 if s < 0 else X1) - s * .02, F + y + hh + .10, z, HPI), fine=True)
    W.add(box(1.24, .16, .62, TIMBER, OAK).at(X1 + .28, F + 2.18, 80.35, HPI)); W.add(sash3(1.3, 1.1, (3, 2), WHITE).at(XC, F + 5.9, Z1 + .42))
    # solid: walls with their openings, the roof
    def side_(x, z0, z1, y0, y1): W.solid(x, (z0 + z1) / 2, F + y0, F + y1, WT / 2, (z1 - z0) / 2, mat='stone', cover=1)
    for x, L in ((X0 - WT / 2, [(z - w / 2, z + w / 2, y, y + hh) for z, y, w, hh in WIN]), (X1 + WT / 2, [(65.72, 67.08, 1.25, 3.0), (69.25, 71.15, 1.05, 2.8), (75.92, 77.28, 1.45, 2.85), (79.85, 80.85, 0, 2.1)])):
        e = Z0 - WT
        for a, b, y0, y1 in L: side_(x, e, a, -3, h); side_(x, a, b, -3, y0) if y0 else None; side_(x, a, b, y1, h); W.solid(x, (a + b) / 2, F + y0, F + y1, .05, (b - a) / 2, mat='glass', see=1) if y0 else None; e = b     # (a pane in every window: else the camera backs out through it and films the room through the bars)
        side_(x, e, Z1 + WT, -3, h)
    W.solid(XC, Z1 + WT / 2, F - 3, F + EV + 1.5, gx, WT / 2, mat='stone'); [W.solid(XC + s * (dw / 2 + (gx - dw / 2) / 2), Z0 - WT / 2, F - 3, F + EV + .6, (gx - dw / 2) / 2, WT / 2, mat='stone', cover=1) for s in (-1, 1)]; W.solid(XC, Z0 - WT / 2, F + dh, F + RG, 2.6, WT / 2, mat='wood')
    for s in (-1, 1): W.solid(XC + s * gx / 2, zc, F + EV, F + RG + .25, gx / 2 + .2, L_ / 2 + WT + .3, ramp=[0, 0], mat='slate')
    a, b = W.boxes[-2], W.boxes[-1]
    for q, s in ((a, -1), (b, 1)): q.update(x=round(XC + s * gx / 2, 3), z=round(zc, 3), hx=round(L_ / 2 + WT + .3, 3), hz=round(gx / 2 + .2, 3), yaw=round(s * HPI, 4), ramp=[round(F + RG + .3, 2), round(F + EV + .05, 2)], over=1)
    # the slip
    y1, y0, z1, z0 = F, -2.6, Z0 - WT, 30.; hw = 4.2; W.add(quad((XC + hw, y0, z0), (XC - hw, y0, z0), (XC - hw, y1, z1), (XC + hw, y1, z1), CONCRETE, tone(.80, 1.02, 1, .96)), *[quad(*(((XC + s * hw, y0 - 4, z0), (XC + s * hw, y0, z0), (XC + s * hw, y1, z1), (XC + s * hw, y1 - 7, z1))), ASHLAR, tone(.8), two=True) for s in (-1, 1)]); sl = math.atan2(y1 - y0, z1 - z0); ln = math.hypot(y1 - y0, z1 - z0)
    for s in (-1, 1): W.add(beam((XC + s * (hw - .22), y0 + .12, z0), (XC + s * (hw - .22), y1 + .12, z1), .42, .30, ASHLAR, tone(.95), bev=.03), beam((XC + s * .72, y0 + .10, z0), (XC + s * .72, y1 + .05, z1), .09, .12, PLATE, tone(.9), bev=.01), beam((XC + s * .72, y1 + .02, z1 - .02), (XC + s * .72, F + .02, Z0 + .4), .09, .07, PLATE, tone(1.2), bev=.01))
    for t in np.arange(.03, 1, .062): W.add(box(2.3, .16, .26, TIMBER, tone(.42 + .25 * t), bev=.03).at(XC, y0 + (y1 - y0) * t + .02, z0 + (z1 - z0) * t, 0, -sl))
    W.solid(XC, (z0 + z1) / 2, y0 - 4, y1, hw, (z1 - z0) / 2, ramp=[y0, y1], mat='stone', deck=1)
    # outside: a lantern over the doors, a bracket lamp by the side door, a rail along the apron, the winch post
    W.add(lampcage(1.6).scale(1.6).at(XC, F + dh + 1.05, Z0 - WT - .55), beam((XC, F + dh + 1.12, Z0 - WT), (XC, F + dh + 1.12, Z0 - WT - .62), .06, lay=PAINT, tint=BLACK)); W.lamp(XC, F + dh + .7, Z0 - WT - .55, (1, .66, .34), 1.5, 15, show=1); W.add(lamppost(2.5, wall=True).at(X1 + WT + .55, F, 79.3, HPI)); W.lamp(X1 + WT + .55, F + 2.5, 79.3, (1, .64, .32), .9, 9, show=1)
    W.add(text('PENNY LIGHT', .42, PAINT, CREAM).rot(rotY(math.pi)).at(XC, F + dh + .36, Z0 - WT - .03)); return WIN
def gantry():
    """Half of the frame the rig hangs in (the half on +X): a post that turns, two arms that come round to the shoulder and the hip, a lamp, a tool arm. The hinge is the origin, on the floor."""
    PT, ST = paint(0xb9641f, 1.05), PLATE; o = [cyl(.085, 2.46, seg=14, lay=PAINT, tint=BLACK, bev=.01), cyl(.16, .10, seg=16, lay=PAINT, tint=PT, bev=.02), cyl(.12, .10, seg=16, lay=PAINT, tint=PT, bev=.02).at(0, 2.36, 0)]
    for y, tip in ((1.52, (-.76, -1.28)), (.94, (-.80, -1.28))):   # each arm: a boxed bracket, a bent pair of tubes, a pad that holds
        P = crv([(0, y, 0), (.02, y, -.55), (-.12, y, -1.06), (tip[0] + .12, y, tip[1])], 5); o += [tube([p + [0, d, 0] for p in P], .026, 8, PAINT, PT) for d in (-.07, .07)] + [box(.10, .22, .12, PAINT, PT, bev=.02).at(0, y, -.05), cyl(.115, .24, seg=14, lay=PAINT, tint=PT, bev=.02).at(0, y - .12, 0)] + [box(.035, .19, .05, ST, IRON, bev=.008).at(*P[i]) for i in (5, 9, 13)]
        o += [cyl(.030, .17, seg=10, lay=ST, tint=STEEL, bev=.004).rot(rotZ(HPI)).at(tip[0] + .13, y, tip[1]), cyl(.050, .05, seg=12, lay=PAINT, tint=BLACK, bev=.01).rot(rotZ(HPI)).at(tip[0] + .16, y, tip[1]), box(.045, .17, .15, PLASTER, paint(0x1c1a19, 1.2), bev=.02).at(tip[0] - .05, y, tip[1])]
    P = crv([(0, 2.20, 0), (.10, 2.34, -.45), (-.05, 2.42, -.95), (-.38, 2.36, -1.42)], 5); o += [tube(P, .022, 8, PAINT, PT), lathe([(.03, .08), (.05, .06), (.10, -.02), (.105, -.035)], 14, PAINT, BLACK, sharp=60).rot(rotX(.5)).at(-.38, 2.30, -1.42), lathe([(0, -.03), (.06, -.022), (.07, .0), (0, .03)], 10, PLASTER, glow(1, .86, .66), glow=1.).rot(rotX(.5)).at(-.38, 2.295, -1.42)]
    P = crv([(.02, 1.98, 0), (.22, 2.04, -.38), (.16, 1.94, -.82), (-.02, 1.78, -1.02)], 5); o += [tube(P, .018, 7, ST, STEEL), box(.09, .13, .09, PAINT, PT, bev=.02).at(*P[10]), cyl(.032, .24, .026, 10, ST, STEEL, bev=.005).rot(look(V(-.5, -.55, -.35))).at(-.02, 1.78, -1.02), cyl(.010, .14, .004, 8, PAINT, BRASS).rot(look(V(-.5, -.55, -.35))).at(-.14, 1.65, -1.10)]
    o += [tube(crv([(.06, 2.3, .03), (.16, 1.9, .06), (.12, 1.65, -.02), (.10, 1.55, -.3)], 4), .014, 6, PAINT, BLACK), tube(crv([(-.06, 2.3, .04), (-.02, 1.4, .13), (.08, 1.04, -.02), (.08, .96, -.35)], 4), .012, 6, PAINT, paint(0x7a2a20)), box(.20, .30, .10, PAINT, paint(0x39434a), bev=.02).at(.02, .55, .11), gauge(.05).at(.02, .60, .165), valve(.045).at(.02, .47, .175)]; return join(o)
def press():
    """The press's frame round its origin (the work point's floor, front toward +X): bed at .92, crown above. And its ram (made as SR.Build draws it, raised)."""
    PT = paint(0x2c4a45, 1.1); o = [box(.95, .16, 1.12, CONCRETE, tone(.8), bev=.03).at(-.05, .08, 0), box(.62, .56, .86, PAINT, PT, bev=.04).at(-.06, .44, 0), box(.74, .17, 1.02, PLATE, tone(.75), bev=.02).at(0, .80, 0), box(.52, .035, .52, PLATE, STEEL, bev=.008).at(0, .902, 0)]
    for z in (-.44, .44): o += [cyl(.062, 1.86, seg=14, lay=PLATE, tint=tone(1.5), wet=.3).at(-.02, .88, z), lathe([(.062, 0), (.11, 0), (.11, .07), (.062, .07)], 6, PLATE, IRON, sharp=20).at(-.02, 2.70, z), lathe([(.062, 0), (.10, 0), (.10, .05), (.062, .05)], 6, PLATE, IRON, sharp=20).at(-.02, .885, z)]
    o += [box(.52, .36, 1.18, PAINT, PT, bev=.05).at(-.02, 2.50, 0), cyl(.17, .72, seg=18, lay=PAINT, tint=PT, bev=.02).at(0, 2.66, 0), cyl(.19, .06, seg=18, lay=PAINT, tint=BRASS, bev=.01).at(0, 2.90, 0), cyl(.19, .05, seg=18, lay=PAINT, tint=BRASS, bev=.01).at(0, 3.28, 0), box(.30, .16, .012, PAINT, BRASS, bev=.004).at(.245, 2.52, 0, HPI), text('NEVE & CO  LOE', .045, PAINT, BLACK).at(.255, 2.50, 0, HPI)]
    o += [pipe([(.0, 3.2, .17), (.0, 3.2, .52), (-.22, 2.2, .66), (-.22, 1.3, .66), (-.1, .62, .52)], .022, 8, PAINT, BRASS), gauge(.10).rot(rotY(HPI)).at(.26, 2.28, -.36), box(.12, .30, .14, PAINT, BLACK, bev=.02).at(.30, .62, .40), beam((.33, .70, .40), (.62, 1.12, .44), .022, lay=PLATE, tint=STEEL), cyl(.030, .06, seg=10, lay=PAINT, tint=RED, bev=.012).rot(look(V(.29, .42, .04))).at(.61, 1.10, .44)]
    ram = [cyl(.30, .22, .34, 20, PLATE, tone(.95), bev=.02).at(0, .86, 0), cyl(.075, 1.6, seg=16, lay=PLATE, tint=tone(1.6), wet=.3).at(0, 1.06, 0)]; return o, ram
def winder():
    """The coil winder, on a bench top at y = 0 round the work point: a headstock and a tail with the spindle's place left free between them, belt and motor behind."""
    PT = paint(0x31424f, 1.1); o = [box(.95, .035, .34, PLATE, tone(.7), bev=.008).at(0, .018, .02)]
    for s in (-1, 1): o += [box(.07, .30, .16, PAINT, PT, bev=.02).at(s * .37, .18, 0), cyl(.055, .10, seg=14, lay=PAINT, tint=BRASS, bev=.01).rot(rotZ(HPI)).at(s * .37 + .05, .24, 0), box(.11, .05, .24, PAINT, PT, bev=.015).at(s * .37, .05, 0)]
    o += [lathe([(.05, -.02), (.135, -.018), (.145, -.03), (.145, .03), (.135, .018), (.05, .02)], 20, PLATE, tone(.8), sharp=40).rot(rotZ(HPI)).at(.47, .24, 0), cyl(.012, .11, seg=8, lay=PLATE).rot(rotZ(-HPI)).at(.48, .33, .0), cyl(.022, .08, seg=8, lay=TIMBER, tint=PALE, bev=.008).rot(rotZ(-HPI)).at(.54, .33, .0), box(.24, .20, .20, PAINT, PT, bev=.03).at(-.62, .11, .16), cyl(.095, .26, seg=14, lay=PAINT, tint=BLACK, bev=.02).rot(rotZ(HPI)).at(-.45, .24, .22)]
    o += [box(.05, .42, .03, PLATE, tone(.8), bev=.006).at(s * .30, .30, .24) for s in (-1, 1)] + [box(.66, .02, .02, PLATE, tone(1.2), bev=0).at(0, .50, .24), spool(.11, .20, COPPER).rot(rotZ(HPI)).at(.10, .50, .24), box(.16, .10, .10, PAINT, CREAM, bev=.015).at(.70, .10, .10)] + [quad((.66 + i * .025, .10, .049), (.68 + i * .025, .10, .049), (.68 + i * .025, .13, .049), (.66 + i * .025, .13, .049), PAINT, BLACK, two=True) for i in range(4)]; return join(o)
def lensstand():
    """Where the big lenses are ground and set: an iron table with a ring on a post, front toward +X, the work point above it kept clear."""
    PT = paint(0x5b2a1d, 1.1); o = [lathe([(.36, 0), (.36, .03), (.10, .10), (.07, .30), (.06, .62), (.09, .74), (.30, .82), (.32, .86), (0, .87)], 20, PAINT, PT, sharp=40), lathe([(.33, .84), (.35, .85), (.35, .885), (.33, .895), (0, .895)], 24, PLATE, tone(1.2), sharp=40)]
    o += [beam((-.30, .86, s * .20), (-.34, 1.95, s * .20), .035, lay=PAINT, tint=BRASS) for s in (-1, 1)] + [box(.04, .05, .46, PAINT, BRASS, bev=.01).at(-.34, 1.93, 0), beam((-.34, 1.9, 0), (-.05, 1.95, 0), .03, lay=PAINT, tint=BRASS), lathe([(.05, .10), (.07, .06), (.14, -.02), (.145, -.03)], 16, PAINT, BLACK, sharp=60).at(-.04, 1.88, 0), lathe([(0, -.03), (.07, -.02), (.08, .0), (0, .03)], 10, PLASTER, glow(1, .9, .72), glow=1.).at(-.04, 1.885, 0)]
    o += [box(.30, .02, .20, PLASTER, paint(0x8a2f22), bev=.006).at(-.02, .905, -.42) if False else None, tube([(-.33, 1.35 + math.sin(t) * .25, math.cos(t) * .25) for t in np.linspace(0, 6.283, 25)], .014, 7, PAINT, BRASS, caps=False)]; return join(o)
def fresnel(r=.34, on=0.):
    """A spare lens leaning on the wall: rings of glass in a brass frame, facing +Z."""
    o = [tube([(math.cos(t) * r, math.sin(t) * r, 0) for t in np.linspace(0, 6.283, 29)], .022, 7, PAINT, BRASS, caps=False)]
    for i in range(5): a, b = r * (1 - i * .19) - .02, r * (1 - (i + 1) * .19) + .012; o.append(lathe([(b, .012 + .02), (a, .012)], 28, PAINT, paint(0x9fc4c4, 1.1), wet=1., sharp=10).rot(rotX(HPI)))
    return join(o + [lathe([(0, .05), (r * .05 + .01, .035)], 16, PAINT, paint(0xb7d6d2, 1.1), wet=1.).rot(rotX(HPI))])
def stove():
    o = [box(1.35, .10, 1.2, STONE, tone(.85), bev=.03).at(0, .05, 0), lathe([(.20, .22), (.27, .26), (.31, .42), (.33, .55), (.29, .72), (.23, .86), (.26, .88), (.26, .92), (.12, .94), (0, .94)], 18, PAINT, BLACK, sharp=40), lathe([(.28, .10), (.26, .14), (.20, .22)], 18, PAINT, BLACK)] + [beam((math.cos(a) * .2, .26, math.sin(a) * .2), (math.cos(a) * .30, .10, math.sin(a) * .30), .045, lay=PAINT, tint=BLACK) for a in (.8, 2.36, 3.9, 5.5)]
    o += [box(.24, .20, .035, PAINT, BLACK, bev=.015).at(0, .52, .325, 0, -.05), *[box(.028, .12, .01, PLASTER, glow(1, .42, .10), bev=0, glow=1.).at(x, .52, .346, 0, -.05) for x in (-.06, -.02, .02, .06)], cyl(.012, .06, seg=6, lay=PAINT, tint=BRASS).rot(rotX(HPI)).at(.09, .52, .34), box(.30, .05, .12, PAINT, BLACK, bev=.01).at(0, .27, .30), box(.18, .035, .008, PLASTER, glow(1, .34, .06), bev=0, glow=.9).at(0, .325, .29)]
    o += [tube([(0, .92, -.05), (0, 3.5, -.05)], .075, 12, PAINT, BLACK), *[lathe([(.076, 0), (.090, .01), (.090, .05), (.076, .06)], 12, PAINT, BLACK).at(0, y, -.05) for y in (1.0, 1.9, 2.8)], tube([(0, 3.48, -.05), (0, 6.4, -.05)], .075, 12, PAINT, BLACK), kettle_().at(.05, .945, .03, .6)]; return join(o)
def cabinet():
    """Where Tern speaks from: a tall cabinet of dials with a brass horn, two reels turning behind glass, a row of little lamps. Front toward +Z."""
    WD = tone(.78, 1.10, .93, .78); o = [box(1.15, 2.05, .46, PAINTWOOD, paint(0x4a2c1a, 1.25), bev=.025).at(0, 1.10, 0), box(1.25, .07, .54, PAINTWOOD, paint(0x3a2114, 1.25), bev=.02).at(0, 2.15, 0), box(1.21, .11, .50, PAINTWOOD, paint(0x3a2114, 1.25), bev=.02).at(0, .055, 0), box(.98, .56, .02, PAINT, paint(0x2a2f31), bev=.008).at(0, 1.70, .235), box(.98, .40, .02, PAINT, paint(0x2a2f31), bev=.008).at(0, 1.13, .235)]
    o += [gauge(.105).at(x, 1.75, .262) for x in (-.33, .33)] + [gauge(.055).at(x, 1.52, .262) for x in (-.40, -.26, .26, .40)] + [lathe([(0, 0), (.022, .002), (.02, .018), (0, .026)], 8, PLASTER, glow(*c), glow=k).rot(rotX(HPI)).at(x, 1.50, .246) for x, c, k in ((-.12, (.4, .85, 1.), 1.), (-.04, (.4, .85, 1.), .9), (.04, (1., .7, .3), 1.), (.12, (.4, .85, 1.), .5))]
    o += [lathe([(.03, .0), (.034, .05), (.05, .10), (.09, .155), (.155, .195), (.165, .20), (.155, .203), (.085, .165), (.04, .11), (.0, .08)], 22, PAINT, BRASS, sharp=60).rot(rotX(HPI)).at(0, 1.74, .245)] + [join([lathe([(.0, 0), (.115, 0), (.12, .008), (.12, .018), (.03, .02), (.03, .03), (0, .03)], 20, PLATE, tone(1.5), sharp=40).rot(rotX(HPI))] + [cyl(.022, .004, seg=8, lay=PAINT, tint=BLACK).rot(rotX(HPI)).at(math.cos(a) * .07, math.sin(a) * .07, .019) for a in (0, 2.09, 4.19)]).at(x, 1.15, .248) for x in (-.24, .24)] + [box(.10, .06, .05, PLATE, tone(1.2), bev=.01).at(0, 1.03, .262), tube([(-.24, 1.035, .262), (0, 1.02, .275), (.24, 1.035, .262)], .004, 4, PAINT, paint(0x3b1d14), caps=False)]
    o += [box(.52, .70, .02, PAINTWOOD, paint(0x5a361f, 1.25), bev=.012).at(s * .275, .52, .235) for s in (-1, 1)] + [cyl(.014, .03, seg=8, lay=PAINT, tint=BRASS).rot(rotX(HPI)).at(s * .05, .55, .245) for s in (-1, 1)] + [box(.30, .055, .012, PAINT, BRASS, bev=.004).at(0, 1.385, .245), text('TERN', .035, PAINT, BLACK).at(0, 1.367, .2525)] + [pipe([(.45, 2.18, -.05), (.45, 3.3, -.05), (.45, 3.3, -.35)], .025, 8, PAINT, BRASS), lathe([(0, 0), (.045, .01), (.06, .05), (.05, .12), (.02, .17), (0, .175)], 12, PLASTER, glow(1., .62, .28), glow=.9).at(-.36, 2.20, 0), lathe([(.07, 0), (.07, .02), (.03, .03)], 12, PAINT, BRASS).at(-.36, 2.18, 0), books(6, 4, .2).at(-.18, 2.185, .02)]; return join(o)
def inside(W):
    g = g_('bh'); A = lambda m, x, y, z, yaw=0, pitch=0, roll=0, **k: W.add(m.at(x, F + y, z, yaw, pitch, roll), fine=True, **k); S = lambda x, z, hx, hz, h, y0=0, yaw=0, mat='wood', **k: W.solid(x, z, F + y0, F + h, hx, hz, yaw, mat=mat, cover=1, **k)
    # ---- the rig's place: rear posts, an overhead beam with two hoists, chains up to the timbers
    zg = 75.62
    for s in (-1, 1): A(box(.34, .05, .34, PLATE, IRON, bev=.01), XC + s * 1.36, .03, zg); S(XC + s * 1.36, zg, .10, .10, 2.6, mat='metal')
    A(box(3.3, .20, .20, PLATE, tone(.6), bev=.02), XC, 2.60, zg); A(box(3.3, .03, .30, PLATE, tone(.6), bev=.006), XC, 2.715, zg); [A(beam((s * 1.36, 2.7, 0), (s * 1.36, 4.9, 0), .10, lay=PLATE, tint=tone(.5)), XC, 0, zg) for s in (-1, 1)]; A(beam((0, 2.7, 0), (0, 2.66, -1.75), .15, .16, PLATE, tone(.6)), XC, 0, zg); [A(beam((s * 1.3, 2.66, 0), (0, 2.66, -1.3), .07, .08, PLATE, tone(.6)), XC, 0, zg) for s in (-1, 1)]
    A(hoist(2.24, 4.95), XC - .02, 0, 74.95 - .4); A(chain((0, 4.9, 0), (0, 2.76, 0)), XC, 0, 73.98)
    G_ = gantry(); W.moving('gantryR', (XC + 1.36, F + .02, zg), G_); W.moving('gantryL', (XC - 1.36, F + .02, zg), G_.scale((-1, 1, 1)))
    # ---- the press, the lens stand, both on the sea side of the room with windows behind them
    px, pz = -304.45, 71.2; fr, ram = press(); [A(m, px, 0, pz) for m in fr]; S(px - .02, pz, .42, .60, 2.7, mat='metal'); W.moving('press', (px, F + .92, pz), join(ram).at(0, 0, 0)); lx, lz = -304.3, 76.6; A(lensstand(), lx, 0, lz); S(lx, lz, .34, .34, .9, mat='metal')
    A(fresnel(.36), X0 + .22, .42, 78.15, HPI, -.12); A(fresnel(.28), X0 + .20, .34, 75.35, HPI, -.14)
    # ---- the long bench along the back wall, the winder on it
    bw = 7.2; bx = X0 + bw / 2 + .06; bz = Z1 - .47; A(bench(bw / 2 - .02, .86), bx - bw / 4, 0, bz, math.pi); A(bench(bw / 2 - .02, .86), bx + bw / 4, 0, bz, math.pi); S(bx, bz, bw / 2, .43, .93); wx = -302.2; A(winder(), wx, .94, 82.0, math.pi)
    A(vice(), -304.75, .925, bz - .22, math.pi + .1); A(deskl(), -304.0, .925, bz + .16, math.pi - .5); A(deskl(), -300.7, .925, bz + .18, math.pi + .5); W.lamp(-303.9, F + 1.32, bz - .06, (1, .74, .42), .55, 4.5, show=1, room=1); W.lamp(-300.8, F + 1.32, bz - .04, (1, .74, .42), .55, 4.5, show=1, room=1)
    A(paper(.86, .60, 5, paint(0xd9cfae), paint(0x2c3f55)), -299.9, .932, bz - .10, math.pi + .12); A(paper(.5, .36, 6, kind='gear'), -299.35, .936, bz - .02, math.pi - .35); A(mug(), -299.55, .932, bz - .26, 1.); A(mug(paint(0x2f4f6a)), -303.45, .925, bz - .28, 2.); A(spool(.10, .15), -301.2, .925, bz + .22); A(spool(.08, .12, BRASS), -301.0, .925, bz + .05); A(spool(.10, .15), -303.35, .925, bz + .25)
    A(helmetball(.92), -298.75, .925, bz + .08, math.pi - .35); A(box(.42, .11, .28, PAINT, RED, bev=.015), -305.1, .98, bz + .1, .15)
    for x in (-304.2, -302.2, -300.2): A(tools(1.8, int(-x)), x, 1.52, Z1 - .01, math.pi)
    A(shelfrow(3.1, 3), -303.7, 2.72, Z1 - .01, math.pi); A(shelfrow(3.1, 4), -300.4, 2.72, Z1 - .01, math.pi)
    A(box(1.55, 1.12, .025, PLANKS, tone(.7), bev=.006, grain=0), -298.05, 2.0, Z1 - .02); A(paper(1.42, 1.0, 8, paint(0x274a63), paint(0xcfe0e4)), -298.05, 2.0, Z1 - .042, math.pi, HPI) ; A(paper(.42, .56, 9, kind='gear'), -299.15 - .05, 2.08, Z1 - .03, math.pi, HPI, .05)
    # ---- Tern's cabinet in the corner by the side door
    A(cabinet(), -296.25, 0, Z1 - .30, math.pi); S(-296.25, Z1 - .28, .60, .26, 2.2); W.lamp(-296.25, F + 1.55, Z1 - .75, (.55, .8, 1.), .28, 3.2, show=0, room=1); A(chair(), -297.35, 0, 81.45, 2.5); W.spot('tern', -296.25, 81.4, 0, F)
    # ---- the warm side: bunk, stove, table under its window
    A(bunk(), X1 - .43, 0, 78.35, HPI); A(box(.80, .10, 1.15, PLASTER, paint(0x7d3a2c), bev=.04), X1 - .43, .54, 78.0); A(box(.82, .03, .16, PLASTER, paint(0xd9cfb6), bev=.01), X1 - .43, .598, 78.55); S(X1 - .43, 78.35, .40, 1.0, .56, mat='cloth'); A(shelfrow(1.7, 9), X1 - .01, 1.62 + .1, 78.4, -HPI); A(coat(paint(0x25384f, 1.15), 1.08, 3), X1 - .02, 1.94, 75.25, -HPI); A(box(.9, .05, .05, TIMBER, W1), X1 - .03, 2.0, 75.35, HPI)
    A(stove(), X1 - .95, 0, 73.65, -HPI); S(X1 - .95, 73.65, .36, .36, 1.0, mat='metal'); W.lamp(X1 - 1.5, F + .55, 73.65, (1., .40, .12), 1.0, 6., show=0, room=1, fire=1)
    for i in range(9): A(cyl(.055 + .012 * (i % 3), .42, seg=7, lay=TIMBER, tint=tone(.7 + .1 * (i % 4)), bev=.006).rot(rotX(HPI)), X1 - .32 - (i % 3) * .13, .10 + .10 * (i // 3), 74.55 + .02 * (i % 2)); 
    tz = 70.2; A(box(1.05, .045, 1.95, PLANKS, tone(.95, 1.08, .96, .8), bev=.012, grain=2), X1 - 1.1, .76, tz); [A(box(.075, .74, .075, TIMBER, OAK, bev=.012), X1 - 1.1 + a * .44, .37, tz + b * .86) for a in (-1, 1) for b in (-1, 1)]; S(X1 - 1.1, tz, .52, .98, .78)
    A(chair(), X1 - 2.0, 0, tz - .42, HPI + .15); A(chair(), X1 - 1.95, 0, tz + .55, HPI - .3); A(paper(.95, .66, 11, paint(0xe0d6ba), paint(0x35506a), 'chart'), X1 - 1.12, .786, tz + .18, -HPI + .06); A(mug(), X1 - 1.42, .784, tz - .48); A(mug(paint(0x7a2a20)), X1 - .92, .784, tz - .62, 2.); A(lathe([(0, 0), (.10, 0), (.115, .012), (.09, .010), (0, .008)], 16, PAINT, WHITE), X1 - 1.2, .784, tz - .72); A(books(4, 12), X1 - .82, .784, tz + .84, HPI)
    A(join([lathe([(.0, 0), (.075, 0), (.08, .02), (.05, .05), (.03, .09), (.065, .12), (.07, .15), (.03, .17)], 14, PAINT, BRASS, sharp=50), lathe([(.045, .17), (.058, .22), (.05, .30), (.034, .38)], 14, PLASTER, glow(1, .70, .36), glow=.85)]), X1 - 1.35, .784, tz + .84); W.lamp(X1 - 1.35, F + 1.06, tz + .84, (1, .68, .34), .45, 4.5, show=1, room=1)
    # ---- by the doors, warm side: the lifeboat's gear
    A(box(1.75, .12, .035, TIMBER, OAK), X1 - .025, 1.92, 64.3, HPI); A(box(1.35, .12, .035, TIMBER, OAK), X1 - .025, 1.90, 67.85, HPI)
    for i, z in enumerate((63.7, 64.3, 64.9)): A(jacket(), X1 - .05, 1.88, z, -HPI)
    for i, (z, c) in enumerate(((67.55, paint(0xc79320)), (68.15, paint(0xb8861c)))): A(coat(c, 1.22, 20 + i, c), X1 - .03, 1.90, z, -HPI)
    A(ringbuoy(.36, .075), X1 - .11, 2.65, 64.3, HPI); A(ringbuoy(.36, .075), X1 - .11, 2.65, 68.0, HPI); [A(coil(.24, 4, .02).rot(rotZ(HPI)), X1 - .10, 1.45, z) for z in (68.8,)]; [A(oar(3.0 + .1 * i), X1 - .35 - .07 * i, .02, 63.15 + .06 * i, 0, .06, .05 - .02 * i) for i in range(4)]
    for i, z in enumerate((64.0, 65.05)): A(locker(.95, 1.05, .62, NAVY, False), X1 - .36, 0, z, -HPI); A(box(.86, .92, .025, PAINT, NAVY, bev=.008), X1 - .70, .52, z, HPI); A(cyl(.015, .10, seg=6, lay=PAINT, tint=BRASS), X1 - .73, .5, z + .32)
    S(X1 - .36, 64.5, .34, 1.05, 1.08); [A(coil(.22, 3), X1 - .38, 1.08, z) for z in (63.9,)]; A(box(.42, .26, .30, PAINT, ORANGE, bev=.03), X1 - .38, 1.20, 65.1, .2); A(drum(.28, .82, NAVY), X1 - .5, 0, 66.6); S(X1 - .5, 66.6, .28, .28, .82, mat='metal')
    # ---- the other side of the doors: the Kettle's corner. A pallet, a hoist, a tarpaulin thrown back, a crate of its broken plates
    kx, kz = -304.0, 66.2; [A(box(1.9, .035, .16, PLANKS, tone(.7), bev=.006, grain=0), kx, .125, kz + d) for d in np.linspace(-.8, .8, 8)]; [A(box(.10, .10, 1.8, TIMBER, DK), kx + d, .055, kz) for d in (-.85, 0, .85)]; W.solid(kx, kz, F - .5, F + .145, .95, .9, mat='wood', deck=1); A(hoist(2.75, 4.95), kx, 0, 66.75 - .3); A(beam((0, 0, 64.4), (0, 0, 67.9), .16, .18, TIMBER, OAK), kx, EV + .0, 0)
    A(crate(.78, tint=tone(.9)), X0 + .55, 0, 64.0, .15); A(crate(.62), X0 + .55, .70, 64.05, -.2); S(X0 + .55, 64.0, .42, .42, 1.25); A(barrel(), X0 + .48, 0, 68.35); S(X0 + .48, 68.35, .28, .28, .9)
    A(drape(1.5, 1.6, paint(0x4a5547), 31, 7, .12), X0 + .04, 2.35, 63.15, HPI); [A(bottle(1.35, .115, c), X0 + .22, 0, z) for z, c in ((69.0, GREEN), (69.3, NAVY), (69.6, RED))]; A(box(.05, .06, 1.1, RUST, tone(.8)), X0 + .36, .95, 69.3); S(X0 + .22, 69.3, .16, .45, 1.4, mat='metal')
    A(rack(1.7, 2.0, .42, 4, DK, 1, 5), X0 + .24, 0, 80.2, HPI); S(X0 + .24, 80.2, .24, .86, 2.0)
    # ---- overhead: the punt in the rafters, nets, lamps on long cables, a clock
    A(punt(tone(1.0, 1.06, .97, .86), 4.2, False).rot(rotZ(math.pi)), X0 + 2.5, EV + 1.05, 69.7); A(oar(2.8).rot(rotX(HPI)), X0 + 1.5, EV + .22, 68.0); A(oar(2.8).rot(rotX(HPI)), X0 + 1.35, EV + .22, 68.2); net_ = paint(0x3f7f86, 1.2); A(netmesh(hung(2.5, 1.35, 41, 5, .13, 37, 19, .8, .2), net_, .008), X1 - 2.3, EV + .10, 67.90, 0); A(netmesh(hung(2.3, .95, 43, 7, .10, 33, 13, .85, .3), net_ * np.array(.8), .008), X1 - 2.4, EV + .10, 67.66, 0)
    for x, z, r in ((X1 - 3.2, 71.4, .5), (X1 - 3.7, 71.4, .4)): A(join([tube(crv([(0, 0, 0), (r * .5, -r, .05), (0, -r * 2, 0), (-r * .5, -r, -.05), (0, 0, 0)], 5), .014, 5, TIMBER, paint(0x9a8258), caps=False)]), x, EV - .16, z - .15)
    A(join([lathe([(0, 0), (.24, 0), (.26, .03), (.26, .07), (.23, .08), (.22, .05), (0, .05)], 24, PAINT, BRASS, sharp=40).rot(rotX(HPI)), Mesh(*disc(.215, .056), lay=PLASTER, tint=WHITE), box(.012, .15, .004, PAINT, BLACK, bev=0).at(0, .06, .060), box(.016, .10, .004, PAINT, BLACK, bev=0).at(.045, .02, .060, 0, 0, -1.2)] + [box(.008, .03, .003, PAINT, BLACK, bev=0).at(math.sin(a) * .185, math.cos(a) * .185, .058, 0, 0, -a) for a in np.arange(12) * math.pi / 6]), XC, 3.85, Z1 - .02, math.pi)
    pendant(W, -302.9, F + 3.05, 71.2, 1.0, 8.5, half=1.25); pendant(W, -302.7, F + 3.0, 76.7, 1.0, 8.5, half=1.25); pendant(W, -302.2, F + 2.62, 81.2, .8, 6.5, half=1.25); pendant(W, X1 - 1.6, F + 2.75, 70.2, .9, 7.5, half=1.25); pendant(W, X1 - 1.8, F + 2.85, 78.6, .8, 7.5, half=1.25); pendant(W, -302.6, F + 3.4, 66.0, .8, 8.0, half=1.25)
    pendant(W, XC, F + 4.45, 72.4, 1.15, 10.5, tint=BLACK, col=(1., .84, .62), drop=.45, half=1.15)
    # ---- on the floor: rubber mats, a rag rug, coils, sawdust
    A(box(1.5, .018, .75, PLASTER, paint(0x1f1f20), bev=.004, faces=~8 & 63), wx, .010, 81.35); A(box(.75, .018, 1.4, PLASTER, paint(0x1f1f20), bev=.004, faces=~8 & 63), -303.62, .010, 71.2); A(box(.75, .018, 1.2, PLASTER, paint(0x1f1f20), bev=.004, faces=~8 & 63), -303.62, .010, 76.6); [A(box(.20, .014, 1.5, PLASTER, [paint(0x7d3a2c), paint(0xb79a6a), paint(0x3d5563), paint(0x8a5a30), paint(0x4d5a3c)][i % 5], bev=0, faces=4), X1 - 1.35 - i * .20, .012, 78.3) for i in range(5)]
    A(coil(.30, 5), X1 - 3.0, 0, 64.6); A(stool(), -302.9, 0, 80.35); A(stool(), -300.6, 0, 80.7)
    jobs(W)
def jobs(W):
    PI = math.pi; S = W.spot; S('rig', XC, 74.2, PI, F); S('press', -303.84, 71.2, -HPI, F); S('wind', -302.2, 81.39, 0, F); S('lensStand', -303.69, 76.6, -HPI, F); S('kettle', -304.0, 66.2, HPI, F + .145); S('bunk', X1 - 1.15, 78.3, HPI, F); S('table', X1 - 2.0, tz_ := 70.75, HPI, F); S('doorIn', X1 - .55, 80.35, -HPI, F); S('mor0', -298.7, 72.4, -HPI * .6, F); S('mor1', -301.7, 78.3, PI * .92, F); S('vane0', X1 - 1.5, 80.2, -HPI, F); S('vane1', -298.0, 76.9, -HPI - .35, F); S('slipTop', XC, 60.8, PI, F - .25); S('slipEnd', XC, 37.6, PI, -.9); S('stove', X1 - 1.75, 73.65, HPI, F)
    W.extra['jobs'] = dict(press=dict(at=[-304.45, round(F + .92, 3), 71.2], yaw=round(-HPI, 4)), wind=dict(at=[-302.2, round(F + .94 + .035, 3), 82.0], yaw=0), lens=dict(at=[-304.3, round(F + .895, 3), 76.6], yaw=round(-HPI, 4))); W.extra['doors'] = dict(L=1.78, R=-1.78, gantryL=-1.85, gantryR=1.85)
def doors(W): W.moving('doorL', (X0 + (X1 - X0) / 2 - 3.5, F, Z0 - WT * .5), leaf(1)); W.moving('doorR', (XC + 3.5, F, Z0 - WT * .5), leaf(-1))
def boathouse(W): shell(W); inside(W); doors(W)


# ---------------------------------------------------------------- on top of the island
def torn(P, t, lay, tint, back=None, uv=.6, edge=None):
    """A bent sheet t thick through a grid of points P[j, i], facing dx x dy of the grid: its front, its back and its broken edges."""
    dy, dx = np.gradient(P, axis=0), np.gradient(P, axis=1); N = unit(np.cross(dx, dy)); B = P - N * t; ny, nx = P.shape[:2]; i = np.arange(ny * nx).reshape(ny, nx); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); T = np.concatenate([np.column_stack([a, b, c]), np.column_stack([a, c, d])])
    q = np.stack(np.meshgrid(np.linspace(0, uv, nx), np.linspace(0, uv, ny)), -1).reshape(-1, 2); loop = [(0, k) for k in range(nx)] + [(k, nx - 1) for k in range(1, ny)] + [(ny - 1, k) for k in range(nx - 2, -1, -1)] + [(k, 0) for k in range(ny - 2, -1, -1)]
    return join([Mesh(P.reshape(-1, 3), N.reshape(-1, 3), q, T, lay, tint), Mesh(B.reshape(-1, 3), -N.reshape(-1, 3), q, T[:, ::-1], lay, back or tint)] + [quad(P[u], B[u], B[w], P[w], lay, edge or tint) for u, w in zip(loop[:-1], loop[1:])])
def wrecked():
    """What is left of the lantern room when something has gone through it from the sea: bars bent out or snapped, the dome torn away but for a
    piece of its rim, the lens in slabs. The same place and size as the whole one. (Its own dice, so the rest of the coast stays as it was.)"""
    was = geo.rng.bit_generator.state; g = np.random.default_rng(77); CU = paint(0xb0603a, 1.05); INK = paint(0x33291f, 1.1); o = []; sn, cs = math.sin, math.cos; R_ = 2.18; P = lambda a, y, r=R_: V(sn(a) * r, y, cs(a) * r); A = [i / 12 * 2 * math.pi for i in range(12)]
    o.append(lathe([(2.2, 1.15), (2.03, 1.15), (2.03, .05), (0, .05)], 24, PLASTER, tone(.42, 1.04, 1., .95), sharp=30))       # the inside of the drum, sooty
    # uprights: how much of each is left, where it starts to bend, how far over it goes (radians)
    bars_ = [(.99, 9, 0), (.90, 9, .0), (1., 2.35, 1.10), (.66, 2.55, .55), (1., 1.62, 1.75), (.25, 1.45, .45), (.09, 9, 0), (.96, 1.28, 2.05), (.44, 1.75, .75), (1., 2.0, .95), (.80, 2.9, -.30), (.93, 3.2, .25)]
    for a, (f, yb, th) in zip(A, bars_):
        L_ = 2.78 * f; n = 7 if yb < 5 else 2; s = np.linspace(0, L_, n); t = th * np.clip((1.1 + s - yb) / .9, 0, 1); ds = np.diff(s, prepend=0); up = np.cumsum(np.cos(t) * ds); out = np.cumsum(np.sin(t) * ds); tw = g.uniform(-.16, .16) * (yb < 5) * (s / 2.78) ** 2; o.append(tube([P(a + tw[k], 1.1 + up[k], R_ + out[k]) for k in range(n)], np.r_[np.full(n - 1, .046), .046 if f > .95 else .020], 4, PAINT, BLACK))
    # the slanting bars between them: which are left, and how much of each (one end, then the other)
    for i, (p_, q_) in enumerate([(1, 1), (1, .55), (.42, .8), (.3, 0), (.22, .35), (0, .14), (.12, 0), (.18, .3), (.34, .22), (.75, .45), (1, .6), (1, 1)]):
        a, b = A[i], A[i] + math.pi / 6
        for c, d, f in ((a, b, p_), (b, a, q_)):
            if f: u, v = P(c, 1.1), P(d, 2.48); o.append(beam(u, u + (v - u) * f + P((c + d) / 2, 0, .22 * (1 - f)), .05, .05, PAINT, BLACK, bev=0))
    for i, p_, q_ in ((0, 1, .78), (11, .5, .3), (1, .36, 0)):
        a, b = A[i], A[i] + math.pi / 6
        for c, d, f in ((a, b, p_), (b, a, q_)):
            if f: u, v = P(c, 2.48), P(d, 3.86); o.append(beam(u, u + (v - u) * f, .05, .05, PAINT, BLACK, bev=0))
    # a torn piece of the copper rim, with the start of the dome on it, hanging from the first two bars
    pro = [(2.20, 3.85), (2.46, 3.90), (2.50, 4.02), (2.40, 4.12), (2.25, 4.70), (1.80, 5.28)]; F = np.radians(np.linspace(-15, 63, 12)); hi = np.array([.06, .16, .40, .46, .80, .98, 1., .66, .71, .34, .25, .05]); G = np.zeros((6, 12, 3))
    for i, a in enumerate(F):
        for j, (r_, y_) in enumerate(pro):
            if j == 4: k = min(1, hi[i] * 1.7); r_, y_ = pro[3][0] + (r_ - pro[3][0]) * k, pro[3][1] + (y_ - pro[3][1]) * k; r4, y4 = r_, y_
            if j == 5: k = max(.12, (hi[i] - .5) * 2); r_, y_ = r4 + .34 * k, y4 + .50 * k
            G[j, i] = P(a, y_ + .03 * g.normal() * (j > 3), r_ + .035 * g.normal() * (j > 3))
    H = V(0, 3.86, R_); G = (G - H) @ (rotX(.13) @ rotZ(-.235)).T + H; o.append(torn(G, .03, PAINT, CU, tuple(np.array(CU) * .46)))
    # the lens: its stand leaning, the lower ring still on it, a few thick slabs with their steps cut in them
    GL = paint(0x5f7c74, .85); GE = paint(0xb4d2c4, 1.25); lens = [cyl(.55, 1.32, .45, 12, PAINT, BRASS, y0=-.12), lathe([(0, 1.16), (.62, 1.17), (.89, 1.21), (.92, 1.33), (.76, 1.34), (.72, 1.25), (0, 1.25)], 14, PAINT, BRASS, sharp=30), tube([(cs(t) * (1.10 + .10 * max(0, t - 2.2)), 1.77 - .16 * max(0, t - 2.2) ** 1.6, sn(t) * (1.10 + .10 * max(0, t - 2.2))) for t in np.linspace(.35, 3.5, 11)], .034, 4, PAINT, BRASS)]
    rad = lambda y: np.interp(y, (1.25, 1.5, 1.78, 2.5, 3.0, 3.3), (.80, .98, 1.07, 1.16, 1.08, .95))
    for f0, hw, top in ((8, 19, (2.02, 2.62, 2.30, 1.78)), (58, 15, (1.60, 1.94, 2.42, 1.86)), (121, 19, (1.46, 1.60, 1.98, 1.52)), (206, 14, (1.40, 1.58, 1.50, 1.38)), (262, 20, (1.72, 2.30, 2.92, 2.12)), (320, 12, (1.55, 1.80, 1.62, 1.45))):
        n = 2 * max(2, round((max(top) - 1.25) / .30)) + 1; G = np.zeros((n, 4, 3))
        for i in range(4):
            for j in range(n): yy = 1.25 + (top[i] - 1.25) * j / (n - 1); G[j, i] = P(math.radians(f0 + hw * (i / 1.5 - 1)), yy, rad(yy) + (.060 if j % 2 else 0))
        lens.append(torn(G, .11, PAINT, GL, edge=GE).damp(.8))
    R = euler(2.7, .20, .05); o += [m.rot(R).at(0, .02, 0) for m in lens]
    # glass and iron on the gallery, most of it on the sea side
    for k, (a, r_, s) in enumerate(((2.55, 3.15, .30), (2.86, 3.80, .22), (3.62, 2.95, .34), (3.95, 3.70, .26), (4.32, 3.05, .20), (3.42, 4.02, .17), (2.20, 3.45, .24), (5.05, 3.55, .22), (1.55, 3.10, .16), (.75, 3.60, .18), (4.70, 4.00, .15), (3.90, 1.30, .24), (2.40, 1.50, .20))):
        m = 5; w = np.sort(g.uniform(0, 2 * math.pi, m) * .25 + np.arange(m) / m * 2 * math.pi * .95); q = [(cs(t) * s * g.uniform(.55, 1.), sn(t) * s * g.uniform(.45, .85)) for t in w]; h_ = g.uniform(.09, .15); c = P(a, .05 if r_ < 2 else 0, r_); tl = g.uniform(.04, .22); o.append(prism(q, 0, h_, PAINT, GL, stint=GE).damp(.8).rot(euler(g.uniform(0, 6), tl, 0)).at(c[0], c[1] - .01 + s * tl * .5, c[2]))
    o += [beam(P(3.75, .05, 2.75), P(4.12, .98, 4.22), .05, .05, PAINT, BLACK, bev=0), beam(P(2.95, .04, 2.6), P(3.25, .04, 3.9), .05, .05, PAINT, BLACK, bev=0), beam(P(4.45, .04, 3.8), P(4.85, .04, 2.9), .07, .07, PAINT, BLACK, bev=0), beam(P(1.85, .04, 2.7), P(2.15, .05, 4.0), .05, .05, PAINT, BLACK, bev=0)]
    geo.rng.bit_generator.state = was; return o
def tower(W, gh):
    x, z, y = TOWER[0], TOWER[1], TOWER[2]; WH = LIME['white']; CU = paint(0xb0603a, 1.12); GR = tone(.9, 1.02, 1, .96); H_ = 33.2; r = lambda t: 4.7 - 1.75 * (1 - (1 - t) ** 1.7); pro = [(5.5, -4), (5.5, .5), (5.2, .8), (4.75, 1.0)] + [(r(t), 1 + t * (H_ - 1)) for t in np.linspace(.02, 1, 12)]
    o = [lathe(pro[:4], 28, ASHLAR, GR, sharp=30), lathe(pro[3:], 28, PLASTER, WH, sharp=30)]; dy = math.atan2(1, -.9)   # the door looks out over the sea and the path
    def on(m, t, yaw, out=.0): R_ = r(t) + out; return m.at(math.sin(yaw) * R_, 1 + t * (H_ - 1), math.cos(yaw) * R_, yaw)
    dyaw = 2.55; o += [on(box(1.7, 3.0, .5, ASHLAR, GR, bev=.05), .035, dyaw, -.05).at(0, .1, 0), on(door(1.05, 2.15, 0x1f4a55), 0, dyaw, .24).at(0, .05, 0), on(roof(2.0, 1.0, .5, .1, .08, ASHLAR, GR, 0, .1, 1), .09, dyaw, .1)]
    for i, t in enumerate((.17, .33, .49, .65, .80)): yw = dyaw + i * 1.35; o += [on(box(.95, 1.35, .30, ASHLAR, GR, bev=.03), t, yw, -.06), on(sash(.62, 1.0, WARM[i % 5] if i % 2 == 0 else None, .165, (2, 2), WHITE, .9), t, yw, -.06).at(0, -.5, 0)]
    o += [lathe([(2.96, H_ - .9), (3.15, H_ - .5), (4.35, H_ + .1), (4.55, H_ + .14), (4.55, H_ + .38), (2.2, H_ + .38)], 28, ASHLAR, GR, sharp=25), railing([(math.sin(a) * 4.35, H_ + .38, math.cos(a) * 4.35) for a in np.linspace(0, 2 * math.pi, 25)], 1.12, 1.3, .024, (1, .66, .33), BLACK)]
    for i in range(14): a = i / 14 * 2 * math.pi; o.append(box(.26, .55, 1.0, ASHLAR, GR, bev=.03).at(0, H_ - .32, 3.55).rot(rotY(a)))
    y0 = H_ + .38; o += [lathe([(2.35, 0), (2.35, 1.0), (2.2, 1.05), (2.2, 1.15)], 24, PLASTER, WH, sharp=30).at(0, y0, 0)]; LT = [lathe([(2.2, 3.85), (2.45, 3.88), (2.5, 4.02), (2.35, 4.10)], 24, PAINT, CU, sharp=30), lathe([(2.42, 4.08), (2.25, 4.7), (1.72, 5.35), (.95, 5.8), (.42, 5.95), (.42, 6.35), (.55, 6.42), (.30, 6.75), (.06, 6.9), (.04, 8.3), (0, 8.3)], 24, PAINT, CU, sharp=32)]     # LT: all that stands on the drum, from the gallery deck up. It can break: 'lantern' is whole, 'lanternB' the wreck of it
    n = 12   # the lantern's panes: diagonal bars
    for i in range(n):
        a, b = i / n * 2 * math.pi, (i + 1) / n * 2 * math.pi; p = lambda t, yy: (math.sin(t) * 2.18, yy, math.cos(t) * 2.18); LT += [beam(p(a, 1.1), p(b, 2.48), .05, .05, PAINT, BLACK, bev=0), beam(p(b, 1.1), p(a, 2.48), .05, .05, PAINT, BLACK, bev=0), beam(p(a, 2.48), p(b, 3.88), .05, .05, PAINT, BLACK, bev=0), beam(p(b, 2.48), p(a, 3.88), .05, .05, PAINT, BLACK, bev=0), beam(p(a, 1.1), p(a, 3.88), .07, .07, PAINT, BLACK, bev=0)]
    L_ = glow(1., .86, .55); LT += [cyl(.55, 1.2, .45, 12, PAINT, BRASS), lathe([(.80, 1.25), (.98, 1.5), (1.05, 1.75)], 12, PLASTER, L_, glow=.55), lathe([(1.08, 1.80), (1.16, 2.5), (1.08, 3.0)], 12, PLASTER, L_, glow=1.), lathe([(1.05, 3.05), (.95, 3.3), (.72, 3.6)], 12, PLASTER, L_, glow=.55)] + [tube([(math.cos(t) * q, yy, math.sin(t) * q) for t in np.linspace(0, 2 * math.pi, 17)], .035, 5, PAINT, BRASS, caps=False) for yy, q in ((1.77, 1.09), (3.02, 1.09), (1.25, .82), (3.6, .74))]
    LT += [box(.9, .28, .03, PAINT, CU, bev=0).at(.25, 8.0, 0), box(.05, 1.2, .05, PAINT, BLACK, bev=0).at(0, 7.6, 0)]; W.moving('lantern', (x, y + y0, z), *LT); W.moving('lanternB', (x, y + y0, z), *wrecked())['ghost'] = 1; W.add(*[m.at(x, y, z) for m in o]); W.solid(x, z, y - 4, y + 12, 4.0, 4.0, .4, mat='stone'); W.solid(x, z, y - 4, y + 12, 4.0, 4.0, .4 + math.pi / 4, mat='stone'); W.solid(x, z, y + 12, y + H_, 3.0, 3.0, .4, mat='stone')
    yg = y + H_ + .38
    for q in (0, math.pi / 4): W.solid(x, z, yg - .5, yg, 4.1, 4.1, q, mat='stone', deck=1)
    W.solid(x, z, yg, yg + 6, 2.0, 2.0, .4, mat='metal'); W.lamp(x, yg + 2.4, z, (1., .86, .58), 5., 40, show=1, big=1, name='penny'); W.spot('lantern', x, z, 0, yg + 2.4); W.spot('gallery', x + .4, z - 3.35, math.pi, yg); q = (x + math.sin(dyaw) * 8.2, z + math.cos(dyaw) * 8.2); W.spot('towerFoot', q[0], q[1], dyaw, float(gh(np.array(q[0]), np.array(q[1])))); W.lamp(x + math.sin(dyaw) * 5.9, y + 3.5, z + math.cos(dyaw) * 5.9, (1, .66, .34), 1.1, 11, show=1); W.add(lampcage(1.2).at(x + math.sin(dyaw) * 5.6, y + 3.9, z + math.cos(dyaw) * 5.6)); return dyaw
def cottage(W, gh):
    x, z, yaw = -296., 133., math.pi - .12; y = min(float(gh(np.array(x + a), np.array(z + b))) for a in (-6, 0, 6) for b in (-3, 0, 3)) + .15; o, f, top, q_ = house(14, 6.6, 2.9, 7, PLASTER, LIME['white'], .84, .9, True, None, True, [-1, 1], tone(.95, 1.02, 1, .95), 3., WHITE, DOORS[1], .0, SLATES[1]); W.add(*[m.at(x, y, z, yaw) for m in o]); W.add(*[m.at(x, y, z, yaw) for m in f], fine=True); W.solid(x, z, y - 3, y + 2.9, 7, 3.3, yaw, mat='stone', cover=1); c, s = math.cos(yaw), math.sin(yaw)
    for q in (1, -1): W.solid(x + q * 1.65 * s, z + q * 1.65 * c, y + 2.7, y + top, 7.1, 1.75, yaw, ramp=[round(y + top + .1, 2), round(y + 2.9, 2)] if q > 0 else [round(y + 2.9, 2), round(y + top + .1, 2)], mat='slate')
    W.lamp(x + 1.2 * c + 4 * s, y + 2.4, z - 1.2 * s + 4 * c, (1, .66, .34), .9, 9, show=1); W.extra.setdefault('smoke', []).append([round(x + 6.6 * c, 1), round(y + top + 1.4, 1), round(z - 6.6 * s, 1)]); so, sf, st, sq = house(5, 3.6, 2.2, 17, STONE, tone(.95), .7, 0., False, chim=[], dormer=False); W.add(*[m.at(x - 12.6, float(gh(np.array(x - 12.6), np.array(z + 3))) - .1, z + 3, yaw + .3) for m in so]); W.solid(x - 12.6, z + 3, y - 3, y + 3.2, 2.5, 1.8, yaw + .3, mat='stone')
    P = [(-313, 121.5), (-300, 116.5), (-285.5, 118.5), (-281, 128), (-283.5, 141), (-296, 145.5), (-312, 143)]   # the garden wall
    for a, b in zip(P[:-1], P[1:]):
        n = max(1, round(math.dist(a, b) / 4)); q = [V(a) + (V(b) - V(a)) * i / n for i in range(n + 1)]
        for c0, c1 in zip(q[:-1], q[1:]):
            if math.dist((c0 + c1) / 2, (-306.5, 119)) < 2.2: continue
            ya, yb = float(gh(np.array(c0[0]), np.array(c0[1]))), float(gh(np.array(c1[0]), np.array(c1[1]))); W.add(dry((c0[0], ya, c0[1]), (c1[0], yb, c1[1]), 1.05, .5, STONE, tone(.92))); m = (c0 + c1) / 2; W.solid(m[0], m[1], min(ya, yb) - 1, (ya + yb) / 2 + 1.1, .26, math.dist(c0, c1) / 2, math.atan2(c1[0] - c0[0], c1[1] - c0[1]), mat='stone', cover=1)
    mx, mz = -318., 112.; my = float(gh(np.array(mx), np.array(mz))) - .2   # the storm mast: a yard, two black cones
    W.add(cyl(.16, 14, .08, 10, PAINTWOOD, WHITE).at(mx, my, mz), beam((mx - 2.2, my + 11, mz), (mx + 2.2, my + 11, mz), .10, lay=PAINTWOOD, tint=WHITE), *[lathe([(0, 0), (.55, .02), (.04, 1.05), (0, 1.05)], 12, PLASTER, paint(0x17181a, 1.3), sharp=40).at(mx - 1.8, my + 9 - i * 1.5, mz) for i in range(2)], rope((mx - 1.8, my + 11, mz), (mx - 1.8, my + 7, mz), .015), rope((mx + 1.9, my + 11, mz), (mx + 1.7, my + 1.2, mz + .3), .012), *[rope((mx, my + 11, mz), (mx + 5 * math.sin(a), my + .1, mz + 5 * math.cos(a)), .015) for a in (.4, 2.5, 4.6)]); W.solid(mx, mz, my, my + 13, .16, .16, mat='wood')
def steps(W):
    """The stairs from the side door up to the garden, with a rope rail."""
    P = [V(p) for p in PSTEPS]; lw = -288.2 - X1 - WT + .3; W.add(gridpoly([(X1 + WT - .1, 77.6), (-288.2, 77.6), (-288.2, 82.4), (X1 + WT - .1, 82.4)], F + .012, COBBLES, tone(.72, 1., 1., 1.), 2.4), box(lw, 5.6, 4.8, STONE, tone(.86), bev=.05).at(-288.2 - lw / 2, F - 2.8, 80), box(.34, .16, 5.0, CONCRETE, tone(.62, 1., .99, .95), bev=.03).at(-288.2, F - .06, 80), box(lw, .16, .34, CONCRETE, tone(.62, 1., .99, .95), bev=.03).at(-288.2 - lw / 2, F - .06, 77.6), box(lw, .16, .34, CONCRETE, tone(.62, 1., .99, .95), bev=.03).at(-288.2 - lw / 2, F - .06, 82.4)); W.solid((X1 + WT - 288.2) / 2, 80, F - 3, F, (-288.2 - X1 - WT) / 2 + .3, 2.5, mat='stone', deck=1)
    for a, b in zip(P[:-1], P[1:]):
        d = b - a; L_ = math.hypot(d[0], d[2]); yw = math.atan2(d[0], d[2])
        if abs(d[1]) < .5: m = (a + b) / 2; W.add(box(1.9, 2.6, L_ + 1.2, STONE, tone(.95), bev=.03).at(m[0], m[1] - 1.3, m[2], yw)); W.solid(m[0], m[2], m[1] - 2, m[1], .95, L_ / 2 + .6, yw, mat='stone', deck=1); continue
        n = max(2, round(abs(d[1]) / .19)); W.add(stairs(1.8, n, d[1] / n, L_ / n, STONE, tone(1.), True, 1.4).at(a[0], a[1], a[2], yw)); m = (a + b) / 2; W.solid(m[0], m[2], min(a[1], b[1]) - 1.5, max(a[1], b[1]), .9, L_ / 2, yw, ramp=[round(a[1], 2), round(b[1], 2)], mat='stone', deck=1); c, s = math.cos(yw), math.sin(yw); k = max(2, round(L_ / 2.2)); Q = [a + d * i / k + V(c * .98, 0, -s * .98) for i in range(k + 1)]
        for q in Q: W.add(box(.09, 1.05, .09, TIMBER, W1, bev=.012).at(q[0], q[1] + .5, q[2], yw))
        for q0, q1 in zip(Q[:-1], Q[1:]): W.add(rope(q0 + V(0, .95, 0), q1 + V(0, .95, 0), .022, .10, 5))
def build(W, gh): boathouse(W); steps(W); dy = tower(W, gh); cottage(W, gh)
