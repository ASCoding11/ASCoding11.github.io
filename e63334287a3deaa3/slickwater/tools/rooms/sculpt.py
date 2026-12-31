"""Statues for the museum, made here from nothing: each is a handful of round shapes melted into one another (signed distances with a soft minimum), then folds, curls and cuts on top.

  python sculpt.py WORK [name…]          all of them, or some (the sheet is written every time)

A figure is a function f(p) -> how far p lies outside it, p: (n, 3) in metres, x to its left, y up, z the way it looks. mesh() lays a net over f = 0; Blender thins it; the normals come from f itself, so a
thin mesh still looks round. Writes WORK/props/<name>@<stuff>.npz, which kit.prop() reads as any other thing, and the sheet assets/rooms/tex/p_statues0.*.webp: across, the grain of the stuff;
down, how deep in a hollow the point lies (dirt in the folds, wear on the edges). No scans, no pictures, nothing from elsewhere.
Needs: pip install bpy numpy pillow.
"""
import sys, os, math
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../assets/rooms/tex'); WORK = sys.argv[1] if len(sys.argv) > 1 else '/tmp/rooms'
V = lambda *a: np.array(a, float); PI = math.pi; X, Y, Z = 0, 1, 2

# ---------------------------------------------------------------- shapes
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ball(p, c, r): return np.linalg.norm(p - V(*c), axis=1) - r
def egg(p, c, r, ax=None):   # radii r along x y z, or along the rows of ax
    q = p - V(*c); q = q @ np.asarray(ax).T if ax is not None else q; r = V(*r); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / r ** 2, axis=1); return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
def cone(p, a, b, ra, rb):   # a limb: thick ra at a, rb at b
    a, b = V(*a), V(*b); d = b - a; t = np.clip((p - a) @ d / max(d @ d, 1e-9), 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
def limb(p, P, r, k=.03):
    d = cone(p, P[0], P[1], r[0], r[1])
    for i in range(1, len(P) - 1): d = smin(d, cone(p, P[i], P[i + 1], r[i], r[i + 1]), k)
    return d
def box(p, c, h, r=.01): q = np.abs(p - V(*c)) - V(*h) + r; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def mir(p): q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return q
def turned(c, yaw=0, pitch=0, roll=0):   # axes for egg()
    cy, sy, cp, sp, cr, sr = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll); return (np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]) @ np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])).T
def noise(p, f, s=0):   # soft lumps, about -1 .. 1
    r = np.random.default_rng(s); o = 0
    for i in range(6): k = r.normal(size=3); k *= f / np.linalg.norm(k); o = o + np.sin(p @ k + r.random() * 6.28)
    return o / 3
def curls(p, f, s=0): return np.abs(np.sin(p[:, 0] * f + 1.3 * np.sin(p[:, 1] * f * .8 + s))) * np.abs(np.sin(p[:, 1] * f * .9 + 1.2 * np.sin(p[:, 2] * f + s))) + .5 * np.abs(np.sin(p[:, 2] * f * 1.1 + s))   # locks of hair

# ---------------------------------------------------------------- the figures
def horse_head(p, T=lambda q: q, mane=True):   # poll at the origin, looking +z and down; made to be hung on a neck
    q = p; m = mir(q); d = limb(q, [(0, 0, .02), (0, -.1, .2), (0, -.27, .42), (0, -.36, .52)], [.105, .095, .07, .062], .05); d = smin(d, egg(m, (.05, -.13, .1), (.055, .12, .13), turned(0, 0, .5)), .05); d = smin(d, egg(q, (0, -.37, .5), (.07, .07, .07)), .03)   # skull, cheeks, muzzle
    d = smin(d, cone(m, (.055, .02, .13), (.05, -.13, .3), .028, .016), .03); d = smax(d, -egg(m, (.108, -.05, .15), (.022, .02, .03)), .015); d = smin(d, ball(m, (.088, -.05, .152), .021), .006)   # the ridge over the eye, its hollow, the eye
    d = smax(d, -egg(m, (.05, -.345, .555), (.018, .024, .02)), .012); d = smax(d, -cone(m, (.0, -.415, .53), (.07, -.38, .42), .007, .005), .008)   # nostrils, the mouth
    ear = cone(m, (.055, .08, -.01), (.075, .23, .0), .034, .008); ear = smax(ear, -cone(m, (.062, .1, .03), (.078, .22, .028), .018, .004), .008); return smin(d, ear, .02)
