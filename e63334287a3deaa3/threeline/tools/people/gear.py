"""Things Threeline's people wear, built round the body they are for: bands that follow the outline of a slice through it (belts,
coils of line, scarf rolls, goggle straps), caps, packs, capes, coat skirts. Every piece ends as triangles on the person's own mesh,
weighted to the skeleton, coloured from a small tile of swatches in the same picture: no extra draw calls.

    g = Gear(V, NM, tris, P, W, IDX, jid, wgt)      g.band(...) g.ball(...) g.box(...) g.tube(...) g.skirt(...)     g.parts -> arrays
Swatches are named; SW gives each its colour and weave. x is the person's left, y up, z forward, metres."""
import numpy as np
from scipy.spatial import cKDTree, ConvexHull

SW = {  # name: (rgb, pattern, gloss)
    'rope': ((196, 176, 122), 'rope', .1), 'rope2': ((92, 112, 62), 'rope', .1), 'leather': ((92, 60, 38), 'grain', .35), 'leather2': ((58, 44, 36), 'grain', .4), 'brass': ((196, 152, 72), 'flat', .95), 'steel': ((128, 134, 138), 'flat', .9),
    'magenta': ((196, 30, 104), 'knit', .05), 'char': ((42, 42, 48), 'grain', .25), 'yellow': ((244, 190, 30), 'coat', .55), 'white': ((232, 232, 224), 'coat', .4), 'lens': ((28, 46, 54), 'lens', 1.0), 'sky': ((96, 190, 214), 'coat', .4),
    'ink': ((38, 42, 70), 'knit', .1), 'cream': ((222, 208, 176), 'knit', .05), 'red': ((186, 48, 36), 'flat', .4), 'moss': ((74, 92, 52), 'knit', .05) }
NAMES = list(SW); GRID = 4

def tile(size=256):
    im = np.zeros((size, size, 3), np.float32); nm = np.zeros((size, size, 3), np.float32); c = size // GRID; rng = np.random.default_rng(3); y, x = np.mgrid[0:c, 0:c] / c
    for i, n in enumerate(NAMES):
        rgb, pat, _ = SW[n]; h = np.full((c, c), .8)
        if pat == 'rope': h = .45 + .55 * np.abs(np.sin((x * 3 + y * 2) * np.pi * 1.0))
        elif pat == 'knit': h = .72 + .28 * np.abs(np.sin(x * 16 * np.pi)) * (.6 + .4 * np.abs(np.sin(y * 16 * np.pi + np.sin(x * 16 * np.pi))))
        elif pat == 'grain': h = .78 + rng.normal(0, .07, (c, c))
        elif pat == 'coat': h = .92 + .05 * np.sin(y * 7) + rng.normal(0, .012, (c, c))
        elif pat == 'lens': h = .5 + 1.8 * np.clip(1 - np.hypot(x - .3, y - .3) * 3, 0, 1) + .5 * (1 - y)
        r, q = divmod(i, GRID); gx = np.gradient(h, axis=1); gy = np.gradient(h, axis=0); k = 2.2; v = np.dstack([-gx * k, gy * k, np.ones_like(h)]); v /= np.linalg.norm(v, axis=2, keepdims=True)
        im[r * c:r * c + c, q * c:q * c + c] = np.clip(np.array(rgb)[None, None] * h[..., None], 0, 255); nm[r * c:r * c + c, q * c:q * c + c] = v * 127.5 + 127.5
    return im.astype(np.uint8), nm.astype(np.uint8)

