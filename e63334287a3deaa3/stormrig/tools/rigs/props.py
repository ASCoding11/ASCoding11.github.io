"""Things held in a hand, one plate each: the Wreckers' carbine, spanner, steam lance and flare pistol, Kit's hammer, cutting
torch and the bolts Kit throws, the ship's door some Wreckers carry as a shield, and a stoker's shovel with what lies on it. Barrel or head along +Z, up +Y, the origin where the right hand closes.
js/props.js cuts the file into separate meshes.   python props.py <out dir>"""
import sys
import hs
from hs import *
S_ = lambda a, b: (a, b)[hs.DETAIL]
O = lambda p, y, z=(0, 0, 1): frame(p, y, z)
Z = lambda x, y, z: frame((x, y, z), (0, 0, 1), (0, 1, 0))           # a lathe running along the barrel
SIDE = lambda x, y, z: np.column_stack([V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0), V(x, y, z)])   # an outline drawn on the gun's side: (z, y)


def side(poly, w, zone, x=0., r=.004, b=.0025, **k):
    """An outline (z, y) as a slab w wide, middle at x."""
    F = np.column_stack([V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0), V(x, 0, 0)]); G = np.column_stack([V(0, 0, -1), V(0, 1, 0), V(1, 0, 0), V(x, 0, 0)])
    return join([prism(poly, w / 2, F, zone, r, b, back=False, **k), prism([(-a, c) for a, c in poly], w / 2, G, zone, r, b, back=False, **k)])


def carbine():
    m = []                                    # a sealing rifle cut short: brass receiver, side lever, wrapped fore-end, storm lamp clip
    m.append(side([(-.245, -.075), (-.255, .012), (-.235, .036), (-.13, .040), (-.045, .046), (.008, .046), (.008, -.012), (-.028, -.030), (-.046, -.085), (-.078, -.082), (-.070, -.030), (-.12, -.030)], .036, SHELL, r=.010, b=.007))
    m.append(side([(-.030, .020), (-.020, .072), (.150, .076), (.176, .060), (.176, .022), (.120, .010), (.02, .010)], .044, BRASS, r=.006, b=.004))
    m.append(side([(.02, .024), (.03, .062), (.142, .064), (.152, .030)], .0465, STEEL, r=.004, b=.0015))
    m += [cyl(.0105, .44, Z(0, .060, .16), IRON, .002, seg=S_(14, 7)), cyl(.0085, .33, Z(0, .034, .17), IRON, .002, seg=S_(12, 6)), lathe([(.0105, 0), (.016, .004), (.016, .05), (.0125, .058)], Z(0, .060, .565), BRASS, S_(14, 7))]
    m.append(side([(.185, .018), (.19, .070), (.40, .068), (.415, .040), (.40, .020)], .040, STRAP, r=.008, b=.006))
    for z in (.215, .30, .385): m.append(tube([(.0215, .022, z), (.0215, .066, z), (0, .074, z), (-.0215, .066, z), (-.0215, .022, z), (0, .014, z)], .0032, DARK, seg=S_(5, 3), n=2, closed=True))
    m.append(tube([(0, .010, .040), (0, -.026, .034), (0, -.036, .004), (0, -.034, -.026), (0, -.022, -.030)], .0034, STEEL, seg=S_(7, 4), n=5))
    m.append(tube([(0, .012, .012), (0, -.010, .010), (0, -.018, .016)], .0026, STEEL, seg=S_(6, 3), n=3))
    m += [tube([(-.024, .050, .11), (-.045, .046, .105), (-.060, .030, .085)], .0045, STEEL, seg=S_(8, 4), n=5), cyl(.009, .016, frame((-.062, .024, .080), (-.4, -.8, -.4)), BRASS, .002, seg=S_(12, 6))]
    m += [box(.006, .022, .012, frame((0, .088, .575), (0, 1, 0)), STEEL), box(.030, .012, .012, frame((0, .084, .04), (0, 1, 0)), STEEL), box(.034, .084, .014, frame((0, -.031, -.254)), DARK)]
    m.append(tube([(.016, -.02, -.20), (.034, -.10, -.06), (.034, -.11, .12), (.018, .012, .36)], .006, UNDER, seg=S_(6, 3), n=8, flat=2.2))
    return m, dict(muzzle=[0, .060, .63], gripL=[0, .044, .30], butt=.25)