def horse(p):   # rearing, its weight on the hind legs and the tail
    m = mir(p); d = limb(p, [(0, 1.02, -.46), (0, 1.3, -.2), (0, 1.62, .08), (0, 1.84, .24)], [.29, .285, .29, .22], .1); d = smin(d, egg(m, (.13, 1.02, -.5), (.17, .27, .25)), .1); d = smin(d, egg(m, (.12, 1.72, .24), (.13, .24, .18)), .08)   # barrel, croup, shoulders
    d = smin(d, limb(p, [(0, 1.84, .2), (0, 2.18, .32), (0, 2.46, .44), (0, 2.56, .52)], [.21, .165, .125, .1], .08), .1)
    a = .22; R = np.array([[1, 0, 0], [0, math.cos(a), math.sin(a)], [0, -math.sin(a), math.cos(a)]]); h = horse_head((p - V(0, 2.6, .55)) @ R.T); d = smin(d, h, .05)
    s = np.sin(p[:, 1] * 26 + p[:, 2] * 18 + 5 * np.sin(p[:, 1] * 6)); mane = limb(p, [(.02, 2.74, .5), (.03, 2.52, .28), (.05, 2.2, .12), (.06, 1.94, .02)], [.045, .075, .08, .04], .06) - .02 * s; d = smin(d, mane, .025); d = smin(d, limb(p, [(0, 2.72, .56), (.02, 2.6, .72)], [.035, .02]) - .006 * s, .02)
    for e, kn, fe, ho in ((1, (.2, 1.7, .72), (.19, 1.32, .8), (.19, 1.2, .72)), (-1, (-.19, 1.86, .74), (-.18, 1.6, 1.06), (-.18, 1.46, 1.08))):
        d = smin(d, limb(p, [(e * .17, 1.72, .28), kn], [.13, .066]), .07); d = smin(d, limb(p, [kn, tuple((V(*kn) + V(*fe)) / 2), fe, ho], [.062, .04, .046, .05], .03), .025); d = smin(d, cone(p, ho, tuple(V(*ho) + (V(*ho) - V(*fe)) * .35), .05, .062), .01)
    d = smin(d, limb(m, [(.17, .98, -.44), (.21, .74, -.14), (.2, .5, -.46)], [.2, .125, .062], .07), .07); d = smin(d, limb(m, [(.2, .5, -.47), (.195, .3, -.38), (.19, .14, -.3), (.19, .07, -.24)], [.06, .043, .05, .052], .03), .025); hoof = smax(cone(m, (.19, .1, -.24), (.19, .04, -.2), .056, .075), .0 - m[:, 1] + .0, .005); d = smin(d, hoof, .01)
    tail = limb(p, [(0, 1.16, -.7), (.02, 1.08, -.96), (.03, .7, -1.12), (.0, .3, -1.1), (-.02, .04, -.98)], [.05, .09, .12, .1, .07], .08) - .018 * np.sin(p[:, 1] * 9 + p[:, 0] * 46 + 3 * np.sin(p[:, 1] * 5)); d = smin(d, tail, .03)
    d = d - .004 * noise(p, 11, 3); st = cone(p, (0, 0, -.02), (.0, 1.05, -.02), .15, .11) - .03 * noise(p, 14, 2); d = smin(d, st, .05); g = box(p, (0, -.03, -.28), (.42, .07, .92), .03) - .02 * noise(p, 8, 1); return smin(d, g, .05)   # the stump that holds it up, the ground
