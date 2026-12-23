"""Everything that is held in a hand: the hammer, axes, oars, spears, clubs, shields, bows. Barrel +Z (out past the thumb), the edge +Y, the
origin where the right hand closes. One file, one paint.   python props.py <raw folder>"""
import sys
from bits import *
RAW = sys.argv[1]; W = World('props')
def Z_(m): return m.rot(rotX(math.pi / 2))               # what stood up along +Y now runs along +Z
def item(name, *ms, **k): W.moving(name, (0, 0, 0), *ms); W.extra[name] = k

# ---- the hammer. A boat-shaped head whose blunt ends droop toward the hand, a ridge along its top like a keel turned over, a short thick
# handle with a ring and a strap: the little silver pendants of a thousand years ago, made to the size of a man's forearm
HL, GL = .27, paint(0x9fc4e8, 1.)
top = lambda y: .392 + .062 * (1 - abs(y) / HL) ** .8 - .016 * (abs(y) / HL) ** 2; bot = lambda y: .292 - .088 * sstp((abs(y) / HL - .12) / .88) - .030 * math.exp(-(y / .030) ** 2); thick = lambda y: .046 + .040 * (abs(y) / HL) ** 1.5 + .006 * math.exp(-(y / .05) ** 2)
sstp = lambda t: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, t)))
secs = []
for y in np.linspace(-HL, HL, 25):
    e = 1 if abs(y) < HL - .001 else .86; a, b, t = bot(y), top(y), thick(y); q = rrect(2 * t * e, (b - a) * e, .024, 3); secs.append(np.column_stack([-q[:, 0], np.full(len(q), y * (1.02 if e < 1 else 1)), (a + b) / 2 + q[:, 1]]))
head = loft(secs, IRON, tone(1.35, .97, 1, 1.05), sharp=50, uvs=1.); HT = [head]
face = lambda y, z, s: (s * (thick(y) + .0035), y, z)
for s in (-1, 1):                                          # tendrils on both sides: two beasts that turn into leaves, and light up
    for m in (-1, 1):
        c1 = [face(m * u, .335 + v, s) for u, v in ((.004, -.055), (.03, -.02), (.06, .035), (.10, .045), (.135, .010), (.15, -.045), (.185, -.060), (.215, -.030), (.205, .010), (.18, .012))]; HT.append(tube(smooth(c1, 5), .0062, 6, PAINT, GL).lit(.62))
        c2 = [face(m * u, .335 + v, s) for u, v in ((.03, -.02), (.055, -.050), (.09, -.052), (.11, -.020), (.09, .004), (.075, -.018))]; HT.append(tube(smooth(c2, 5), .0050, 6, PAINT, GL).lit(.62)); c3 = [face(m * u, .335 + v, s) for u, v in ((.10, .045), (.145, .050), (.185, .044), (.215, .034))]; HT.append(tube(smooth(c3, 5), .0045, 6, PAINT, GL).lit(.62))
    HT.append(tube(smooth([face(0, .335 + v, s) for v in (-.06, 0, .05, .085)], 4), .0062, 6, PAINT, GL).lit(.62)); HT += [lathe([(0, .004), (.007, .003), (.010, 0)], 8, PAINT, GL).rot(rotZ(-s * math.pi / 2)).at(*face(m * .135, .335 + .075 * 0 + .052, s)).lit(.62) for m in (-1, 1)]
for m in (-1, 1): HT += [tube(np.array([(math.cos(a) * .070, m * (HL - .016), .311 + .0 + math.sin(a) * .073) for a in np.linspace(0, 2 * math.pi, 23)]) * [1.18, 1, 1] + [0, 0, .0], .0075, 6, PAINT, SILVER, caps=False)]
HT += [Z_(cyl(.0245, .43, .021, 10, TIMBER, tone(.55, 1.1, .95, .8), caps=0)).at(0, 0, -.115)]
HT += [tube([(math.cos(a) * .027, math.sin(a) * .027, -.095 + a / 6.283 * .0225) for a in np.linspace(0, 6.283 * 13, 13 * 10)], .0072, 5, LEATHER, tone(.75), caps=True), lathe([(.024, 0), (.034, .004), (.034, .022), (.024, .028)], 12, IRON, SILVER).rot(rotX(math.pi / 2)).at(0, 0, .215), lathe([(0, 0), (.030, .003), (.034, .014), (.030, .026), (.022, .030)], 12, IRON, SILVER).rot(rotX(math.pi / 2)).at(0, 0, -.128), tube([(0, math.cos(a) * .024, -.146 + math.sin(a) * .024) for a in np.linspace(0, 2 * math.pi, 13)], .0055, 6, IRON, SILVER, caps=False)]
STRAP = [tube(smooth([(0, 0, -.165), (.03, .02, -.20), (.045, .01, -.27), (.01, -.02, -.32), (-.035, -.01, -.27), (-.03, 0, -.20), (0, 0, -.165)], 4), .006, 5, LEATHER, tone(.8), caps=False)]
item('hammer', *HT, *STRAP, melee=1, tip=[0, 0, .335], muzzle=[0, HL, .33])