def lance():
    m = []                                    # a boiler hose on a pole: two grips, valve wheel, gauge, a mouth with a pilot flame
    m += [cyl(.0165, .86, Z(0, .045, -.20), COPPER, .003, seg=S_(16, 8)), cyl(.009, .78, Z(.030, .062, -.10), BRASS, .002, seg=S_(10, 6))]
    m += [lathe([(.017, 0), (.030, .02), (.036, .11), (.030, .125), (.022, .125), (.020, .10), (0, .10)], Z(0, .045, .655), [IRON, IRON, IRON, IRON, DARK, DARK], S_(20, 9)), cyl(.021, .05, Z(0, .045, .60), BRASS, .003, seg=S_(16, 8))]
    for a in range(6): t = a * math.pi / 3; m.append(box(.006, .012, .080, frame((math.sin(t) * .035, .045 + math.cos(t) * .035, .715), (math.sin(t), math.cos(t), 0)), IRON))
    m.append(side([(-.026, -.085), (-.018, .030), (.020, .032), (.014, -.088)], .032, SHELL, r=.010, b=.006))
    m.append(tube([(0, .030, .055), (0, -.020, .052), (0, -.034, .010)], .0035, STEEL, seg=S_(6, 4), n=5))
    m.append(side([(.30, -.045), (.305, .030), (.345, .030), (.335, -.050)], .034, SHELL, r=.010, b=.006))
    m += [lathe([(.030, 0), (.034, .003), (.034, .012), (.030, .015), (.026, .012), (.026, .003), (.030, 0)], frame((-.050, .050, .16), (-1, 0, 0), (0, 1, 0)), TRIM, S_(22, 10), .001), cyl(.006, .040, frame((-.012, .050, .16), (-1, 0, 0), (0, 1, 0)), STEEL, seg=8), box(.056, .006, .006, frame((-.058, .050, .16), (-1, 0, 0), (0, 1, 0)) if False else frame((-.058, .050, .16)), STEEL)]
    m += [cyl(.026, .014, frame((0, .090, .20), (0, .5, -.86), (0, 1, 0)), BRASS, .002, seg=S_(20, 9)), cyl(.022, .0148, frame((0, .090, .20), (0, .5, -.86), (0, 1, 0)), WHITE, .0005, seg=S_(18, 8)), cyl(.007, .040, frame((0, .055, .21), (0, 1, 0)), BRASS, seg=8)]
    m.append(tube([(0, .045, -.20), (0, .03, -.28), (.03, -.06, -.36), (.09, -.10, -.34)], .017, RUBBER, seg=S_(10, 5), n=8))
    m += [box(.044, .030, .05, frame((0, .045, .02)), BRASS, r=.006, b=.004), box(.044, .030, .05, frame((0, .045, .322)), BRASS, r=.006, b=.004)]
    return m, dict(muzzle=[0, .045, .79], gripL=[0, .010, .318], butt=.26)


def flare():
    m = []                                    # a harbour flare pistol: fat brass barrel, hinged, ringed butt
    m += [lathe([(.017, 0), (.017, .02), (.0195, .024), (.0195, .15), (.023, .155), (.023, .175), (.0165, .175), (.0155, .10), (0, .10)], Z(0, .050, .02), [BRASS] * 6 + [DARK] * 2, S_(18, 8))]
    m.append(side([(-.030, .015), (-.034, .058), (-.012, .074), (.050, .070), (.055, .022), (.03, .012)], .030, STEEL, r=.006, b=.003))
    m.append(side([(-.052, -.085), (-.036, .024), (.012, .022), (-.012, -.090)], .030, SHELL, r=.010, b=.006))
    m += [tube([(0, .018, .045), (0, -.014, .042), (0, -.022, .010), (0, -.014, -.008)], .003, BRASS, seg=S_(6, 4), n=5), tube([(0, .013, .012), (0, -.008, .014)], .0028, STEEL, seg=5, n=2), tube([(0, .066, -.026), (0, .084, -.040), (0, .088, -.050)], .0045, STEEL, seg=6, n=3)]
    m.append(tube([(math.cos(a) * .013, -.103 + math.sin(a) * .013, -.034) for a in np.radians(np.arange(0, 360, 45))], .0022, BRASS, seg=4, n=1, closed=True))
    return m, dict(muzzle=[0, .050, .20], oneHand=True)