def lion(p):   # lying down, its paws before it, thinking of something else
    m = mir(p); d = limb(p, [(0, .33, -.62), (0, .38, -.2), (0, .5, .22)], [.24, .235, .26], .12); d = smin(d, egg(m, (.2, .28, -.62), (.14, .27, .3)), .08); d = smin(d, limb(m, [(.27, .1, -.5), (.31, .08, -.2)], [.1, .075]), .04)
    d = smin(d, limb(m, [(.2, .5, .22), (.23, .14, .3), (.21, .09, .78)], [.15, .105, .08], .05), .06); paw = egg(m, (.21, .08, .86), (.1, .085, .13)); paw = smax(paw, -cone(m, (.21 - .035, .13, .99), (.21 - .03, .04, 1.0), .012, .012), .02); paw = smax(paw, -cone(m, (.21 + .035, .13, .99), (.21 + .03, .04, 1.0), .012, .012), .02); d = smin(d, paw, .02)
    c = V(0, .92, .5); q = p - c; mq = mir(q); r = np.linalg.norm(q, axis=1); an = np.arctan2(q[:, 0], q[:, 1]); mane = smin(egg(p, (0, .82, .34), (.34, .42, .27)), egg(p, (0, .55, .42), (.25, .32, .2)), .1); mane = mane - .03 * np.sin(an * 15 + r * 16 + 2 * np.sin(p[:, 1] * 9)) * np.clip((r - .12) * 6, 0, 1) - .014 * np.sin(p[:, 1] * 34 + an * 9 + 3 * np.sin(p[:, 0] * 12)); d = smin(d, mane, .04)
    h = egg(q, (0, .02, .06), (.175, .2, .19)); h = smin(h, box(q, (0, -.075, .23), (.085, .065, .1), .05), .06); h = smin(h, limb(q, [(0, .12, .2), (0, -.02, .32)], [.05, .042]), .04); h = smin(h, egg(q, (0, -.03, .345), (.05, .03, .025)), .015); h = smin(h, cone(mq, (.035, .1, .22), (.12, .115, .17), .034, .026), .03); h = smax(h, -egg(mq, (.085, .055, .23), (.042, .024, .035)), .02); h = smin(h, ball(mq, (.08, .055, .2), .026), .006)
    h = smin(h, egg(mq, (.05, -.085, .3), (.05, .042, .05)), .015); h = smin(h, egg(q, (0, -.155, .24), (.06, .035, .07)), .02); h = smax(h, -cone(mq, (0, -.128, .33), (.085, -.12, .24), .008, .006), .012); h = smax(h, -cone(q, (0, -.06, .37), (0, -.12, .35), .005, .005), .01); ear = smax(ball(mq, (.17, .2, .02), .062), -ball(mq, (.175, .205, .065), .045), .015); d = smin(smin(d, h, .025), ear, .02)
    d = smin(d, limb(p, [(.05, .3, -.88), (.3, .1, -.92), (.42, .07, -.6), (.4, .07, -.34)], [.05, .04, .036, .036], .05), .03); d = smin(d, egg(p, (.4, .075, -.25), (.055, .05, .1)) - .008 * np.sin(p[:, 0] * 90), .02); g = box(p, (0, -.03, 0), (.48, .045, 1.08), .012); return np.minimum(d - .003 * noise(p, 14, 5), g)
def cat(p):   # sitting up very straight
    m = mir(p); d = limb(p, [(0, .24, -.1), (0, .42, -.05), (0, .62, .04)], [.215, .19, .13], .1); d = smin(d, egg(m, (.14, .16, -.03), (.1, .165, .2)), .05); d = smin(d, egg(m, (.17, .04, .15), (.055, .042, .1)), .03); d = smin(d, egg(p, (0, .5, .1), (.115, .17, .1)), .05)
    d = smin(d, limb(m, [(.075, .5, .12), (.07, .25, .185), (.065, .05, .2)], [.07, .052, .046], .03), .03); paw = egg(m, (.066, .035, .235), (.052, .036, .07)); paw = smax(paw, -cone(m, (.05, .06, .305), (.052, .02, .31), .006, .006), .01); paw = smax(paw, -cone(m, (.083, .06, .3), (.082, .02, .305), .006, .006), .01); d = smin(d, paw, .012); d = smin(d, limb(p, [(0, .62, .04), (0, .74, .06)], [.12, .1]), .04)
    q = p - V(0, .84, .08); mq = mir(q); h = egg(q, (0, 0, 0), (.135, .115, .125)); h = smin(h, egg(mq, (.06, -.035, .06), (.06, .05, .06)), .03); h = smin(h, egg(q, (0, -.038, .105), (.05, .036, .045)), .03); h = smin(h, egg(mq, (.022, -.045, .135), (.026, .02, .022)), .008); h = smin(h, cone(q, (0, .03, .1), (0, -.014, .142), .017, .011), .02); h = smin(h, egg(q, (0, -.018, .154), (.014, .009, .008)), .004)
    for a_ in (.0,): h = smax(h, -egg(mq, (.056, .012, .118), (.032, .02, .02), turned(0, 0, 0, -.35)), .008); h = smin(h, egg(mq, (.053, .012, .098), (.026, .019, .02), turned(0, 0, 0, -.35)), .003)
    h = smax(h, -cone(mq, (.0, -.062, .15), (.035, -.066, .13), .004, .003), .005); t = (mq[:, 1] - .07) / .14; ear = np.maximum(np.maximum(np.linalg.norm((mq - V(.085, 0, -.005))[:, [0, 2]] * V(1, 1.35), axis=1) - .062 * (1 - t.clip(0, 1)) - .004, .05 - mq[:, 1]), mq[:, 1] - .21); ear = smax(ear, -egg(mq, (.09, .1, .035), (.036, .075, .028)), .01); h = smin(h, ear, .02); d = smin(d, h, .03)
    d = smin(d, limb(p, [(0, .08, -.28), (.16, .05, -.24), (.27, .045, -.03), (.25, .045, .16), (.13, .045, .29), (.03, .045, .31)], [.045, .042, .04, .038, .036, .03], .04), .012); col = np.abs(np.hypot(p[:, 0], (p[:, 2] - .06)) - .118) - .01; col = smax(col, np.abs(p[:, 1] - .69 - (p[:, 2] - .06) * -.25) - .018, .006); d = np.minimum(d, col); return np.minimum(d, box(p, (0, -.035, 0), (.33, .04, .4), .01))