def unit(v): v = np.asarray(v, float); return v / max(1e-9, np.linalg.norm(v))
class Gear:
    def __init__(s, V, NM, tris, P, W, IDX, jid, wgt, scale=1): 
        # the skin as a cloud of points, thick enough to slice anywhere: every triangle filled with a few more
        s.P, s.W, s.I = P, W, IDX; s.parts = []; b = [(a / 5, c / 5) for a in range(6) for c in range(6 - a)]; near = wgt[tris[:, 0]], jid[tris[:, 0]]
        s.V = np.concatenate([V[tris[:, 0]] * u + V[tris[:, 1]] * v + V[tris[:, 2]] * (1 - u - v) for u, v in b]); s.jid = np.concatenate([near[1]] * len(b)); s.wgt = np.concatenate([near[0]] * len(b))
    def j(s, n): return s.P[s.I[n]].copy()
    def _add(s, pos, uv, tri, sw, joint=None, near=None, flat=False):
        pos = np.asarray(pos, float); tri = np.asarray(tri, int); uv = np.asarray(uv, float); fn = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]])
        if flat: pos = pos[tri].reshape(-1, 3); uv = uv[tri].reshape(-1, 2); n = np.repeat(fn, 3, 0); tri = np.arange(len(pos)).reshape(-1, 3)
        else: n = np.zeros_like(pos); [np.add.at(n, tri[:, k], fn) for k in range(3)]; _, inv = np.unique(np.round(pos, 5), axis=0, return_inverse=True); inv = inv.reshape(-1); m = np.zeros((inv.max() + 1, 3)); np.add.at(m, inv, n); n = m[inv]
        n = n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True)); i = NAMES.index(sw); r, q = divmod(i, GRID); f = uv - np.floor(uv); f = np.where((uv > 0) & (f == 0), 1, f); m = .06; f = m + f * (1 - 2 * m); tuv = np.c_[(q + f[:, 0]) / GRID, (r + f[:, 1]) / GRID]
        if joint is not None:
            jd = np.zeros((len(pos), 4), int); wt = np.zeros((len(pos), 4))
            if isinstance(joint, str): jd[:, 0] = s.I[joint]; wt[:, 0] = 1
            else: jd, wt = joint(pos)
        else: d, ix = cKDTree(near if near is not None else s.V).query(pos); jd, wt = s.jid[ix], s.wgt[ix]
        s.parts.append(dict(pos=pos, nrm=n, uv=tuv, tri=tri, jnt=jd, wgt=wt, gloss=SW[sw][2]))
    # ---- the outline of a slice through the body: a closed loop, pushed out
    def loop(s, at, nrm, off=.01, n=40, keep=None, thick=.05):
        nrm = unit(nrm); at = np.asarray(at, float); d = (s.V - at) @ nrm; m = np.abs(d) < thick / 2
        dom = s.jid[np.arange(len(s.jid)), s.wgt.argmax(1)]; arms = [i for k, i in s.I.items() if any(q in k for q in ('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb'))]; m &= ~np.isin(dom, arms)
        if keep: m &= np.isin(dom, [s.I[k] for k in keep])
        u = unit(np.cross(nrm, [0, 0, 1]) if abs(nrm[2]) < .9 else np.cross(nrm, [1, 0, 0])); v = np.cross(nrm, u); q = np.c_[(s.V[m] - at) @ u, (s.V[m] - at) @ v]; h = q[ConvexHull(q).vertices]; c = h.mean(0); h = np.vstack([h, h[:1]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(h, axis=0), axis=1))]
        t = np.linspace(0, L[-1], n, endpoint=False); r = np.c_[np.interp(t, L, h[:, 0]), np.interp(t, L, h[:, 1])]
        for _ in range(3): r = (np.roll(r, 1, 0) + 2 * r + np.roll(r, -1, 0)) / 4
        o = np.roll(r, -1, 0) - np.roll(r, 1, 0); o = np.c_[o[:, 1], -o[:, 0]]; o /= np.linalg.norm(o, axis=1, keepdims=True); o *= np.sign(((r - c) * o).sum(1))[:, None]; r = r + o * off
        return at + r[:, :1] * u + r[:, 1:] * v, o[:, :1] * u + o[:, 1:] * v, nrm
    def band(s, at, nrm, w, sw, off=.008, th=.006, n=36, joint=None, keep=None, rep=6, wob=None):
        p, o, a = s.loop(at, nrm, off, n, keep); pos = []; uv = []; tri = []; prof = [(-.5, 0), (-.5, 1), (.5, 1), (.5, 0)]
        for i in range(n + 1):
            k = i % n; q = p[k] + (wob(i / n) if wob else 0)
            for a1, b1 in prof: pos.append(q + a * a1 * w + o[k] * b1 * th); uv.append((a1 + .5, (i / n * rep)))
        for i in range(n):
            for e in range(3): A, B, C, D = i * 4 + e, i * 4 + e + 1, i * 4 + 5 + e, i * 4 + 4 + e; tri += [(A, B, C), (A, C, D)]
        pos = np.array(pos); tri = s.out(pos, np.array(tri), pos.mean(0), a); s._uvwrap(pos, uv, tri, sw, joint)
    def _uvwrap(s, pos, uv, tri, sw, joint):  # repeats of a swatch: each strip gets its own copy, so nothing is stretched across the whole tile
        uv = np.array(uv); P2, U2, T2 = [], [], []
        for t in tri:
            q = uv[t].copy(); q -= np.floor(q.min(0) + 1e-6); q = np.clip(q, 0, 1); i = len(P2); P2 += [pos[k] for k in t]; U2 += list(q); T2.append((i, i + 1, i + 2))
        s._add(P2, U2, T2, sw, joint)
    def out(s, pos, tri, c, axis=None):
        f = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]]); m = pos[tri].mean(1) - c
        if axis is not None: m = m - np.outer(m @ axis, axis) * .0
        return tri if (f * m).sum() > 0 else tri[:, [0, 2, 1]]
    def tube(s, pts, r, sw, seg=7, rep=8, joint=None, closed=False, taper=None):
        p = np.asarray(pts, float); n = len(p); pos = []; uv = []; tri = []; m = n + 1 if closed else n; T = np.roll(p, -1, 0) - np.roll(p, 1, 0)
        if not closed: T[0] = p[1] - p[0]; T[-1] = p[-1] - p[-2]
        a = unit(np.cross(T[0], [.3, 1, .2]))
        for i in range(m):
            k = i % n; t = unit(T[k]); a = unit(a - t * (a @ t)); b = np.cross(t, a); rr = r * (taper(i / (m - 1)) if taper else 1)
            for q in range(seg + 1): an = q / seg * 2 * np.pi; pos.append(p[k] + (a * np.cos(an) + b * np.sin(an)) * rr); uv.append((q / seg * 2, i / (m - 1) * rep))
        for i in range(m - 1):
            for q in range(seg): A = i * (seg + 1) + q; tri += [(A, A + 1, A + seg + 2), (A, A + seg + 2, A + seg + 1)]
        pos = np.array(pos); tri = np.array(tri); f = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]]); ring = np.repeat(np.arange(m - 1), seg * 2); mid = p[ring % n]
        if (f * (pos[tri].mean(1) - mid)).sum() < 0: tri = tri[:, [0, 2, 1]]
        s._uvwrap(pos, uv, tri, sw, joint)
    def coil(s, at, nrm, r, sw, turns=3, off=.02, joint=None, step=None, n=40, rep=26):
        nrm = unit(nrm); step = step or r * 1.75
        for i in range(turns): p, o, a = s.loop(np.asarray(at) + nrm * (i - (turns - 1) / 2) * step, nrm, off + r + (.004 if i % 2 else 0), n); s.tube(p, r, sw, 6, rep, joint, True)
    def ball(s, c, r, sw, joint, R=None, cut=None, nu=16, nv=10, sq=1.0, lo=0, hi=1):
        """an ellipsoid (sq < 1 squarer); lo..hi: the part of it kept, from the top (0) to the bottom (1)"""
        r = np.broadcast_to(np.asarray(r, float), 3); R = np.eye(3) if R is None else R; pos = []; uv = []; tri = []; e = lambda v: np.sign(v) * np.abs(v) ** sq
        for i in range(nv + 1):
            th = (lo + (hi - lo) * i / nv) * np.pi
            for k in range(nu + 1): ph = k / nu * 2 * np.pi; d = np.array([e(np.sin(th)) * e(np.cos(ph)), e(np.cos(th)), e(np.sin(th)) * e(np.sin(ph))]); pos.append(np.asarray(c) + R @ (d * r)); uv.append((k / nu, i / nv))
        for i in range(nv):
            for k in range(nu): A = i * (nu + 1) + k; tri += [(A, A + 1, A + nu + 2), (A, A + nu + 2, A + nu + 1)]
        pos = np.array(pos); tri = np.array(tri); ar = np.linalg.norm(np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]]), axis=1); tri = tri[ar > 1e-10]; s._add(pos, uv, s.out(pos, tri, np.asarray(c)), sw, joint)
    def box(s, c, h, sw, joint, R=None, sq=.35): s.ball(c, h, sw, joint, R, None, 20, 10, sq)
    def ring(s, c, nrm, R0, r, sw, joint, seg=6, n=18, squash=1):
        nrm = unit(nrm); u = unit(np.cross([0, 1, 0], nrm) if abs(nrm[1]) < .9 else [1, 0, 0]); v = np.cross(nrm, u); a = np.linspace(0, 2 * np.pi, n, endpoint=False); s.tube(np.asarray(c) + R0 * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v * squash), r, sw, seg, 2, joint, True)
    def cloth(s, f, sw, nu, nv, joint, rep=(3, 2), both=True):
        """a sheet: f(u, v) -> point; u round, v down. Seen from both sides"""
        pos = np.array([f(i / nu, k / nv) for k in range(nv + 1) for i in range(nu + 1)]); uv = [(i / nu * rep[0], k / nv * rep[1]) for k in range(nv + 1) for i in range(nu + 1)]; tri = []
        for k in range(nv):
            for i in range(nu): A = k * (nu + 1) + i; tri += [(A, A + 1, A + nu + 2), (A, A + nu + 2, A + nu + 1)]
        tri = s.out(pos, np.array(tri), pos.mean(0)); s._uvsheet(pos, uv, tri, sw, joint)
        if both: f0 = pos.copy(); n = np.zeros_like(pos); fn = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]]); [np.add.at(n, tri[:, k], fn) for k in range(3)]; n /= np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True)); s._uvsheet(pos - n * .006, uv, tri[:, [0, 2, 1]], sw, joint)
    _uvsheet = _uvwrap

