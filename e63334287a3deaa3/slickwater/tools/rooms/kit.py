"""The room kit: what a room's script (rooms/<id>.py) builds with. bake.py lights what it makes and packs it.

The room's own frame: the origin is on the floor in the middle of its street door, on the wall's outside face; +z goes in, +x is to the
LEFT as you walk in, +y up. at = (x, z, yaw) puts it in the city, yaw being the way you face as you walk in. Metres; colours sRGB hex.

  R = Room('diner', at=(x, z, yaw), props=['food', 'home'])
  R.quad(a, b, c, d, surf, tint)       a flat face, corners anticlockwise seen from its front; a -> b is its width
  R.box(x, y, z, w, h, d, surf, tint, yaw=0, bevel=.004, solid=None, skip='')      x, z its middle, y its FOOT; skip: faces left out (nswetb)
  R.wall((x0, z0), (x1, z1), surf, tint, h=, th=, holes=[(u0, u1, y0, y1)], ...)    a wall with an inside (to the left of a -> b) and jambs
  R.poly([(x, z) ...], y, surf, tint, up=True)     a floor or a ceiling · R.tube(points, r, ...) · R.lathe([(r, y) ...], x, y, z, ...)
  R.prop(name, x, y, z, yaw, s=1, solid=None, tilt=0, roll=0)       a scanned thing (props.json); its own origin is mostly in the middle of its foot
  R.solid(x, y, z, w, h, d, yaw, mat, cover)       what stops you, without drawing anything
  R.lamp(...)  R.spot(...)  R.tubelight(...)       light. group 'A': the lamps of an open, waking place; 'B': what burns when it is shut
  R.window(...)                                    an opening daylight comes in by · R.glass(a, b, c, d, kind)
  R.decal(img, a, b, c, d, glow=0)                 a picture (sign, label, poster) from this room's own print sheet; img: PIL picture or a name given before
  R.point(name, x, y, z, yaw, **what)              a place the game's code uses: a till, a camera, where somebody stands
  with R.part('door', (px, py, pz), kind='door', ...):   what is made inside moves by itself round that point

surf 'out:<name>' is a face lit by the street (the shop front) instead of by the room.
"""
import os, json, math, contextlib
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('ROOMS', '/tmp/rooms')
SURF = json.load(open(HERE + '/surfs.json')); PAGES = json.load(open(HERE + '/props.json'))
A3 = lambda *v: np.array(v, float)
def lin(h):
    if not isinstance(h, str): return np.array(h, float)
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2
def unit(v): v = np.asarray(v, float); return v / max(1e-9, np.linalg.norm(v))
def rot(yaw): c, s = math.cos(yaw), math.sin(yaw); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])

class Face:   # a grid of n x m points: P, N, uv; how it is lit is a little picture of its own (chart)
    __slots__ = 'P N uv surf tint glow lamp out part ts poly lm at print nolight two mirror air'.split()   # air: too small to stand in the light's way (keys on a board): R.F[n:] of them, set by the room