def face(q, age=0):   # a head: its middle at the origin, 0.24 high, looking +z
    m = mir(q); h = egg(q, (0, .03, -.015), (.078, .098, .1)); h = smin(h, egg(q, (0, -.045, .03), (.057, .078, .062)), .035); h = smin(h, egg(q, (0, -.103, .06), (.024, .02, .02)), .02)   # skull, jaw, chin
    h = smin(h, cone(m, (.012, .032, .088), (.052, .03, .068), .012, .009), .014); h = smin(h, egg(m, (.045, -.022, .058), (.022, .018, .02)), .02); h = smax(h, -egg(m, (.031, .012, .096), (.02, .013, .017)), .01); h = smin(h, ball(m, (.031, .011, .073), .0155), .001); lid = smax(ball(m, (.031, .011, .073), .0185), .0165 - m[:, 1], .001); h = smin(h, lid, .002); h = smin(h, smax(ball(m, (.031, .011, .073), .0178), m[:, 1] - .003, .001), .002)   # brow, cheekbones, sockets, eyes, lids
    h = smin(h, limb(q, [(0, .026, .086), (0, -.004, .102), (0, -.024, .113)], [.0085, .0085, .0105]), .008); h = smin(h, egg(m, (.0105, -.027, .098), (.0075, .007, .011)), .005); h = smax(h, -egg(m, (.006, -.034, .104), (.0035, .003, .005)), .003)   # nose
    h = smin(h, egg(q, (0, -.055, .082), (.03, .022, .014)), .014); up = limb(m, [(0, -.0515, .0985), (.0225, -.0565, .086)], [.0066, .003]); lo = limb(m, [(0, -.0625, .0965), (.019, -.0585, .087)], [.0078, .003]); h = smin(smin(h, up, .003), lo, .003); h = smax(h, -limb(m, [(0, -.0567, .1035), (.025, -.0575, .087)], [.0022, .0018]), .002)   # mouth
    e = egg(m, (.079, -.004, -.008), (.009, .031, .019), turned(0, .35)); e = smax(e, -egg(m, (.09, .002, -.004), (.006, .017, .009), turned(0, .35)), .004); return smin(h, e, .004)