# ================================================================ who wears what
def goggles(g, y, z, sw='leather', lens='lens', rim='brass', up=0):
    h = g.j('Head'); c = h + np.array([0, y, z]); g.band(h + np.array([0, y, 0]), (0, 1, .10 - up), .022, sw, .004, .005, 30, 'Head', ['Head'], 5)
    p, o, a = g.loop(h + np.array([0, y, 0]), (0, 1, .10 - up), .012, 40, ['Head'])
    for sx in (1, -1):
        i = np.argmin(np.abs(p[:, 0] - sx * .034) + (p[:, 2] < h[2]) * 9); n = o[i] * .8 + np.array([0, .12 + up * .5, .2]); q = p[i]; g.ring(q + unit(n) * .008, n, .027, .0065, rim, 'Head'); g.ball(q + unit(n) * .004, (.025, .025, .010), lens, 'Head', _to(n), None, 14, 6)
def _to(n): z = unit(n); x = unit(np.cross([0, 1, 0], z)); return np.stack([x, np.cross(z, x), z], 1)
def blendj(g, top, legs, y0, y1):
    """a coat's skirt or a cape: held by `top` at y0, going with the nearer leg by y1"""
    def f(pos):
        k = np.clip((y0 - pos[:, 1]) / (y0 - y1), 0, 1) ** 1.2 * .85; l = np.clip(pos[:, 0] / .10 * .5 + .5, 0, 1); jd = np.zeros((len(pos), 4), int); jd[:, 0] = g.I[top]; jd[:, 1] = g.I[legs + '_l']; jd[:, 2] = g.I[legs + '_r']; wt = np.zeros((len(pos), 4)); wt[:, 0] = 1 - k; wt[:, 1] = k * l; wt[:, 2] = k * (1 - l); return jd, wt
    return f