def wrench():
    m = []                                    # a shipyard spanner as long as an arm: the handle through the fist, the jaw ahead
    H = np.column_stack([V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0), V(0, 0, 0)])
    m.append(side([(-.17, -.018), (-.17, .018), (.30, .014), (.36, .034), (.40, .066), (.468, .074), (.500, .052), (.440, .030), (.424, .0), (.440, -.028), (.492, -.050), (.462, -.072), (.392, -.062), (.352, -.032), (.30, -.014)], .024, IRON, r=.006, b=.005))
    m.append(side([(-.10, -.007), (-.10, .007), (.28, .006), (.28, -.006)], .0275, DARK, r=.003, b=.001))
    for z in np.linspace(-.13, .02, S_(9, 4)): m.append(tube([(.0145, .019, z), (-.0145, .019, z), (-.0145, -.019, z + .008), (.0145, -.019, z + .008)], .0048, UNDER, seg=S_(5, 3), n=2, closed=True))
    m.append(cyl(.024, .030, frame((-.015, 0, -.175), (1, 0, 0), (0, 1, 0)), IRON, .004, seg=S_(18, 8)))
    return m, dict(melee=True, tip=[0, 0, .47])


def hammer():
    m = [lathe([(.012, 0), (.016, .02), (.0145, .10), (.012, .22), (.0125, .30), (0, .30)], Z(0, 0, -.11), SHELL, S_(12, 6), .002)]
    m += [box(.040, .052, .046, frame((0, 0, .20)), IRON, r=.006, b=.005), lathe([(.018, 0), (.024, .008), (.024, .045), (.020, .052), (0, .052)], frame((0, .024, .20), (0, 1, 0)), STEEL, S_(16, 8), .003), lathe([(.018, 0), (.022, .008), (.021, .036), (.006, .052), (0, .052)], frame((0, -.024, .20), (0, -1, 0)), STEEL, S_(16, 8), .003)]
    return m, dict(melee=True, tip=[0, .075, .20])


def torch():
    m = [cyl(.0135, .15, Z(0, 0, -.07), BRASS, .003, seg=S_(14, 7)), tube([(0, 0, .08), (0, 0, .16), (0, -.012, .205), (0, -.036, .235)], .0062, COPPER, seg=S_(9, 5), n=6), lathe([(.0062, 0), (.0095, .006), (.0080, .030), (.0040, .032), (0, .022)], frame((0, -.036, .235), (0, -.62, .78), (0, 1, 0)), COPPER, S_(12, 6), .001)]
    for x in (-.011, .011): m.append(tube([(x, 0, -.07), (x * 1.6, -.03, -.13), (x * 2, -.12, -.17)], .0062, (TRIM if x > 0 else UNDER), seg=S_(7, 4), n=6))
    m += [lathe([(.004, 0), (.013, .002), (.013, .009), (.004, .011)], frame((.012, 0, -.045), (1, 0, 0), (0, 1, 0)), TRIM, S_(10, 6), .001), lathe([(.004, 0), (.013, .002), (.013, .009), (.004, .011)], frame((-.012, 0, -.030), (-1, 0, 0), (0, 1, 0)), UNDER, S_(10, 6), .001)]
    return m, dict(tip=[0, -.056, .262], oneHand=True)


def boltnut():
    m = [cyl(.010, .075, Z(0, 0, -.02), STEEL, .002, seg=S_(10, 6)), prism([(math.cos(a) * .019, math.sin(a) * .019) for a in np.radians(np.arange(0, 360, 60))], .014, frame((0, 0, -.032)), IRON, r=.001, b=.002)]
    return m, dict()