def bust(p, who):   # cut at the chest, on a turned foot. 0: a bearded old man, 1: a young woman with her hair up, 2: somebody with a laurel wreath
    R = turned(0, (.35, -.3, .2)[who], (.05, .12, 0)[who]); q = (p - V(0, .437, .022)) @ R.T / 1.08; h = face(q) * 1.08; n = limb(p, [(0, .22, -.015), (0, .38, .0)], [.07, .05 if who == 1 else .06]); m = mir(p); n = smin(n, cone(m, (.035, .4, -.02), (.02, .245, .05), .018, .012), .02); h = smin(h, n, .025); c = curls(q, 46, who)
    if who == 0: hair = smax(egg(q, (0, .045, -.025), (.092, .1, .11)), -(egg(q, (0, -.01, .1), (.066, .078, .07))), .012) - .013 * c; beard = smin(egg(q, (0, -.105, .06), (.055, .062, .042)), egg(mir(q), (.052, -.06, .035), (.022, .055, .035)), .02); beard = smax(beard, -egg(q, (0, -.057, .11), (.026, .011, .03)), .006) - .011 * c; h = smin(smin(h, hair, .006), beard, .006); h = smin(h, limb(mir(q), [(.0, -.043, .1), (.034, -.062, .082)], [.0065, .004]) - .002 * c, .003)
    if who == 1: w = .006 * np.sin(q[:, 1] * 150 + np.abs(q[:, 0]) * 190 + 2 * np.sin(q[:, 2] * 40)); hair = smax(egg(q, (0, .042, -.03), (.092, .098, .108)), -egg(q, (0, -.03, .11), (.062, .1, .08)), .01) - w; bun = egg(q, (0, .05, -.15), (.05, .048, .045)) - .5 * w; band = np.abs(np.linalg.norm((q - V(0, .04, -.03)) / V(.1, .106, .115), axis=1) - 1) * .1 - .004; band = smax(band, np.abs(q[:, 1] - .085 + q[:, 2] * .45) - .008, .003); h = smin(smin(smin(h, hair, .006), bun, .01), band, .003)
    if who == 2:
        hair = smax(egg(q, (0, .045, -.022), (.087, .092, .106)), -egg(q, (0, -.02, .105), (.064, .085, .068)), .01) - .009 * c; h = smin(h, hair, .006)
        for i in range(11):
            a = .35 + i * .24; b = V(.09 * math.sin(a), .058 + .012 * math.cos(a), -.022 + .112 * math.cos(a)); h = smin(h, egg(mir(q), tuple(b), (.007, .012, .024), turned(0, a + PI / 2 + .35, .5)), .002)
    d = limb(m, [(0, .185, 0), (.15, .165, -.02)], [.098, .07], .05); d = smin(d, egg(m, (.07, .1, .05), (.09, .08, .06)), .04); d = smax(d, -(p[:, 1] - .015 - 2.1 * p[:, 0] ** 2), .008)
    if who != 1: a_ = np.sin((p[:, 0] * .8 + p[:, 1]) * 95 + 1.5 * np.sin(p[:, 0] * 14)); toga = smax(d - .014 - .006 * a_, p[:, 0] * -.8 - p[:, 1] + .13, .01); d = smin(d, toga, .004)
    else: a_ = np.sin(p[:, 0] * 120 + 2 * np.sin(p[:, 1] * 30)); d = smin(d, smax(d - .008 - .004 * a_, p[:, 1] - .16 + 1.1 * np.abs(p[:, 0]) * 0, .008), .004)
    h = smin(h, d, .02); r = np.hypot(p[:, 0], p[:, 2]); foot = np.interp(p[:, 1], [-.14, -.115, -.11, -.09, -.05, -.02, .0, .03], [.105, .105, .09, .06, .045, .055, .075, .06]); f = np.maximum(r - foot, np.maximum(-.14 - p[:, 1], p[:, 1] - .05)) * .8; return smin(h, f, .008)
def robed(p):   # standing with one knee forward, a jar on the hip
    y = p[:, 1]; hw = np.interp(y, [0, .1, .45, .85, 1.02, 1.2, 1.38, 1.47], [.27, .25, .215, .2, .155, .175, .16, .09]); hd = np.interp(y, [0, .1, .45, .85, 1.02, 1.2, 1.38, 1.47], [.23, .21, .175, .155, .125, .14, .115, .08]); sway = .035 * np.sin(y * 2.2); x, z = p[:, 0] - sway, p[:, 2]; a = np.arctan2(x / hw, z / hd); r = np.hypot(x / hw, z / hd); low = np.clip((1.0 - y) / .9, 0, 1); amp = .012 + .05 * low; f = np.sin(a * 13 + 1.6 * np.sin(y * 3.1) + 2.2 * y) * .6 + .4 * np.sin(a * 23 - 3 * y + 1); knee = np.exp(-((a - .45) / .5) ** 2) * low
    up = np.sin(y * 38 + x * 24 + 2 * np.sin(x * 11)) * .008 * np.clip((y - .98) / .1, 0, 1); d = (r - 1) * np.minimum(hw, hd) - amp * f * (1 - .75 * knee) * .8 - up; d = np.maximum(d, np.maximum(-y, y - 1.5)) * .72; d = smin(d, egg(p, (.1, .56, .13), (.085, .2, .095)), .08)   # the gown and its folds, the knee under it
    d = smin(d, egg(mir(p - V(.03, 0, 0)), (.07, 1.27, .1), (.066, .062, .055)), .05); d = smin(d, np.abs(np.hypot(x / .158, z / .128) - 1) * .13 - .012 + 9 * np.maximum(0, np.abs(y - 1.03) - .012), .006)
    q = p - V(.03, 0, 0); d = smin(d, limb(q, [(.17, 1.39, 0), (.28, 1.14, -.03), (.2, .97, .15)], [.062, .046, .032], .03), .02); d = smin(d, egg(q, (.17, .95, .19), (.035, .03, .045)), .02); d = smin(d, egg(q, (-.232, .765, .15), (.024, .06, .034)), .02); d = smin(d, limb(q, [(-.17, 1.39, 0), (-.27, 1.13, .0), (-.24, .9, .1), (-.23, .82, .13)], [.062, .046, .033, .03], .03), .02)
    jr = np.interp(y, [.78, .82, .92, 1.0, 1.08, 1.11, 1.14], [.045, .07, .1, .095, .045, .045, .065]); j = np.maximum(np.hypot(p[:, 0] - .27, p[:, 2] - .16) - jr, np.maximum(.78 - y, y - 1.14)) * .75; d = smin(d, j, .008)
    d = smin(d, cone(p, (.035, 1.42, 0), (.045, 1.58, .012), .056, .05), .03); R = turned(0, .4, .1); h = (p - V(.05, 1.655, .025)) @ R.T; hd_ = face(h); w = .006 * np.sin(h[:, 1] * 140 + np.abs(h[:, 0]) * 170); hair = smax(egg(h, (0, .042, -.03), (.092, .098, .108)), -egg(h, (0, -.03, .11), (.062, .1, .08)), .01) - w; veil = smax(egg(h, (0, .03, -.045), (.108, .115, .115)), h[:, 2] - .02 + .25 * h[:, 1], .01) - .005 * np.sin(h[:, 0] * 90 + h[:, 1] * 30); veil = smin(veil, limb(p, [(.04, 1.62, -.07), (.03, 1.4, -.12), (.03, 1.1, -.15)], [.09, .12, .1], .06) - .01 * np.sin(p[:, 0] * 70), .04); d = smin(d, smin(smin(hd_, hair, .006), veil, .006), .02)
    d = smin(d, egg(mir(p - V(.02, 0, 0)), (.1, .03, .22), (.045, .035, .09)), .01); return np.minimum(d, box(p, (0, -.045, .02), (.34, .05, .33), .012))
