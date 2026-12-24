"""Things that stand about in the mine and on the quay, each a Mesh round its own origin, standing on y = 0, front toward +Z."""
from geo import *
import geo
W1 = tone(.95, 1.05, .95, .82); DK = tone(.42, 1.05, .95, .85); TAR = tone(.22, 1, .95, .92); PALE = tone(1.35, 1.05, 1, .9)
RED = paint(0x8e2f1e); GREEN = paint(0x3c5a49); NAVY = paint(0x25384f); CREAM = paint(0xd9cfb6); YEL = paint(0xc98a24); BLACK = paint(0x1d1e20, 1.2); BRASS = paint(0xb5832f); COPPER = paint(0xa7542c); ORANGE = paint(0xd4581c); WHITE = paint(0xe6e2d6)
r_ = geo.rng


def crate(s=.9, h=None, tint=W1, lid=True):
    h = h or s * .85; t = .035; o = [box(s - .04, h - .04, s - .04, PLANKS, tint, bev=0, grain=1, faces=55).at(0, h / 2, 0)]
    for x in (-1, 1):
        for z in (-1, 1): o.append(box(.09, h, .09, TIMBER, tone(.8), bev=.01).at(x * (s / 2 - .035), h / 2, z * (s / 2 - .035)))
    for y in (.06, h - .06):
        for a in range(4): o.append(box(s - .1, .10, t, TIMBER, tone(.85), bev=.008).at(0, y, s / 2).rot(rotY(a * math.pi / 2)))
    if lid: o.append(box(s + .02, .04, s + .02, PLANKS, tone(1.0, 1.05, .96, .84), bev=.008).at(0, h + .01, 0))
    return join(o)
def barrel(r=.29, h=.88, lay=PLANKS, tint=W1, hoop=RUST, htint=tone(.6), wet=0):
    k = [(0, 0), (r * .86, 0), (r * .90, .02), (r * 1.0, h * .28), (r * 1.05, h * .5), (r * 1.0, h * .72), (r * .90, h - .02), (r * .86, h), (r * .82, h - .03), (0, h - .035)]; o = [lathe(k, 14, lay, tint, uvs=1.)]
    for y, q in ((.07, .925), (h * .3, 1.02), (h * .7, 1.02), (h - .07, .925)): o.append(lathe([(r * q - .004, y - .025), (r * q + .012, y - .025), (r * (q + .01) + .012, y + .025), (r * q - .004, y + .025)], 14, hoop, htint))
    return join(o)
def drum(r=.3, h=.9, tint=NAVY): return join([lathe([(0, .02), (r - .03, .02), (r - .02, 0), (r, .01), (r, .03), (r - .008, .05), (r - .008, h * .33), (r + .008, h * .335), (r + .008, h * .35), (r - .008, h * .355), (r - .008, h * .66), (r + .008, h * .665), (r + .008, h * .68), (r - .008, h * .685), (r - .008, h - .05), (r, h - .03), (r, h), (r - .025, h), (r - .03, h - .025), (0, h - .02)], 18, PAINT, tint), cyl(.035, .03, seg=8, lay=PLATE).at(r * .55, h - .02, 0)])
def sack(k=1, tint=tone(1.1, 1.05, .95, .75)):
    s = rock(.34 * k, seed=int(r_.integers(99)), lay=PLASTER, tint=paint(0x7d6a4a), squash=.55, n=2); return s.copy(v=s.v * [1.25, 1, .8] + [0, .17 * k, 0])
def coil(r=.28, n=4, rr=.024, tint=paint(0x9a8258)):
    pts = []; 
    for i in range(n * 12 + 1): a = i / 12 * 2 * math.pi; pts.append((math.cos(a) * (r + .012 * math.sin(i * 1.7)), rr + i / 12 * rr * 1.7, math.sin(a) * (r + .012 * math.cos(i * 1.3))))
    return tube(pts, rr, 6, TIMBER, tint)