# ---- iron: axes, a sword nobody is good with, spears
def blade(r=.13, w=.12, drop=.0, k=.018): # an axe head: socket at the shaft, edge along +Y; bearded if drop
    ys = np.linspace(-.02, w, 7); out = []
    for y in ys: u = (y + .02) / (w + .02); h0, h1 = -.028 - (r * .55 + drop) * u ** 1.7, .028 + r * .45 * u ** 1.6; t = k * (1 - u) ** .7 + .0015; out.append(np.array([(-t, y, h0), (-t, y, h1), (t, y, h1), (t, y, h0)])[::-1])
    return join([loft(out, IRON, SILVER, sharp=30), Z_(cyl(.030, .066, seg=9, lay=IRON, tint=IRONT)).at(0, 0, -.033)])
item('axe', Z_(cyl(.017, .78, .016, 8, TIMBER, PINE)).at(0, 0, -.12), blade(.13, .15, .06).at(0, 0, .60), melee=1, tip=[0, .1, .6])
item('greataxe', Z_(cyl(.026, 1.35, .024, 8, TIMBER, OAK)).at(0, 0, -.30), blade(.30, .24, .05, .026).at(0, 0, .95), melee=1, tip=[0, .15, .95])
item('spear', Z_(cyl(.019, 2.1, .016, 7, TIMBER, PINE)).at(0, 0, -.8), loft([[(x * w, 0, z), (0, .010 * w / .035, z), (-x * w, 0, z), (0, -.010 * w / .035, z)][::-1] for z, w, x in ((1.28, .014, 1), (1.36, .035, 1), (1.48, .028, 1), (1.62, .001, 1))], IRON, SILVER, sharp=30), Z_(cyl(.024, .10, .017, 8, IRON, IRONT)).at(0, 0, 1.2), melee=1, tip=[0, 0, 1.6])
item('oar', Z_(cyl(.030, 2.5, .026, 8, TIMBER, PINE)).at(0, 0, -.55), loft([rrect(w, .034, .012) @ np.array([[1, 0, 0], [0, 1, 0]]) + [0, 0, z] for z, w in ((1.85, .05), (2.05, .14), (2.5, .165), (2.62, .15))], TIMBER, PINE, sharp=40), Z_(cyl(.034, .16, seg=8, lay=LEATHER, tint=tone(.7), caps=0)).at(0, 0, 1.0), melee=1, tip=[0, 0, 2.3])
item('sword', loft([[(0, w, z), (.006, 0, z), (0, -w, z), (-.006, 0, z)] for z, w in ((.06, .027), (.6, .023), (.76, .018), (.84, .001))], IRON, SILVER, sharp=30), box(.02, .13, .02, IRON, BRONZE, bev=.006).at(0, 0, .055), Z_(cyl(.014, .13, seg=8, lay=LEATHER, tint=tone(.6))).at(0, 0, -.075), lump(.028, 3, IRON, BRONZE, (.6, 1.1, .7), 1).at(0, 0, -.09), melee=1, tip=[0, 0, .8])
# ---- the giants': whatever is lying about, bigger
item('club', loft([oval(a, a * .93, 9) @ np.array([[1, 0, 0], [0, 1, 0]]) + [x, y, z] for z, a, x, y in ((-.25, .035, 0, 0), (.2, .042, .01, 0), (.6, .065, 0, .015), (.95, .11, -.01, .02), (1.15, .13, 0, 0), (1.28, .07, 0, 0))], BARK, tone(1.0), sharp=180), *[lathe([(0, .09), (.022, 0), (0, -.01)], 5, PAINT, BONE).rot(look((math.cos(a), math.sin(a), .25))).at(math.cos(a) * .11, math.sin(a) * .11, 1.0 + (i % 3) * .09) for i, a in enumerate(np.arange(9) * .7)], melee=1, tip=[0, 0, 1.1])
item('maul', Z_(cyl(.034, 1.35, .03, 8, TIMBER, DARK)).at(0, 0, -.3), lump(.24, 7, ROCK, tone(1.1), (.85, 1.25, .8), 2).at(0, 0, 1.02), *[tube([(math.cos(a) * .20, math.sin(a) * .29, 1.02 + e * .05) for a in np.linspace(0, 6.283, 15)], .012, 5, LEATHER, tone(.7), caps=False) for e in (-1, 1)], melee=1, tip=[0, .1, 1.05])
item('bonespear', Z_(cyl(.028, 2.6, .022, 7, BARK, tone(.9))).at(0, 0, -.95), loft([[(w, 0, z), (0, .014, z), (-w, 0, z), (0, -.014, z)][::-1] for z, w in ((1.55, .018), (1.68, .05), (1.85, .035), (2.05, .001))], PAINT, BONE, sharp=30), *[tube([(math.cos(a) * .03, math.sin(a) * .03, 1.5 + a * .008) for a in np.linspace(0, 25, 40)], .007, 4, LEATHER, tone(.8), caps=False)], melee=1, tip=[0, 0, 2.0])
item('hook', Z_(cyl(.022, 1.7, .02, 7, TIMBER, DARK)).at(0, 0, -.5), tube(smooth([(0, 0, 1.15), (0, .02, 1.34), (0, .11, 1.42), (0, .19, 1.36), (0, .20, 1.26)], 4), np.linspace(.022, .006, 17), 6, IRON, tone(.5, 1, 1.02, .9)), melee=1, tip=[0, .15, 1.38])
item('bow', tube(smooth([(0, -.78, -.10), (0, -.72, -.02), (0, -.40, .05), (0, 0, .02), (0, .40, .05), (0, .72, -.02), (0, .78, -.10)], 5), np.r_[np.linspace(.008, .017, 16), np.linspace(.017, .008, 15)], 6, TIMBER, OAK), tube([(0, -.78, -.10), (0, 0, -.12), (0, .78, -.10)], .0022, 4, WOOL, UNDYED, caps=False), oneHand=1, muzzle=[0, 0, .1])
item('arrow', Z_(cyl(.006, .78, seg=5, lay=TIMBER, tint=PINE)).at(0, 0, -.6), lathe([(.013, 0), (0, .06)], 5, IRON, SILVER).rot(rotX(math.pi / 2)).at(0, 0, .18), *[quad((0, 0, -.58), (math.cos(a) * .03, math.sin(a) * .03, -.58), (math.cos(a) * .03, math.sin(a) * .03, -.46), (0, 0, -.42), PAINT, UNDYED, two=True) for a in (0, 2.1, 4.2)])
for n_, a, b in (('shield1', MADDER, UNDYED), ('shield2', WELD, BLACKW), ('shield3', WOAD, UNDYED)): item(n_, shield(.46, a, b), box(.05, .62, .03, TIMBER, OAK, bev=.01).at(0, 0, -.02))
item('fish', fish(.42).rot(rotY(-math.pi / 2)), melee=1); item('cup', horn().at(-.05, .03, 0, 0, 0, .3), melee=1); item('ladle', Z_(cyl(.012, .5, seg=6, lay=TIMBER, tint=PINE)).at(0, 0, -.1), bowl(.07, .06).at(0, .0, .44), melee=1); item('leg', ham().rot(rotX(math.pi / 2)).scale(1.4).at(0, 0, .04), melee=1); item('platter', platter(.26), ham().scale(1.1).at(.05, .03, 0, 0, 1.3), loaf().at(-.1, .03, .08), melee=1)
item('smithhammer', Z_(cyl(.016, .42, seg=7, lay=TIMBER, tint=PINE)).at(0, 0, -.1), box(.07, .20, .07, IRON, IRONT, bev=.012).at(0, 0, .32), melee=1, tip=[0, .1, .32]); item('tongs', *[tube(smooth([(s * .03, 0, -.12), (s * .02, 0, .2), (0, 0, .34), (-s * .03, 0, .42), (-s * .008, 0, .52)], 3), .009, 5, IRON, IRONT) for s in (-1, 1)], melee=1); item('torch', torch(.75).rot(rotX(math.pi / 2)).at(0, 0, -.2), melee=1, tip=[0, 0, .58])
# ---- worn: the iron gloves (hand and cuff: y along the fingers or the forearm, z out of the back of the hand), the belt, the veil's circlet
cuff = join([loft([np.column_stack([oval(a, b, 14)[:, 0], np.full(14, y), -oval(a, b, 14)[:, 1]]) for y, a, b in ((-.19, .062, .058), (-.17, .058, .054), (-.05, .046, .042), (.0, .043, .036), (.012, .046, .039))], IRON, tone(1.2, 1, 1, 1.02), caps=False, sharp=30)] + [lathe([(q - .002, y - .008), (q + .006, y - .006), (q + .006, y + .006), (q - .002, y + .008)], 14, IRON, SILVER).scale((1, 1, .93)) for y, q in ((-.18, .061), (-.10, .0525), (.006, .046))] + [tube(smooth([(math.sin(a) * .055, -.14 + .1 * (i / 9), math.cos(a) * .052) for i, a in enumerate(np.linspace(-1, 1, 10))], 2), .003, 5, PAINT, GL).lit(.5)])
item('cuff', cuff); item('plate', loft([[(x, y, .012 + .016 * (1 - (x / w) ** 2)) for x in np.linspace(-w, w, 7)] for y, w in ((0, .040), (.045, .046), (.085, .045), (.10, .040))], IRON, tone(1.3, 1, 1, 1.03), closed=False, sharp=180, two=True), *[lump(.012, i, IRON, SILVER, (1, 1, .8), 1).at(x, .088, .028 - abs(x) * .2) for i, x in enumerate((-.032, -.011, .011, .032))])
a = np.linspace(0, 2 * math.pi, 29); item('belt', loft([[(math.cos(t) * .185 * q, y, math.sin(t) * .148 * q) for t in a] for y, q in ((-.032, 1), (-.028, 1.03), (.028, 1.03), (.032, 1))], IRON, tone(1.1, 1.05, 1, .9), closed=False, sharp=60, two=True), *[box(.05, .06, .016, IRON, SILVER, bev=.008).at(0, 0, .152, 0) if i == 0 else box(.036, .05, .012, IRON, BRONZE, bev=.006).rot(rotY(t)).at(math.sin(t) * .190, 0, math.cos(t) * .153) for i, t in enumerate(np.arange(12) * math.pi / 6)], tube(np.column_stack([np.cos(a) * .193, .0 + .010 * np.sin(a * 9), np.sin(a) * .156]), .004, 5, PAINT, GL, caps=False).lit(.62), lathe([(0, .012), (.03, .010), (.036, 0)], 14, PAINT, GL).rot(rotX(math.pi / 2)).at(0, 0, .160).lit(.62))
# ---- loose things that break off, fly and lie about
for i in range(3): item('stone%d' % i, lump(.5, 3 + i * 4, ROCK, tone(1.1), (1, .85, .9), 2))
def chunk(r, seed, tint):   # a broken block of ice: flat faces, hard edges
    import trimesh
    g = np.random.default_rng(seed); q = g.normal(size=(15, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; h = trimesh.convex.convex_hull(q * (.75 + .3 * g.random((15, 1))) * [1, .72, .86]); v = np.array(h.vertices)[h.faces].reshape(-1, 3); n = np.repeat(np.array(h.face_normals), 3, 0); a = np.abs(n).argmax(1); uv = np.where((a == 1)[:, None], v[:, [0, 2]], np.where((a == 0)[:, None], v[:, [2, 1]], v[:, [0, 1]]))
    return Mesh(v * r, n, uv * r / TILE[ICE], np.arange(len(v)).reshape(-1, 3), ICE, tint)
for i in range(3): item('ice%d' % i, chunk(.56, 8 + i * 3, tone(.62, .86, 1, 1.06)))
item('plank', box(.18, .03, .9, PLANKS, OAK, bev=.006)); item('clay', lump(.5, 9, MUD, tone(1.7, 1.15, 1, .85), (1, .8, .9), 2)); item('keg', cask(.2, .5).at(0, -.25, 0)); item('skull', lump(.12, 2, PAINT, BONE, (1, 1.1, 1.2), 2)); item('goldpiece', lathe([(0, 0), (.022, 0), (.026, .006), (.014, .022), (.018, .034), (.010, .046), (0, .05)], 12, PAINT, paint(0xe0a83a)))
RAY = None
for k, d in W.dyn.items(): m = wrapuv(join(d['ms'])); R = Rays(m.v, m.t); W.rec('dyn_' + k, m, np.maximum(.45, openness(R, m.v, m.n, 24, .25, .004, t=m.t)), 'dyn', piv=[0, 0, 0], yaw=0, lods=[dict(k=1, e=.0004), dict(k=.2, e=.02)] if len(m.t) > 260 else None)
W.write(RAW); json.dump(W.extra, open(sys.argv[2] + '/props.json', 'w'), separators=(',', ':'))
for r in W.recs: print(r['name'][4:], len_(r), end=' · ')