def whale(p):   # a fin whale turning, on a rod
    t = np.linspace(-1, 1, 15); c = np.stack([.05 * np.sin(t * 2.4), .16 * (t * .9) ** 2 + .62, t * .62], 1); r = np.interp(t, [-1, -.8, -.4, 0, .4, .75, 1], [.02, .032, .085, .13, .14, .105, .045]); d = limb(p, [tuple(v) for v in c], list(r), .05); gro = smax(-(.006 * np.abs(np.sin(p[:, 0] * 95))), -(.60 - p[:, 1]) * .2 * 0, .001) * (p[:, 1] < c[9, 1]) * (p[:, 2] > 0); d = d - gro; e = c[0]; m = mir(p - V(e[0], 0, 0))
    d = smin(d, egg(m, (.09, e[1] + .015, e[2] - .05), (.13, .018, .055), turned(0, .5)), .03); d = smin(d, cone(p, (.02, .7, -.24), (.02, .775, -.31), .03, .006), .02); d = smin(d, egg(mir(p), (.19, .55, .22), (.14, .018, .05), turned(0, .6, 0, -.5)), .025); d = smin(d, cone(p, (0, .03, 0), (0, .52, 0), .014, .012), .01); return np.minimum(d, box(p, (0, .02, 0), (.16, .03, .22), .01))
def horsehead(p):   # broken off at the neck, long ago
    d = horse_head(p - V(0, .56, .02)); d = smin(d, limb(p, [(0, .56, .02), (0, .34, -.1), (0, .02, -.2)], [.1, .14, .19], .06), .05); s = np.sin(p[:, 1] * 34 + 4 * np.sin(p[:, 2] * 9)); d = smin(d, limb(p, [(0, .7, .02), (0, .52, -.13), (0, .26, -.28), (0, .06, -.36)], [.03, .05, .055, .04], .05) - .012 * s, .02); d = smin(d, limb(p, [(0, .68, .06), (.01, .57, .2)], [.03, .016]) - .005 * s, .015); return smax(d, -(p[:, 1] - .0 - .03 * noise(p, 18, 4)), .01)
#         f, corners of the space it lies in, size of a cell, triangles
FIG = dict(horse=(horse, (-.5, -.12, -1.32), (.5, 3.0, 1.35), .012, 4000), lion=(lion, (-.52, -.09, -1.12), (.52, 1.42, 1.12), .009, 3500), cat=(cat, (-.36, -.09, -.43), (.36, 1.1, .43), .0058, 3300), robed=(robed, (-.42, -.11, -.36), (.45, 1.84, .4), .0075, 4600), whale=(whale, (-.34, -.02, -.8), (.34, 1.0, .8), .0075, 1100), horsehead=(horsehead, (-.26, -.04, -.46), (.26, .84, .66), .006, 1700),
    **{f'bust{i}': ((lambda i: lambda p: bust(p, i))(i), (-.3, -.15, -.24), (.3, .65, .24), .0033, 4200) for i in range(3)})