def hatch():
    """A watertight door off some wreck, hinges and all, carried on the left arm. It faces +Z; the origin is the middle of its back."""
    m = []; F = np.column_stack([V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), V(0, 0, 0)]); W, H, py = .32, .57, .285; near = not hs.DETAIL; S = Plane(np.column_stack([F[:, 0], F[:, 1], F[:, 2], V(0, 0, .016)]))
    R = lambda w, h, y=0: [(-w, y - h), (w, y - h), (w, y + h), (-w, y + h)]; ring = lambda r, y, n: [(math.cos(a) * r, y + math.sin(a) * r) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]; at = lambda x, y, z, f=1: frame((x, y, z), (0, 0, f), (0, 1, 0))
    slab = lambda poly, h, zone, step, **k: panel(Plane(F), poly, h=h, d=0., zone=zone, step=step, **k)
    m.append(slab(R(W, H), .016, PATCH, S_(.16, .4), r=.10, b=.004, holes=[ring(.098, py, S_(20, 8))], wall=IRON, back=True))    # the plate
    m.append(slab(R(W, H), .030, IRON, .3, r=.10, b=.006, holes=[[(x, y) for x, y in rounded(Polygon(R(W - .034, H - .034)), .072).exterior.coords[:-1]]]))     # its rim, standing up
    m.append(lathe(S_([(.100, -.004), (.128, 0), (.130, .012), (.118, .022), (.104, .020), (.096, .008), (.096, -.006)], [(.128, 0), (.124, .018), (.096, .014)]), at(0, py, .014), BRASS, S_(22, 9), S_(.002, 0)))   # the porthole
    m.append(lathe(S_([(.099, 0), (.05, .0035), (0, .0045)], [(.099, 0), (0, 0)]), at(0, py, .010), GLASS, S_(20, 9), 0)); m.append(lathe([(.099, 0), (0, 0)], at(0, py, .009, -1), GLASS, S_(20, 9), 0))
    for y in (.03, -.40): m.append(slab(R(W - .036, .020, y), .030, IRON, .4, r=.004, b=.006))             # two stiffeners across it
    m.append(slab([(-.262, -.375), (-.185, -.375), (.262, .005), (.262, .007), (.185, .007), (-.262, -.372)], .0168, TRIM, .3, r=0, b=.0002, wear=1.4))       # a stripe somebody painted
    m.append(tube([(-.075, .115, -.002), (-.075, .108, -.050), (-.075, .085, -.062), (-.075, .015, -.062), (-.075, -.008, -.050), (-.075, -.015, -.002)], .0105, IRON, seg=S_(7, 3), n=S_(3, 1)))      # behind: a bar for the fist
    if near:
        for a in np.arange(6) * math.pi / 3 + .52: m.append(bolt((math.cos(a) * .115, py + math.sin(a) * .115, .034), (0, 0, 1), .0095, .007, STEEL))
        m.append(text(S, 'MIND YOUR', (-.215, -.150), .034, UNDER, base=.0012, w=.30)); m.append(text(S, 'HEAD', (-.112, -.245), .044, UNDER, base=.0012, w=.30))
        for a, b in (((-W + .055, -.47), (-W + .055, .47)), ((W - .055, -.47), (W - .055, .47)), ((-.17, H - .055), (.17, H - .055)), ((-.17, .055 - H), (.17, .055 - H))): m.append(rivets(S, [a, b], .115, .008, .005, 0, IRON))
        for x, y in ((-1, -.30), (-1, .10), (-1, .44), (1, .10)):                                                               # the clips that held it shut
            m += [cyl(.017, .022, at(x * (W - .026), y, .024), STEEL, .003, seg=9), tube([(x * (W - .026), y, .048), (x * (W - .042), y - .035, .054), (x * (W - .048), y - .105, .050)], .010, STEEL, seg=6, n=2)]
        for y in (.36, -.36): m += [box(.070, .058, .016, frame((W + .010, y, .012)), IRON, r=.008, b=.004), cyl(.016, .072, frame((W + .048, y - .036, .012), (0, 1, 0), (0, 0, 1)), IRON, .003, seg=9)]     # two hinges, torn off the wall
        m.append(tube([(.115, .125, 0), (.115, .118, -.070), (.115, .050, -.105), (.115, -.018, -.070), (.115, -.025, 0)], .007, STRAP, seg=6, n=4, flat=4., up=(1, 0, 0)))                                    # and a strap for the arm
    return m, dict(gripL=[-.075, .050, -.062], strap=[.115, .050, -.05])

