"""A piece of country: ground from one height function, painted with grass, mud, shingle and snow; houses and things stood on it; things that
break, as instances; lamplight and openness worked out by rays. A chapter's map is a script that fills one of these and calls bake().

  L = Land('ch2', (-90, -60, 90, 80), height, paint, cell=1.)     height(x, z) and paint(x, z, h, ny) -> (mud, shingle, snow) take arrays
  L.put(mesh, x, z, yaw, y)     L.stand(mesh, x, z, yaw, hx, hz, h)  (solid)     L.proto(name, mesh, hx, hz, h, frail='wood')   L.inst(name, x, z, yaw, s)
  L.fire(x, y, z, size)   a flame the game draws, and its light, baked        L.bake(RAW, OUT)
"""
import sys, time
from bits import *
from PIL import Image
import scipy.ndimage as nd
T0 = time.time()
def say(*a): print('%5.1f' % (time.time() - T0), *a, flush=True)
WARM = (1., .58, .24); BLUE = (.45, .74, 1.)
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def ns(x, z, k, seed=0, oct=3): return fbm3(np.stack([np.asarray(x, float) / k, np.zeros_like(np.asarray(x, float)) + seed * 7.7, np.asarray(z, float) / k], -1), seed, oct)
def seg(x, z, pts):
    """Distance to a line of points, and how far along it (0..1)."""
    x, z = np.asarray(x, float), np.asarray(z, float); best = np.full(x.shape, 1e9); at = np.zeros(x.shape); P = np.array(pts, float); ln = np.linalg.norm(np.diff(P, axis=0), axis=1); tot = ln.sum(); s = 0
    for (a, b), l in zip(zip(P[:-1], P[1:]), ln): d = (b - a) / l; t = np.clip((x - a[0]) * d[0] + (z - a[1]) * d[1], 0, l); e = np.hypot(x - a[0] - d[0] * t, z - a[1] - d[1] * t); m = e < best; best = np.where(m, e, best); at = np.where(m, (s + t) / tot, at); s += l
    return best, at
def rect(x, z, x0, z0, x1, z1): return np.hypot(np.maximum(0, np.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2), np.maximum(0, np.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2))

