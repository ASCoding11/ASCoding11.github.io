"""The hard-surface kit the rigs, machines and props are modelled with. No Blender scene: everything is built straight into
arrays, so every plate has exact bevels, exact normals and clean topology, and the same script gives the far-away copy
(DETAIL = 1) by asking for fewer points. Metres, +Y up, +Z forward, +X = the wearer's left.

A *surface* turns (angle in degrees, distance along the axis) into a point. A *panel* is an outline drawn on a surface,
raised, bevelled and filled. A *plate* is a group of parts that moves as one (it becomes a bone in the game). A *rig* is a
set of plates."""
import json, math
import numpy as np
import shapely, shapely.ops
from shapely.geometry import Polygon, LineString, MultiPolygon
from scipy.interpolate import PchipInterpolator, CubicSpline
import bpy                                   # Blender as a module: only its triangulator is used
from mathutils.geometry import delaunay_2d_cdt
from mathutils import Vector

# paint zones: which row of the material table in js/rig.js a part uses
SHELL, UNDER, TRIM, STEEL, BRASS, RUBBER, GLASS, LENS, SPARK, IRON, PATCH, STRAP, COPPER, DARK, CHARGE, WHITE, RIM = range(17)   # RIM: trim that shows for two or three millimetres round a plate
DETAIL = 0                                   # 0 near, 1 far
SCALE = 1.                                   # how big the thing is next to a suit: every tolerance grows with it