class Room:
    def __init__(R, id, at=(0, 0, 0), props=(), h=3.2, name=''):
        R.id, R.at, R.h, R.name = id, at, h, name; R.F = []; R.props = []; R.solids = []; R.signs = []; R.lights = []; R.wins = []; R.points = []; R.parts = [None]; R.cur = 0; R.G = []; R.pages = list(props); R.M = [np.eye(4)]; R.prints = {}; R.info = {}; R.rng = np.random.default_rng(sum(map(ord, id))); R.probe = None; R.zones = []; R.hole = None; R.sides = []; R._lib = {}
    # ---------------------------------------------------------------- frames: with R.frame(x, y, z, yaw): everything inside is in that frame
    def side(R, x, z, yaw, w, h): """a second street front (a corner shop): x, z its middle on the wall's outside, yaw the way you face as you look in"""; R.sides.append(dict(x=round(x, 3), z=round(z, 3), yaw=round(yaw, 5), w=w, h=h))
    @contextlib.contextmanager
    def frame(R, x=0, y=0, z=0, yaw=0):
        m = np.eye(4); m[:3, :3] = rot(yaw); m[:3, 3] = (x, y, z); R.M.append(R.M[-1] @ m)
        try: yield R
        finally: R.M.pop()
    @contextlib.contextmanager
    def upright(R, z=0, back=False):
        """stands what is made inside on the wall at z: its (x, z) become (x, height) and its y comes out of the wall, towards -z (back: +z, x mirrored). For round things: poly, lathe, cyl"""
        m = np.eye(4); m[:3, :3] = [[-1, 0, 0], [0, 0, 1], [0, 1, 0]] if back else [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; m[2, 3] = z; R.M.append(R.M[-1] @ m)
        try: yield R
        finally: R.M.pop()
    def _p(R, p): p = np.asarray(p, float); m = R.M[-1]; return p @ m[:3, :3].T + m[:3, 3]
    def _n(R, n): return np.asarray(n, float) @ R.M[-1][:3, :3].T
    def _yaw(R): m = R.M[-1]; return math.atan2(m[0, 2], m[0, 0])
    @contextlib.contextmanager
    def part(R, name, pivot, **what):
        p = R._p(pivot); R.parts.append(dict(name=name, at=[round(float(v), 4) for v in p], yaw=round(R._yaw(), 4), **what)); old, R.cur = R.cur, len(R.parts) - 1
        try: yield R
        finally: R.cur = old
    # ---------------------------------------------------------------- faces
    def grid(R, P, N, uv, surf, tint=None, glow=0, lamp=None, ts=None, two=False, print_=None):
        f = Face(); f.P = R._p(np.asarray(P, float)); N = R._n(np.asarray(N, float)); f.N = N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9); f.uv = np.asarray(uv, float); f.out = surf.startswith('out:'); f.surf = surf.replace('out:', '')
        if print_ is None and f.surf not in SURF: raise KeyError('no surface ' + f.surf)
        f.tint = lin(tint) if tint is not None else (np.array(SURF[f.surf][1:4]) if print_ is None else np.ones(3)); f.glow = glow; f.lamp = lamp; f.part = R.cur; f.ts = ts; f.poly = None; f.print = print_; f.two = two; f.nolight = False
        R.F.append(f); return f
    def quad(R, a, b, c, d, surf, tint=None, uv=None, turn=False, off=None, **k):
        a, b, c, d = [np.asarray(v, float) for v in (a, b, c, d)]; w, h = np.linalg.norm(b - a), np.linalg.norm(d - a); n = unit(np.cross(b - a, d - a))
        if uv is None:
            o = off if off is not None else (R.rng.random(2) * 4 if min(w, h) < 1.2 else (0, 0)); uv = np.array([[[0, 0], [w, 0]], [[0, h], [w, h]]], float) + o
            if turn: uv = uv[..., ::-1]
            if 'print_' not in k: uv = uv / SURF[surf.replace('out:', '')][0]
        return R.grid([[a, b], [d, c]], np.broadcast_to(n, (2, 2, 3)), uv, surf, tint, **k)
    def box(R, x, y, z, w, h, d, surf, tint=None, yaw=0, bevel=None, solid=None, cover=False, skip='', glow=0, turn=False, surfs=None, lamp=None, tilt=0):
        """skip: letters of the faces to leave out: b bottom t top n (-z) s (+z) w (-x) e (+x). surfs: {'t': (surf, tint)} other stuff on some faces"""
        if solid: R.solid(x, y, z, w, h, d, yaw, solid, cover)
        X, Y, Z = w / 2, h / 2, d / 2; b = min(bevel if bevel is not None else (.004 if min(w, h, d) > .03 else 0), X * .45, Y * .45, Z * .45); q = rot(yaw)
        if tilt: ct, st = math.cos(tilt), math.sin(tilt); q = q @ np.array([[1, 0, 0], [0, ct, -st], [0, st, ct]])
        o = A3(x, y + Y, z); T = lambda *p: q @ A3(*p) + o; nn = lambda *p: q @ A3(*p)
        FS = {'s': ((-1, 0, 0), (1, 0, 0), (0, 0, 1)), 'n': ((1, 0, 0), None, (0, 0, -1)), 'e': ((0, 0, 1), None, (1, 0, 0)), 'w': ((0, 0, -1), None, (-1, 0, 0)), 't': ((-1, 0, 0), None, (0, 1, 0)), 'b': ((-1, 0, 0), None, (0, -1, 0))}
        def put(key, a_, b_, c_, d_):
            s, t = (surfs or {}).get(key, (surf, tint)); R.quad(T(*a_), T(*b_), T(*c_), T(*d_), s, t, glow=glow, lamp=lamp, turn=turn)
        if 's' not in skip: put('s', (-X + b, -Y + b, Z), (X - b, -Y + b, Z), (X - b, Y - b, Z), (-X + b, Y - b, Z))
        if 'n' not in skip: put('n', (X - b, -Y + b, -Z), (-X + b, -Y + b, -Z), (-X + b, Y - b, -Z), (X - b, Y - b, -Z))
        if 'e' not in skip: put('e', (X, -Y + b, Z - b), (X, -Y + b, -Z + b), (X, Y - b, -Z + b), (X, Y - b, Z - b))
        if 'w' not in skip: put('w', (-X, -Y + b, -Z + b), (-X, -Y + b, Z - b), (-X, Y - b, Z - b), (-X, Y - b, -Z + b))
        if 't' not in skip: put('t', (-X + b, Y, Z - b), (X - b, Y, Z - b), (X - b, Y, -Z + b), (-X + b, Y, -Z + b))
        if 'b' not in skip: put('b', (-X + b, -Y, -Z + b), (X - b, -Y, -Z + b), (X - b, -Y, Z - b), (-X + b, -Y, Z - b))
        if b > 0 and not lamp:   # rounded edges: they catch the light
            m = SURF[surf.replace('out:', '')][0]
            def edge(p0, p1, na, nb):   # p0, p1: the ends of the sharp edge; na, nb the two faces' normals
                p0, p1, na, nb = map(lambda v: A3(*v), (p0, p1, na, nb)); t = unit(p1 - p0); p0 = p0 + t * b; p1 = p1 - t * b; A0, A1, B0, B1 = p0 - nb * b, p1 - nb * b, p0 - na * b, p1 - na * b
                if np.dot(np.cross(A1 - A0, B0 - A0), na + nb) < 0: A0, A1, B0, B1 = A1, A0, B1, B0
                L = np.linalg.norm(p1 - p0); u = R.rng.random() * 3; R.grid([[q @ A0 + o, q @ A1 + o], [q @ B0 + o, q @ B1 + o]], [[q @ na] * 2, [q @ nb] * 2], np.array([[[u, 0], [u + L, 0]], [[u, b], [u + L, b]]]) / m, surf, tint, glow=glow)
            s_ = {'s': (0, 0, 1), 'n': (0, 0, -1), 'e': (1, 0, 0), 'w': (-1, 0, 0), 't': (0, 1, 0), 'b': (0, -1, 0)}
            for a_, b_ in (('s', 't'), ('n', 't'), ('e', 't'), ('w', 't'), ('s', 'e'), ('s', 'w'), ('n', 'e'), ('n', 'w'), ('s', 'b'), ('n', 'b'), ('e', 'b'), ('w', 'b')):
                if a_ in skip or b_ in skip: continue
                na, nb = np.array(s_[a_]), np.array(s_[b_]); ax = np.abs(np.cross(na, nb)); m0 = (na + nb) * (X, Y, Z); e = ax * (X, Y, Z); edge(m0 - e, m0 + e, na, nb)
    def poly(R, pts, y, surf, tint=None, up=True, holes=(), cut=None, **k):
        """a level polygon (x, z); its light picture covers its bounding box. holes: [(x0, z0, x1, z1)] are cut out"""
        from shapely.geometry import Polygon, box as sbox
        pg = Polygon(pts)
        for h in holes: pg = pg.difference(sbox(*h))
        if cut is not None: pg = pg.difference(cut)   # (any shapely shape)
        x0, z0, x1, z1 = pg.bounds; m = SURF[surf.replace('out:', '')][0]; s = 1 if up else -1; n = (0, s, 0)
        C = [(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)] if up else [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
        f = R.quad(*C, surf, tint, off=(0, 0), **k); f.poly = (pg, (x0, z0, x1, z1), up); return f
    def tube(R, pts, r, surf, tint=None, n=8, closed=False, caps=True, glow=0, lamp=None):
        P = np.asarray(pts, float); k = len(P); T = np.array([unit(P[min(i + 1, k - 1)] - P[max(i - 1, 0)]) for i in range(k)]); up = A3(0, 1, 0) if abs(T[0][1]) < .9 else A3(1, 0, 0); u = unit(np.cross(T[0], up)); g, N = [], []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); m = SURF[surf.replace('out:', '')][0]
        a = np.linspace(0, 2 * np.pi, n + 1); uv = np.zeros((k, n + 1, 2)); rr = np.broadcast_to(r, (k,))
        for i in range(k):
            u = unit(u - T[i] * np.dot(u, T[i])); v = np.cross(T[i], u); d = np.outer(np.cos(a), u) + np.outer(np.sin(a), v); g.append(P[i] + d * rr[i]); N.append(d); uv[i, :, 0] = a / (2 * np.pi) * max(1, round(2 * np.pi * rr[i] / m * 4)) / 4 if False else a * rr[i] / m; uv[i, :, 1] = L[i] / m
        f = R.grid(g, N, uv, surf, tint, glow=glow, lamp=lamp)
        if caps:
            for e, s in ((0, -1), (k - 1, 1)):
                c = P[e]; d = N[e]; R.grid([[c] * (n + 1), (c + d * rr[e]) if True else 0][::-1] if s > 0 else [[c] * (n + 1), c + d * rr[e]], np.broadcast_to(T[e] * s, (2, n + 1, 3)), np.stack([np.zeros((n + 1, 2)), np.stack([np.cos(a), np.sin(a)], 1) * rr[e] / m][::-1] if s > 0 else [np.zeros((n + 1, 2)), np.stack([np.cos(a), np.sin(a)], 1) * rr[e] / m]), surf, tint, glow=glow)
        return f
    def lathe(R, prof, x, y, z, surf, tint=None, n=16, glow=0, lamp=None, arc=(0, 2 * math.pi), inside=False):
        """prof: [(radius, height) ...] from the foot up, turned round the upright through x, z; repeat a point for a sharp edge"""
        p = np.asarray(prof, float); a = np.linspace(arc[0], arc[1], n + 1); m = SURF[surf.replace('out:', '')][0]; s = -1 if inside else 1; seg = [[0]]
        for i in range(1, len(p)):
            if np.allclose(p[i], p[i - 1]): seg.append([i])
            else: seg[-1].append(i)
        for g in seg:
            if len(g) < 2: continue
            q = p[g]; t = np.gradient(q, axis=0) if len(q) > 2 else np.repeat((q[1:] - q[:-1]), 2, 0); nr = np.stack([t[:, 1], -t[:, 0]], 1); nr /= np.maximum(np.linalg.norm(nr, axis=1, keepdims=True), 1e-9); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
            P = np.stack([x + np.outer(q[:, 0], np.sin(a)), np.repeat(y + q[:, 1:2], n + 1, 1), z + np.outer(q[:, 0], np.cos(a))], -1); N = np.stack([np.outer(nr[:, 0], np.sin(a)), np.repeat(nr[:, 1:2], n + 1, 1), np.outer(nr[:, 0], np.cos(a))], -1) * s; r0 = q[:, 0].max(); uv = np.stack([np.repeat(a[None] * r0 / m, len(q), 0), np.repeat(L[:, None] / m, n + 1, 1)], -1)
            if inside: P, N, uv = P[:, ::-1], N[:, ::-1], uv[:, ::-1]
            R.grid(P, N, uv, surf, tint, glow=glow, lamp=lamp)
    def cyl(R, x, y, z, r, h, surf, tint=None, n=16, r2=None, **k): r2 = r if r2 is None else r2; R.lathe([(0, 0), (r, 0), (r, 0), (r2, h), (r2, h), (0, h)], x, y, z, surf, tint, n, **k)
    # ---------------------------------------------------------------- walls
    def wall(R, a, b, surf, tint=None, h=None, y=0, th=.15, holes=(), dado=None, skirt=None, crown=None, solid='plaster', back=None, jamb=None, off=None, ends=False):
        """from a to b, its inside on the LEFT going a -> b (so a room's walls run clockwise seen from above, +x left, +z in).
        holes: (u0, u1, y0, y1[, 'open' or 'win']) metres from a and above y; 'win' stops you but not your sight. dado: (height, surf, tint[, cap tint]) · skirt: (height, tint) · back: (surf, tint) for its other side"""
        a, b = np.asarray(a, float), np.asarray(b, float); h = R.h if h is None else h; L = np.linalg.norm(b - a); t = (b - a) / L; n = np.array([t[1], -t[0]]); hs = sorted(holes); at = lambda u, yy, o=0: A3(a[0] + t[0] * u + n[0] * o, y + yy, a[1] + t[1] * u + n[1] * o); m = lambda s: SURF[s.replace('out:', '')][0]; o0 = off if off is not None else 0
        def panel(u0, u1, y0, y1, side, s, c, o=0):
            if u1 - u0 < 1e-3 or y1 - y0 < 1e-3: return
            uv = np.array([[[u0, y0], [u1, y0]], [[u0, y1], [u1, y1]]]) / m(s) + [o0, 0]
            if side > 0: R.quad(at(u1, y0, o), at(u0, y0, o), at(u0, y1, o), at(u1, y1, o), s, c, uv=np.array([[[-u1, y0], [-u0, y0]], [[-u1, y1], [-u0, y1]]]) / m(s) + [o0, 0])
            else: R.quad(at(u0, y0, -th), at(u1, y0, -th), at(u1, y1, -th), at(u0, y1, -th), s, c, uv=uv)
        def cut(u0, u1, y0, y1, f_):   # the rectangle without its holes
            us = u0; fn = lambda a_, b_, c_, d_: f_(a_, b_, c_, d_) if d_ > c_ + 1e-6 and b_ > a_ + 1e-6 else None
            for q in hs:
                q0, q1 = max(q[0], u0), min(q[1], u1)
                if q1 <= q0: continue
                fn(us, q0, y0, y1); fn(q0, q1, y0, min(y1, q[2])); fn(q0, q1, max(y0, q[3]), y1); us = q1
            fn(us, u1, y0, y1)
        d = dado[0] if dado else 0
        cut(0, L, d, h, lambda *q: panel(*q, 1, surf, tint))
        if dado:
            cut(0, L, 0, d, lambda *q: panel(*q, 1, dado[1], dado[2]))
            if len(dado) > 3: cut(0, L, d - .001, d, lambda u0, u1, *_: u1 - u0 > .02 and R._bar(at, t, u0, u1, d - .03, .055, .03, 'paint', dado[3]))
        if skirt: cut(0, L, 0, .001, lambda u0, u1, *_: u1 - u0 > .02 and R._bar(at, t, u0, u1, 0, skirt[0], .016, skirt[2] if len(skirt) > 2 else 'paint', skirt[1]))
        if crown: cut(0, L, h - .001, h, lambda u0, u1, *_: u1 - u0 > .02 and R._bar(at, t, u0, u1, h - crown[0], crown[0], crown[0] * .7, 'paint', crown[1]))
        if back: cut(0, L, 0, h, lambda *q: panel(*q, -1, back[0], back[1]))
        js, jt = jamb or (surf, tint)
        for q in hs:
            u0, u1, y0, y1 = q[:4]
            if len(q) > 4 and q[4] == 'nojamb': continue
            R.quad(at(u0, y0, -th), at(u0, y0), at(u0, y1), at(u0, y1, -th), js, jt); R.quad(at(u1, y0), at(u1, y0, -th), at(u1, y1, -th), at(u1, y1), js, jt); R.quad(at(u0, y1, -th), at(u0, y1), at(u1, y1), at(u1, y1, -th), js, jt)
            if y0 > .01: R.quad(at(u0, y0), at(u0, y0, -th), at(u1, y0, -th), at(u1, y0), js, jt)
        if ends:
            for u, s in ((0, -1), (L, 1)):
                if s < 0: R.quad(at(u, 0), at(u, 0, -th), at(u, h, -th), at(u, h), surf, tint)
                else: R.quad(at(u, 0, -th), at(u, 0), at(u, h), at(u, h, -th), surf, tint)
        if solid:
            yaw = math.atan2(-t[1], t[0])
            def sol(u0, u1, y0, y1, mat=solid, see=False):
                if u1 - u0 < .01 or y1 - y0 < .01: return
                c = at((u0 + u1) / 2, y0, -th / 2); R.solid(c[0], y0 + y, c[2], u1 - u0, y1 - y0, th, yaw, mat, see=see)
            cut(0, L, 0, h, sol)
            for q in hs:
                if len(q) > 4 and q[4] == 'win': sol(q[0], q[1], q[2], q[3], 'glass', True)
    def _bar(R, at, t, u0, u1, y, h, d, surf, tint):
        c = at((u0 + u1) / 2, y, d / 2); yaw = math.atan2(-t[1], t[0]); R.box(c[0], y + (at(0, 0)[1]), c[2], u1 - u0, h, d, surf, tint, yaw=yaw, bevel=min(.006, d * .4), skip='b' if y == 0 else '')
    # ---------------------------------------------------------------- things
    def lib(R, name):
        if name not in R._lib: R._lib[name] = np.load(f'{WORK}/props/{name}.npz')
        return R._lib[name]
    def prop(R, name, x, y, z, yaw=0, s=1, solid=None, cover=False, tilt=0, roll=0, tint=(1, 1, 1), glow=0, see=False, foot=True, sy=None):
        g = R.lib(name); pg = str(g['page'])
        if pg not in R.pages: R.pages.append(pg)
        P = g['P'] * (np.array([s, sy or s, s])); N = g['N']; lo, hi = P.min(0), P.max(0)
        ct, st, cr, sr = math.cos(tilt), math.sin(tilt), math.cos(roll), math.sin(roll); q = rot(yaw) @ np.array([[1, 0, 0], [0, ct, -st], [0, st, ct]]) @ np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
        W = P @ q.T
        if foot: W = W - [0, W[:, 1].min(), 0]
        R.props.append(dict(name=name, P=R._p(W + [x, y, z]), N=R._n(N @ q.T), U=g['U'], L=g['L'], I=g['I'], C=g['C'] * np.asarray(tint), tint=np.asarray(tint, float), page=pg, part=R.cur, glow=glow))
        if solid:
            c = rot(yaw) @ ((lo + hi) / 2); w = hi - lo
            if tilt or roll: lo2, hi2 = W.min(0), W.max(0); c, w = (lo2 + hi2) / 2, hi2 - lo2; R.solid(x + c[0], y, z + c[2], w[0], w[1], w[2], 0, solid, cover, see)
            else: R.solid(x + c[0], y, z + c[2], w[0], w[1], w[2], yaw, solid, cover, see)
    def size(R, name): g = R.lib(name)['P']; return g.min(0), g.max(0)
    def solid(R, x, y, z, w, h, d, yaw=0, mat='wood', cover=False, see=False, kind=None):
        c = R._p((x, y, z)); b = dict(x=round(float(c[0]), 3), z=round(float(c[2]), 3), y0=round(float(c[1]), 3), y1=round(float(c[1] + h), 3), hx=round(w / 2, 3), hz=round(d / 2, 3), yaw=round(yaw + R._yaw(), 4), mat=mat)
        if cover: b['cover'] = 1
        if see: b['see'] = 1
        if kind: b['kind'] = kind
        if R.cur: b['part'] = R.cur
        R.solids.append(b); return b
    def point(R, name, x, y, z, yaw=0, **what): p = R._p((x, y, z)); R.points.append(dict(name=name, x=round(float(p[0]), 3), y=round(float(p[1]), 3), z=round(float(p[2]), 3), yaw=round(yaw + R._yaw(), 3), **what))
    # ---------------------------------------------------------------- light
    def spot(R, p, d, I, col='#ffdcae', angle=60, soft=.35, r=.04, group='A'):
        """a lamp with no shape of its own (the fitting is drawn apart): I: how bright a white card is at 1 m, facing it"""
        R.lights.append(dict(p=R._p(p), d=unit(R._n(d)), I=lin(col) / lin(col).max() * I, c=math.cos(math.radians(angle)), s=soft, r=r, g=group))
    def lamp(R, a, b, c, d, E, col='#ffdcae', group='A', surf='paint', glow=None, show=True):
        """a glowing rectangle that lights the room: E: its brightness (1: a white wall in a well lit room). show=False: light without a shape"""
        a, b, c, d = [np.asarray(v, float) for v in (a, b, c, d)]; k = lin(col); k = k / k.max(); n = unit(np.cross(b - a, d - a))
        if show: f = R.quad(a, b, c, d, surf, col, glow=glow if glow is not None else min(E, 12), lamp=group); f.nolight = True
        R.lights.append(dict(q=[R._p(a), R._p(b), R._p(d)], n=R._n(n), E=k * E, A=np.linalg.norm(np.cross(b - a, d - a)), g=group))
    def window(R, a, b, c, d, bars=(1, 1), sky=1.0):
        """an opening for daylight, corners anticlockwise seen from INSIDE. bars: panes across and up (their shadow lies in the sun's patch)"""
        R.wins.append(dict(q=[R._p(v) for v in (a, b, d)], bars=bars, sky=sky))
    def glass(R, a, b, c, d, kind='pane', tint='#cfe0dd', two=True):
        R.G.append(dict(P=np.array([R._p(v) for v in (a, b, c, d)]), kind=kind, tint=lin(tint), part=R.cur))
    # ---------------------------------------------------------------- pictures
    def mirror(R, a, b, c, d, eye=1.62, far=1.9, px=300):
        """a looking glass on the face a b c d (a: its lower left corner). bake.py paints what somebody `far` metres before it sees there, their eyes `eye` above the floor"""
        from PIL import Image; w, h = (float(np.linalg.norm(np.subtract(q, a))) for q in (b, d)); im = Image.new('RGB', (8, 8), '#000000'); f = R.decal(im, a, b, c, d, glow=4, size=(int(px * w), int(px * h))); f.mirror = (R._p((0, eye, 0))[1], far); return f
    def decal(R, img, a, b, c, d, glow=0, tint=(1, 1, 1), size=None, key=None, mul=False):
        """img on the face a b c d (a: its lower left corner); mul: it only darkens what is under it (white: nothing), for dirt and stains; size: how many pixels it gets on the sheet"""
        if not isinstance(img, str): k = key or f'i{len(R.prints)}'; R.prints.setdefault(k, (img, size or img.size)); img = k
        f = R.quad(a, b, c, d, 'paper', None, uv=np.array([[[0, 0], [1, 0]], [[0, 1], [1, 1]]], float), print_=img, glow=glow); f.tint = np.asarray(tint, float); f.two = 'mul' if mul else f.two; return f