def marlow(g):
    c = g.j('spine_03'); hip = g.j('pelvis'); g.coil(c + np.array([0, -.10, 0]), (.62, .78, .05), .0125, 'rope', 4, .010); g.coil(c + np.array([0.012, -.155, 0]), (.62, .78, .05), .0125, 'rope2', 1, .012)   # his line, over one shoulder
    g.band(hip + np.array([0, .10, 0]), (0, 1, .04), .055, 'leather', .012, .008, 40)
    for x, z, w, h in ((.155, .07, .045, .075), (-.155, .065, .05, .06), (.13, -.09, .055, .065), (-.12, -.10, .05, .08)): g.box(hip + np.array([x * 1.12, .055 - h * .3, z * 1.15]), (w * .8, h, .030), 'leather', 'pelvis', _to((x, 0, z))); g.box(hip + np.array([x * 1.14, .055 + h * .45, z * 1.2]), (w * .84, h * .32, .034), 'leather2', 'pelvis', _to((x, 0, z)))
    g.ring(hip + np.array([.02, .10, .175]), (0, 0, 1), .026, .006, 'brass', 'pelvis')
    for s in 'lr': a, b = g.j('hand_' + s), g.j('lowerarm_' + s); d = unit(b - a); g.band(a + d * .05, d, .11, 'leather', .006, .006, 18, 'lowerarm_' + s, ['lowerarm_' + s, 'hand_' + s], 3) if False else cuff(g, s, .045, .12, 'leather', .004); knee = g.j('calf_' + s); g.ball(knee + np.array([0, -.01, .055]), (.062, .085, .035), 'leather', 'calf_' + s, None, None, 14, 8, .7)
    goggles(g, .165, .10, up=.35)