def chain(a, b, sag=0, link=.085, r=.011, tint=tone(.55)):
    a, b = V(a), V(b); Ln = np.linalg.norm(b - a); n = max(2, int(Ln * 1.05 / link)); o = []; d = unit(b - a); u = np.linspace(0, 1, n)
    for i in range(n - 1):
        p = a + (b - a) * u[i]; q = a + (b - a) * u[i + 1]; p = p - V(0, math.sin(u[i] * math.pi) * sag, 0); q = q - V(0, math.sin(u[i + 1] * math.pi) * sag, 0); R = look(q - p) @ rotY((i % 2) * math.pi / 2); ring = [(math.cos(t) * .026, math.sin(t) * (.055 + .0), 0) for t in np.linspace(0, 2 * math.pi, 9)]; o.append(tube(ring, r, 4, PLATE, tint, caps=False).rot(R).at(*((p + q) / 2)))
    return join(o)
def lampcage(k=1., col=(1, .66, .30), on=6.): # a bulkhead lamp hanging from y = 0 down
    g = glow(*[c * 1. for c in col]); o = [cyl(.075, .07, .06, seg=10, lay=PAINT, tint=BLACK, bev=.01).at(0, -.09, 0), lathe([(0, -.26), (.03, -.255), (.055, -.22), (.06, -.17), (.052, -.10), (0, -.09)], 10, PLASTER, g, glow=k)]
    for i in range(5): a = i / 5 * 2 * math.pi; o.append(tube([(math.cos(a) * .072, -.09, math.sin(a) * .072), (math.cos(a) * .08, -.19, math.sin(a) * .08), (math.cos(a) * .045, -.285, math.sin(a) * .045), (0, -.30, 0)], .005, 4, PLATE, tone(.5), caps=False))
    o.append(tube([(math.cos(t) * .079, -.18, math.sin(t) * .079) for t in np.linspace(0, 2 * math.pi, 13)], .005, 4, PLATE, tone(.5), caps=False)); o.append(cyl(.012, .1, seg=5, lay=PLATE).at(0, -.03, 0)); return join(o)
def ladder(h, w=.42, lay=TIMBER, tint=W1, r=.028):
    o = [box(.06, h, .045, lay, tint, bev=.008).at(x * w / 2, h / 2, 0) for x in (-1, 1)]; o += [cyl(r * .6, w, seg=6, lay=lay, tint=tint, caps=0).rot(rotZ(-math.pi / 2)).at(-w / 2, y, 0) for y in np.arange(.25, h - .1, .3)]; return join(o)
def timberset(w, h, lag=True, d=.24):
    """Props and a lintel holding a tunnel roof, w wide inside, h high."""
    o = []; lean = .10
    for s in (-1, 1): o.append(beam((s * (w / 2 + .04), -.1, r_.normal() * .02), (s * (w / 2 - lean), h - .02, r_.normal() * .02), d, d * .92, TIMBER, tone(r_.uniform(.55, .85), 1.08, .96, .8), bev=.03)); o.append(box(.34, .07, .30, TIMBER, DK, bev=.012).at(s * (w / 2 + .02), .03, 0)); o.append(box(.22, .09, .10, TIMBER, PALE, bev=.01).at(s * (w / 2 - .24), h - .05, .0, 0, 0, s * .25))
    o.append(beam((-w / 2 - .22, h + d * .45, 0), (w / 2 + .22, h + d * .45, 0), d * 1.02, d * 1.05, TIMBER, tone(r_.uniform(.55, .8), 1.08, .96, .8), bev=.03))
    return join(o)
def bench(w=2.6, d=.85, h=.92):
    o = [box(w, .08, d, PLANKS, tone(.85, 1.08, .95, .78), bev=.012, grain=0).at(0, h - .04, 0), box(w - .1, .16, .05, TIMBER, W1).at(0, h - .16, d / 2 - .1), box(w - .3, .045, d - .16, PLANKS, DK, grain=0).at(0, .26, 0)]
    for x in (-1, 1):
        for z in (-1, 1): o.append(box(.12, h - .08, .12, TIMBER, tone(.75), bev=.015).at(x * (w / 2 - .12), (h - .08) / 2, z * (d / 2 - .1)))
    return join(o)