def shovel():
    """A stoker's square shovel: the right hand just below the grip, the left half way down, the pan ahead."""
    P = lambda x, y, z, a=0, r=0: np.column_stack([V(math.cos(r), math.sin(r), 0), V(-math.sin(r), math.cos(r), 0) * math.cos(a) + V(0, 0, math.sin(a)), V(0, -math.sin(a), math.cos(a)), V(x, y, z)]); t = -.10
    m = [tube([(0, 0, -.115), (0, 0, .25), (0, -.004, .50), (0, -.030, .72)], .0158, SHELL, seg=S_(11, 6), n=S_(7, 4)), lathe([(.0165, 0), (.0205, .01), (.0225, .14), (.026, .17), (0, .172)], frame((0, -.012, .60), (0, -.10, 1), (0, 1, 0)), IRON, S_(12, 7), .002)]
    m += [tube([(0, 0, -.095), (s * .030, 0, -.118), (s * .052, 0, -.150), (s * .054, 0, -.196)], .0085, IRON, seg=S_(8, 4), n=S_(7, 4)) for s in (-1, 1)] + [cyl(.0135, .116, frame((-.058, 0, -.192), (1, 0, 0), (0, 1, 0)), SHELL, .003, seg=S_(12, 6))]
    m += [box(.238, .0065, .345, P(0, -.066, .945, t), IRON, r=.004, b=.0015), box(.240, .0072, .030, P(0, -.084, 1.108, t), STEEL, r=.004, b=.0015)] + [box(.050, .0065, .345, P(s * .134, -.053, .945, t, s * .62), IRON, r=.004, b=.0015) for s in (-1, 1)] + [box(.262, .046, .0065, P(0, -.034, .776, t), IRON, r=.010, b=.0015)]
    m += [cyl(.005, .006, frame((x, -.054, z), (0, 1, 0)), STEEL, .001, seg=S_(8, 5)) for x, z in ((-.016, .800), (.016, .800))] if not hs.DETAIL else []
    return m, dict(gripL=[0, 0, .47], tip=[0, -.060, .95], butt=.2)


def coal():
    """What lies on that shovel: a dozen lumps in a heap, the origin in the middle of the pan."""
    q = np.random.default_rng(5); m = []
    for i in range(S_(15, 7)):
        a = i * 2.4; u = math.sqrt((i + .3) / S_(15, 7)); r = q.uniform(.030, .046) * S_(1, 1.35); w = q.normal(size=3); m.append(lathe([(0, 0), (r * .70, r * .22), (r, r * .80), (r * .62, r * 1.45), (0, r * 1.62)], frame((math.cos(a) * u * .095, .055 * (1 - u * u) - .008, math.sin(a) * u * .125), (w[0] * .5, 1, w[2] * .5), (w[2], 0, -w[0] + .01)), DARK, 5, 0))
    return m, dict()


ALL = dict(carbine=carbine, lance=lance, flare=flare, wrench=wrench, hammer=hammer, torch=torch, bolt=boltnut, hatch=hatch, shovel=shovel, coal=coal)


def build():
    R = Rig('props')
    for n, f in ALL.items():
        m, kw = f(); R.plate(n, 'root', **kw).add(*m)
    return R


lods = []
for d in (0, 1):
    hs.DETAIL = d; hs.SEED[0] = 3; R = build()
    # shade each prop alone: move them apart
    for i, p in enumerate(R.plates): p.parts = [q.shift((i * 3., 0, 0)) for q in p.parts]
    lods.append(R)
save(sys.argv[1], 'props', lods, reach=.12)
import json as J
f = f'{sys.argv[1]}/props.raw.json'; j = J.load(open(f)); j['extra'] = dict(step=3.); J.dump(j, open(f, 'w'))