def cuff(g, s, d0, w, sw, off, jn='lowerarm_'):
    a, b = g.j('hand_' + s), g.j('lowerarm_' + s); d = unit(b - a); dom = g.jid[np.arange(len(g.jid)), g.wgt.argmax(1)]; m = np.isin(dom, [g.I['lowerarm_' + s], g.I['hand_' + s]]); rel = g.V[m] - a; t = rel @ d; pos = []; n = 18; u = unit(np.cross(d, [0, 0, 1])); v = np.cross(d, u); rad = []
    for q in (d0, d0 + w / 2, d0 + w): k = np.abs(t - q) < .02; r = np.linalg.norm(rel[k] - np.outer(t[k], d), axis=1); c = (rel[k] - np.outer(t[k], d)).mean(0); rad.append((q, np.percentile(r, 92) + off, c))
    def f(i, k): x = k * 2; lo = min(1, int(x)); e = x - lo; q0, r0, c0 = rad[lo]; q1, r1, c1 = rad[lo + 1]; an = i * 2 * np.pi; r = r0 + (r1 - r0) * e; r *= 1 + .05 * (abs(k - .5) * 2) ** 6; return a + d * (q0 + (q1 - q0) * e) + c0 + (c1 - c0) * e + (u * np.cos(an) + v * np.sin(an)) * r
    g.cloth(f, sw, n, 6, jn + s, (3, 1), False)
def dez(g):
    n = g.j('neck_01')
    p, q, a = g.loop(n + np.array([0, .012, .008]), (0, 1, .12), .0, 48, ['neck_01', 'spine_03', 'Head'], .04); c = p.mean(0); an = np.mod(np.arctan2(p[:, 0] - c[0], p[:, 2] - c[2]), 2 * np.pi); od = np.argsort(an); ang, rad = an[od], np.minimum(np.linalg.norm((p - c)[:, [0, 2]], axis=1)[od], .078)
    def scarf(u, v):   # one wide scarf wound twice: soft folds that run a little downhill, low in front, standing at the nape
        t = u * 2 * np.pi; r = np.interp(np.mod(t, 2 * np.pi), ang, rad, period=2 * np.pi); f = np.cos(t); w = .5 + .5 * np.sin(v * 15 + 1.3 * np.sin(t + .6) + .4 * np.sin(2 * t)); k = np.sin(min(1, v * 1.06) * np.pi) ** .6
        y = .056 - .012 * f - v * (.120 + .030 * f); return c + np.array([np.sin(t) * (r + .010 + .046 * k + .014 * w * k), y - .012 * w * k, np.cos(t) * (r + .010 + .050 * k + .014 * w * k + .012 * v)])
    g.cloth(scarf, 'magenta', 40, 16, 'neck_01', (8, 3))
    b = g.j('spine_03') + np.array([.03, -.10, -.175]); R = _to((0, 0, -1)); g.box(b, (.135, .165, .060), 'char', 'spine_03', R); g.box(b + np.array([0, .115, -.012]), (.138, .055, .062), 'magenta', 'spine_03', R)                                        # the courier's box
    g.band(g.j('spine_03') + np.array([0, -.06, 0]), (-.62, .78, .05), .038, 'char', .010, .006, 40); g.band(g.j('pelvis') + np.array([0, .10, 0]), (0, 1, .04), .035, 'char', .010, .006, 36)
    for s in 'lr': cuff(g, s, .03, .14, 'char', .001); cuff(g, s, .055, .022, 'magenta', .005)