def vice(): return join([box(.16, .10, .18, PAINT, NAVY, bev=.02).at(0, .05, 0), box(.20, .11, .06, PAINT, NAVY, bev=.012).at(0, .15, .02), box(.20, .11, .05, PAINT, NAVY, bev=.012).at(0, .15, .13), box(.18, .035, .012, PLATE, bev=0).at(0, .19, .056), cyl(.014, .22, seg=8).rot(rotX(math.pi / 2)).at(0, .11, .1), cyl(.008, .2, seg=6).rot(rotZ(math.pi / 2)).at(.1, .11, .30)])
def rack(w=1.8, h=1.9, d=.42, n=4, tint=DK, stuff=1, seed=0):
    g = np.random.default_rng(seed); o = [box(.07, h, .07, TIMBER, tint, bev=.01).at(x * (w / 2 - .04), h / 2, z * (d / 2 - .04)) for x in (-1, 1) for z in (-1, 1)]
    for i in range(n):
        y = .15 + i * (h - .25) / (n - 1); o.append(box(w, .035, d, PLANKS, tone(.75), bev=.006, grain=0).at(0, y, 0)); x = -w / 2 + .16
        while stuff and x < w / 2 - .16:
            k = g.integers(7); s = g.uniform(.8, 1.15); sp = .22
            if k == 0: o.append(cyl(.075 * s, .19 * s, seg=10, lay=PAINT, tint=[RED, GREEN, CREAM][g.integers(3)], bev=.008).at(x, y + .018, g.normal() * .03)); sp = .19
            elif k == 1: o.append(box(.26 * s, .16 * s, .26, PLANKS, tone(1.0), bev=.008).at(x + .03, y + .1 * s, 0, g.normal() * .15)); sp = .33
            elif k == 2: o.append(cyl(.05 * s, .24 * s, .04 * s, seg=10, lay=PAINT, tint=[BRASS, COPPER][g.integers(2)], bev=.01).at(x, y + .018, .02)); sp = .16
            elif k == 3: o.append(coil(.10, 3, .012).at(x + .02, y + .018, 0)); sp = .27
            elif k == 4: o.append(box(.20, .10 * s, .30, PAINT, [GREEN, NAVY, RED][g.integers(3)], bev=.012).at(x, y + .07, 0, g.normal() * .2)); sp = .25
            elif k == 5: o.append(lathe([(0, 0), (.09, 0), (.10, .02), (.10, .045), (.045, .05), (.045, .075), (0, .075)], 12, RUST, tone(1)).at(x, y + .018, 0)); sp = .23
            x += sp * s + .02
    return join(o)
def bottle(h=1.35, r=.115, tint=GREEN):   # a pressure bottle
    return join([lathe([(0, 0), (r * .8, 0), (r, .03), (r, h * .78), (r * .93, h * .85), (r * .6, h * .92), (r * .32, h * .95), (r * .30, h)], 14, PAINT, tint, sharp=50), cyl(.034, .09, seg=8, lay=PAINT, tint=BRASS, bev=.006).at(0, h, 0), cyl(.05, .02, seg=10, lay=PAINT, tint=RED).at(0, h + .09, 0), lathe([(r + .001, h * .62), (r + .004, h * .62), (r + .004, h * .67), (r + .001, h * .67)], 14, PAINT, CREAM)])
