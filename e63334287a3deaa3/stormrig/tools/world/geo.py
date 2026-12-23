"""The kit the world is built with: bevelled boxes, beams, pipes, turned shapes, extrusions, carved rock (a field of distances
meshed by surface nets), openness and lamplight worked out by casting rays (embree), and a writer for pack.mjs.
Metres, +Y up, +Z forward (yaw 0), yaw turns toward +X. Every corner carries: surface, tint (.5 = as scanned), openness, wet, glow."""
import json, math, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); INFO = json.load(open(HERE + '/layers.json')); TILE = [i['m'] for i in INFO]; L = {i['name']: k for k, i in enumerate(INFO)}; globals().update(L)
GRAIN = {L['PLANKS'], L['TIMBER'], L['PAINTWOOD'], L['CORRUG']}; rng = np.random.default_rng(11)


def V(*a): return np.array(a if len(a) > 1 else a[0], float)
def unit(v): v = np.asarray(v, float); return v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))
def rotY(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rotX(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def rotZ(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def euler(yaw=0, pitch=0, roll=0): return rotY(yaw) @ rotX(pitch) @ rotZ(roll)
def tone(k, r=1., g=1., b=1.): return (.5 * math.sqrt(k * r), .5 * math.sqrt(k * g), .5 * math.sqrt(k * b))   # a multiplier as a tint: 1 = as scanned
def paint(hexv, k=1.):
    """A tint that turns a mid-grey painted surface (mean .6) into this colour."""
    c = np.array([(hexv >> 16) & 255, (hexv >> 8) & 255, hexv & 255]) / 255.; return tuple(np.clip(.5 * np.sqrt(c ** 2.2 * k / .32), 0, 1))
def glow(r, g, b): return tuple(np.sqrt(np.array([r, g, b])) * .5)


class Mesh:
    __slots__ = ('v', 'n', 'uv', 'l', 'c', 'w', 'g', 't')
    def __init__(s, v, n, uv, t, lay=0, tint=(.5, .5, .5), wet=0., glow=0.):
        s.v = np.asarray(v, float).reshape(-1, 3); k = len(s.v); s.n = unit(np.asarray(n, float).reshape(-1, 3)); s.uv = np.asarray(uv, float).reshape(-1, 2); s.t = np.asarray(t, int).reshape(-1, 3)
        s.l = np.full(k, lay) if np.isscalar(lay) else np.asarray(lay); c = np.asarray(tint, float); s.c = np.tile(c, (k, 1)) if c.ndim == 1 else c; s.w = np.full(k, float(wet)) if np.isscalar(wet) else np.asarray(wet, float); s.g = np.full(k, float(glow)) if np.isscalar(glow) else np.asarray(glow, float)
    def copy(s, **k): m = Mesh.__new__(Mesh); [setattr(m, a, k.get(a, getattr(s, a))) for a in Mesh.__slots__]; return m
    def rot(s, R): return s.copy(v=s.v @ R.T, n=s.n @ R.T)
    def at(s, x, y, z, yaw=0, pitch=0, roll=0):
        if yaw or pitch or roll: s = s.rot(euler(yaw, pitch, roll))
        return s.copy(v=s.v + [x, y, z])
    def scale(s, k): k = np.broadcast_to(np.asarray(k, float), 3); return s.copy(v=s.v * k, n=unit(s.n / k), t=s.t if np.prod(k) > 0 else s.t[:, ::-1])
    def tint(s, c): return s.copy(c=np.tile(np.asarray(c, float), (len(s.v), 1)))
    def shade(s, k): return s.copy(c=np.clip(s.c * math.sqrt(k), 0, 1))
    def lit(s, k): return s.copy(g=np.full(len(s.v), float(k)))
    def damp(s, k): return s.copy(w=np.full(len(s.v), float(k)))


def join(ms):
    ms = [m for m in ms if m is not None and len(m.v)]
    if not ms: return None
    if len(ms) == 1: return ms[0]
    off = np.cumsum([0] + [len(m.v) for m in ms]); return Mesh(*[np.concatenate([getattr(m, a) for m in ms]) for a in ('v', 'n', 'uv')], np.concatenate([m.t + o for m, o in zip(ms, off)]), *[np.concatenate([getattr(m, a) for m in ms]) for a in ('l', 'c', 'w', 'g')])


# ---------------------------------------------------------------- shapes
def box(sx, sy, sz, lay=0, tint=(.5, .5, .5), bev=None, grain=None, faces=63, uvs=1., wet=0, glow=0):
    """A box round the origin with a soft bevel. faces: bits +x 1, -x 2, +y 4, -y 8, +z 16, -z 32 (leave out what is never seen)."""
    h = np.array([sx, sy, sz]) / 2; b = min(bev if bev is not None else .02, h.min() * .45); P, N, UV, T = [], [], [], []; idx = {}; off = rng.random(2) * 7; m = TILE[lay]
    for f in range(6):
        if not faces >> f & 1 and b <= 0: continue
        ax = f // 2; sg = 1 if f % 2 == 0 else -1; a1, a2 = [(2, 1), (0, 2), (0, 1)][ax]; n = np.zeros(3); n[ax] = sg; base = len(P)
        long = grain if grain is not None else (int(np.argmax(h)) if lay in GRAIN else None)
        for k in range(4):
            q = np.zeros(3); q[ax] = sg * h[ax]; s1 = (-1, 1, 1, -1)[k]; s2 = (-1, -1, 1, 1)[k]; q[a1] = s1 * (h[a1] - b); q[a2] = s2 * (h[a2] - b); P.append(q); N.append(n); u, v = q[a1], q[a2]
            if long is not None and long == a1: u, v = v, u
            elif long is None and ax == 1: pass
            UV.append(((u * (sg if long is None and ax != 1 else 1)) / m * uvs + off[0], v / m * uvs + off[1])); idx[(f, s1, s2)] = base + k
        flip = (ax == 0) ^ (sg < 0) ^ (ax == 1)
        if faces >> f & 1: T += [(base, base + 1, base + 2), (base, base + 2, base + 3)] if not flip else [(base, base + 2, base + 1), (base, base + 3, base + 2)]
    if b > 0:
        P_ = np.array(P); q = []
        def quad(a, b_, c, d, out):
            nn = np.cross(P_[b_] - P_[a], P_[c] - P_[a]); (q.extend([(a, b_, c), (a, c, d)]) if nn @ out > 0 else q.extend([(a, c, b_), (a, d, c)]))
        ax12 = {0: (2, 1), 1: (0, 2), 2: (0, 1)}
        def vid(f, sgn): ax = f // 2; a1, a2 = ax12[ax]; return idx[(f, sgn[a1], sgn[a2])]
        for i in range(3):
            for j in range(i + 1, 3):
                k = 3 - i - j
                for si in (1, -1):
                    for sj in (1, -1):
                        fi = i * 2 + (si < 0); fj = j * 2 + (sj < 0)
                        if not (faces >> fi & 1 and faces >> fj & 1): continue
                        s0 = {i: si, j: sj, k: -1}; s1 = {i: si, j: sj, k: 1}; out = np.zeros(3); out[i] = si; out[j] = sj; quad(vid(fi, s0), vid(fi, s1), vid(fj, s1), vid(fj, s0), out)
        for sx_ in (1, -1):
            for sy_ in (1, -1):
                for sz_ in (1, -1):
                    f = (0 + (sx_ < 0), 2 + (sy_ < 0), 4 + (sz_ < 0))
                    if not all(faces >> x & 1 for x in f): continue
                    s = {0: sx_, 1: sy_, 2: sz_}; a, b_, c = (vid(x, s) for x in f); nn = np.cross(P_[b_] - P_[a], P_[c] - P_[a]); q.append((a, b_, c) if nn @ np.array([sx_, sy_, sz_]) > 0 else (a, c, b_))
        T += q
    return Mesh(P, N, UV, T, lay, tint, wet, glow)
def slab(x0, y0, z0, x1, y1, z1, lay=0, tint=(.5, .5, .5), **k): return box(x1 - x0, y1 - y0, z1 - z0, lay, tint, **k).at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
def look(d, up=(0, 1, 0)):
    """A turn that sends +Y along d (beams, pipes)."""
    y = unit(V(d)); u = V(up); u = V(0, 0, 1) if abs(y @ u) > .98 else u; x = unit(np.cross(u, y)); z = np.cross(x, y); return np.column_stack([x, y, z])
def beam(a, b, w, h=None, lay=TIMBER, tint=(.5, .5, .5), up=(0, 1, 0), bev=.015, faces=63):
    a, b = V(a), V(b); return box(w, np.linalg.norm(b - a), h or w, lay, tint, bev=bev, faces=faces).rot(look(b - a, up)).at(*((a + b) / 2))
def cyl(r0, h, r1=None, seg=16, lay=PLATE, tint=(.5, .5, .5), caps=3, bev=.0, wet=0, glow=0, y0=0.):
    """A turned barrel standing on y0. caps: 1 bottom, 2 top."""
    r1 = r0 if r1 is None else r1; b = min(bev, h * .3, r0 * .3)
    pro = [(r0, 0), (r1, h)] if b <= 0 else [(r0 - b, 0), (r0, b), (r1, h - b), (r1 - b, h)]
    return lathe(([(0, 0)] if caps & 1 else []) + pro + ([(0, h)] if caps & 2 else []), seg, lay, tint, wet=wet, glow=glow).at(0, y0, 0)
def lathe(pro, seg=16, lay=PLATE, tint=(.5, .5, .5), sharp=35, wet=0, glow=0, arc=2 * math.pi, uvs=1.):
    """Turn a profile [(radius, y), ...] (upward or outward order: outside is on the right going up) round the Y axis. Corners sharper than `sharp` stay sharp."""
    pro = [V(*p) for p in pro]; m = TILE[lay]; a = np.linspace(0, arc, seg + 1); ca, sa = np.cos(a), np.sin(a); P, N, UV, T = [], [], [], []; k = len(pro); segn = []
    for i in range(k - 1): d = pro[i + 1] - pro[i]; segn.append(unit(V(d[1], -d[0])))
    s = 0.; base = 0; rm = max(p[0] for p in pro); turns = max(1, round(arc * rm / m * uvs))
    for i in range(k - 1):
        n0 = n1 = segn[i]
        if i > 0 and segn[i - 1] @ segn[i] > math.cos(math.radians(sharp)): n0 = unit(segn[i - 1] + segn[i])
        if i < k - 2 and segn[i + 1] @ segn[i] > math.cos(math.radians(sharp)): n1 = unit(segn[i + 1] + segn[i])
        s1 = s + np.linalg.norm(pro[i + 1] - pro[i]); flat = abs(segn[i][1]) > .9
        for p, n, u in ((pro[i], n0, s), (pro[i + 1], n1, s1)):
            P.append(np.column_stack([p[0] * sa, np.full(seg + 1, p[1]), p[0] * ca])); N.append(np.column_stack([n[0] * sa, np.full(seg + 1, n[1]), n[0] * ca])); UV.append(np.column_stack([p[0] * sa / m, p[0] * ca / m]) * uvs if flat else np.column_stack([a / arc * turns, np.full(seg + 1, u / m * uvs)]))
        for j in range(seg):
            q = (base + j, base + j + 1, base + seg + 1 + j + 1, base + seg + 1 + j)
            if pro[i][0] > 1e-6: T.append((q[0], q[1], q[2]))
            if pro[i + 1][0] > 1e-6: T.append((q[0], q[2], q[3]))
        base += 2 * (seg + 1); s = s1
    return Mesh(np.concatenate(P), np.concatenate(N), np.concatenate(UV), T, lay, tint, wet, glow)
def smooth(pts, n=6):
    P = np.asarray(pts, float); k = len(P); out = []
    for i in range(k - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(k - 1, i + 2)]
        for u in np.arange(n) / n: out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out + [P[-1]])
def tube(path, r, seg=8, lay=RUST, tint=(.5, .5, .5), caps=True, wet=0, glow=0):
    P = np.asarray(path, float); k = len(P); d = unit(np.gradient(P, axis=0)); up = V(0, 1, 0) if abs(d[0][1]) < .9 else V(1, 0, 0); x = unit(np.cross(up, d[0])); a = np.linspace(0, 2 * math.pi, seg + 1); vs, ns, uv, T = [], [], [], []; s = 0; m = TILE[lay]; r = np.broadcast_to(np.asarray(r, float), k)
    for i in range(k):
        x = unit(x - d[i] * (x @ d[i])); y = np.cross(d[i], x); n = np.outer(np.cos(a), x) + np.outer(np.sin(a), y); s += np.linalg.norm(P[i] - P[i - 1]) if i else 0; vs.append(P[i] + n * r[i]); ns.append(n); uv.append(np.column_stack([a / (2 * math.pi) * max(1, round(2 * math.pi * r.max() / m)), np.full(seg + 1, s / m)]))
        if i:
            b = (i - 1) * (seg + 1)
            for j in range(seg): T += [(b + j, b + j + 1, b + seg + 1 + j + 1), (b + j, b + seg + 1 + j + 1, b + seg + 1 + j)]
    M = Mesh(np.concatenate(vs), np.concatenate(ns), np.concatenate(uv), T, lay, tint, wet, glow)
    if caps: M = join([M] + [Mesh(np.vstack([P[e], vs[e]]), np.tile(d[e] * sg, (seg + 2, 1)), np.zeros((seg + 2, 2)), [(0, 1 + j, 2 + j) if sg > 0 else (0, 2 + j, 1 + j) for j in range(seg)], lay, tint, wet, glow) for e, sg in ((0, -1), (-1, 1))])
    return M
def pipe(pts, r, seg=8, lay=RUST, tint=(.5, .5, .5), flange=0, **k):
    """A pipe through square-ish bends, with flanges every so often."""
    P = [V(p) for p in pts]; Q = [P[0]]
    for i in range(1, len(P) - 1):
        a, b = unit(P[i - 1] - P[i]), unit(P[i + 1] - P[i]); c = min(r * 3, np.linalg.norm(P[i] - P[i - 1]) / 2, np.linalg.norm(P[i + 1] - P[i]) / 2)
        for u in (0, .25, .5, .75, 1): Q.append((1 - u) ** 2 * (P[i] + a * c) + 2 * u * (1 - u) * P[i] + u * u * (P[i] + b * c))
    Q.append(P[-1]); out = [tube(Q, r, seg, lay, tint, **k)]
    if flange:
        for a, b in zip(P[:-1], P[1:]):
            d = b - a; Ln = np.linalg.norm(d)
            for s in np.arange(flange * .5, Ln, flange): out.append(cyl(r * 1.55, r * .8, seg=seg, lay=lay, tint=tint, bev=.01).rot(look(d)).at(*(a + unit(d) * s)))
    return join(out)
def poly(pts, y=0., lay=0, tint=(.5, .5, .5), up=1, wet=0, uvs=1.):
    """A flat polygon [(x, z), ...] (convex, or anything shapely can split)."""
    import shapely; from shapely.geometry import Polygon
    p = Polygon(pts); T = []; P = []; ids = {}
    for g in shapely.constrained_delaunay_triangles(p).geoms:
        q = list(g.exterior.coords)[:3]; k = []
        for c in q: key = (round(c[0], 5), round(c[1], 5)); k.append(ids.setdefault(key, len(ids)))
        a, b, c = (V(*x[:2]) for x in q); cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); T.append(tuple(k) if (cr < 0) == (up > 0) else tuple(k[::-1]))
    v = np.array([(x, y, z) for x, z in ids]); return Mesh(v, np.tile([0, up, 0], (len(v), 1)), v[:, [0, 2]] / TILE[lay] * uvs, T, lay, tint, wet)
PAVED = set()
def gridpoly(pts, y=0., lay=0, tint=(.5, .5, .5), size=8., **k):
    """A big flat polygon cut into squares, so its texture tiles stay in range and it can carry shade."""
    import shapely; from shapely.geometry import Polygon, box as sb
    p = Polygon(pts); x0, z0, x1, z1 = p.bounds; o = []
    for i in range(int((x1 - x0) // size) + 1):
        for j in range(int((z1 - z0) // size) + 1):
            c = p.intersection(sb(x0 + i * size, z0 + j * size, x0 + (i + 1) * size, z0 + (j + 1) * size))
            for g in getattr(c, 'geoms', [c]):
                if g.geom_type == 'Polygon' and g.area > .02: o.append(poly(list(g.exterior.coords)[:-1], y, lay, tint, **k))
    m = join(o); PAVED.update((round(a, 2), round(b, 2)) for a, _, b in m.v); return m
def prism(pts, y0, y1, lay=0, tint=(.5, .5, .5), side=None, stint=None, caps=3, smoothA=30, uvs=1.):
    """Raise a polygon [(x, z), ...] from y0 to y1."""
    pts = [V(*p) for p in pts]; A = sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(pts, pts[1:] + pts[:1])); pts = pts if A > 0 else pts[::-1]; k = len(pts); out = []; sl = lay if side is None else side; m = TILE[sl]; P, N, UV, T = [], [], [], []; s = 0
    ns = [unit(V(b[1] - a[1], -(b[0] - a[0]))) for a, b in zip(pts, pts[1:] + pts[:1])]
    for i in range(k):
        a, b = pts[i], pts[(i + 1) % k]; n = ns[i]; n0 = unit(n + ns[i - 1]) if n @ ns[i - 1] > math.cos(math.radians(smoothA)) else n; n1 = unit(n + ns[(i + 1) % k]) if n @ ns[(i + 1) % k] > math.cos(math.radians(smoothA)) else n; e = np.linalg.norm(b - a); o = len(P)
        P += [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])]; N += [(n0[0], 0, n0[1]), (n1[0], 0, n1[1]), (n1[0], 0, n1[1]), (n0[0], 0, n0[1])]; UV += [(-s / m * uvs, y0 / m * uvs), (-(s + e) / m * uvs, y0 / m * uvs), (-(s + e) / m * uvs, y1 / m * uvs), (-s / m * uvs, y1 / m * uvs)]; T += [(o, o + 2, o + 1), (o, o + 3, o + 2)]; s += e
    out = [Mesh(P, N, UV, T, sl, stint or tint)]
    if caps & 2: out.append(poly(pts, y1, lay, tint, 1, uvs=uvs))
    if caps & 1: out.append(poly(pts, y0, lay, tint, -1, uvs=uvs))
    return join(out)
def quad(a, b, c, d, lay=0, tint=(.5, .5, .5), two=False, uvs=1., flip=False, **k):
    """A sheet: a, b along the bottom, c, d back along the top; faces the side from which that runs anticlockwise. v runs a->d."""
    a, b, c, d = map(V, (a, b, c, d)); n = unit(np.cross(b - a, d - a)); m = TILE[lay] / uvs; w = np.linalg.norm(b - a) / m; h = np.linalg.norm(d - a) / m; uv = [(0, 0), (w, 0), (w, h), (0, h)]; uv = [(y, x) for x, y in uv] if flip else uv
    M = Mesh([a, b, c, d], [n] * 4, np.array(uv) + rng.random(2) * 5, [(0, 1, 2), (0, 2, 3)], lay, tint, **k); return join([M, M.copy(n=-M.n, t=M.t[:, ::-1])]) if two else M
def rope(a, b, r=.02, sag=0., n=8, lay=TIMBER, tint=tone(.5), seg=5):
    a, b = V(a), V(b); u = np.linspace(0, 1, n); P = a + np.outer(u, b - a); P[:, 1] -= np.sin(u * math.pi) * sag; return tube(P, r, seg, lay, tint, caps=False)
def rock(r, seed=0, lay=ROCK, tint=(.5, .5, .5), squash=.7, n=2):
    """A loose stone: a lumpy ball."""
    import trimesh
    s = trimesh.creation.icosphere(subdivisions=n, radius=1.); g = np.random.default_rng(seed); v = np.array(s.vertices); k = np.ones(len(v))
    for _ in range(7): d = unit(g.normal(size=3)); k = np.minimum(k, (.62 + .3 * g.random()) / np.maximum(.2, v @ d))
    v = v * k[:, None] * [1, squash, 1] * (1 + .12 * g.normal(size=3)); n_ = trimesh.Trimesh(v, s.faces, process=False).vertex_normals; an = np.abs(n_); ax = an.argmax(1); uv = np.where((ax == 1)[:, None], v[:, [0, 2]], np.where((ax == 0)[:, None], v[:, [2, 1]], v[:, [0, 1]])); return Mesh(v * r, n_, uv * r / TILE[lay], s.faces, lay, tint)


# ---------------------------------------------------------------- carved rock
def nets(D, org, cell):
    """The skin of a field D[x, y, z] (> 0 = rock), one point a cell (surface nets). Normals point into the air."""
    S = D > 0; nx, ny, nz = D.shape; c = [S[i:nx - 1 + i, j:ny - 1 + j, k:nz - 1 + k] for i in (0, 1) for j in (0, 1) for k in (0, 1)]; cnt = sum(x.astype(np.int8) for x in c); act = (cnt > 0) & (cnt < 8); I = np.argwhere(act); idx = np.full(act.shape, -1, np.int64); idx[act] = np.arange(len(I))
    corner = np.array([(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]); dv = np.stack([D[I[:, 0] + a, I[:, 1] + b, I[:, 2] + c_] for a, b, c_ in corner], 1); acc = np.zeros((len(I), 3)); w = np.zeros(len(I))
    for a in range(8):
        for b in range(a + 1, 8):
            if np.abs(corner[a] - corner[b]).sum() != 1: continue
            x = (dv[:, a] > 0) != (dv[:, b] > 0); t = np.where(x, dv[:, a] / np.where(x, dv[:, a] - dv[:, b], 1), 0); acc += (corner[a] + (corner[b] - corner[a]) * t[:, None]) * x[:, None]; w += x
    P = I + acc / w[:, None]; quads = []
    for ax in range(3):
        o = [slice(None)] * 3; o1 = list(o); o[ax] = slice(0, -1); o1[ax] = slice(1, None); a, b = S[tuple(o)], S[tuple(o1)]; e = np.argwhere(a != b); u, v = [(1, 2), (2, 0), (0, 1)][ax]; ok = (e[:, u] > 0) & (e[:, v] > 0) & (e[:, u] < D.shape[u] - 1) & (e[:, v] < D.shape[v] - 1); e = e[ok]; solid0 = a[tuple(e.T)]
        def cellid(du, dv_): q = e.copy(); q[:, u] += du; q[:, v] += dv_; return idx[tuple(q.T)]
        q = np.column_stack([cellid(-1, -1), cellid(0, -1), cellid(0, 0), cellid(-1, 0)]); q[~solid0] = q[~solid0][:, ::-1]; quads.append(q)
    Q = np.concatenate(quads); p = P; d1 = ((p[Q[:, 0]] - p[Q[:, 2]]) ** 2).sum(1); d2 = ((p[Q[:, 1]] - p[Q[:, 3]]) ** 2).sum(1); s = d1 < d2; T = np.where(s[:, None], np.column_stack([Q[:, 0], Q[:, 1], Q[:, 2]]), np.column_stack([Q[:, 0], Q[:, 1], Q[:, 3]])); T2 = np.where(s[:, None], np.column_stack([Q[:, 0], Q[:, 2], Q[:, 3]]), np.column_stack([Q[:, 1], Q[:, 2], Q[:, 3]])); T = np.vstack([T, T2]); v = np.asarray(org) + P * cell
    fn = np.cross(v[T[:, 1]] - v[T[:, 0]], v[T[:, 2]] - v[T[:, 0]]); n = np.zeros_like(v); [np.add.at(n, T[:, i], fn) for i in range(3)]; return v, unit(n), T
def noise3(p, seed=0):
    """Smooth value noise at points p (n, 3), -1..1."""
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); out = 0
    def h(x, y, z): n = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; n = ((n ^ (n >> 16)) * 2246822519) & 0xffffffff; return ((n ^ (n >> 15)) & 0xffff) / 32767.5 - 1
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): out = out + h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c) * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return out
def fbm3(p, seed=0, oct=4, gain=.5):
    p = np.asarray(p, float); vals = [(gain ** o, noise3(p * 2 ** o + o * 17.3, seed + o)) for o in range(oct)]; return sum(a * v for a, v in vals) / sum(a for a, _ in vals)


