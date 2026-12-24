"""The goats' chariot: a cradle of carved oak like the Oseberg wagon's, cut open behind, on two wheels, with the long pole and the yoke of the
rock carvings. Origin on the ground under the middle of the axle, +Z forward.      python -I chariot.py <raw dir>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from out import Raw
from bits import *
RAW = sys.argv[1]; AX, TR, FL = .80, 1.02, .98; HIDE = paint(0x57483c, .8); LIGHT = tone(1.05, 1.08, .95, .78)
# ---- the cradle: one wall round three sides, leaning out a little, high in front and low at the back where he steps up
def wall(u):
    """u -1..1 round the wall, from the back on the left to the back on the right -> foot, outward, height"""
    a = abs(u); s = np.sign(u) if u else 1; w = .60
    if a > .42: z = .36 - (a - .42) / .58 * 1.14; x = w; n = V(1, 0, 0)
    else: t = a / .42 * math.pi / 2; x = w * math.sin(t) ** .72; z = .36 + .42 * math.cos(t) ** .8; n = unit(V(math.sin(t), 0, math.cos(t)))
    h = .40 + .66 * (1 - np.clip((a - .30) / .70, 0, 1)) ** 1.25; return V(-s * x, FL, z), n * [-s, 1, 1], h
U = np.r_[np.linspace(-1, -.42, 7), np.linspace(-.36, .36, 13), np.linspace(.42, 1, 7)]; out, inn, top = [], [], []
for u in U: f, n, h = wall(u); lean = .14; out.append([f + n * (lean * t * t + .028) + V(0, h * t - .10 * (1 - t), 0) for t in (0, .33, .66, 1)]); inn.append([f + n * (lean * t * t) + V(0, h * t - .02, 0) for t in (0, .5, 1)]); top.append(f + n * (lean + .014) + V(0, h, 0))
def sheet(P, lay, tint, two=False, uvs=1.):
    P = np.array(P); n, k = P.shape[:2]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, 1], axis=0), axis=1))]; e = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P.mean(0), axis=0), axis=1))]; m = TILE[lay]; uv = np.stack([np.repeat(e[None], n, 0) / m, np.repeat(d[:, None], k, 1) / m], -1) * uvs; t = [q for i in range(n - 1) for j in range(k - 1) for q in ((i * k + j, i * k + j + 1, (i + 1) * k + j + 1), (i * k + j, (i + 1) * k + j + 1, (i + 1) * k + j))]; v = P.reshape(-1, 3); t = np.array(t); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); nn = np.zeros_like(v); [np.add.at(nn, t[:, i], fn) for i in range(3)]; return Mesh(v, nn, uv.reshape(-1, 2), t, lay, tint)
def turn(M): return M.copy(n=-M.n, t=M.t[:, ::-1])
S = sheet(out, CARVE, LIGHT); mid = len(U) // 2; flip = S.n[mid * 4][2] < 0; body = [turn(S) if flip else S]; I_ = sheet(inn, PLANKS, OAK); body.append(I_ if flip else turn(I_)); T_ = smooth(top, 2); body.append(tube(T_, .034, 7, TIMBER, DARK)); body.append(tube(smooth([p[0] + V(0, .02, 0) for p in out], 2), .036, 6, TIMBER, DARK))
for u in (-.97, -.70, -.42, .42, .70, .97): f, n, h = wall(u); body.append(tube([f + n * .05 + V(0, -.1, 0), f + n * .085 + V(0, h * .5, 0), f + n * .19 + V(0, h + .01, 0)], [.034, .030, .026], 6, TIMBER, OAK)); body += [lathe([(0, .016), (.020, .010), (.026, 0)], 7, IRON, IRONT).rot(look(n)).at(*(f + n * (.105 if k < .5 else .175) + V(0, h * k, 0))) for k in (.3, .8)]
# floor, on the trestles; a beast's head at either front corner looks out over the goats
body += [box(1.16, .05, .20, PLANKS, OAK, bev=.008, grain=0).at(0, FL - .03, z) for z in np.arange(-.68, .62, .205)] + [box(1.2, .10, .10, TIMBER, OAK, bev=.02).at(0, FL - .10, z) for z in (-.62, .42)]
for s in (-1, 1): f, n, h = wall(s * .33); q = f + n * .15 + V(0, h, 0); body.append(beast(.30, LIGHT, curl=False).rot(rotY(-s * .30)).at(q[0], q[1] - .12, q[2] - .02))
# trestle under it, carved, and the axle
for s in (-1, 1): body += [prism([(-.40, 0), (.40, 0), (.30, .16), (.12, .16), (0, .06), (-.12, .16), (-.30, .16)], -.035, .035, TIMBER, OAK).rot(rotZ(math.pi / 2) @ rotY(math.pi / 2)).at(s * .46, AX - .03, 0)]
body += [cyl(.062, 2 * TR + .26, seg=10, lay=TIMBER, tint=DARK).rot(rotZ(-math.pi / 2)).at(-TR - .13, AX, 0)] + [cyl(.022, .20, seg=6, lay=IRON, tint=IRONT).at(s * (TR + .115), AX - .10, 0) for s in (-1, 1)] + [cyl(.072, .06, seg=10, lay=IRON, tint=IRONT).rot(rotZ(-math.pi / 2)).at(s * .70 - .03, AX, 0) for s in (-1, 1)]
# the ox hide, lashed over the front
H = [];
for u in np.linspace(-.40, .40, 11): f, n, h = wall(u); e = 1 - (abs(u) / .40) ** 3; w = .03 * math.sin(u * 23) + .02 * math.sin(u * 51); H.append([f + n * (-.03) + V(0, h - .16 * e, 0), f + n * .11 + V(0, h + .035, 0), f + n * .205 + V(0, h - .02, 0), f + n * .19 + V(0, h * .62, 0), f + n * (.15 + w) + V(0, h * (.10 + .30 * (1 - e)) + w * 2 + .06, 0)])
Hd = sheet(H, FUR, HIDE, uvs=.8); Hd = turn(Hd) if Hd.n[5 * 5 + 3][2] < 0 else Hd; body.append(Hd)
for u in np.linspace(-.38, .38, 9): f, n, h = wall(u); body.append(tube([f + n * .215 + V(.03, h - .10, 0), f + n * .19 + V(0, h + .05, 0), f + n * .07 + V(-.03, h - .06, 0)], .009, 4, LEATHER, tone(.7), caps=False))
# pole: out from under the floor, up between the goats; the bar the traces are tied to
Y0 = V(0, 1.80, 3.72); pole = smooth([(0, AX + .03, -.45), (0, AX + .04, .5), (0, 1.00, 1.4), (0, 1.42, 2.6), (0, 1.74, 3.6), (0, 1.86, 4.1), (0, 2.06, 4.42)], 4); body += [tube(pole, np.linspace(.060, .036, len(pole)), 8, TIMBER, OAK), beam((-.50, AX - .02, 1.05), (.50, AX - .02, 1.05), .07, .07, TIMBER, DARK), tube([(0, AX + .03, .98), (0, AX - .07, 1.05), (0, AX + .08, 1.12)], .014, 5, IRON, IRONT)] + [tube([(s * .22 + .05 * math.cos(a), AX - .02 + .05 * math.sin(a), 1.05) for a in np.linspace(0, 6.283, 9)], .011, 4, IRON, IRONT, caps=False) for s in (-1, 1)]
body += [lump(.05, 3, IRON, BRONZE, (.9, .9, 1.2), 1).at(0, 2.08, 4.45)]
for s in (-1, 1): # rings and plates of iron, and hooks where a shield would hang
    body += [box(.012, .10, 1.0, IRON, IRONT, bev=.003).at(s * .625, FL - .05, -.18)]
# ---- the wheel: broad felloes in six pieces, spokes tapering, an iron tyre with studs
def rock_wheel(r=AX):
    o = []; a = np.linspace(0, 2 * math.pi, 31); o.append(lathe([(r * .80, -.038), (r * .955, -.045), (r * .955, .045), (r * .80, .038), (r * .80, -.038)], 30, TIMBER, OAK, sharp=30)); o.append(lathe([(r * .945, -.050), (r, -.046), (r, .046), (r * .945, .050)], 30, IRON, IRONT, sharp=30)); o.append(lathe([(0, -.17), (.055, -.17), (.075, -.15), (.085, -.11), (.13, -.07), (.14, 0), (.13, .07), (.085, .11), (.075, .15), (.055, .17), (0, .17)], 14, TIMBER, LIGHT, sharp=50)); o += [lathe([(.080, y - .014), (.092, y - .010), (.092, y + .010), (.080, y + .014)], 14, IRON, IRONT, sharp=60) for y in (-.125, .125)]
    for i in range(10): q = i / 10 * 2 * math.pi; o.append(lathe([(.040, .10), (.024, .22), (.026, .42), (.036, r * .81)], 7, TIMBER, LIGHT, sharp=80).rot(rotX(math.pi / 2)).rot(rotY(q)))
    for i in range(12): q = (i + .5) / 12 * 2 * math.pi; o += [lathe([(0, .012), (.016, .006), (.020, 0)], 5, IRON, IRONT).scale((1, sg, 1)).at(math.sin(q) * r * .875, sg * .042, math.cos(q) * r * .875) for sg in (1, -1)]
    return join(o).rot(rotZ(-math.pi / 2))
# ---- the yoke, round its own middle: a carved beam that dips over each neck
P = smooth([(-1.16, .10, -.02), (-1.02, .02, 0), (-.74, .13, .02), (-.44, .02, 0), (0, .05, 0), (.44, .02, 0), (.74, .13, .02), (1.02, .02, 0), (1.16, .10, -.02)], 4); u = np.linspace(-1, 1, len(P)); yoke = [tube(P, .048 + .012 * np.cos(u * 9.4), 8, TIMBER, LIGHT), tube([(math.cos(a) * .075, .03 + math.sin(a) * .085, 0) for a in np.linspace(0, 6.283, 11)], .016, 5, IRON, IRONT, caps=False)] + [tube([(s * .10 * 0 + math.cos(a) * .062, .035 + math.sin(a) * .062, z) for a in np.linspace(0, 12.56, 19)], .011, 4, LEATHER, tone(.7), caps=False) for s, z in ((1, .035), (1, -.035))]
for s in (-1, 1):
    yoke += [box(.40, .05, .16, LEATHER, tone(.8), bev=.02).at(s * .74, .055, .02)] + [tube([(s * .74 + e * .25, .06, 0), (s * .74 + e * .30, -.18, .02), (s * .74 + e * .30, -.42, .04)], [.018, .016, .013], 5, LEATHER, tone(.7), caps=False) for e in (-1, 1)] + [tube([(s * x + .036 * math.cos(a), .13 + .036 * math.sin(a), .0) for a in np.linspace(0, 6.283, 9)], .009, 4, IRON, BRONZE, caps=False) for x in (.50, .98)]
R = Raw('chariot'); parts = dict(body=wrapuv(join(body)), wheel=wrapuv(rock_wheel()), yoke=wrapuv(join(yoke)))
for n, m in parts.items(): R.world(n, m, .30 + .70 * np.clip(openness(Rays(m.v, m.t), m.v, m.n, 48, .7, .01, t=m.t) * 1.15, 0, 1))
R.man['extra'] = dict(axle=AX, track=TR, yoke=[float(x) for x in Y0], stand=[0, FL, -.06], goats=[.74, 0, 3.35]); R.write(RAW)