def pip(g):
    c = g.j('spine_03'); n = g.j('neck_01')
    def cape(u, v):   # a short rain cape, from the neck to the elbows
        a = u * 2 * np.pi; r = .075 + .215 * v ** .72; wave = 1 + .055 * v * np.sin(a * 7 + 1); x, z = np.sin(a) * r * 1.10 * wave, np.cos(a) * r * .92 * wave; return n + np.array([x, .030 - .245 * v ** 1.35 - .02 * np.cos(a) * v, z - .006])
    def hold(pos):
        x = pos[:, 0] - n[0]; k = np.clip((np.abs(x) - .10) / .16, 0, 1) * .62; jd = np.zeros((len(pos), 4), int); jd[:, 0] = g.I['spine_03']; jd[:, 1] = np.where(x > 0, g.I['upperarm_l'], g.I['upperarm_r']); wt = np.zeros((len(pos), 4)); wt[:, 0] = 1 - k; wt[:, 1] = k; return jd, wt
    g.cloth(cape, 'yellow', 42, 7, hold, (4, 1)); p = [cape(i / 42, 1.0) for i in range(42)]; g.tube(p, .006, 'white', 5, 8, hold, True); g.ring(n + np.array([0, .018, .080]), (0, .4, 1), .013, .005, 'brass', 'spine_03')
    b = c + np.array([0, -.13, -.215]); R = _to((0, 0, -1)); g.box(b, (.125, .165, .070), 'white', 'spine_03', R); g.box(b + np.array([0, -.07, -.045]), (.09, .07, .04), 'sky', 'spine_03', R)                                         # the pack, and the kite rolled across it
    for dx, l, sw in ((-.055, .30, 'yellow'), (-.015, .34, 'sky'), (.03, .27, 'white')): q = b + np.array([dx, .06, -.075]); g.tube([q + np.array([.0, -.17, 0]), q + np.array([.01, .08, 0]), q + np.array([.02 + dx * .5, l, -.01])], .016, sw, 7, 3, 'spine_03', False)
    g.ring(g.j('pelvis') + np.array([.12, .06, .07]), (1, 0, .6), .035, .007, 'rope', 'pelvis'); g.band(g.j('pelvis') + np.array([0, .09, 0]), (0, 1, .04), .035, 'white', .012, .006, 36)
    for s in 'lr': cuff(g, s, .02, .09, 'white', .010)
    goggles(g, .150, .10, 'white', 'sky', 'yellow', up=.35)