# ---------------------------------------------------------------- rays: openness and lamplight
class Rays:
    def __init__(s, V_, T):
        from embreex import rtcore_scene as sc; from embreex.mesh_construction import TriangleMesh
        s.sc = sc.EmbreeScene(); s.tri = np.asarray(V_, 'f4')[np.asarray(T)]; s.m = TriangleMesh(s.sc, s.tri); s.fn = unit(np.cross(s.tri[:, 1] - s.tri[:, 0], s.tri[:, 2] - s.tri[:, 0]))
    def dist(s, o, d, far=1e4): r = s.sc.run(np.asarray(o, 'f4'), np.asarray(d, 'f4'), dists=np.full(len(o), far, 'f4'), query='DISTANCE'); return np.minimum(np.asarray(r), far)
    def hit(s, o, d): return np.asarray(s.sc.run(np.asarray(o, 'f4'), np.asarray(d, 'f4')))
def ball(n): i = np.arange(n) + .5; y = 1 - 2 * i / n; r = np.sqrt(1 - y * y); a = i * 2.399963; return np.column_stack([np.cos(a) * r, y, np.sin(a) * r])
def openness(R, v, n, rays=48, reach=3., lift=.02, floor=.0, t=None):
    """How open each point is, 0..1. With t (triangles) it looks a little way in from every corner, so a panel whose corners are buried in its frame does not go black."""
    if t is not None:
        c = v[t].mean(1); ix = t.reshape(-1); p = (v[t] * .66 + c[:, None] * .34).reshape(-1, 3); a = openness(R, p, n[ix], rays, reach, lift, floor); ar = np.repeat(np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1) + 1e-9, 3); return np.bincount(ix, a * ar, len(v)) / np.maximum(1e-12, np.bincount(ix, ar, len(v)))
    N = len(v); a = unit(np.where(np.abs(n[:, 1:2]) < .9, np.cross(n, [0, 1, 0]), np.cross(n, [1, 0, 0]))); b = np.cross(n, a); i = np.arange(rays) + .5; ct = np.sqrt(1 - i / rays); st = np.sqrt(1 - ct ** 2); ph = i * 2.399963; sp = np.random.default_rng(5).random(N) * 6.283; acc = np.zeros(N)
    for k in range(rays): c, s_ = np.cos(ph[k] + sp), np.sin(ph[k] + sp); D = a * (c * st[k])[:, None] + b * (s_ * st[k])[:, None] + n * ct[k]; t = R.dist(v + n * lift, D, reach); acc += np.minimum(1, t / reach) ** .7
    return floor + (1 - floor) * acc / rays