def V(*a): return np.array(a if len(a) > 1 else a[0], float)
def unit(v): v = np.asarray(v, float); return v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))
def ease(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def tol(): return (.0006, .0022)[DETAIL] * SCALE


def frame(o, y=(0, 1, 0), z=(0, 0, 1)):
    """A 3x4 frame: columns x, y, z, origin. y is exact, z is made square to it."""
    y = unit(V(y)); z = V(z); z = unit(z - y * y.dot(z)); x = np.cross(y, z); return np.column_stack([x, y, z, V(o)])
def put(F, p): return np.asarray(p, float) @ F[:, :3].T + F[:, 3]
def turn(F, n): return np.asarray(n, float) @ F[:, :3].T
def rot(axis, deg):
    a = unit(V(axis)); t = math.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K


# ---------------------------------------------------------------- meshes
class Mesh:
    __slots__ = ('v', 'n', 'uv', 'z', 'e', 't')
    def __init__(s, v, n, uv, z, e, t):
        k = len(v); s.v = np.asarray(v, float).reshape(-1, 3); s.n = unit(np.asarray(n, float).reshape(-1, 3)); s.uv = np.asarray(uv, float).reshape(-1, 2)
        s.z = np.full(k, z) if np.isscalar(z) else np.asarray(z); s.e = np.full(k, e, float) if np.isscalar(e) else np.asarray(e, float); s.t = np.asarray(t, int).reshape(-1, 3)
    def move(s, F): return Mesh(put(F, s.v), turn(F, s.n), s.uv, s.z, s.e, s.t)
    def spin(s, R, about=(0, 0, 0)): o = V(about); return Mesh((s.v - o) @ R.T + o, s.n @ R.T, s.uv, s.z, s.e, s.t)
    def shift(s, d): return Mesh(s.v + V(d), s.n, s.uv, s.z, s.e, s.t)
    def scale(s, k): k = np.broadcast_to(V(k) if not np.isscalar(k) else k, 3); return Mesh(s.v * k, s.n / k, s.uv, s.z, s.e, s.t if np.prod(k) > 0 else s.t[:, ::-1])
    def mirror(s): return Mesh(s.v * [-1, 1, 1], s.n * [-1, 1, 1], s.uv, s.z, s.e, s.t[:, ::-1])
    def zone(s, z): return Mesh(s.v, s.n, s.uv, z, s.e, s.t)


def join(ms):
    ms = [m for m in ms if m is not None and len(m.v)]
    if not ms: return None
    off = np.cumsum([0] + [len(m.v) for m in ms])
    return Mesh(np.concatenate([m.v for m in ms]), np.concatenate([m.n for m in ms]), np.concatenate([m.uv for m in ms]), np.concatenate([m.z for m in ms]), np.concatenate([m.e for m in ms]), np.concatenate([m.t + o for m, o in zip(ms, off)]))


# ---------------------------------------------------------------- surfaces
class Surf:
    """(q0, q1) -> point. scale(q) says how many metres one unit of each is at q."""
    def at(s, q, h=0.):
        """Points raised h (number or array) along the surface normal, with the surface normal itself."""
        q = np.asarray(q, float).reshape(-1, 2); p = s.p(q); n = s.normal(q); return p + n * np.reshape(h, (-1, 1)), n
    def tangents(s, q):
        q = np.asarray(q, float).reshape(-1, 2); a, b = s.eps
        return (s.p(q + [a, 0]) - s.p(q - [a, 0])) / (2 * a), (s.p(q + [0, b]) - s.p(q - [0, b])) / (2 * b)
    def normal(s, q): a, b = s.tangents(q); return unit(np.cross(a, b)) * s.sign
    def scale(s, q): a, b = s.tangents(np.reshape(q, (1, 2))); return float(np.linalg.norm(a)), float(np.linalg.norm(b))


class Loft(Surf):
    """Rings along an axis. Each station: t, w (half-width at +90), f (depth at 0), k (depth at 180), n (squareness front),
    m (squareness back), z (ring centre moved toward 0), x (toward +90), v (half-width at -90, default w)."""
    eps = (.25, .0005); sign = 1
    def __init__(s, F, rows, bumps=(), smooth=False):
        s.F = F; s.sign = 1 if np.linalg.det(F[:, :3]) > 0 else -1; s.bumps = list(bumps); base = dict(n=2., m=None, z=0., x=0., v=None); R = []
        for r in rows:
            d = dict(base); d.update(r); d['m'] = d['n'] if d['m'] is None else d['m']; d['v'] = d['w'] if d['v'] is None else d['v']; R.append(d)
        t = np.array([r['t'] for r in R], float); o = np.argsort(t); t = t[o]; kind = CubicSpline if smooth else PchipInterpolator
        s.t0, s.t1 = t[0], t[-1]; s.c = {k: kind(t, np.array([R[i][k] for i in o], float)) if len(t) > 1 else (lambda x, c=R[0][k]: np.full_like(np.asarray(x, float), c)) for k in 'wfknmzxv'}
    def get(s, k, t): return s.c[k](np.clip(t, s.t0, s.t1))
    def radius(s, a, t):
        r = np.radians(a); c, sn = np.cos(r), np.sin(r); W = np.where(sn > 0, s.get('w', t), s.get('v', t)); D = np.where(c > 0, s.get('f', t), s.get('k', t)); n = np.where(c > 0, s.get('n', t), s.get('m', t))
        R = ((np.abs(sn) / W) ** n + (np.abs(c) / D) ** n) ** (-1 / n)
        for (a0, t0, sa, st, amp) in s.bumps: d = (a - a0 + 180) % 360 - 180; R = R + amp * np.exp(-.5 * ((d / sa) ** 2 + ((t - t0) / st) ** 2))
        return R
    def p(s, q):
        a, t = q[:, 0], q[:, 1]; R = s.radius(a, t); r = np.radians(a); X, Y, Z, O = s.F.T
        return O + np.outer(t, Y) + np.outer(np.cos(r) * R + s.get('z', t), Z) + np.outer(np.sin(r) * R + s.get('x', t), X)


class Cap(Surf):
    """A head-like shell round the side-to-side axis: q = (angle round the side view, 0 front, 90 top, 180 back; how far
    round to the side, -90..90). Rows: a (angle), p (reach from the centre), w (half-width there), n (squareness)."""
    eps = (.25, .25); sign = 1
    def __init__(s, centre, rows, bumps=()):
        s.O = V(centre); s.bumps = list(bumps); a = np.array([r[0] for r in rows], float); s.lo, s.hi = a[0], a[-1]
        s.P, s.W, s.N = [CubicSpline(a, [r[i] for r in rows]) if i < 3 else PchipInterpolator(a, [r[i] for r in rows]) for i in (1, 2, 3)]
    def p(s, q):
        a, b = q[:, 0], np.clip(q[:, 1], -89.9, 89.9); A = np.clip(a, s.lo, s.hi); P, W, N = s.P(A), s.W(A), s.N(A); r = np.radians(b); c, sn = np.cos(r), np.sin(r)
        k = (np.abs(sn) ** N + np.abs(c) ** N) ** (-1 / N); x = W * sn * k; R = P * c * k
        for (a0, b0, sa, sb, amp) in s.bumps: g = 1 + amp * np.exp(-.5 * (((a - a0) / sa) ** 2 + ((np.abs(b) - b0) / sb) ** 2)); x = x * g; R = R * g
        t = np.radians(a); return s.O + np.column_stack([x, np.sin(t) * R, np.cos(t) * R])
    def normal(s, q): a, b = s.tangents(q); return unit(np.cross(b, a))


class Plane(Surf):
    """Flat: q in metres along the frame's x and y, raised along z."""
    eps = (.001, .001); sign = 1
    def __init__(s, F, bend=0.): s.F = F; s.bend = bend; s.sign = 1 if np.linalg.det(F[:, :3]) > 0 else -1
    def p(s, q): return put(s.F, np.column_stack([q[:, 0], q[:, 1], -s.bend * (q[:, 0] ** 2 + q[:, 1] ** 2)]))


# ---------------------------------------------------------------- outlines
def spline(pts, n=10, closed=False):
    """A smooth run of points through pts (centripetal enough for outlines)."""
    P = np.asarray(pts, float); k = len(P); out = []
    for i in range(k if closed else k - 1):
        g = lambda j: P[j % k] if closed else P[min(max(j, 0), k - 1)]
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for u in np.arange(n) / n: out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    if not closed: out.append(P[-1])
    return [tuple(x) for x in out]


def rounded(poly, r):
    """Round every corner, outward and inward ones, by r."""
    if r <= 0: return poly
    q = (6, 2)[DETAIL]; p = poly.buffer(-r, join_style=2, mitre_limit=8).buffer(r, quad_segs=q)
    if p.is_empty: p = poly
    if isinstance(p, MultiPolygon): p = max(p.geoms, key=lambda g: g.area)
    c = p.buffer(r * .6, join_style=2, mitre_limit=4).buffer(-r * .6, quad_segs=q)
    return c if isinstance(c, Polygon) and not c.is_empty else p


def cut(poly, lines, gap):
    """Split an outline along lines, leaving a gap: panel seams. Points in the surface's own units, gap in metres later."""
    return ('cut', poly, lines, gap)


def thin(P3, keep, eps):
    """Drop ring points that lie within eps of the line between their neighbours (closed Douglas-Peucker)."""
    n = len(P3); mark = np.zeros(n + 1, bool); far = int(np.argmax(((P3 - P3[0]) ** 2).sum(1))); mark[[0, far, n]] = True; mark[:n] |= keep; Q = np.vstack([P3, P3[:1]])
    ids = np.nonzero(mark)[0]; st = [(ids[i], ids[i + 1]) for i in range(len(ids) - 1)]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        A, B = Q[a], Q[b]; d = B - A; L = d.dot(d); w = Q[a + 1:b] - A; h = np.clip(w @ d / max(L, 1e-12), 0, 1); e = np.linalg.norm(w - np.outer(h, d), axis=1); i = int(e.argmax())
        if e[i] > eps: m = a + 1 + i; mark[m] = True; st += [(a, m), (m, b)]
    return np.nonzero(mark[:n])[0]


SEED = [0]


def panel(S, poly, h=.006, b=.0016, d=.006, zone=SHELL, r=.006, base=0., puff=None, pillow=0., pw=.02, step=None, holes=(), grow=0., back=False, seams=(), gap=.0022, wall=None, wear=1.):
    """An outline on surface S made solid: skirt down d, wall, rounded bevel b, filled top at base + h.
    puff(q) adds height; pillow swells the middle by that much over pw metres from the edge; seams cut it into several;
    grow makes the outline bigger; back closes the underside; wall gives the sides their own paint zone."""
    q0 = np.asarray(poly if not isinstance(poly, Polygon) else poly.exterior.coords, float); c = q0.mean(0); su, sv = S.scale(c); k = np.array([su, sv])
    P = Polygon((q0 - c) * k, [(np.asarray(H, float) - c) * k for H in holes])
    if not P.is_valid: P = P.buffer(0)
    if grow: P = P.buffer(grow, join_style=2, mitre_limit=3)
    parts = [P]
    if len(seams): P = P.difference(shapely.ops.unary_union([LineString((np.asarray(l, float) - c) * k).buffer(gap / 2, cap_style=2, join_style=2) for l in seams])); parts = list(P.geoms) if isinstance(P, MultiPolygon) else [P]
    out = []
    for P in parts:
        if P.area < 1e-6: continue
        P = rounded(P, r)
        if isinstance(P, MultiPolygon): P = max(P.geoms, key=lambda g: g.area)
        m = _solid(S, P, c, k, h, b, d, zone, base, puff, pillow, pw, step, back, wall, wear)
        if m is not None: out.append(m)
    return join(out) if out else None


def _solid(S, P, c, k, h, b, d, zone, base, puff, pillow, pw, step, back, wall, wear):
    SEED[0] += 1; off = np.array([(SEED[0] * .377) % 7, (SEED[0] * .713) % 7]); line = P.boundary
    def lift(x):
        H = np.full(len(x), base + h)
        if puff is not None: H = H + puff(x / k + c)
        if pillow: H = H + pillow * ease(shapely.distance(shapely.points(x), line) / pw) - 0
        return H
    def top(x): return S.at(x / k + c, lift(x))[0]
    def topn(x):
        e = 4e-4; a = top(x + [e, 0]) - top(x - [e, 0]); f = top(x + [0, e]) - top(x - [0, e]); n = unit(np.cross(a, f)); g = S.normal(x / k + c); return n * np.sign((n * g).sum(1, keepdims=True))
    rings, X = [], []
    P = shapely.geometry.polygon.orient(P, 1.); gs = (.05, .09)[DETAIL] * SCALE
    for R in [P.exterior] + list(P.interiors):
        x = np.asarray(R.coords)[:-1]; x = x[np.linalg.norm(x - np.roll(x, 1, 0), axis=1) > 1e-6]; dense = []
        for i in range(len(x)):
            a, e = x[i], x[(i + 1) % len(x)]; n = max(1, int(np.ceil(np.linalg.norm(e - a) / (.004 * SCALE)))); dense += [a + (e - a) * j / n for j in range(n)]
        x = np.array(dense); p3 = top(x); keep = np.zeros(len(x), bool); L = np.cumsum(np.linalg.norm(p3 - np.roll(p3, 1, 0), axis=1)); keep[np.unique(np.searchsorted(L, np.arange(0, L[-1], gs * 1.6)))[:-1]] = True
        # keep the turning points of the outline itself, then only what the 3D curve needs
        x = x[thin(np.column_stack([p3, x * 0]), keep & (DETAIL == 0), tol())]
        if len(x) < 3: return None
        a = unit(x - np.roll(x, 1, 0)); e = unit(np.roll(x, -1, 0) - x); no = np.column_stack([a[:, 1] + e[:, 1], -a[:, 0] - e[:, 0]]); L = np.linalg.norm(no, axis=1, keepdims=True); no = no / np.maximum(L, .4); mit = np.minimum(2.2, 2 / np.maximum(.3, L)) if True else 1
        rings.append((x, unit(no), x - unit(no) * b * mit))
    v, n, uv, z, e, t = [], [], [], [], [], []; nv = 0; inner, edges, base_i = [], [], []
    zw = zone if wall is None else wall
    for x, no, xi in rings:
        m = len(x); q = x / k + c; g = S.normal(q); ta, tb = S.tangents(q); side = unit(ta / k[0] * no[:, :1] + tb / k[1] * no[:, 1:]); H = lift(xi)
        lo = S.at(q, base - d)[0]; hi = S.at(q, H - b)[0]; N1 = unit(side + g * .12)
        s = np.cumsum(np.linalg.norm(x - np.roll(x, 1, 0), axis=1)); i = np.arange(m); j = (i + 1) % m
        if wall is not None:
            v += [lo, hi]; n += [side, N1]; uv += [np.column_stack([s, s * 0]) + off, np.column_stack([s, s * 0 + h + d]) + off]; z += [np.full(m * 2, zw)]; e += [np.zeros(m), np.full(m, .5 * wear)]
            t += [np.column_stack([i, j, j + m]) + nv, np.column_stack([i, j + m, i + m]) + nv]; nv += m * 2; v += [hi]; n += [N1]; uv += [x + off]; z += [np.full(m, zone)]; e += [np.full(m, wear)]; w0 = nv; nv += m
        else:
            v += [lo, hi]; n += [side, N1]; uv += [np.column_stack([s, s * 0]) + off, x + off]; z += [np.full(m * 2, zone)]; e += [np.zeros(m), np.full(m, wear)]
            t += [np.column_stack([i, j, j + m]) + nv, np.column_stack([i, j + m, i + m]) + nv]; w0 = nv + m; nv += m * 2
        base_i.append((len(inner), m, w0)); edges += [(len(inner) + a, len(inner) + (a + 1) % m) for a in range(m)]; inner += list(xi)
    ring_n = len(inner); inner = np.array(inner)
    # the middle: a grid only as fine as the curve needs, triangulated in grid units so long thin steps stay tidy
    lo, hi = inner.min(0), inner.max(0); q = ((lo + hi) / 2 / k + c)[None]; g = []
    for ax in (0, 1):
        if step: g.append(step if np.isscalar(step) else step[ax]); continue
        w = min(.03 * SCALE, max(.004, (hi - lo)[ax] / 4)); dx = np.zeros((1, 2)); dx[0, ax] = w; mid = np.array([[(lo + hi)[0] / 2, (lo + hi)[1] / 2]]); f = top(np.vstack([mid - dx, mid, mid + dx])); sag = np.linalg.norm(f[1] - (f[0] + f[2]) / 2); lim = (.0011, .004)[DETAIL] * SCALE
        g.append(float(np.clip(w * 2 * math.sqrt(lim / max(sag, 1e-6)) , (.016, .036)[DETAIL] * SCALE, (.06, .14)[DETAIL] * SCALE)))
    if pillow or puff is not None: g = [min(x, (.024, .05)[DETAIL] * SCALE) for x in g]
    g = np.array(g); safe = P.buffer(-b - .42 * g.min()); X = np.zeros((0, 2))
    if not safe.is_empty:
        cn = np.maximum(1, np.ceil((hi - lo) / g)).astype(int); gx = lo[0] + (np.arange(cn[0]) + .5) * (hi - lo)[0] / cn[0]; gy = lo[1] + (np.arange(cn[1]) + .5) * (hi - lo)[1] / cn[1]; G = np.array(np.meshgrid(gx, gy)).reshape(2, -1).T; X = G[shapely.contains_xy(safe, G[:, 0], G[:, 1])]
        if pillow: # a ring where the swelling starts to flatten
            rr = P.buffer(-b - pw * .45); rr = list(rr.geoms) if isinstance(rr, MultiPolygon) else [rr]
            for R in rr:
                if R.is_empty: continue
                L = R.exterior.length; Y = np.array([R.exterior.interpolate(s).coords[0] for s in np.arange(0, L, max(.012 * SCALE, g.min() * 1.1))])
                if len(X): X = X[shapely.distance(shapely.points(X), R.exterior) > g.min() * .45]
                X = np.vstack([X, Y])
    A = np.vstack([inner, X]) if len(X) else inner
    r = delaunay_2d_cdt([Vector(p) for p in (A / g)], edges, [], 1 if len(rings) == 1 else 2, 1e-6, True); vs, _, fs, ov = r[0], r[1], r[2], r[3]
    if len(vs) != len(A): A = np.array([tuple(p) for p in vs]) * g; ids = [o[0] if o else -1 for o in ov]
    else: ids = [o[0] if o else -1 for o in ov]; A = np.array([A[i] if i >= 0 else np.array(tuple(vs[j])) * g for j, i in enumerate(ids)])
    new = {}; nt = topn(A); pt = top(A); isring = np.array([0 <= i < ring_n for i in ids])
    v += [pt]; n += [nt]; uv += [A + off]; z += [np.full(len(A), zone)]; e += [np.where(isring, .3 * wear, 0.)]
    where = {i: j for j, i in enumerate(ids)}; F = np.array([[f[0], f[i], f[i + 1]] for f in fs for i in range(1, len(f) - 1)], int)
    if len(rings) > 1 and len(F): # drop faces inside holes
        cen = A[F].mean(1); F = F[shapely.contains_xy(P, cen[:, 0], cen[:, 1])]
    if len(F):
        g1, g2 = A[F[:, 1]] - A[F[:, 0]], A[F[:, 2]] - A[F[:, 0]]; a2 = g1[:, 0] * g2[:, 1] - g1[:, 1] * g2[:, 0]; F[a2 < 0] = F[a2 < 0][:, ::-1]; t += [F + nv]
    for (s0, m, w0) in base_i:
        i = np.arange(m); j = (i + 1) % m; a = np.array([where.get(s0 + q, -1) for q in i])
        if (a < 0).any(): a = np.where(a < 0, 0, a)
        t += [np.column_stack([w0 + i, w0 + j, a[j] + nv]), np.column_stack([w0 + i, a[j] + nv, a[i] + nv])]
    nv += len(A)
    if back and len(F):
        q = A / k + c; pb, nb = S.at(q, base - d); v += [pb]; n += [-nb]; uv += [A + off]; z += [np.full(len(A), zw)]; e += [np.zeros(len(A))]; t += [F[:, ::-1] + nv]; nv += len(A)
    M = Mesh(np.concatenate(v), np.concatenate(n), np.concatenate(uv), np.concatenate(z), np.concatenate(e), np.concatenate(t))
    # wind every face with its normals
    T = M.t; fn = np.cross(M.v[T[:, 1]] - M.v[T[:, 0]], M.v[T[:, 2]] - M.v[T[:, 0]]); bad = (fn * M.n[T].sum(1)).sum(1) < 0; T[bad] = T[bad][:, ::-1]
    return M


# ---------------------------------------------------------------- solids
def lathe(prof, F, zone=STEEL, seg=None, b=.0012, arc=(0, 360), wear=1., cap=True):
    """Turn a profile [(radius, height), ...] round the frame's y axis. Corners get a rounded bevel b. zone may be a list,
    one for each run of the profile."""
    P = [V(*p) for p in prof]; n = len(P); rmax = max(p[0] for p in P); full = abs(arc[1] - arc[0]) >= 359.9
    if seg is None: seg = int(np.clip(math.pi / math.acos(max(.5, 1 - tol() * 1.3 / max(rmax, .002))), (8, 6)[DETAIL], (32, 14)[DETAIL]))
    runs = []                                 # each run: two ends and one normal; bevels join them
    for i in range(n - 1):
        a, c = P[i], P[i + 1]; d = c - a; L = np.linalg.norm(d)
        if L < 1e-7: continue
        runs.append([a, c, V(d[1], -d[0]) / L, L, i])
    rows = []                                 # (r, y, nr, ny, edge, zone, s)
    s = 0
    for i, (a, c, no, L, k) in enumerate(runs):
        z = zone[k] if isinstance(zone, (list, tuple)) else zone; d = (c - a) / L
        ba = min(b, L * .4) if i > 0 and a[0] > 1e-5 and abs(no.dot(runs[i - 1][2])) < .995 else 0; bc = min(b, L * .4) if i < len(runs) - 1 and c[0] > 1e-5 and abs(no.dot(runs[i + 1][2])) < .995 else 0
        rows.append((a + d * ba, no, (1. if ba else 0) * wear, z, s + ba)); rows.append((c - d * bc, no, (1. if bc else 0) * wear, z, s + L - bc)); s += L
    m = len(rows); th = np.radians(np.linspace(arc[0], arc[1], seg + 1)); cs, sn = np.cos(th), np.sin(th); k = seg + 1
    v = np.zeros((m, k, 3)); nn = np.zeros((m, k, 3)); uv = np.zeros((m, k, 2)); z = np.zeros((m, k), int); e = np.zeros((m, k))
    for i, (p, no, ed, zz, ss) in enumerate(rows):
        v[i] = np.column_stack([sn * p[0], np.full(k, p[1]), cs * p[0]]); nn[i] = np.column_stack([sn * no[0], np.full(k, no[1]), cs * no[0]]); uv[i] = np.column_stack([th * rmax, np.full(k, ss)]); z[i] = zz; e[i] = ed
    t = []
    for i in range(m - 1):
        if rows[i][3] != rows[i + 1][3]: continue
        a = i * k + np.arange(seg); t += [np.column_stack([a, a + 1, a + k + 1]), np.column_stack([a, a + k + 1, a + k])]
    M = Mesh(v.reshape(-1, 3), nn.reshape(-1, 3), uv.reshape(-1, 2), z.reshape(-1), e.reshape(-1), np.concatenate(t)); T = M.t
    ar = np.linalg.norm(np.cross(M.v[T[:, 1]] - M.v[T[:, 0]], M.v[T[:, 2]] - M.v[T[:, 0]]), axis=1); T = T[ar > 1e-12]; fn = np.cross(M.v[T[:, 1]] - M.v[T[:, 0]], M.v[T[:, 2]] - M.v[T[:, 0]]); bad = (fn * M.n[T].sum(1)).sum(1) < 0; T[bad] = T[bad][:, ::-1]; M.t = T
    return M.move(F)


def cyl(r, h, F, zone=STEEL, b=.0015, seg=None, r2=None, wear=1.):
    """A closed cylinder (or cone) from the frame's origin up its y axis."""
    return lathe([(0, 0), (r, 0), (r if r2 is None else r2, h), (0, h)], F, zone, seg, b, wear=wear)


def prism(poly, h, F, zone=STEEL, r=.002, b=.0012, holes=(), wall=None, back=True, seams=(), gap=.002, pillow=0., pw=.02, puff=None, wear=1.):
    """A flat outline (metres, on the frame's x and y) with thickness h along z."""
    return panel(Plane(F), poly, h=h, b=b, d=0., zone=zone, r=r, holes=holes, back=back, wall=wall, seams=seams, gap=gap, pillow=pillow, pw=pw, puff=puff, wear=wear)


def box(w, h, d, F, zone=STEEL, r=.004, b=.002, wall=None):
    """A box centred on the frame, bevelled front and back: w along x, h along y, d along z."""
    G = F.copy(); G[:, 3] = put(F, (0, 0, 0))
    a = prism([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], d / 2, G, zone, r, b, back=False, wall=wall); B = np.column_stack([-F[:, 0], F[:, 1], -F[:, 2], G[:, 3]])
    return join([a, prism([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], d / 2, B, zone, r, b, back=False, wall=wall)])


def path(pts, n=8, closed=False): return np.array(spline(pts, (n, max(2, n // 3))[DETAIL], closed))


def tube(pts, r, zone=RUBBER, seg=None, n=8, cap=True, smooth=True, flat=1., up=(0, 1, 0), closed=False, wear=0.):
    """A round (or flattened) hose or bar through points. r may be a list, one radius per given point."""
    P = np.asarray(pts, float); rr = np.full(len(P), r, float) if np.isscalar(r) else np.asarray(r, float)
    if smooth and len(P) > 2: Q = path(np.column_stack([P, rr]), n, closed); P, rr = Q[:, :3], Q[:, 3]
    if seg is None: seg = int(np.clip(math.pi / math.acos(max(.5, 1 - tol() * 1.6 / max(rr.max(), .001))), (6, 4)[DETAIL], (18, 7)[DETAIL]))
    m = len(P); T = unit(np.gradient(P, axis=0)) if not closed else unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); a = V(up); a = a - T[0] * a.dot(T[0]); a = unit(a) if np.linalg.norm(a) > .05 else unit(np.cross(T[0], (1, .2, .3)))
    X = [a]
    for i in range(1, m): c = X[-1] - T[i] * X[-1].dot(T[i]); X.append(unit(c))
    X = np.array(X); Y = np.cross(T, X); th = np.linspace(0, 2 * math.pi, seg + 1); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    c, sn = np.cos(th), np.sin(th); no = X[:, None] * c[None, :, None] / flat + Y[:, None] * sn[None, :, None]; v = P[:, None] + (X[:, None] * c[None, :, None] * flat + Y[:, None] * sn[None, :, None]) * rr[:, None, None]
    k = seg + 1; uv = np.stack([np.broadcast_to(th * rr.max(), (m, k)), np.broadcast_to(s[:, None], (m, k))], -1); t = []
    for i in range(m - 1): a = i * k + np.arange(seg); t += [np.column_stack([a, a + k + 1, a + 1]), np.column_stack([a, a + k, a + k + 1])]
    M = Mesh(v.reshape(-1, 3), no.reshape(-1, 3), uv.reshape(-1, 2), zone, wear, np.concatenate(t)); T3 = M.t; fn = np.cross(M.v[T3[:, 1]] - M.v[T3[:, 0]], M.v[T3[:, 2]] - M.v[T3[:, 0]]); bad = (fn * M.n[T3].sum(1)).sum(1) < 0; T3[bad] = T3[bad][:, ::-1]
    if not cap or closed: return M
    ends = []
    for i, sg in ((0, -1), (m - 1, 1)):
        ring = v[i, :seg]; ends.append(Mesh(np.vstack([ring, P[i:i + 1]]), np.tile(T[i] * sg, (seg + 1, 1)), np.zeros((seg + 1, 2)), zone, wear, [(j, (j + 1) % seg, seg)[::1 if sg > 0 else -1] for j in range(seg)]))
    M = join([M] + ends); T3 = M.t; fn = np.cross(M.v[T3[:, 1]] - M.v[T3[:, 0]], M.v[T3[:, 2]] - M.v[T3[:, 0]]); bad = (fn * M.n[T3].sum(1)).sum(1) < 0; T3[bad] = T3[bad][:, ::-1]; return M


def bolt(p, n, r=.0045, h=.003, zone=STEEL, six=True):
    """A bolt head standing on point p facing n."""
    if DETAIL: return None
    n = unit(V(n)); u = (0, 1, 0) if abs(n[1]) < .9 else (0, 0, 1); F = frame(p, n, u)
    return lathe([(r, -.001), (r, h * .7), (r * .62, h), (0, h)], F, zone, 6 if six else 8, .0004)


def rivets(S, line, gap, r=.004, h=.0025, base=0., zone=STEEL, ends=True):
    """Domed rivets along a line of points on a surface, one every gap metres."""
    if DETAIL: return None
    q = np.asarray(line, float); dense = np.concatenate([q[i] + (q[i + 1] - q[i]) * np.linspace(0, 1, 40, endpoint=False)[:, None] for i in range(len(q) - 1)] + [q[-1:]]); p, n = S.at(dense, base); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); k = max(1, int(round(s[-1] / gap)))
    at = np.linspace(0, s[-1], k + 1) if ends else (np.arange(k) + .5) * s[-1] / k; out = []
    for a in at:
        i = min(np.searchsorted(s, a), len(p) - 1); F = frame(p[i], n[i], (0, 1, 0) if abs(n[i][1]) < .9 else (0, 0, 1)); out.append(lathe([(r, -.001), (r * .82, h * .72), (0, h)], F, zone, 7, 0, wear=.5))
    return join(out)


def truss(a, b, w0, w1, n, r=.05, zone=IRON, up=(0, 0, 1), d0=None, d1=None, brace=True, seg=4, rb=None):
    """A lattice girder from a to b: four chords and zigzag braces. w = width, d = depth at each end."""
    a, b = V(a), V(b); y = unit(b - a); z = unit(V(up) - y * y.dot(V(up))); x = np.cross(y, z); d0 = w0 if d0 is None else d0; d1 = w1 if d1 is None else d1; rb = rb or r * .6; out = []
    if DETAIL: n = max(2, n // 2)
    at = lambda i, sx, sz: a + (b - a) * i / n + x * sx * (w0 + (w1 - w0) * i / n) / 2 + z * sz * (d0 + (d1 - d0) * i / n) / 2
    for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)): out.append(tube([at(0, sx, sz), at(n, sx, sz)], r, zone, seg=seg, smooth=False, cap=False))
    for i in range(n):
        for (p, q) in (((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1)), ((-1, 1), (1, 1))):
            s0, s1 = (p, q) if i % 2 else (q, p)
            if brace: out.append(tube([at(i, *s0), at(i + 1, *s1)], rb, zone, seg=3 if DETAIL else 4, smooth=False, cap=False))
            if not DETAIL: out.append(tube([at(i, *p), at(i, *q)], rb, zone, seg=4, smooth=False, cap=False))
    return join(out)


def slats(S, box_, n, h=.003, zone=DARK, along=1, fill=.55, r=.0012, base=0., frame_zone=None):
    """A row of thin raised bars in a rectangle (a0, t0, a1, t1): vents and grilles."""
    a0, t0, a1, t1 = box_; out = []
    n = (n, max(2, n // 2))[DETAIL]
    for i in range(n):
        if along == 1: d = (t1 - t0) / n; y = t0 + d * (i + .5); out.append(panel(S, [(a0, y - d * fill / 2), (a1, y - d * fill / 2), (a1, y + d * fill / 2), (a0, y + d * fill / 2)], h=h, b=.0008, d=.002, zone=zone, r=r, base=base))
        else: d = (a1 - a0) / n; x = a0 + d * (i + .5); out.append(panel(S, [(x - d * fill / 2, t0), (x + d * fill / 2, t0), (x + d * fill / 2, t1), (x - d * fill / 2, t1)], h=h, b=.0008, d=.002, zone=zone, r=r, base=base))
    return join(out)


# a plain one-stroke alphabet for painted names and signs, on a grid 1 wide and 1.5 tall
GLYPH = {'A': '0,0 .5,1.5 1,0|.2,.55 .8,.55', 'B': '0,0 0,1.5 .7,1.5 .95,1.3 .95,1 .7,.8 0,.8|.7,.8 1,.6 1,.25 .75,0 0,0', 'C': '1,1.25 .75,1.5 .25,1.5 0,1.2 0,.3 .25,0 .75,0 1,.25', 'D': '0,0 0,1.5 .6,1.5 1,1.1 1,.4 .6,0 0,0', 'E': '1,1.5 0,1.5 0,0 1,0|0,.78 .8,.78', 'F': '1,1.5 0,1.5 0,0|0,.78 .8,.78', 'G': '1,1.25 .75,1.5 .25,1.5 0,1.2 0,.3 .25,0 .75,0 1,.3 1,.7 .6,.7', 'H': '0,0 0,1.5|1,0 1,1.5|0,.78 1,.78', 'I': '.5,0 .5,1.5', 'J': '.9,1.5 .9,.3 .65,0 .25,0 0,.3', 'K': '0,0 0,1.5|1,1.5 0,.6|.3,.85 1,0', 'L': '0,1.5 0,0 .95,0', 'M': '0,0 0,1.5 .5,.7 1,1.5 1,0', 'N': '0,0 0,1.5 1,0 1,1.5', 'O': '.3,0 .7,0 1,.35 1,1.15 .7,1.5 .3,1.5 0,1.15 0,.35 .3,0', 'P': '0,0 0,1.5 .7,1.5 1,1.25 1,.95 .7,.7 0,.7', 'R': '0,0 0,1.5 .7,1.5 1,1.25 1,.95 .7,.72 0,.72|.5,.72 1,0', 'S': '1,1.25 .75,1.5 .25,1.5 0,1.25 0,1 .25,.8 .75,.7 1,.5 1,.25 .75,0 .25,0 0,.25', 'T': '.5,0 .5,1.5|0,1.5 1,1.5', 'U': '0,1.5 0,.3 .25,0 .75,0 1,.3 1,1.5', 'V': '0,1.5 .5,0 1,1.5', 'W': '0,1.5 .22,0 .5,1 .78,0 1,1.5', 'X': '0,0 1,1.5|0,1.5 1,0', 'Y': '0,1.5 .5,.75 1,1.5|.5,.75 .5,0', 'Z': '0,1.5 1,1.5 0,0 1,0', '1': '.2,1.2 .55,1.5 .55,0', '2': '0,1.2 .25,1.5 .75,1.5 1,1.2 1,.95 0,0 1,0', '3': '0,1.5 1,1.5 .45,.9 .8,.85 1,.55 1,.3 .75,0 .25,0 0,.25', '4': '.8,0 .8,1.5 0,.45 1,.45', '5': '.95,1.5 .1,1.5 .05,.85 .7,.9 1,.65 1,.3 .7,0 .25,0 0,.2', '6': '.8,1.5 .25,1.1 0,.55 0,.3 .25,0 .75,0 1,.3 1,.55 .75,.8 .1,.75', '7': '0,1.5 1,1.5 .4,0', '8': '.3,.8 .05,1 .05,1.25 .3,1.5 .7,1.5 .95,1.25 .95,1 .7,.8 .3,.8 0,.55 0,.25 .3,0 .7,0 1,.25 1,.55 .7,.8', '9': '.2,0 .75,.4 1,.95 1,1.2 .75,1.5 .25,1.5 0,1.2 0,.95 .25,.7 .9,.75', '0': '.3,0 .7,0 1,.35 1,1.15 .7,1.5 .3,1.5 0,1.15 0,.35 .3,0', '-': '.15,.75 .85,.75'}


def text(S, words, at, size, zone=WHITE, base=0., w=.24, h=.0004, flip=1, up=1, space=1.45, wear=1.):
    """Painted letters lying on a surface. at = the left end of the baseline in the surface's own units, size = letter width in
    metres, flip = -1 where the surface's first coordinate runs right to left as you look at it."""
    if DETAIL: return None
    su, sv = S.scale(at); out = []; x = 0
    for ch in words:
        if ch in GLYPH:
            g = shapely.ops.unary_union([LineString([tuple(map(float, p.split(','))) for p in st.split(' ')]).buffer(w / 2, cap_style=2, join_style=2) for st in GLYPH[ch].split('|')])
            for G in (g.geoms if isinstance(g, MultiPolygon) else [g]): f = lambda c: [(at[0] + flip * (x + a) * size / su, at[1] + up * b * size / sv) for a, b in list(c)[:-1]]; out.append(panel(S, f(G.exterior.coords), h=h, b=h * .4, d=0, zone=zone, r=0, base=base, holes=[f(i.coords) for i in G.interiors], step=.08, wear=wear))
        x += space if ch != 'I' else space * .8
    return join(out)


# ---------------------------------------------------------------- plates and rigs
class Plate:
    def __init__(s, name, joint, pivot, **kw): s.name, s.joint, s.pivot, s.kw, s.parts = name, joint, V(pivot), kw, []
    def add(s, *ms):
        for m in ms:
            if isinstance(m, (list, tuple)): s.add(*m)
            elif m is not None: s.parts.append(m)
        return s


class Rig:
    def __init__(s, name): s.name, s.plates, s.extra = name, [], {}
    def plate(s, name, joint, pivot=(0, 0, 0), **kw): p = Plate(name, joint, pivot, **kw); s.plates.append(p); return p
    def mirror(s, names=None):
        """Every *_l plate gets its *_r twin (unless one is already there)."""
        have = {p.name for p in s.plates}
        for p in list(s.plates):
            if not p.name.endswith('_l') or p.name[:-2] + '_r' in have or (names and p.name not in names): continue
            k = dict(p.kw)
            for a in ('axis',):
                if a in k: x = V(k[a]); k[a] = [float(x[0]), float(-x[1]), float(-x[2])]
            for a in ('out', 'slide'):
                if a in k: x = V(k[a]); k[a] = [float(-x[0]), float(x[1]), float(x[2])]
            for a in ('joint2', 'parent'):
                if a in k: k[a] = k[a].replace('_l', '_r')
            q = Plate(p.name[:-2] + '_r', p.joint.replace('_l', '_r'), p.pivot * [-1, 1, 1], **k); q.parts = [m.mirror() for m in p.parts]; s.plates.append(q)
    def arrays(s):
        ms = []; ids = []; info = []
        for i, p in enumerate(s.plates):
            m = join(p.parts) if p.parts else None
            if m is None: info.append(dict(name=p.name, joint=p.joint, pivot=[round(float(x), 5) for x in p.pivot], **p.kw)); continue
            ms.append(m); ids.append(np.full(len(m.v), i)); w = m.v
            kw = dict(p.kw); T = m.t; ar = np.cross(m.v[T[:, 1]] - m.v[T[:, 0]], m.v[T[:, 2]] - m.v[T[:, 0]])
            if 'out' not in kw: a = ar.sum(0); L = np.linalg.norm(a); kw['out'] = [round(float(x), 3) for x in (a / L if L > 1e-5 else V(0, 0, 1))]
            info.append(dict(name=p.name, joint=p.joint, pivot=[round(float(x), 5) for x in p.pivot], mid=[round(float(x), 4) for x in (w.min(0) + w.max(0)) / 2], size=[round(float(x), 4) for x in w.max(0) - w.min(0)], **kw))
        M = join(ms); return M, np.concatenate(ids), info


def ao(M, extra=None, rays=72, reach=.28, lift=.0012, floor=None):
    """How open each vertex is to the sky around it, 0..1, by casting rays (embree)."""
    import trimesh
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    v, t = M.v, M.t
    if extra is not None: t = np.vstack([t, extra[1] + len(v)]); v = np.vstack([v, extra[0]])
    if floor is not None: n = len(v); v = np.vstack([v, [(-9, floor, -9), (9, floor, -9), (9, floor, 9), (-9, floor, 9)]]); t = np.vstack([t, [(n, n + 2, n + 1), (n, n + 3, n + 2)]])
    I = RayMeshIntersector(trimesh.Trimesh(v, t, process=False)); N = M.n; n = len(N); rng = np.random.default_rng(7)
    i = np.arange(rays) + .5; ph = i * 2.399963; ct = np.sqrt(1 - i / rays); st = np.sqrt(1 - ct ** 2); a = unit(np.where(np.abs(N[:, 1:2]) < .9, np.cross(N, [0, 1, 0]), np.cross(N, [1, 0, 0]))); b = np.cross(N, a); hit = np.zeros(n); spin = rng.random(n) * 6.283
    for k in range(rays):
        c, sn = np.cos(ph[k] + spin), np.sin(ph[k] + spin); D = unit(a * (c * st[k])[:, None] + b * (sn * st[k])[:, None] + N * ct[k]); O = M.v + N * lift
        tri, ray, loc = I.intersects_id(O, D, multiple_hits=False, return_locations=True) if False else (None, None, None)
        first = I.intersects_first(O, D); h = first >= 0; q = np.nonzero(h)[0]
        if len(q):
            f = t[first[q]]; A = v[f[:, 0]]; nn = np.cross(v[f[:, 1]] - A, v[f[:, 2]] - A); den = (nn * D[q]).sum(1); dist = np.where(np.abs(den) > 1e-12, ((A - O[q]) * nn).sum(1) / np.where(np.abs(den) > 1e-12, den, 1), 0); hit[q] += np.clip(1 - np.maximum(0, dist) / reach, 0, 1) ** .7
    return 1 - hit / rays


def save(out, name, lods, extra=None, body=None, reach=.28, floor=None, rays=72, uvk=1.):
    """Write raw arrays for rigpack.mjs. lods: list of Rig built at DETAIL 0, 1."""
    import os
    os.makedirs(out, exist_ok=True); man = {'name': name, 'uvk': uvk, 'lods': [], 'plates': None, 'extra': extra or {}}; blob = b''
    for r in lods:
        M, ids, info = r.arrays(); A = ao(M, body, rays, reach, lift=.0012 * max(1, reach / .28), floor=floor)
        if man['plates'] is None: man['plates'] = info
        else:
            order = {p['name']: i for i, p in enumerate(man['plates'])}; ids = np.array([order[info[i]['name']] for i in range(len(info))])[ids]
        if os.environ.get('HEAVY') and len(man['lods']) == 0:
            c = np.bincount(ids[M.t[:, 0]], minlength=len(info)); print('heaviest', ', '.join('%s %d' % (info[i]['name'], c[i]) for i in np.argsort(-c)[:26]))
        rec = {'n': len(M.v), 'tris': len(M.t), 'at': {}}
        for k, a in (('pos', M.v.astype('f4')), ('nrm', M.n.astype('f4')), ('uv', (M.uv * uvk).astype('f4')), ('zone', M.z.astype('u4')), ('edge', M.e.astype('f4')), ('ao', A.astype('f4')), ('plate', ids.astype('u4')), ('idx', M.t.astype('u4'))): rec['at'][k] = len(blob); blob += a.tobytes()
        man['lods'].append(rec); print(name, 'lod', len(man['lods']) - 1, 'plates', len(info), 'verts', len(M.v), 'tris', len(M.t), 'ao', A.mean().round(2))
    open(f'{out}/{name}.raw.bin', 'wb').write(blob); json.dump(man, open(f'{out}/{name}.raw.json', 'w'))