def bottlerack(n=4, tints=(GREEN, NAVY, RED), gap=-1):
    o = [box(n * .30 + .2, .07, .42, TIMBER, DK).at(0, .035, 0), box(n * .30 + .2, .06, .06, RUST, tone(.8)).at(0, .95, .17), box(n * .30 + .2, .06, .06, RUST, tone(.8)).at(0, .95, -.17)] + [box(.06, 1.0, .06, RUST, tone(.8)).at(x * (n * .15 + .08), .5, z * .17) for x in (-1, 1) for z in (-1, 1)]
    return join(o + [bottle(r_.uniform(1.25, 1.42), .115, tints[i % len(tints)]).at((i - (n - 1) / 2) * .30, .07, 0) for i in range(n) if i != gap])
def tub(tint=RUST, load=None):   # an ore tub on four wheels, long way along Z, rails .62 apart
    L_, w, h = 1.35, .78, .62; y = .34; o = []; P = [(-w / 2 + .1, y), (w / 2 - .1, y), (w / 2, y + h), (-w / 2, y + h)]
    for a, b in zip(P, P[1:] + P[:1]):
        if a[1] == b[1] == y + h: continue
        o.append(quad((a[0], a[1], -L_ / 2), (a[0], a[1], L_ / 2), (b[0], b[1], L_ / 2), (b[0], b[1], -L_ / 2), RUST, tone(.8), two=True))
    for z in (-1, 1): o += [quad((-w / 2 + .1, y, z * L_ / 2), (w / 2 - .1, y, z * L_ / 2), (w / 2, y + h, z * L_ / 2), (-w / 2, y + h, z * L_ / 2), RUST, tone(.8), two=True)]
    for s in (-1, 1): o.append(beam((s * w / 2, y + h, -L_ / 2 - .02), (s * w / 2, y + h, L_ / 2 + .02), .05, .05, PLATE, tone(.8), bev=.01)); o.append(beam((-w / 2, y + h, s * L_ / 2), (w / 2, y + h, s * L_ / 2), .05, .05, PLATE, tone(.8), bev=.01)); o.append(beam((s * .27, y - .05, -L_ / 2 - .08), (s * .27, y - .05, L_ / 2 + .08), .08, .10, TIMBER, DK))
    for z in (-.38, .38):
        o.append(cyl(.025, .74, seg=6).rot(rotZ(math.pi / 2)).at(.37, .17, z))
        for s in (-1, 1): o.append(lathe([(0, -.03), (.13, -.03), (.13, .015), (.165, .02), (.165, .035), (.05, .03), (0, .05)], 14, RUST, tone(.7)).rot(rotZ(-s * math.pi / 2)).at(s * .31, .17, z))
    if load == 'ore': o += [rock(r_.uniform(.12, .2), seed=i, tint=tone(1.1)).at(r_.uniform(-.24, .24), y + h * r_.uniform(.7, 1.02), r_.uniform(-.5, .5)) for i in range(16)] + [poly([(-.33, -.62), (.33, -.62), (.33, .62), (-.33, .62)], y + h * .74, GRAVEL)]
    return join(o)
def rails(path, gauge=.62, sleepers=True):
    P = np.asarray(path, float); o = []; d = np.gradient(P, axis=0); d = unit(d); side = np.column_stack([d[:, 1], -d[:, 0]]); s = 0
    for g in (-1, 1): q = P + side * g * gauge / 2; o.append(join([beam((a[0], .085, a[1]), (b[0], .085, b[1]), .045, .075, PLATE, tone(1.2), bev=.008, faces=63 - 8) for a, b in zip(q[:-1], q[1:])]))
    if sleepers:
        L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        for t in np.arange(.3, L_[-1], .72): x = np.interp(t, L_, P[:, 0]); z = np.interp(t, L_, P[:, 1]); dx = np.interp(t, L_, d[:, 0]); dz = np.interp(t, L_, d[:, 1]); o.append(box(1.1 + r_.normal() * .05, .09, .17, TIMBER, tone(r_.uniform(.35, .6), 1.05, .95, .82), bev=.015, faces=63 - 8).at(x, .012, z, math.atan2(dx, dz) + r_.normal() * .03))
    return join(o)