MAKE = ['horse@marble', 'horse@bronze', 'lion@limestone', 'lion@marble', 'cat@limestone', 'robed@marble', 'whale@bronze', 'cat@bronze', 'horsehead@marble', 'horsehead@terra', 'bust0@marble', 'bust1@marble', 'bust2@marble', 'bust2@bronze']

# ---------------------------------------------------------------- from a function to a thin mesh
def field(f, lo, hi, h):   # f on a grid; far from the surface only a rough look
    n = np.ceil((hi - lo) / h).astype(int) + 1; g = [lo[i] + h * np.arange(n[i]) for i in range(3)]; F = np.empty(n); s = 4; ev = lambda P: np.concatenate([f(P[i:i + 200000]) for i in range(0, len(P), 200000)]); c = [np.unique(np.append(np.arange(0, m, s), m - 1)) for m in n]; C = ev(np.stack(np.meshgrid(*[g[i][c[i]] for i in range(3)], indexing='ij'), -1).reshape(-1, 3)).reshape([len(v) for v in c]); idx = [np.minimum(np.round(np.arange(m) / s).astype(int), len(c[i]) - 1) for i, m in enumerate(n)]; F = C[np.ix_(*idx)].copy(); near = np.abs(F) < h * s * 2.4; I = np.stack(np.nonzero(near), 1); F[near] = ev(np.stack([g[i][I[:, i]] for i in range(3)], 1)); return F, g
def net(F, g, h):   # a point in every cell the surface passes through, a face for every edge it cuts
    S = F < 0; n = np.array(F.shape); cell = np.zeros(n - 1, bool); acc = np.zeros(tuple(n - 1) + (3,)); cnt = np.zeros(n - 1); Q = []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3; A = np.take(F, range(0, n[a] - 1), a); B = np.take(F, range(1, n[a]), a); cut = (A < 0) != (B < 0); I = np.stack(np.nonzero(cut), 1); t = A[cut] / (A[cut] - B[cut]); p = I.astype(float); p[:, a] += t; ok = (I[:, b] > 0) & (I[:, c] > 0) & (I[:, b] < n[b] - 1) & (I[:, c] < n[c] - 1); q = []
        for db, dc in ((0, 0), (1, 0), (1, 1), (0, 1)):
            J = I.copy(); J[:, b] -= db; J[:, c] -= dc; k = (J >= 0).all(1) & (J < n - 1).all(1); np.add.at(acc, tuple(J[k].T), p[k]); np.add.at(cnt, tuple(J[k].T), 1); q.append(J)
        q = np.stack(q, 1)[ok]; fl = A[cut][ok] < 0; q[~fl] = q[~fl][:, ::-1]; Q.append(q)
    Q = np.concatenate(Q); id = -np.ones(n - 1, int); w = np.nonzero(cnt); id[w] = np.arange(len(w[0])); P = acc[w] / cnt[w][:, None]; q = id[tuple(Q.reshape(-1, 3).T)].reshape(-1, 4); return np.array([v[0] for v in g]) + P * h, np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def grad(f, P, e): return np.stack([f(P + e * np.eye(3)[i]) - f(P - e * np.eye(3)[i]) for i in range(3)], 1) / (2 * e)
def thin(P, I, tris):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], I.tolist()); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(I); m.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; e.calc_loop_triangles(); Q = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', Q); T = np.empty(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', T); return Q.reshape(-1, 3), T.reshape(-1, 3)
def carve(n):
    f, lo, hi, h, tris = FIG[n]; F, g = field(f, V(*lo), V(*hi), h); P, I = net(F, g, h); full = len(I); P, I = thin(P, I, tris)
    for _ in range(3): G = grad(f, P, h * .5); L = np.maximum((G ** 2).sum(1, keepdims=True), .2); P = P - np.clip(f(P)[:, None] * G / L, -h, h)   # back onto the surface
    N = grad(f, P, h * .9); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    if (fn * N[I[:, 0]]).sum() < 0: I = I[:, ::-1]
    s = (hi[1] - lo[1]) * .02; cav = sum((f(P + N * s * k) / (s * k)).clip(-.5, 1.5) * w for k, w in ((1, .4), (2.5, .35), (5, .25))); print(f'{n:10} {full:7} -> {len(I)} tris {len(P)} v, hollow {np.percentile(cav, [2, 50, 98]).round(2)}', flush=True); return P, N, I, cav