# ---------------------------------------------------------------- a world, collected and written for pack.mjs
class World:
    def __init__(s, name, cell=16.): s.name = name; s.cell = cell; s.parts = []; s.boxes = []; s.lamps = []; s.spots = {}; s.dyn = {}; s.extra = {}; s.recs = []; s.blob = b''; s.rocks = []
    def add(s, *ms, fine=False, shadow=True):
        for m in ms:
            if m is None: continue
            s.parts.append((m, fine, shadow))
        return s
    def solid(s, x, z, y0, y1, hx, hz, yaw=0, **k): b = dict(x=round(x, 3), z=round(z, 3), y0=round(y0, 3), y1=round(y1, 3), hx=round(hx, 3), hz=round(hz, 3)); b.update({'yaw': round(yaw, 4)} if yaw else {}); b.update(k); s.boxes.append(b); return b
    def lamp(s, x, y, z, col=(1, .66, .32), k=1., r=9., dir=None, half=None, **kw): s.lamps.append(dict(p=[round(x, 3), round(y, 3), round(z, 3)], col=list(col), k=k, r=r, **({'dir': dir, 'half': half} if dir else {}), **kw))
    def spot(s, name, x, z, yaw=0, y=0): s.spots[name] = [round(x, 2), round(y, 2), round(z, 2), round(yaw, 3)]
    def moving(s, name, pivot, *ms, yaw=0): d = s.dyn.setdefault(name, dict(p=list(pivot), yaw=yaw, ms=[])); d['ms'] += [m for m in ms if m is not None]; return d
    def solidmesh(s): ms = [m for m, _, _ in s.parts] + [m.rot(rotY(d['yaw'])).at(*d['p']) for d in s.dyn.values() if not d.get('ghost') for m in d['ms']]; return join(ms)     # a ghost is a second look of a part, not there at the start
    def rec(s, name, M, ao, kind, **k):
        r = dict(name=name, n=len(M.v), kind=kind, at={}, **k)
        uv = M.uv - np.floor(M.uv.min(0)) if len(M.uv) else M.uv
        for a, arr in (('pos', M.v.astype('f4')), ('nrm', M.n.astype('f4')), ('uv', uv.astype('f4')), ('tint', np.column_stack([np.clip(M.c, 0, 1), np.clip(ao, 0, 1)]).astype('f4')), ('mat', np.column_stack([M.l, np.clip(M.w, 0, 1) * 255, np.clip(M.g, 0, 1) * 255, np.zeros(len(M.v))]).astype('f4')), ('idx', M.t.astype('u4'))): r['at'][a] = [len(s.blob), int(arr.size)]; s.blob += arr.tobytes()
        s.recs.append(r)
    def write(s, out):
        os.makedirs(out, exist_ok=True); open(f'{out}/{s.name}.raw.bin', 'wb').write(s.blob); json.dump(dict(name=s.name, recs=s.recs), open(f'{out}/{s.name}.raw.json', 'w')); print(s.name, len(s.recs), 'meshes', sum(len_(r) for r in s.recs), 'tris')
def len_(r): return r['at']['idx'][1] // 3
def wrapuv(M):
    """Bring every loose piece's tiles back near zero, so 16 bits hold them (32 tiles across)."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n = len(M.v); t = M.t; g = coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(n, n)); k, lab = connected_components(g, False); lo = np.full((k, 2), 1e9); np.minimum.at(lo, lab, M.uv); return M.copy(uv=M.uv - np.floor(lo[lab]))