def valve(r=.13, tint=RED): return join([tube([(math.cos(t) * r, math.sin(t) * r, 0) for t in np.linspace(0, 2 * math.pi, 17)], .013, 6, PAINT, tint, caps=False)] + [cyl(.008, r, seg=5, lay=PAINT, tint=tint, caps=0).rot(rotZ(a)) for a in np.arange(5) / 5 * 2 * math.pi] + [cyl(.022, .10, seg=8, lay=PLATE).rot(rotX(-math.pi / 2)).at(0, 0, 0)])
def gauge(r=.09): return join([lathe([(0, -.03), (r, -.03), (r + .012, -.01), (r + .012, .02), (r - .006, .022), (r - .008, .01), (0, .01)], 18, PAINT, BRASS).rot(rotX(math.pi / 2)), Mesh(*disc(r - .008, .0125), lay=PLASTER, tint=WHITE), box(.007, r * .75, .004, PAINT, RED, bev=0).at(0, r * .28, .016, 0, 0, -.6)])
def disc(r, z, n=18): a = np.arange(n) / n * 2 * math.pi; v = np.vstack([[0, 0, z], np.column_stack([np.cos(a) * r, np.sin(a) * r, np.full(n, z)])]); return v, np.tile([0, 0, 1], (n + 1, 1)), v[:, :2] / 2.5, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
def locker(w=.95, h=2.05, d=.8, tint=GREEN, door=True):   # tall enough to hide in; the front is slats
    t = .03; o = [box(t, h, d, PAINT, tint).at(s * w / 2, h / 2, 0) for s in (-1, 1)] + [box(w, h, t, PAINT, tint).at(0, h / 2, -d / 2), box(w + .04, .05, d + .04, PAINT, tint).at(0, h, 0), box(w, .08, d, PAINT, tint).at(0, .04, 0), box(w - .1, .04, .28, PLANKS, W1).at(0, 1.72, -.2)]
    if door: o += [box(w * .47, .055, .02, PAINT, tint, bev=.004).at(s * w * .245, y, d / 2 + .01, 0, .5) for s in (-1, 1) for y in np.arange(.22, h - .12, .11)] + [box(.05, h - .12, .035, PAINT, tint).at(x, h / 2, d / 2) for x in (-w / 2 + .03, -.03, .03, w / 2 - .03)] + [cyl(.014, .12, seg=6, lay=PLATE).at(.07, 1.02, d / 2 + .04)]
    return join(o)
def bars(w, h, gap=.13, r=.014, tint=tone(.6), rail=(.06, 1.05, None), frame=True):
    o = [cyl(r, h, seg=6, lay=RUST, tint=tint, caps=0).at(x, 0, 0) for x in np.arange(-w / 2 + gap / 2, w / 2, gap)]; o += [box(w, .05, .035, RUST, tint, bev=.006).at(0, y if y is not None else h - .05, 0) for y in rail]; o += [box(.07, h, .07, RUST, tint).at(s * w / 2, h / 2, 0) for s in (-1, 1)] if frame else []; return join(o)