# ---------------------------------------------------------------- the sheet: a square of 1024 for each stuff, 0 at the top: deep in a fold, 1: out on an edge
def fractal(w, h, f, s):
    r = np.random.default_rng(s); o = np.zeros((h, w)); a = 1
    for k in range(6): n = f * 2 ** k; q = Image.fromarray((r.random((n + 1, n + 1)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC); o += a * (np.asarray(q) / 127.5 - 1); a *= .55
    return o / 2
STUFF = dict(marble=((92, 82, 70), (205, 200, 190), (236, 232, 224), .30, 0), limestone=((74, 62, 48), (178, 162, 134), (208, 194, 166), .72, 0), bronze=((26, 34, 30), (62, 50, 36), (150, 108, 62), .42, 1), terra=((70, 34, 22), (158, 92, 62), (190, 122, 88), .8, 0)); SQ = {k: (i % 2, i // 2) for i, k in enumerate(STUFF)}
def paint():
    S = 1024; col = np.zeros((S, S, 4), np.uint8); nr = np.zeros((S, S, 4), np.uint8); h = S // 2
    for i, (k, (a, b, c, ro, me)) in enumerate(STUFF.items()):
        y = np.linspace(0, 1, h)[:, None]; g = fractal(h, h, 4, i); v = np.abs(fractal(h, h, 3, i + 9)); a, b, c = V(*a), V(*b), V(*c); t = (y + .1 * g).clip(0, 1)[..., None]; q = np.where(t < .5, a + (b - a) * np.sqrt(t * 2), b + (c - b) * (t * 2 - 1)); q = q * (1 + .06 * g[..., None])
        if k == 'marble': q = q - (np.exp(-(v / .035) ** 2) * 26)[..., None] * V(1, .95, .85)
        if k == 'limestone': q = q * (1 - .12 * (fractal(h, h, 40, 3) > .5))[..., None]
        x0, y0 = SQ[k][0] * h, SQ[k][1] * h; col[y0:y0 + h, x0:x0 + h, :3] = q.clip(0, 255); col[y0:y0 + h, x0:x0 + h, 3] = 255; r = (ro + .25 * (1 - y) * (1 - ro) + .08 * g).clip(.1, 1); nr[y0:y0 + h, x0:x0 + h] = np.stack([r * 0 + 128, r * 0 + 128, r * 255, r * 0 + 64 + 191 * me], -1).astype(np.uint8)
    C, R = Image.fromarray(col, 'RGBA'), Image.fromarray(nr, 'RGBA'); os.makedirs(OUT, exist_ok=True)
    for s in (2048, 1024, 512):   # the picture has to be as large as its name says: squeeze.js lays it in a stack of sheets of just that size. (There is nothing finer than 1024 in it, so the large one is only the same picture drawn larger, 34 KB.) The game asks for the relief at 1024 and no other
        C.resize((s, s), Image.LANCZOS).save(f'{OUT}/p_statues0.{s}.webp', quality=82, method=5, exact=True)
        if s == 1024: R.resize((s, s), Image.LANCZOS).save(f'{OUT}/p_statues0.{s}.nr.webp', quality=82, method=5, exact=True, alpha_quality=20)
    return col
if __name__ == '__main__':
    col = paint(); want = sys.argv[2:]; got = {}; os.makedirs(f'{WORK}/props', exist_ok=True)
    for nm in MAKE:
        n, k = nm.split('@')
        if want and n not in want: continue
        if n not in got: got[n] = carve(n)
        P, N, I, cav = got[n]; s = np.ptp(P[:, 1]); u = .5 + .46 * np.sin((P[:, 0] * .8 + P[:, 2] * .9 + P[:, 1] * .5) / s * 3.2); v = np.clip((cav - .35) / .75, .03, .97); q = SQ[k]; U = np.stack([(q[0] + .02 + u * .96) / 2, (q[1] + .02 + v * .96) / 2], 1); px = (U * 1024).astype(int).clip(0, 1023); C = (col[px[:, 1], px[:, 0], :3] / 255.) ** 2.2
        np.savez(f'{WORK}/props/{nm}.npz', P=P, N=N, U=U, I=I, C=C, L=np.zeros(len(P), int), page='statues')