class Land(World):
    def __init__(s, name, box, height, paint, cell=1., far=700, farcell=16., chunk=32., grass=(1, 1, 1)):
        World.__init__(s, name); s.box = box; s.fn = height; s.pfn = paint; s.c = cell; s.far = far; s.farcell = farcell; s.chunk = chunk; s.grass = grass; x0, z0, x1, z1 = box; s.nx, s.nz = int((x1 - x0) / cell) + 1, int((z1 - z0) / cell) + 1
        s.X, s.Z = np.meshgrid(x0 + np.arange(s.nx) * cell, z0 + np.arange(s.nz) * cell); s.hgt = np.asarray(height(s.X, s.Z), float) + 0. * s.X; s.protos = {}; s.insts = {}; s.fires = []; s.holes = []; s.vol = None; s.solidcast = []
    def H(s, x, z):
        fx, fz = np.clip((np.asarray(x, float) - s.box[0]) / s.c, 0, s.nx - 1.001), np.clip((np.asarray(z, float) - s.box[1]) / s.c, 0, s.nz - 1.001); i, j = fx.astype(int), fz.astype(int); a, b = fx - i, fz - j; h = s.hgt
        r = (h[j, i] * (1 - a) + h[j, i + 1] * a) * (1 - b) + (h[j + 1, i] * (1 - a) + h[j + 1, i + 1] * a) * b; return float(r) if np.ndim(r) == 0 else r
    def flat(s, x0, z0, x1, z1, y=None, soft=2.): # level the ground under something
        d = rect(s.X, s.Z, x0, z0, x1, z1); y = s.H((x0 + x1) / 2, (z0 + z1) / 2) if y is None else y; k = 1 - sstep(0, soft, d); s.hgt = s.hgt * (1 - k) + y * k; return y
    def put(s, m, x, z, yaw=0, y=None, pitch=0, roll=0, fine=False, shadow=True): m = m.at(x, s.H(x, z) if y is None else y, z, yaw, pitch, roll); s.add(m, fine=fine, shadow=shadow); return m
    def stand(s, m, x, z, yaw=0, hx=.3, hz=.3, h=1., y=None, fine=False, **k): yy = s.H(x, z) if y is None else y; s.put(m, x, z, yaw, yy, fine=fine); return s.solid(x, z, yy, yy + h, hx, hz, yaw, **k)
    def proto(s, name, m, hx=0, hz=0, h=0, **k): s.protos[name] = (m, dict(hx=hx, hz=hz, h=h, **k)); s.insts.setdefault(name, [])
    def inst(s, name, x, z, yaw=0, k=1., y=None): s.insts[name].append([round(float(v), 3) for v in (x, s.H(x, z) if y is None else y, z, yaw, k)])
    def fire(s, x, y, z, size=1., k=None, r=None, col=WARM, blue=False, draw=True, abs_=False):
        y = y if abs_ else s.H(x, z) + y; s.lamps.append(dict(p=[x, y + .25 * size, z], col=list(BLUE if blue else col), k=k if k is not None else 1.1 * size, r=r or 7 + 5 * size)); draw and s.fires.append([round(float(v), 3) for v in (x, y, z, size)] + [1 if blue else 0])
    def torch(s, x, z, h=1.75, solid=True): s.put(torch(h), x, z); s.fire(x, h, z, .55, 1.0, 11); solid and s.solid(x, z, s.H(x, z), s.H(x, z) + h, .06, .06, mat='wood')
    def house(s, x, z, yaw, l=12., w=5.4, wall=1.9, ridge=4.6, doors=((0, 1),), th=.12, lid=True, y=None, floor=True, solidroof=True, **k):
        """A long house with its walls solid. lid: the roof is part of the building; otherwise it is a moving piece 'roofN' the game can take away."""
        y = s.H(x, z) if y is None else y; o, rf = longhouse(l, w, wall, ridge, doors=list(doors), **k); s.put(o, x, z, yaw, y); housewalls(s, x, z, yaw, l, w, wall, doors, th=th if k.get('walls') != 'turf' else .7, y=y)
        if lid is True: s.extra.setdefault('roofs', []).append([round(float(q), 3) for q in (x, z, yaw, l, w, y + wall, y + ridge, k.get('over', .55), k.get('k', .18))])   # for the camera (js/cam.js)
        if lid is True or lid == 1: s.put(rf, x, z, yaw, y)
        else: s.moving(lid if isinstance(lid, str) else 'roof%d' % len(s.dyn), (x, y, z), rf, yaw=yaw)
        if floor: ts = np.linspace(-1, 1, 11); s.put(poly([(-bow(l, w, t) , t * l / 2) for t in ts] + [(bow(l, w, t), t * l / 2) for t in ts[::-1]], .03, MUD if floor is True else floor, tone(.7) if floor is True else OAK), x, z, yaw, y)
        if solidroof: s.solid(x, z, y + wall + .2, y + ridge - .2, w / 2 * .55, l / 2, yaw, mat='wood', kind='roof', nocol=1)
        return y
    def fencing(s, pts, h=1.0, seed=0):
        for a, b in zip(pts[:-1], pts[1:]):
            L_ = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(L_ / 2.6)); yaw = math.atan2(-(b[1] - a[1]), b[0] - a[0])
            for i in range(n): t = (i + .5) / n; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; y0, y1 = (s.H(a[0] + (b[0] - a[0]) * u / n, a[1] + (b[1] - a[1]) * u / n) for u in (i, i + 1)); y = (y0 + y1) / 2; s.put(fence(L_ / n, h, seed + i), x, z, yaw, y, 0, math.atan2(y1 - y0, L_ / n)); s.solid(x, z, y - .4, y + h, L_ / n / 2, .08, yaw, mat='wood', kind='fence')

    # ------------------------------------------------------------ light, openness, and out
    def bake(s, RAW, OUT, quick=False, vc=1.25, top=9., inside=None):
        os.makedirs(OUT, exist_ok=True); c = s.c; gx = np.gradient(s.hgt, c, axis=1); gz = np.gradient(s.hgt, c, axis=0); N = unit(np.stack([-gx, np.ones_like(gx), -gz], -1)); V_ = np.stack([s.X, s.hgt, s.Z], -1); ix = np.arange(s.nx * s.nz).reshape(s.nz, s.nx); a, b, d, e = ix[:-1, :-1].ravel(), ix[:-1, 1:].ravel(), ix[1:, :-1].ravel(), ix[1:, 1:].ravel()
        alt = (np.arange(len(a)) + np.repeat(np.arange(s.nz - 1), s.nx - 1)) % 2 == 0; T = np.concatenate([np.stack([a, d, b], 1), np.stack([b, d, e], 1)]) ; keep = np.ones(len(a), bool)
        for x0, z0, x1, z1 in s.holes: cx, cz = (s.X[:-1, :-1] + c / 2).ravel(), (s.Z[:-1, :-1] + c / 2).ravel(); keep &= ~((cx > x0) & (cx < x1) & (cz > z0) & (cz < z1))
        T = T[np.r_[keep, keep]]; gm = Mesh(V_.reshape(-1, 3), N.reshape(-1, 3), np.zeros((s.nx * s.nz, 2)), T); mud, sh, sn = (np.clip(np.asarray(q, float) + 0. * s.X, 0, 1) for q in s.pfn(s.X, s.Z, s.hgt, N[..., 1]))
        inst = [s.protos[n][0].scale(i[4]).at(i[0], i[1], i[2], i[3]) for n, l in s.insts.items() for i in l if s.protos[n][1].get('cast', 1)]; S = join([gm] + ([s.solidmesh()] if s.parts or s.dyn else []) + inst); RAY = Rays(S.v, S.t); say('rays', len(S.t))
        # lamplight in a box of cells
        if s.lamps: vol = s.light(RAY, OUT, vc, top, quick, inside)
        else: vol = None
        ao = openness(RAY, gm.v, gm.n, 16 if quick else 40, 2.6, .06); say('ground open'); s.paintmap = (mud, sh, sn); C = np.column_stack([mud.ravel(), sh.ravel(), sn.ravel()]); gm = gm.copy(c=C); tc = gm.v[T].mean(1); key = (np.floor((tc[:, 0] - s.box[0]) / s.chunk) * 1000 + np.floor((tc[:, 2] - s.box[1]) / s.chunk)).astype(int)
        for k in np.unique(key): u, inv = np.unique(T[key == k], return_inverse=True); s.rec('land%d' % k, gm.copy(v=gm.v[u], n=gm.n[u], uv=gm.uv[u], l=gm.l[u], c=gm.c[u], w=gm.w[u], g=gm.g[u], t=inv.reshape(-1, 3)), ao[u], 'land', simp=dict(k=.4, e=.03, n=.3))
        if s.far: s.country(OUT)
        ch = s.chunk * .8
        for fine in (False, True):
            cells = {}
            for m, f, sd in s.parts:
                if f != fine: continue
                q = (m.v.min(0) + m.v.max(0)) / 2; cells.setdefault((int((q[0] - s.box[0]) // ch), int((q[2] - s.box[1]) // ch), sd), []).append(wrapuv(m))
            for (i, j, sd), l in cells.items(): m = join(l); s.rec(('fine' if fine else 'prop') + '%d_%d%s' % (i, j, '' if sd else 'n'), m, openness(RAY, m.v, m.n, 10 if quick else 28, 1.6, .012, t=m.t), 'fine' if fine else 'prop', fine=fine, shadow=sd, simp=dict(k=.42, e=.012, n=.35))
        for k, d in s.dyn.items(): m = wrapuv(join(d['ms'])); w = m.rot(rotY(d['yaw'])).at(*d['p']); s.rec('dyn_' + k, m, np.maximum(.3, openness(RAY, w.v, w.n, 20, 1.2, .015, t=w.t)), 'dyn', piv=[float(v) for v in d['p']], yaw=d['yaw'])
        for k, (m, _) in s.protos.items():
            if s.insts[k]: m = wrapuv(m); G_ = box(6, .1, 6).at(0, -.06, 0); q = join([m, G_]); s.rec('inst_' + k, m, np.maximum(.25, openness(Rays(q.v, q.t), m.v, m.n, 28, 1.2, .012, t=m.t)), 'inst')
        say('things'); World.write(s, RAW); q = np.clip(np.round((s.hgt + 100) / .005), 0, 65535).astype(int); st = np.where(N[..., 1] < .7, 4, 0); st = np.where(mud > .5, 1, st); st = np.where(sh > .5, 2, st); st = np.where(sn > .5, 3, st)
        Image.fromarray(np.dstack([q >> 8, q & 255, st]).astype('uint8')).save(OUT + '/%s.map.webp' % s.name, lossless=True, exact=True); x0, z0, x1, z1 = s.box
        json.dump(dict(land=dict(x0=x0, z0=z0, cell=c, nx=s.nx, nz=s.nz), grass=list(s.grass), vol=vol, boxes=s.boxes, protos={k: v[1] for k, v in s.protos.items() if s.insts[k]}, insts={k: v for k, v in s.insts.items() if v}, fires=s.fires, spots=s.spots, extra=s.extra), open(OUT + '/%s.json' % s.name, 'w'), separators=(',', ':'), default=float); say('done', len(s.boxes), 'boxes')
    # the same country, out to the haze: cut by running water, with its own picture of slopes and hollows (the corners are too far apart to show them)
    def lie(s, X, Z):
        """How high the far country is. s.wash: how deep the water has cut (0 none)."""
        x0, z0, x1, z1 = s.box; d = rect(X, Z, x0, z0, x1, z1); k = sstep(6, 90, d); w = 46 * k * sstep(60, 300, d); wx, wz = ns(X, Z, 210, 41, 4), ns(X, Z, 210, 42, 4); Y = np.asarray(s.fn(X + w * wx, Z + w * wz), float) + 0. * X
        # further off, big shapes: long ridges with shoulders, in place of the lumps that do for close by
        f = X[0, 1] - X[0, 0]; b = nd.gaussian_filter(Y, 44 / f); m = sstep(8, 60, b); r = 1 - np.abs(ns(X, Z, 520, 44, 3)); big = b * .72 + m * (170 * r ** 2.4 - 34 + 26 * ns(X, Z, 120, 45, 3) + 13 * ns(X, Z, 48, 46, 3)); e = sstep(70, 260, d) * getattr(s, 'big', 1.); Y = np.where(b > 2, Y * (1 - e) + big * e, Y)
        top = 175 + 40 * ns(X, Z, 260, 43, 3); Y = np.where(Y > top, top + (Y - top) * .5, Y); wash = getattr(s, 'wash', 1.) * k * sstep(6, 40, Y)
        if np.max(wash) <= 0: return Y
        gz, gx = np.gradient(nd.gaussian_filter(Y, 14 / f), f); sl = np.hypot(gx, gz) + 1e-6; dx, dz = -gz / sl, gx / sl; steep = sstep(.12, .7, sl); out = Y.copy(); ax, az = np.zeros_like(Y), np.zeros_like(Y)
        for n, (L_, A) in enumerate(((130, 11.), (62, 6.), (30, 3.1), (15, 1.5), (7.6, .7))):
            if L_ < f * 2.6: break
            # waves whose crests run downhill, one patch blending into the next: gullies and the ribs between them
            ux, uz = X / L_, Z / L_; ix, iz = np.floor(ux), np.floor(uz); va, wt = 0., 0.; gx_, gz_ = 0., 0.; qx, qz = dx + ax * .9, dz + az * .9; ql = np.hypot(qx, qz) + 1e-6; qx, qz = qx / ql, qz / ql
            for i in range(-1, 3):
                for j in range(-1, 3):
                    cx, cz = ix + i, iz + j; h1 = np.modf(np.abs(np.sin(cx * 127.1 + cz * 311.7 + n * 17.) * 43758.5453))[0]; h2 = np.modf(np.abs(np.sin(cx * 269.5 + cz * 183.3 + n * 29.) * 24634.6345))[0]; px, pz = ux - cx - h1 * .8, uz - cz - h2 * .8; g = np.exp(-(px * px + pz * pz) * 2.2); m = (px * qx + pz * qz) * 6.2831853; va = va + np.cos(m) * g; sn = -np.sin(m) * g; gx_ = gx_ + sn * qx; gz_ = gz_ + sn * qz; wt = wt + g
            va, gx_, gz_ = va / wt, gx_ / wt, gz_ / wt; ax, az = ax + gx_ * .7, az + gz_ * .7; out += (va - .35) * A * steep * wash
        return out
    def country(s, OUT, N=1024):
        x0, z0, x1, z1 = s.box; mx, mz = (x0 + x1) / 2, (z0 + z1) / 2; F = s.far; q = -F + (np.arange(N) + .5) * 2 * F / N; X, Z = np.meshgrid(mx + q, mz + q); Y = s.lie(X, Z); f = 2 * F / N; gz, gx = np.gradient(Y, f); NN = unit(np.stack([-gx, np.ones_like(gx), -gz], -1)); hol = .5 + (nd.gaussian_filter(Y, 9 / f) - Y) * -.035 + (nd.gaussian_filter(Y, 34 / f) - Y) * -.008
        Image.fromarray((np.clip(np.dstack([NN[..., 0] * .5 + .5, NN[..., 2] * .5 + .5, hol]), 0, 1) * 255 + .5).astype('uint8')).save(OUT + '/%s.far.webp' % s.name, quality=86, method=6); s.extra['far'] = [mx, mz, F]; say('country')
        st = max(1, round(getattr(s, 'fargrid', 8.) / f)); X, Z, Y = X[::st, ::st], Z[::st, ::st], Y[::st, ::st]; f = f * st; n, m_ = Y.shape; g2, g1 = np.gradient(Y, f); NN = unit(np.stack([-g1, np.ones_like(g1), -g2], -1)); ins = (X > x0 + f * .3) & (X < x1 - f * .3) & (Z > z0 + f * .3) & (Z < z1 - f * .3); Y = np.where(ins, Y - getattr(s, 'farsink', 2.5), Y); ix = np.arange(n * m_).reshape(n, m_)
        wipe = ins[:-1, :-1] & ins[1:, 1:] & ins[:-1, 1:] & ins[1:, :-1]; low = np.maximum(np.maximum(Y[:-1, :-1], Y[1:, 1:]), np.maximum(Y[:-1, 1:], Y[1:, :-1])) < -3; k = ~(wipe | low).ravel(); a, b, d, e = (i.ravel()[k] for i in (ix[:-1, :-1], ix[:-1, 1:], ix[1:, :-1], ix[1:, 1:])); T2 = np.concatenate([np.stack([a, d, b], 1), np.stack([b, d, e], 1)])
        if len(T2): p = s.pfn(X, Z, Y, NN[..., 1]); C = np.column_stack([np.clip(np.asarray(i, float) + 0. * X, 0, 1).ravel() for i in p]); u, inv = np.unique(T2, return_inverse=True); s.rec('far', Mesh(np.stack([X, Y, Z], -1).reshape(-1, 3)[u], NN.reshape(-1, 3)[u], np.zeros((len(u), 2)), inv.reshape(-1, 3), 0, None).copy(c=C[u]), np.ones(len(u)), 'land', shadow=False, simp=dict(k=min(1, getattr(s, 'fartris', 15000) / len(T2)), e=9., n=.02))
    def light(s, RAY, OUT, VC, top, quick, inside):
        """What the fires give, as two boxes of numbers: how much and what colour, and from where. inside: (x0, z0, x1, z1) also gets the light that bounces."""
        P = np.array([l['p'] for l in s.lamps]); R = np.array([l['r'] for l in s.lamps]); lo = np.maximum((P - R[:, None]).min(0) - 1, [s.box[0], -50, s.box[1]]); hi = np.minimum((P + R[:, None]).max(0) + 1, [s.box[2], 500, s.box[3]]); lo[1] = max(lo[1], s.hgt.min() - 1, P[:, 1].min() - 5); hi[1] = min(hi[1], P[:, 1].max() + top); nx, ny, nz = (int(math.ceil(v)) for v in (hi - lo) / VC)
        cx = np.stack(np.meshgrid(lo[0] + (np.arange(nx) + .5) * VC, lo[1] + (np.arange(ny) + .5) * VC, lo[2] + (np.arange(nz) + .5) * VC, indexing='ij'), -1).reshape(-1, 3); air = cx[:, 1] > s.H(cx[:, 0], cx[:, 2]) - .15; A = cx[air]; E = np.zeros((len(A), 3)); D = np.zeros((len(A), 3)); jit = ball(4 if quick else 7) * .18
        for l in s.lamps:
            p = V(*l['p']); d = p - A; r2 = (d ** 2).sum(1); q = np.nonzero(r2 < l['r'] ** 2)[0]
            if not len(q): continue
            dd = d[q]; ds = np.sqrt(r2[q]); vis = np.zeros(len(q))
            for j in jit: to = p + j - A[q]; ln = np.linalg.norm(to, axis=1) + 1e-9; vis += RAY.dist(A[q], to / ln[:, None], 60) > ln - .34
            k = l['k'] * 5.2 * (1 - (ds / l['r']) ** 4) ** 2 / (ds ** 2 + 1.1) * vis / len(jit); E[q] += np.outer(k, l['col']); D[q] += dd / (ds[:, None] + 1e-9) * (k * (V(*l['col']) @ [.3, .55, .15]))[:, None]
        say('lamplight', (nx, ny, nz)); have0 = air.reshape(nx, ny, nz).astype(float)
        def spread(f):
            F = f.reshape(nx, ny, nz, -1).copy(); have = have0.copy()
            for _ in range(2): w = nd.uniform_filter(have, 3) * 27; q = np.stack([nd.uniform_filter(F[..., c] * have, 3) * 27 for c in range(F.shape[-1])], -1); new = (have == 0) & (w > .5); F[new] = q[new] / w[new][:, None]; have = np.where(new, 1, have)
            return F
        bounce = np.zeros_like(E); dirs = ball(20 if quick else 32); lit = np.nonzero(nd.maximum_filter((lambda g: (g.__setitem__(air, E.sum(1)), g)[1])(np.zeros(len(cx))).reshape(nx, ny, nz), 5).reshape(-1)[air] > .01)[0]
        for it in range(1 if quick else 2):
            g = np.zeros((len(cx), 3)); g[air] = E + bounce; F = spread(g); acc = np.zeros((len(lit), 3)); AA = A[lit]
            for d in dirs: dd = np.tile(d, (len(AA), 1)); t = RAY.dist(AA, dd, 22); hp = AA + dd * np.maximum(0, t - .35)[:, None]; uvw = ((hp - lo) / VC - .5).T; acc += np.stack([nd.map_coordinates(F[..., c], uvw, order=1, mode='nearest') for c in range(3)], -1) * (t < 21)[:, None]
            bounce[:] = 0; bounce[lit] = acc / len(dirs) * V(.36, .30, .25) * 1.5
        tot = E + bounce; lum = E @ [.3, .55, .15]; coh = D / np.maximum(lum + (bounce @ [.3, .55, .15]) * .8 + .012, 1e-6)[:, None]; coh /= np.maximum(1, np.linalg.norm(coh, axis=1, keepdims=True)); fa, fb = np.zeros((len(cx), 3)), np.zeros((len(cx), 3)); fa[air] = np.sqrt(np.clip(tot / 4, 0, 1)); fb[air] = coh; fa, fb = spread(fa), spread(fb)
        edge = np.ones((nx, ny, nz)); edge[[0, -1]] = 0; edge[:, -1] = 0; edge[:, :, [0, -1]] = 0; fa = fa * edge[..., None]; cols = math.ceil(nz * ny / 2000); per = math.ceil(nz / cols)
        def sheet(a): o = np.zeros((per * ny, cols * nx, 3), 'uint8'); q = (np.clip(a, 0, 1) * 255 + .5).astype('uint8').transpose(2, 1, 0, 3); [o.__setitem__((slice((k % per) * ny, (k % per + 1) * ny), slice((k // per) * nx, (k // per + 1) * nx)), q[k]) for k in range(nz)]; return Image.fromarray(o)
        sheet(fa).save(OUT + '/%s.la.webp' % s.name, quality=92, method=6); sheet(fb * .5 + .5).save(OUT + '/%s.lb.webp' % s.name, quality=88, method=6); say('light done'); return dict(x=lo[0], y=lo[1], z=lo[2], nx=nx, ny=ny, nz=nz, cell=VC, per=per)