def bunk(): return join([box(1.95, .05, .75, PLANKS, tone(.7), grain=0).at(0, .42, 0), box(1.85, .09, .68, PLASTER, paint(0x5a5346), bev=.03).at(0, .48, 0), box(.36, .10, .5, PLASTER, paint(0x7d776a), bev=.04).at(-.72, .56, 0)] + [box(.08, .44, .08, TIMBER, DK).at(x * .9, .22, z * .32) for x in (-1, 1) for z in (-1, 1)])
def stool(): return join([cyl(.17, .04, seg=12, lay=PLANKS, bev=.008).at(0, .44, 0)] + [beam((math.cos(a) * .10, .44, math.sin(a) * .10), (math.cos(a) * .17, 0, math.sin(a) * .17), .035, lay=TIMBER, bev=.006) for a in (0, 2.1, 4.2)])
def tools(w=1.6, seed=1):   # a board of hand tools for the wall, back at z = 0
    g = np.random.default_rng(seed); o = [box(w, .95, .03, PLANKS, DK, grain=0).at(0, .5, .015)]; x = -w / 2 + .12
    while x < w / 2 - .1:
        k = g.integers(4); y = .82
        if k == 0: o += [box(.03, .30, .018, TIMBER, PALE).at(x, y - .18, .045), box(.12, .04, .035, PLATE, tone(1.3)).at(x, y - .02, .05)]
        elif k == 1: o += [box(.028, .30, .010, PLATE, tone(1.5), bev=.004).at(x, y - .17, .04), lathe([(.012, -.005), (.034, -.005), (.034, .005), (.012, .005), (.012, -.005)], 8, PLATE, tone(1.5)).rot(rotX(math.pi / 2)).at(x, y - .33, .04)]
        elif k == 2: o += [box(.11, .34, .004, PLATE, tone(1.7), bev=0).at(x, y - .24, .04), box(.05, .12, .03, TIMBER, PALE).at(x, y - .02, .045)]
        else: o += [cyl(.012, .26, .008, seg=6, lay=PLATE, tint=tone(1.4)).at(x, y - .34, .045), cyl(.02, .11, .016, seg=8, lay=PAINT, tint=RED).at(x, y - .09, .045)]
        x += .16 + .05 * g.random()
    return join(o)
def horn():   # the end of a speaking pipe, mouth toward +Z, pipe going up and back into the wall
    return join([lathe([(.030, 0), (.034, .06), (.05, .12), (.085, .17), (.13, .20), (.135, .205), (.125, .206), (.08, .175), (.045, .125), (.028, .06), (.0, .05)], 16, PAINT, BRASS, sharp=60).rot(rotX(math.pi / 2 - .25)), pipe([(0, -.0, .01), (0, .0, -.10), (0, 1.9, -.12), (0, 1.9, -.9)], .032, 8, PAINT, BRASS, flange=.8)])
def helmetball(k=1.):   # a diving helmet, scaled 1 = worn size
    r = .19; o = [lathe([(.155, -.02), (.165, 0), (.17, .03), (r, .12), (r * 1.02, .20), (r * .93, .30), (r * .66, .375), (r * .3, .405), (0, .41)], 22, PAINT, COPPER, sharp=60), lathe([(.17, -.03), (.215, -.03), (.215, .0), (.17, .01)], 22, PAINT, BRASS)]
    for a, q in ((0, .085), (1.57, .06), (-1.57, .06)): o.append(join([lathe([(q * .1, -.0), (q, 0), (q * 1.2, .0), (q * 1.2, .035), (q, .04), (q * .9, .015), (0, .012)], 18, PAINT, BRASS).rot(rotX(math.pi / 2)), Mesh(*disc(q * .9, .016), lay=PAINT, tint=paint(0x203038))] + [box(.008, q * 1.9, .008, PAINT, BRASS, bev=0).at(x * q, 0, .04) for x in (-.45, 0, .45)]).at(0, .19, r * .93).rot(rotY(a)))
    return join(o).scale(k)
def scatter(f, n, x0, x1, z0, z1, seed=0, yaw=True):
    g = np.random.default_rng(seed); return join([f(g).at(g.uniform(x0, x1), 0, g.uniform(z0, z1), g.uniform(0, 6.28) if yaw else 0) for _ in range(n)])
def folded(P, c, lay=TIMBER, uv=None, dark=None):
    """A sheet through a grid of points P[j, i], facing +normal of the grid, both sides drawn; dark = how deep in a fold each point is, 0..1."""
    dy, dx = np.gradient(P, axis=0), np.gradient(P, axis=1); N = unit(np.cross(dx, dy)); ny, nx = P.shape[:2]; i = np.arange(ny * nx).reshape(ny, nx); a, b, c_, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); T = np.concatenate([np.column_stack([a, b, c_]), np.column_stack([a, c_, d])])
    if uv is None: uv = np.stack(np.meshgrid(np.linspace(0, nx * .05, nx), np.linspace(0, ny * .08, ny)), -1)
    col = np.outer(1. - .55 * (np.zeros(ny * nx) if dark is None else np.asarray(dark).ravel()), c); return Mesh(P.reshape(-1, 3), N.reshape(-1, 3), uv.reshape(-1, 2), T, lay, col)