def ada(g):
    hip = g.j('pelvis'); w = hip + np.array([0, .10, 0]); p, o, a = g.loop(w, (0, 1, 0), .012, 48)
    c = p.mean(0); an = np.unwrap(np.arctan2(p[:, 0] - c[0], p[:, 2] - c[2])); order = np.argsort(np.mod(an, 2 * np.pi)); ang = np.mod(an, 2 * np.pi)[order]; rad = np.linalg.norm(p - c, axis=1)[order]
    def coat(u, v):   # open in front, to the shins
        t = .30 + u * (2 * np.pi - .60); r = np.interp(t, ang, rad, period=2 * np.pi) + .035 * v + .13 * v ** 1.3; f = 1 + .05 * v * np.sin(t * 9); return c + np.array([np.sin(t) * r * f, -.62 * v, np.cos(t) * r * f])
    g.cloth(coat, 'ink', 40, 10, blendj(g, 'pelvis', 'thigh', w[1], w[1] - .62), (6, 4)); g.band(w, (0, 1, 0), .05, 'leather2', .014, .006, 40)
    # a tape measure hung round the neck: over the shoulders beside the neck, then down the front, laid on the cloth
    for sx, l in ((1, .30), (-1, .24)):
        n = g.j('neck_01'); P = []
        for a in np.linspace(0, 1, 9): t = np.pi * (1 - a * .62); x = sx * np.sin(t) * .088; z = np.cos(t) * .085; m = np.hypot(g.V[:, 0] - n[0] - x, g.V[:, 2] - n[2] - z) < .022; m &= np.abs(g.V[:, 1] - n[1]) < .13; y = g.V[m, 1].max() if m.any() else n[1]; P.append(n + np.array([x, min(y - n[1], .055) + .009, z]))
        g.tube(P, .008, 'yellow', 5, 8, 'spine_03')
    for sx, l in ((1, .34), (-1, .27)): q = g.j('spine_03') + np.array([sx * .062, .035, .128]); g.tube([q, q + np.array([sx * .012, -l * .5, .022]), q + np.array([sx * .010, -l, .002])], .009, 'yellow', 5, 5, 'spine_03')
    wr = g.j('hand_l') + unit(g.j('lowerarm_l') - g.j('hand_l')) * .05; d = unit(g.j('hand_l') - g.j('lowerarm_l')); g.ball(wr + np.array([.012, .030, .0]), (.026, .018, .026), 'red', 'lowerarm_l'); cuff(g, 'l', .035, .03, 'leather2', .006)
def clipper(g):
    hip = g.j('pelvis'); w = hip + np.array([0, .12, 0]); p, o, a = g.loop(w, (0, 1, 0), .014, 48); c = p.mean(0); an = np.mod(np.arctan2(p[:, 0] - c[0], p[:, 2] - c[2]), 2 * np.pi); od = np.argsort(an); ang, rad = an[od], np.linalg.norm(p - c, axis=1)[od]
    def apron(u, v): t = -1.25 + u * 2.5; r = np.interp(np.mod(t, 2 * np.pi), ang, rad, period=2 * np.pi) + .045 * v; return c + np.array([np.sin(t) * r, -.40 * v, np.cos(t) * r + .01 * v])
    g.cloth(apron, 'leather', 18, 7, blendj(g, 'pelvis', 'thigh', w[1], w[1] - .40), (3, 2)); g.band(w, (0, 1, 0), .045, 'leather2', .016, .007, 40); g.coil(g.j('spine_03') + np.array([0, -.10, 0]), (-.62, .78, .05), .010, 'steel', 1, .012)
def brute(g): clipper(g); [cuff(g, s, .03, .15, 'leather2', .012) for s in 'lr']; g.band(g.j('spine_03') + np.array([0, -.02, 0]), (0, 1, .1), .07, 'leather', .016, .008, 44)
def glow(g):
    for s in 'lr': cuff(g, s, .06, .12, 'char', .002); cuff(g, s, .11, .014, 'sky', .007)
def crake(g):
    brute(g); c = g.j('spine_03'); [g.ball(g.j('upperarm_' + s) + np.array([(.03 if s == 'l' else -.03), .03, 0]), (.105, .085, .115), 'steel', 'upperarm_' + s, None, None, 16, 8, .8, 0, .62) for s in 'lr']
def halogen(g):
    goggles(g, .150, .10, 'white', 'lens', 'yellow', up=.0); [cuff(g, s, .05, .05, 'yellow', .008) for s in 'lr']; [g.ball(g.j('upperarm_' + s) + np.array([(.02 if s == 'l' else -.02), .045, 0]), (.075, .035, .085), 'white', 'upperarm_' + s, None, None, 14, 6, .8, 0, .62) for s in 'lr']
WEAR = {k: v for k, v in globals().items() if k in ('marlow', 'dez', 'pip', 'ada', 'clipper', 'brute', 'glow', 'crake', 'halogen')}
