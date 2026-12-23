"""The Serpent that lies round the world: its head (as one blunt old eel's skull, fourteen metres), the lower jaw on its hinge, and one loose scale.
The body has no model: js/serpent.js grows it along a curve. Marks on every corner for the shader (mat): what it is (0 skin, 1 mouth, 2 tooth, 3 shell,
4 weed, 5 eye), how strongly it is scaled, how far weed swings.  Origin at the nape, +Z to the snout.   python -I serpent.py <raw dir>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from out import Raw
from sdf import *
RAW = sys.argv[1]; rng = np.random.default_rng(5); HG = V(0, -.70, 1.9); EYE = V(3.02, 1.62, 7.1); ER = .98
def lip(z, x=0): return -.95 + .34 * np.sin((z - 1.5) * .42) - .22 * np.clip((z - 9) / 4, 0, 1) ** 2 + .05 * np.abs(x) - .5 * np.clip((3.4 - z) / 2.0, 0, 1) ** 2
def chain(P, pts, r, k=None):
    pts = smooth(pts, 4); d = np.full(len(P), -9.); u = np.linspace(0, 1, len(pts)); r = np.interp(u, np.linspace(0, 1, len(np.atleast_1d(r))), np.atleast_1d(r))
    for a, b, x, y in zip(pts[:-1], pts[1:], r[:-1], r[1:]): d = np.maximum(d, cap(P, a, b, x, y))
    return d
def curl(c, r, s, turns=1.25, a0=0., y=0): a = np.linspace(0, turns * 6.283, 16); return [c + V(y * t * s, math.sin(a0 + q) * r * (1 - .72 * t), math.cos(a0 + q) * r * (1 - .72 * t)) for q, t in zip(a, np.linspace(0, 1, 16))]
C_ = .125
U = Field((-5.4, -4.0, -2.0), (5.4, 5.0, 13.6), C_); P = U.P; ax = P * [1, 1, 1]
U.add(cap(P, (0, -.1, -3.5), (0, .2, 2.0), 3.55, 3.7), .8); U.add(egg(P, (0, .55, 3.4), (4.15, 3.0, 4.6)), 1.0); U.add(egg(P, (0, .25, 8.4), (3.55, 2.35, 4.5)), 1.2); U.add(egg(P, (0, .15, 10.7), (2.85, 1.75, 2.35)), .9)
for s in (1, -1):
    U.add(egg(P, (s * 3.0, -.3, 2.6), (1.75, 2.2, 2.7)), .7); U.add(chain(P, [(s * 1.15, 1.75, 11.6), (s * 1.9, 2.25, 9.6), (s * 2.75, 2.75, 7.4), (s * 3.15, 2.70, 5.4), (s * 3.35, 2.1, 3.7)], [.35, .55, .74, .70, .5]), .35)
    U.add(chain(P, [V(s * 3.35, 2.1, 3.7)] + curl(V(s * 3.95, 1.45, 3.1), .95, s, 1.3, .9, .12), [.48, .34, .16]), .16); U.add(chain(P, [(s * 3.2, .55, 8.4), (s * 3.85, .45, 6.6), (s * 4.15, -.05, 4.6), (s * 4.2, -.6, 2.6)], [.22, .34, .36, .2]), .3)
    U.add(chain(P, [(s * 1.05, 1.35, 11.7), (s * 1.25, 1.62, 12.35), (s * 1.45, 1.62, 12.8)], [.42, .34, .30]), .2); U.cut(cap(P, (s * 1.25, 1.6, 12.4), (s * 1.6, 1.68, 13.2), .16, .2), .05); U.cut(egg(P, EYE * [s, 1, 1], (1.25, 1.02, 1.25)), .30)
U.add(chain(P, [(0, 2.35, 11.2), (0, 2.75, 8.5), (0, 3.55, 5.0), (0, 3.6, 1.5), (0, 3.45, -2.4)], [.2, .34, .42, .40, .38]), .4)
mouth = egg(P, (0, -1.7, 7.7), (2.75, 1.75, 5.1)); L = lip(P[:, 2], P[:, 0]); roof = mouth
U.D = np.where(P[:, 2] > 1.2, np.minimum(U.D, (P[:, 1] - L) * .9), U.D); U.D = np.where((P[:, 2] <= 1.2) & (P[:, 2] > -.2), np.minimum(U.D, np.maximum((P[:, 1] - L) * .9, (1.2 - P[:, 2]) * 1.5)), U.D); U.cut(mouth, .25)
lp = chain(P, [(s_, lip(z, s_) + .10, z) for s_, z in [(-3.75, 3.4), (-3.72, 5.2), (-3.42, 7.6), (-2.85, 9.9), (-1.7, 11.9), (0, 12.6), (1.7, 11.9), (2.85, 9.9), (3.42, 7.6), (3.72, 5.2), (3.75, 3.4)]], .30); U.add(lp, .22)
N = fbm3(P * .55, 4); U.D += N * .20 + .05 * fbm3(P * 1.7, 9)
# the scars of an old rope, wound twice round the snout, and a deep nick in the brow
def ropes(P, up): return [chain(P, [(math.cos(a) * w, y0 + math.sin(a) * h, z + .5 * math.cos(a + 1)) for a in np.linspace(*((-.2, 3.34) if up else (3.0, 6.42)), 11)], .20) for w, h, y0, z in (((3.35, 2.62, .05, 9.5), (3.0, 2.28, .05, 10.7)) if up else ((3.35, 2.45, -1.3, 8.9), (3.05, 2.2, -1.3, 10.2)))]
scar = np.max(ropes(P, True), 0); tw = np.abs(((np.arctan2(P[:, 1], P[:, 0]) * 9 + P[:, 2] * 2.6) % 1) - .5); U.cut(scar + .16, .2); U.add(np.minimum(scar, .4) - .05 - .07 * tw, .06); U.cut(chain(P, [(1.5, 3.9, 6.5), (2.6, 3.7, 7.4), (3.9, 2.7, 8.0)], .26), .12)
# ---- the lower jaw, longer than the upper: it shuts outside it
W_ = Field((-5.0, -5.4, -1.2), (5.0, 1.2, 14.6), C_); Q = W_.P; W_.add(egg(Q, (0, -1.7, 7.9), (3.65, 1.75, 5.7)), .5); W_.add(egg(Q, (0, -1.75, 11.6), (2.35, 1.35, 2.2)), .8)
for s in (1, -1): W_.add(cap(Q, (s * 2.9, -1.0, 1.7), (s * 2.95, -1.7, 6.2), 1.15, 1.0), .7); W_.add(chain(Q, [(s * 2.6, -2.7, 3.4), (s * 2.2, -3.2, 7.5), (s * 1.2, -2.95, 11.8)], [.3, .5, .4]), .5)
W_.D = np.minimum(W_.D, (lip(Q[:, 2], Q[:, 0]) - .10 - Q[:, 1]) * .9); W_.cut(egg(Q, (0, -.95, 7.7), (2.75, 1.55, 5.1)), .25); W_.cut(cap(Q, (0, -.6, -2), (0, -1.0, 4), 2.1, 2.0), .5); W_.add(chain(Q, [(s_, lip(z, s_) - .24, z) for s_, z in [(-3.6, 3.4), (-3.7, 5.2), (-3.5, 7.6), (-3.0, 9.9), (-1.95, 12.2), (0, 13.2), (1.95, 12.2), (3.0, 9.9), (3.5, 7.6), (3.7, 5.2), (3.6, 3.4)]], .30), .22)
W_.add(chain(Q, [(0, -2.35, 1.5), (0, -2.05, 5.0), (0, -1.85, 8.6), (0, -1.75, 10.6)], [.7, .95, .75, .3]), .3); W_.D += fbm3(Q * .55, 14) * .16 + .05 * fbm3(Q * 1.7, 9); sc2 = np.max(ropes(Q, False), 0); tw = np.abs(((np.arctan2(Q[:, 1] + 1.3, Q[:, 0]) * 9 + Q[:, 2] * 2.6) % 1) - .5); W_.cut(sc2 + .16, .2); W_.add(np.minimum(sc2, .4) - .05 - .07 * tw, .06)
# ---- to triangles, with colour by where it lies
DARK, MID, PALE, FLESH, SCAR = (np.array(c) for c in ([.020, .036, .038], [.040, .078, .074], [.20, .23, .17], [.115, .060, .062], [.21, .22, .185]))
def part(F, n, jaw):
    v, nn, t = F.skin(); keep = v[t].min(1)[:, 2] > F.lo[2] + .3; t = t[keep]; a, b = thin(v, t, n); tr = cKDTree(v); q = tr.query(a, k=3)[1]; na = unit(nn[q].mean(1) + .35 * normals(a, b)); h = hollow(v, nn, t, 5)[q].mean(1); D = F.P; fi = cKDTree(D[np.abs(F.D) < .3]); near = np.flatnonzero(np.abs(F.D) < .3); pi = near[fi.query(a)[1]]
    sc = np.clip(((scar if not jaw else sc2)[pi] + .10) / .12, 0, 1); inm = np.clip(((roof[pi] if not jaw else egg(a, (0, -.95, 7.7), (2.75, 1.6, 5.1))) + .28) / .22, 0, 1) * (np.sign(a[:, 1] * 0 + (-1 if not jaw else 1)) * na[:, 1] > -.55); back = np.clip((2.4 - a[:, 2]) / 1.2, 0, 1) * (np.abs(a[:, 0]) < 2.6) * (a[:, 1] < 0) * (na[:, 1] * (1 if jaw else -1) > .2); inm = np.maximum(inm, back)
    belly = np.clip((-na[:, 1] - .05) * 1.3 + (-.8 - a[:, 1]) * .22, 0, 1); m = fbm3(a * .5, 21); m2 = fbm3(a * 1.6, 23); c = DARK + (MID - DARK) * np.clip(.45 + m * 1.6 + m2 * .6, 0, 1)[:, None]; c = c + (PALE - c) * (belly * .62)[:, None]; c = c + (SCAR - c) * (sc * .85)[:, None]; wn = np.clip(.5 + m2, 0, 1)[:, None]; c = c + (FLESH * (.6 + .6 * wn) - c) * inm[:, None]; c *= np.clip(1 - h * 5, .55, 1.3)[:, None]
    lipd = np.abs(a[:, 1] - lip(a[:, 2], a[:, 0])); st = np.clip((lipd - .35) / .9, 0, 1) * (1 - sc) * (1 - inm) * np.clip((12.4 - a[:, 2]) / 3.5, .0, 1); eyed = np.minimum(np.linalg.norm(a - EYE, axis=1), np.linalg.norm(a - EYE * [-1, 1, 1], axis=1)); st *= np.clip((eyed - 1.2) / .8, 0, 1)
    uv = np.column_stack([np.arctan2(a[:, 0], (a[:, 1] + .6) * (-1 if jaw else 1)) * 3.7, a[:, 2]]); kind = np.where(inm > .5, 1, 0); return dict(v=a, n=na, t=b, c=c, uv=uv, kind=kind, st=st, sw=np.zeros(len(a)))
def solid(M, kind, col, st=0, sw=None): k = len(M.v); col = np.asarray(col, float); return dict(v=M.v, n=M.n, t=M.t, c=np.broadcast_to(col, (k, 3)).copy(), uv=M.uv * 0 + 1, kind=np.full(k, kind), st=np.full(k, float(st)), sw=np.zeros(k) if sw is None else sw)
def tooth(p, d, L, r, bend): pts = [p - d * r * 1.2, p + d * L * .35 + bend * L * .06, p + d * L * .72 + bend * L * .02, p + d * L - bend * L * .16]; T_ = tube(smooth(pts, 2), np.interp(np.linspace(0, 1, 7), [0, .25, .7, 1], [r, r * .92, r * .5, r * .06]), 6, caps=False); g = np.clip((T_.v - p) @ d / L, 0, 1)[:, None]; return solid(T_, 2, np.array([.20, .155, .095]) * (1 - g) + np.array([.50, .47, .36]) * g)
up, lo = part(U, 17500, False), part(W_, 8200, True); UP_, LO_ = [up], [lo]
def rimpt(z, jaw): w = np.interp(z, [3.4, 5.2, 7.6, 9.9, 11.9, 12.6] if not jaw else [3.4, 5.2, 7.6, 9.9, 12.2, 13.2], [3.7, 3.7, 3.40, 2.8, 1.7, .4] if not jaw else [3.55, 3.65, 3.45, 2.95, 1.9, .5]); return w
for s in (1, -1):
    for i, z in enumerate(np.linspace(4.4, 12.3, 12)): w = rimpt(z, 0) - .30; L_ = rng.uniform(.5, 1.0) * (1.75 if i in (8, 10) else 1); UP_.append(tooth(V(s * w, lip(z, w) + .10, z), unit(V(s * .10, -1, .10 + rng.normal() * .06)), L_, .10 + L_ * .085, V(0, 0, 1)))
    for i, z in enumerate(np.linspace(4.9, 12.9, 11)): w = rimpt(z, 1) - .12; L_ = rng.uniform(.6, 1.1) * (2.1 if i in (7, 9) else 1); LO_.append(tooth(V(s * w, lip(z, w) - .24, z), unit(V(s * .16, 1, .08 + rng.normal() * .06)), L_, .11 + L_ * .08, V(s * .8, 0, .6)))
    m = solid(lathe([(.001 if q == 0 else math.sin(q) * ER, math.cos(q) * ER) for q in np.linspace(0, 2.1, 9)], 20).rot(rotZ(-s * math.pi / 2 * .80)).rot(rotY(-s * .42)).at(*(EYE * [s, 1, 1])), 5, (.5, .5, .5)); m['sw'][:] = 1 if s < 0 else 0; UP_.append(m)
# shells and weed, thick on the brow and nape, where the head is seldom in the light
def grow(dst, src, n, cond, seed):
    g = np.random.default_rng(seed); I = np.flatnonzero(cond(src['v'], src['n']) & (src['kind'] == 0)); cs = src['v'][g.choice(I, 9)]
    for _ in range(n):
        c = cs[g.integers(len(cs))]; j = I[((src['v'][I] - c - g.normal(size=3) * .55) ** 2).sum(1).argmin()]; p, d = src['v'][j], src['n'][j]; r = g.uniform(.10, .26); M = lathe([(r, -.05), (r * .72, r * .7), (r * .42, r * .95), (r * .30, r * .55), (0, r * .4)], 7, sharp=70).rot(look(d, (.1, .9, .3)) @ rotX(math.pi / 2)).at(*p); dst.append(solid(M, 3, np.array([.34, .33, .28]) * g.uniform(.45, 1.0)))
def weed(dst, src, n, cond, seed, L0=1.6):
    g = np.random.default_rng(seed); I = np.flatnonzero(cond(src['v'], src['n']) & (src['kind'] == 0)); cs = src['v'][g.choice(I, 7)]
    for _ in range(n):
        c = cs[g.integers(len(cs))]; j = I[((src['v'][I] - c - g.normal(size=3) * .5) ** 2).sum(1).argmin()]; p, d = src['v'][j], src['n'][j]; L_ = L0 * g.uniform(.5, 1.3); out = unit(d + V(0, -.5, -.4)); e = unit(np.cross(out, V(0, 1, .2) + g.normal(size=3) * .4)); w = g.uniform(.07, .16); rows, sw = [], []
        for u in np.linspace(0, 1, 6): c_ = p + out * L_ * .32 * (1 - (1 - u) ** 2) + V(0, -1, 0) * L_ * u ** 1.5 * .9 + e * .10 * math.sin(u * 9); k = w * (1 - u ** 3 * .8) * (1 + .3 * math.sin(u * 17)); rows.append(np.array([c_ - e * k, c_ + e * k])); sw += [u, u]
        M = loft(rows, closed=False, sharp=180, two=True); k = len(M.v); q = cKDTree(np.vstack(rows)).query(M.v)[1]; dst.append(solid(M, 4, np.array([[.052, .058, .020], [.075, .050, .020], [.030, .048, .026]][g.integers(3)]) * g.uniform(.7, 1.3), 0, np.array(sw)[q]))
top = lambda v, n: (n[:, 1] > .1) & (v[:, 2] < 9.5) & (np.linalg.norm(np.abs(v) - EYE, axis=1) > 1.7); grow(UP_, up, 46, top, 3); grow(LO_, lo, 24, lambda v, n: (n[:, 1] < .2) & (v[:, 2] > 3), 8); weed(UP_, up, 26, lambda v, n: top(v, n) & (n[:, 1] < .8), 6); weed(LO_, lo, 26, lambda v, n: (n[:, 1] < -.05) & (v[:, 2] > 3), 9, 2.3)
def merge(L): o, A = 0, {k: [] for k in L[0]}; [([A[k].append(np.asarray(m[k]) + (o_ if k == 't' else 0)) for k in m]) for m, o_ in zip(L, np.r_[0, np.cumsum([len(m['v']) for m in L])[:-1]].astype(int))]; return {k: np.concatenate(v) for k, v in A.items()}
R = Raw('serpent'); u_, l_ = merge(UP_), merge(LO_); allv = np.vstack([up['v'], lo['v']]); allt = np.vstack([up['t'], lo['t'] + len(up['v'])]); wide = Rays(allv, allt); own = {0: Rays(up['v'], up['t']), 1: Rays(lo['v'], lo['t'])}
for i, (nm, m, at0) in enumerate((('head', u_, V(0, 0, 0)), ('jaw', l_, HG))):
    ao = openness(own[i], m['v'] + m['n'] * .04, m['n'], 48, 3.2, .05); ao = np.where(m['kind'] == 4, np.maximum(ao, .6), ao); R.mesh(nm, m['v'] - at0, m['n'], (m['uv'] + 24) , np.column_stack([np.clip(np.sqrt(m['c']), 0, 1), .15 + .85 * np.clip(ao * 1.2, 0, 1)]), m['t'], np.column_stack([m['kind'], m['st'] * 255, m['sw'] * 255, m['kind'] * 0]), tiles=64)
# ---- a loose scale: a shield of horn as long as a man, cupped, ridged
g = 13; X, Y = np.meshgrid(np.linspace(-1, 1, g), np.linspace(-1, 1, g)); wd = np.sqrt(np.clip(1 - np.clip(Y, 0, 1) ** 2.6, 0, 1)) * (1 - .22 * np.clip(-Y, 0, 1)); PX = X * wd * .95; PY = Y * 1.15; H = .34 * (1 - (X * .95) ** 2 * .8) - .20 * Y ** 2 + .10 * np.exp(-(X * 6) ** 2) + .02 * np.cos((Y * 1.0 + X * X) * 19); f_ = np.stack([PX, PY, H], -1).reshape(-1, 3); b_ = np.stack([PX, PY, H - .16 * np.clip(1.15 - X ** 2 - Y ** 2 * .7, .15, 1)], -1).reshape(-1, 3); t = [q for i in range(g - 1) for j in range(g - 1) for q in ((i * g + j, i * g + j + 1, (i + 1) * g + j + 1), (i * g + j, (i + 1) * g + j + 1, (i + 1) * g + j))]; t = np.array(t); v = np.vstack([f_, b_]); T_ = np.vstack([t, t[:, ::-1] + g * g]); n = normals(v, T_); e = np.clip(np.maximum(np.abs(X), np.abs(Y)) * 1.6 - .9, 0, 1).reshape(-1); c = np.array([.030, .055, .052]) + np.array([.12, .125, .085]) * e[:, None] ** 2; c = np.vstack([c, c * .5 + .02]); R.mesh('scale', v, n, np.column_stack([v[:, 0], v[:, 1]]) + 24, np.column_stack([np.sqrt(c), np.r_[np.ones(g * g), np.full(g * g, .5)]]), T_, np.column_stack([np.full(len(v), 2), v[:, 0] * 0, v[:, 0] * 0, v[:, 0] * 0]), tiles=64)
def onskin(p): p = np.array(p, float); j = ((up['v'] - p) ** 2).sum(1).argmin(); return [round(float(x), 3) for x in (*up['v'][j], *up['n'][j])]
R.man['extra'] = dict(hinge=list(HG), eye=list(EYE), er=ER, plates=[onskin(p) for p in ((1.5, 3.4, 5.2), (-1.7, 3.4, 4.4), (4.4, .9, 4.6), (-4.4, .6, 4.9), (.9, 3.3, 8.6), (-1.0, 2.8, 9.3), (2.0, 3.6, 1.6), (-2.2, 3.4, 1.2))]); R.write(RAW)