def netheap(g, r=.9, c=(.5, .5, .5), h=.42, floats=10, mark=None):
    """Fishing net thrown down in a heap: folds that run out from the middle and over each other, a bunch trailing off, corks on the head rope."""
    nu, na = 9, 45; u = np.linspace(.02, 1, nu)[:, None]; a = np.linspace(0, 2 * math.pi, na)[None]; p = g.uniform(0, 6, 6); R = r * (1 + .16 * np.sin(2 * a + p[0]) + .10 * np.sin(3 * a + p[1]) + .05 * np.sin(7 * a + p[2])); fold = .5 + .5 * np.cos(9 * a + 3.4 * u + 1.5 * np.sin(2 * a + 5 * u + p[3])); fine = .5 + .5 * np.cos(23 * a - 7 * u + 2 * np.sin(3 * a + p[4]))
    H = h * (1 - u ** 2.4) * (1 + .22 * np.sin(2 * a + p[5]) * u) + (.10 * fold + .035 * fine) * (h / .42) * np.minimum(1, u * 4) * (1.05 - u ** 6); rr = u * R * (1 + .07 * (fold - .5) * u); P = np.stack([np.cos(a) * rr, H, np.sin(a) * rr], -1); o = [folded(P, c, TIMBER, np.stack(np.broadcast_arrays(a * r * .9, u * r * .8), -1), 1 - fold * .7 - fine * .3)]
    for k in range(2):
        t = g.uniform(0, 6); q = np.array([(math.cos(t + .5 * i / 7 * (1 if k else -1)) * r * (.55 + .16 * i), max(.07, h * .75 - .11 * i), math.sin(t + .5 * i / 7 * (1 if k else -1)) * r * (.55 + .16 * i)) for i in range(8)]); q[:, [0, 2]] += g.normal(size=(8, 2)) * .045; o.append(tube(q, np.array([.13, .14, .12, .11, .10, .09, .08, .05]) * r / .9, 7, TIMBER, np.array(c) * .82))
    if mark: o = [m.damp(mark) for m in o]
    t = np.linspace(0, 2 * math.pi * 1.35, 40) + p[0]; q = np.column_stack([np.cos(t) * r * (.52 + .30 * np.sin(1.7 * t)), np.zeros(40), np.sin(t) * r * (.52 + .30 * np.sin(1.7 * t + 1))]); d = np.hypot(q[:, 0], q[:, 2]) / r; q[:, 1] = h * (1 - np.minimum(1, d) ** 2.4) + .15; o.append(tube(q, .013, 4, TIMBER, tone(.75), caps=False))
    for i in np.linspace(1, 38, floats).astype(int): d = unit(q[i + 1] - q[i - 1]); o.append(lathe([(.012, -.065), (.040, -.045), (.047, 0), (.040, .045), (.012, .065)], 7, PAINT, ORANGE if i % 3 else paint(0xd8cfae), sharp=80).rot(look(d) @ rotX(math.pi / 2)).at(*q[i]))
    return join(o)
def netmesh(P, c, w=.007):
    """Hanging net: the cords themselves, in diamonds, along a grid of points P[j, i]."""
    dy, dx = np.gradient(P, axis=0), np.gradient(P, axis=1); N = unit(np.cross(dx, dy)); ny, nx = P.shape[:2]; V_, N_, T = [], [], []
    for j in range(ny - 1):
        for i in range(nx - 1):
            a, b = ((j, i), (j + 1, i + 1)) if (i + j) % 2 else ((j, i + 1), (j + 1, i)); p, q, n = P[a], P[b], N[a]; s = unit(np.cross(q - p, n)) * w / 2; k = len(V_); V_ += [p - s, p + s, q + s, q - s]; N_ += [n] * 4; T += [(k, k + 1, k + 2), (k, k + 2, k + 3), (k, k + 2, k + 1), (k, k + 3, k + 2)]
    return Mesh(V_, N_, np.zeros((len(V_), 2)), T, PLASTER, c)
def hung(w, h, seed=0, folds=6, out=.09, nx=33, ny=15, narrow=.9, hem=.12):
    """The shape of something hung from a rail: top edge on y = 0, folds deeper toward the foot, an uneven hem."""
    g = np.random.default_rng(seed); X = np.linspace(-1, 1, nx); Y = np.linspace(0, 1, ny)[:, None]; ph = g.uniform(0, 6, 3); H = h * (1 - hem * (.5 + .5 * np.sin(X * 5 + ph[1])))
    return np.stack([X * w / 2 * (narrow + (1 - narrow) * Y), -Y * H - .05 * np.sin(np.linspace(0, math.pi * 3, nx)) ** 2 * (1 - Y), out * (.25 + .75 * Y) * np.sin(X * folds * math.pi + ph[0] + Y * .8) + .02 * np.sin(X * 17 + ph[2])], -1)
def coat(c, L_=1.08, seed=0, hat=None, lay=PLASTER):
    """A coat on its peg: shoulders, a collar, a row of buttons, two empty sleeves. Back at z = 0, the peg at y = 0."""
    g = np.random.default_rng(seed); n = 25; a = np.linspace(0, 2 * math.pi, n); S = [(-.035, .050, .045, 0), (-.075, .095, .058, 0), (-.115, .160, .066, .0), (-.165, .212, .074, .02), (-.28, .205, .080, .04), (-.50, .196, .082, .09), (-.76, .222, .092, .15), (-L_, .262, .105, .20)]; ph = g.uniform(0, 6); P = []; K = []
    for y, w, d, f in S: k = .5 + .5 * np.cos(a * 6 + ph + y * 1.2); P.append(np.column_stack([np.cos(a) * w * (1 + f * (k - .5)), np.full(n, y) - .03 * np.abs(np.cos(a)) * (y > -.2) + f * .06 * np.sin(a * 3 + ph), .012 + d * (1 + np.sin(a) * (1 + f * (k - .5)))])); K.append((1 - k) * f * 3.2)
    o = [folded(np.array(P), c, lay, None, np.clip(np.array(K), 0, 1))]; c = np.asarray(c, float)
    for s in (-1, 1): q = np.array([(.165, -.150, .085), (.225, -.24, .090), (.250, -.42, .095), (.262, -.60, .105), (.258, -.76, .125)]) * [s, 1, 1] + g.normal(size=(5, 3)) * .008; o.append(tube(q, np.array([.062, .064, .058, .055, .058]), 8, lay, c * .92))
    o += [tube([(-.075, -.055, .055), (-.085, -.075, .095), (-.03, -.13, .150), (0, -.17, .158)], .020, 6, lay, c * .85), tube([(.075, -.055, .055), (.085, -.075, .095), (.03, -.13, .150), (0, -.17, .158)], .020, 6, lay, c * .85), tube([(0, 0, .0), (0, .012, .05), (0, .035, .065)], .010, 5, PAINT, BRASS)]; o += [lathe([(0, 0), (.013, .001), (.012, .008), (0, .009)], 7, PAINT, BRASS).rot(rotX(math.pi / 2)).at(.012, y, .160 + (.012 if y > -.4 else .02) * 1.) for y in (-.26, -.40, -.54, -.68)]
    if hat is not None: o.append(lathe([(0, .010), (.095, .002), (.152, -.026), (.150, -.018), (.098, .015), (.088, .075), (.055, .115), (.0, .125)], 14, lay, hat, sharp=60).rot(rotX(.9)).at(0, .045, .085))
    return join(o)
