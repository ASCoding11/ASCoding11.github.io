"""Lights a room and packs it:   ROOMS=WORK python bake.py garage [diner ...] [--quick]     -> assets/rooms/<id>.bin

The light is followed about by path (embree): lamps of group A (open, awake) and B (shut, asleep) and the daylight through the windows each give
their own picture, so the game can mix them (Q below: samples). Flat things from the kit get a light map, scanned things a colour at each corner, and people and
loose things a 3D grid; the shiny ones mirror a small picture of the whole room.

<id>.bin: gzip( u32 length + JSON head + the arrays head.a names, each on a multiple of 4 ). js/rooms.js reads it.
  S (surfaces), O (lit by the street), K (pictures; P: those lit by the street): 24 bytes a corner: i16x3 position /512 m, u8 layer, u8 glow | i8x3 normal, i8 - | i16x2 uv /1024 | u16x2 light map | u8x3 tint (square root), u8 -
  V (scanned things): 28 bytes: the same 16 (uv: u16x2 of the sheet), u8x4 light A, u8x4 light B (rgb + shared exponent), normal's fourth: daylight 0..127
"""
import multiprocessing, sys, os, json, gzip, io, math, time, importlib.util
import numpy as np, embreex.rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit; from kit import *
from even import even
OUT = os.path.join(HERE, '../../assets/rooms')
Q = dict(ts=.075, lamp=14, gather=128, bounce=3, portal=40, vol=512, env=1)
QUICK = dict(ts=.12, lamp=2, gather=32, bounce=2, portal=10, vol=64, env=1)
SKY = 1.0; GROUND = .32; OPP = .30   # daylight: the sky, the ground and the buildings across the street, as shares of the sky

def cosdir(n, r1, r2):
    s = np.where(n[:, 2] >= 0, 1.0, -1.0); a = -1 / (s + n[:, 2]); b = n[:, 0] * n[:, 1] * a; t = np.stack([1 + s * n[:, 0] ** 2 * a, s * b, -s * n[:, 0]], 1); u = np.stack([b, s + n[:, 1] ** 2 * a, -n[:, 1]], 1)
    r = np.sqrt(r1); p = 2 * np.pi * r2; return t * (r * np.cos(p))[:, None] + u * (r * np.sin(p))[:, None] + n * np.sqrt(np.maximum(0, 1 - r1))[:, None]

class Bake:
    def __init__(B, R, q):
        B.R, B.q = R, q; B.rng = np.random.default_rng(7); B.tris, B.tri_kind = [], []
        t0 = time.time(); B.charts(); B.samples(); print(f'  {len(R.F)} faces, {len(R.props)} props, light map {B.W}x{B.H}, {len(B.SP)} light samples', flush=True)
        B.scene(); B.light(); B.volume(); B.env(); B.mirrors(); print(f'  lit in {time.time() - t0:.0f} s', flush=True)
    # ------------------------------------------------ light map charts: whole numbers of texels, their middles on the face's edges
    def charts(B):
        ts = B.q['ts']
        while B.lay(ts) > 2048: ts *= 1.05   # four of them stand on each other in one picture (js/rooms.js), and many graphics cards stop at 8192: a big room gets coarser light, not none
    def lay(B, ts):
        R, L = B.R, []
        for f in R.F:
            if f.out or f.two == 'mul': f.lm = None; continue
            w = np.linalg.norm(np.diff(f.P, axis=1), axis=-1).sum(1).max(); h = np.linalg.norm(np.diff(f.P, axis=0), axis=-1).sum(0).max(); s = f.ts or ts; area = w * h
            if min(w, h) < .10: s *= 2
            if f.part: s *= 1.3
            f.lm = (max(2, min(1000, int(math.ceil(w / s)) + 1)) if w > .16 or w > 4 * h else 2, max(2, min(1000, int(math.ceil(h / s)) + 1)) if h > .16 or h > 4 * w else 2)
            if min(w, h) < .03: f.lm = (min(f.lm[0], max(2, int(w / .3) + 2)), min(f.lm[1], max(2, int(h / .3) + 2)))
            r, c = f.P.shape[:2]
            if r > 2 and c > 2 and max(w, h) > .05: f.lm = (max(f.lm[0], 5 if w > .1 else 2), max(f.lm[1], min(r, 6)))   # a turned thing: a sample at each turn of its outline, not only at its two ends
            L.append(f)
        tot = sum(f.lm[0] * f.lm[1] for f in L); W = 512 if tot < 230000 else 1024
        L.sort(key=lambda f: (-f.lm[1], -f.lm[0])); x = y = row = 0
        for f in L:   # shelves
            if x + f.lm[0] > W: x = 0; y += row; row = 0
            f.at = (x, y); x += f.lm[0]; row = max(row, f.lm[1])
        B.W, B.H = W, max(4, (y + row + 3) // 4 * 4); B.LF = L; return B.H
    def samples(B):
        P, N, T, idx = [], [], [], []; n = 0
        for f in B.LF:
            w, h = f.lm; r, c = f.P.shape[:2]; s, t = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h)); si, ti = s.copy(), t.copy()
            gs, gt = si * (c - 1), ti * (r - 1); i, j = np.minimum(gs.astype(int), c - 2), np.minimum(gt.astype(int), r - 2); u, v = (gs - i)[..., None], (gt - j)[..., None]
            q = lambda A: (A[j, i] * (1 - u) + A[j, i + 1] * u) * (1 - v) + (A[j + 1, i] * (1 - u) + A[j + 1, i + 1] * u) * v
            p, no = q(f.P), q(f.N); no = no / np.maximum(np.linalg.norm(no, axis=-1, keepdims=True), 1e-9); mid = p.mean((0, 1)); d = mid - p; l = np.linalg.norm(d, axis=-1, keepdims=True); p = p + d / np.maximum(l, 1e-6) * np.minimum(.02, l * .2) * (r == 2 and c == 2)
            tx = f.P[0, -1] - f.P[0, 0]; tx = np.broadcast_to(tx / max(1e-6, np.linalg.norm(tx)), no.shape)
            P.append(p.reshape(-1, 3)); N.append(no.reshape(-1, 3)); T.append(tx.reshape(-1, 3)); f.print = f.print; idx.append(n); n += w * h
        B.nL = n; B.start = {id(f): k for f, k in zip(B.LF, idx)}
        B.pstart = []
        for p in B.R.props: B.pstart.append(n); P.append(p['P']); N.append(p['N']); T.append(np.zeros_like(p['P'])); n += len(p['P'])
        B.SP, B.SN, B.ST = np.concatenate(P), np.concatenate(N), np.concatenate(T); B.SO = B.SP + B.SN * .012
    # ------------------------------------------------ what light meets: triangles, each with the samples at its corners
    def scene(B):
        R = B.R; V, base, emA, src, ch = [], [], [], [], []   # src: how to find a hit's sample; ch: (start, w, h, s0 t0 .. s2 t2)
        R.T = [f for f in R.F if f.two != 'mul' and not getattr(f, 'air', None)]   # (stains are not there for the light, nor what is too small to matter)
        for f in R.T:
            r, c = f.P.shape[:2]; i, j = np.meshgrid(np.arange(c - 1), np.arange(r - 1)); i, j = i.ravel(), j.ravel()
            if f.poly:
                pts, st = poly_tris(f); tri = pts.reshape(-1, 3, 3); S = st.reshape(-1, 3, 2)
            else:
                g = lambda jj, ii: f.P[jj, ii]; tri = np.concatenate([np.stack([g(j, i), g(j, i + 1), g(j + 1, i + 1)], 1), np.stack([g(j, i), g(j + 1, i + 1), g(j + 1, i)], 1)])
                q = lambda jj, ii: np.stack([ii / (c - 1), jj / (r - 1)], 1); S = np.concatenate([np.stack([q(j, i), q(j, i + 1), q(j + 1, i + 1)], 1), np.stack([q(j, i), q(j + 1, i + 1), q(j + 1, i)], 1)])
            V.append(tri); n = len(tri); al = np.minimum(f.tint, .85) if f.print is None else f.tint * B.R.avg.get(f.print, .5); base.append(np.broadcast_to(al, (n, 3))); emA.append(np.broadcast_to((al * f.glow * (0 if f.lamp else 1)), (n, 3)))
            src.append(np.full(n, 0 if f.lm else 2)); C = np.zeros((n, 9)); C[:, 3:] = S.reshape(n, 6)
            if f.lm: C[:, 0] = B.start[id(f)]; C[:, 1:3] = f.lm
            ch.append(C)
        for p, s0 in zip(R.props, B.pstart):
            I = p['I']; V.append(p['P'][I]); n = len(I); base.append(p['C'][I].mean(1).clip(0, .85)); emA.append(np.zeros((n, 3))); src.append(np.full(n, 1)); C = np.zeros((n, 9)); C[:, :3] = I + s0; ch.append(C)
        B.V = np.concatenate(V).astype(np.float32); B.base, B.em, B.src, B.ch = map(np.concatenate, (base, emA, src, ch))
        e1, e2 = B.V[:, 1] - B.V[:, 0], B.V[:, 2] - B.V[:, 0]; B.gn = np.cross(e1, e2); B.gn /= np.maximum(np.linalg.norm(B.gn, axis=1, keepdims=True), 1e-12)
        glowlamp = np.concatenate([np.full(len(v), bool(f.lamp)) for f, v in zip(R.T, V)] + [np.zeros(len(p['I']), bool) for p in R.props]); B.glow = np.concatenate([np.broadcast_to(f.tint * f.glow * (1 if f.print is None else B.R.avg.get(f.print, .5)), (len(v), 3)) for f, v in zip(R.T, V)] + [np.zeros((len(p['I']), 3)) for p in R.props]); B.gA = np.concatenate([np.full(len(v), 1 if f.lamp == 'B' else 0) for f, v in zip(R.T, V)] + [np.zeros(len(p['I']), int) for p in R.props])
        B.S = rs.EmbreeScene(); keep = ~glowlamp; B.map = np.nonzero(keep)[0]; B.M = TriangleMesh(B.S, B.V[keep]); B.S2 = rs.EmbreeScene(); B.M2 = TriangleMesh(B.S2, B.V)   # (S: without the lamps' own shapes, S2: with them)
    def hit(B, o, d, far=1e6, full=False):
        r = (B.S2 if full else B.S).run(o.astype(np.float32), d.astype(np.float32), np.full(len(o), far, np.float32) if np.isscalar(far) else far.astype(np.float32), query='INTERSECT', output=True); p = r['primID'].astype(int)
        return (p if full else np.where(p >= 0, B.map[p], -1)), r['u'], r['v'], r['tfar']
    def seen(B, o, d, far): return B.S.run(o.astype(np.float32), d.astype(np.float32), far.astype(np.float32), query='OCCLUDED') < 0 if False else B.hit(o, d, far)[0] < 0
    def look(B, pr, u, v, L):   # the light on what rays met: L is (samples, k)
        s = B.src[pr]; C = B.ch[pr]; w = 1 - u - v; S = C[:, 3:5] * w[:, None] + C[:, 5:7] * u[:, None] + C[:, 7:9] * v[:, None]
        i = (C[:, 0] + np.round(S[:, 1] * (C[:, 2] - 1)).clip(0) * C[:, 1] + np.round(S[:, 0] * (C[:, 1] - 1)).clip(0)).astype(int); k = np.argmax(np.stack([w, u, v], 1), 1); j = C[np.arange(len(C)), k].astype(int)
        out = L[np.where(s == 0, i, np.where(s == 1, j, 0))]; out[s == 2] = 0; return out
    def sky(B, d): e = d[:, 1]; return np.where(e > .55, SKY, np.where(e > 0, OPP + (SKY - OPP) * np.clip((e - .35) / .2, 0, 1), GROUND))
    # ------------------------------------------------ direct: every lamp and every window, seen from points P looking along N. Gives (n, 7): A rgb, B rgb, day; and which way the light mostly comes
    def direct(B, P, N, k, kp, sh=None):
        n = len(P); E = np.zeros((n, 7), np.float32); D = np.zeros((n, 3), np.float32); SHv = np.zeros((n, 7, 3), np.float32) if sh is not None else None
        def add(I, gi, w, d, cos):   # w: radiance times solid angle / pi
            if SHv is None: E[I, gi] += w * cos
            else: E[I, gi] += w * .25; SHv[I, gi] += (w * .25)[:, None] * d
            D[I] += (w * cos)[:, None] * d
        for l in B.R.lights:
            g = 0 if l['g'] == 'A' else 3
            for i_ in range(k):   # (every point asks the same spots of the lamp, a little shaken: an edge of shade comes out smooth instead of ragged)
                h2 = np.array([(.5 + i_ * .7548777) % 1, (.5 + i_ * .5698403) % 1])
                if 'q' in l: a, b, c = l['q']; r = (h2 + (B.rng.random((n, 2)) - .5) * .3).clip(0, 1); q = a + (b - a) * r[:, :1] + (c - a) * r[:, 1:]; nn = l['n']
                else: z_ = 1 - 2 * h2[0]; f_ = 6.28318 * h2[1]; r = np.array([math.sqrt(1 - z_ * z_) * math.cos(f_), z_, math.sqrt(1 - z_ * z_) * math.sin(f_)]) + B.rng.normal(size=(n, 3)) * .12; q = l['p'] + r / np.linalg.norm(r, axis=1, keepdims=True) * l['r']; nn = l['d']
                v = q - P; dist = np.linalg.norm(v, axis=1); d = v / np.maximum(dist, 1e-6)[:, None]; cs = (d * N).sum(1) if SHv is None else np.ones(n); cl = -(d @ nn)
                if 'q' in l: w = cs * cl * l['A'] / np.maximum(dist ** 2, max(.01, l['A'] / k / np.pi)) / np.pi; col = l['E']
                else: w = cs / np.maximum(dist ** 2, .02) * np.clip((cl - l['c']) / max(1e-3, (1 - l['c']) * l['s']), 0, 1); col = l['I']
                I = np.nonzero((w > 1e-5) & (cs > 0) & (cl > 0))[0]
                if not len(I): continue
                ok = B.hit(P[I], d[I], dist[I] - .03)[0] < 0; I = I[ok]; w0 = w[I] / np.maximum(cs[I], 1e-6) / k
                for ch in range(3): add(I, g + ch, w0 * col[ch], d[I], cs[I]) if ch == 0 or SHv is None else add2(E, SHv, I, g + ch, w0 * col[ch], d[I])
        tot = sum(np.linalg.norm(np.cross(w['q'][1] - w['q'][0], w['q'][2] - w['q'][0])) for w in B.R.wins)
        for w in B.R.wins:
            a, b, c = w['q']; A = np.linalg.norm(np.cross(b - a, c - a)); nn = -unit(np.cross(b - a, c - a)); m = max(2, int(kp * getattr(B.R, 'glassy', 1) * A / max(tot, 1e-6)))   # nn: outward
            for i_ in range(m):   # (the same spots for every point, a little shaken, as with the lamps)
                r = (np.array([(.5 + i_ * .7548777) % 1, (.5 + i_ * .5698403) % 1]) + (B.rng.random((n, 2)) - .5) * min(1, 1.1 / math.sqrt(m))).clip(0, 1); q = a + (b - a) * r[:, :1] + (c - a) * r[:, 1:]; v = q - P; dist = np.linalg.norm(v, axis=1); d = v / np.maximum(dist, 1e-6)[:, None]; cs = (d * N).sum(1) if SHv is None else np.ones(n); cl = d @ nn; ww = cs * cl * A / np.maximum(dist ** 2, max(.02, A / m / np.pi)) / np.pi * B.sky(d) * w['sky']   # (no nearer than its own share of the window is wide: else specks)
                I = np.nonzero((ww > 1e-5) & (cs > 0) & (cl > 0))[0]
                if not len(I): continue
                ok = B.hit(P[I], d[I], dist[I] - .02)[0] < 0; I = I[ok]; add(I, 6, ww[I] / np.maximum(cs[I], 1e-6) / m, d[I], cs[I])
        return (E, D) if SHv is None else (E, SHv)
    def gather(B, P, N, k, L, sh=False):   # what comes off everything else
        n = len(P); E = np.zeros((n, 7), np.float32); D = np.zeros((n, 3), np.float32); bad = np.zeros(n, np.float32); SHv = np.zeros((n, 7, 3), np.float32); sq = int(math.ceil(math.sqrt(k))); k = sq * sq; off = B.rng.random((n, 2)); alb = np.concatenate([B.base, B.base, B.base.mean(1, keepdims=True)], 1)
        for i in range(k):
            r1 = ((i // sq) + (off[:, 0] + i * .618034) % 1) / sq; r2 = ((i % sq) + (off[:, 1] + i * .754878) % 1) / sq
            if sh: z = 1 - 2 * r1; r = np.sqrt(np.maximum(0, 1 - z * z)); d = np.stack([r * np.cos(6.28318 * r2), z, r * np.sin(6.28318 * r2)], 1)
            else: d = cosdir(N, r1, r2)
            pr, u, v, t = B.hit(P, d); I = np.nonzero(pr >= 0)[0]; q = pr[I]; back = (B.gn[q] * d[I]).sum(1) > 0; bad[I[back & (t[I] < .6)]] += 1 / k; I = I[~back]; q = q[~back]
            rad = np.minimum(B.look(q, u[I], v[I], L) * alb[q], 2.5); rad[:, :3] += B.em[q]; rad[:, 3:6] += B.em[q] * .35; E[I] += rad / k; lum = rad.sum(1) / k; D[I] += lum[:, None] * d[I]
            if sh: SHv[I] += rad[:, :, None] / k * d[I][:, None, :]
        return (E, D, bad) if not sh else (E, SHv, bad)
    def pieces(B, fn, n, size=20000):   # (on every processor; each piece has its own dice, so the result is the same every time)
        global _fn, _B; _fn, _B = fn, B; return CTX.Pool(os.cpu_count()).map(_piece, [slice(i, min(n, i + size)) for i in range(0, n, size)], 1)
    def light(B):
        q, n = B.q, len(B.SP); r = B.pieces(lambda s: B.direct(B.SO[s], B.SN[s], q['lamp'], q['portal']), n); dirL = np.concatenate([a[0] for a in r]); D = np.concatenate([a[1] for a in r]); dirL = B.smooth(dirL, 1); L = dirL.copy()
        for b in range(q['bounce']):
            k = q['gather'] if b == q['bounce'] - 1 else max(16, q['gather'] // 4); r = B.pieces(lambda s: B.gather(B.SO[s], B.SN[s], k, L), n); ind = np.concatenate([a[0] for a in r]); bad = np.concatenate([a[2] for a in r]); B.bad = bad > .30; ind = B.smooth(ind, 2 if b == q['bounce'] - 1 else 1); L = dirL + ind; L = B.fill(L)
        B.L = L; D += np.concatenate([a[1] for a in r]); B.D = D / np.maximum(np.linalg.norm(D, axis=1, keepdims=True), 1e-9)
    def smooth(B, L, times):   # each chart on its own: a light blur that keeps to samples of like brightness
        for f in B.LF:
            w, h = f.lm
            if (w < 5) != (h < 5) and getattr(B.R, 'sleek', 0):   # (a long narrow face, such as a rib: blurred along its length, or each sample's luck with the windows shows; R.sleek: how often)
                s = B.start[id(f)]; A = L[s:s + w * h].reshape(h, w, -1); ax = 0 if w < 5 else 1
                for _ in range(B.R.sleek): p = np.pad(A, ((1, 1), (0, 0), (0, 0)) if ax == 0 else ((0, 0), (1, 1), (0, 0)), 'edge'); A = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4 if ax == 0 else (p[:, :-2] + 2 * p[:, 1:-1] + p[:, 2:]) / 4
                L[s:s + w * h] = A.reshape(w * h, -1); continue
            if w < 5 or h < 5: continue
            s = B.start[id(f)]; A = L[s:s + w * h].reshape(h, w, -1); 
            for st in ([1] * times + ([2, 1] if times > 1 and min(w, h) > 12 else [])):
                p = np.pad(A, ((st, st), (st, st), (0, 0)), 'edge'); lu = p.sum(-1, keepdims=True); acc, ws = 0, 0
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        c = p[st + dy * st:h + st + dy * st, st + dx * st:w + st + dx * st]; l = lu[st + dy * st:h + st + dy * st, st + dx * st:w + st + dx * st]; l0 = lu[st:-st, st:-st]; g = (1, .6, .36)[abs(dx) + abs(dy)] * np.exp(-((l - l0) / (.12 * (l + l0) + .003)) ** 2); acc = acc + c * g; ws = ws + g
                A = acc / ws
            L[s:s + w * h] = A.reshape(w * h, -1)
        return L
    def fill(B, L):   # samples that lie inside something take their neighbours' light
        for f in B.LF:
            w, h = f.lm; s = B.start[id(f)]; b = B.bad[s:s + w * h].reshape(h, w)
            if f.poly: b = b | f_outside(f)
            if not b.any() or b.all(): continue
            A = L[s:s + w * h].reshape(h, w, -1).copy(); ok = ~b
            for _ in range(24):
                if ok.all(): break
                pa, po = np.pad(A * ok[..., None], ((1, 1), (1, 1), (0, 0))), np.pad(ok.astype(float), 1); a = sum(pa[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)); o = sum(po[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)); new = ~ok & (o > 0); A[new] = a[new] / o[new][:, None]; ok = ok | new
            L[s:s + w * h] = A.reshape(w * h, -1)
        for p, s0 in zip(B.R.props, B.pstart):
            n = len(p['P']); b = B.bad[s0:s0 + n]
            if b.any() and not b.all(): L[s0:s0 + n][b] = L[s0:s0 + n][~b].mean(0) * .5
        return L
    # ------------------------------------------------ the grid for people and loose things: light from everywhere (c) and which way (v): on a face n it is c + 2 v.n
    def volume(B):
        z = B.R.bounds; lo, hi = np.array(z[0]), np.array(z[1]); dim = np.maximum(3, np.ceil((hi - lo) / [.45, .55, .45]).astype(int) + 1); dim = np.minimum(dim, [72, 24, 72]); g = np.stack(np.meshgrid(*[np.linspace(lo[i], hi[i], dim[i]) for i in range(3)], indexing='ij'), -1).reshape(-1, 3); q = B.q
        E, S = np.zeros((len(g), 7), np.float32), np.zeros((len(g), 7, 3), np.float32); bad = np.zeros(len(g))
        def one(s): z0 = np.zeros((len(g[s]), 3)); e, v = B.direct(g[s], z0, 3, 24, sh=True); e2, v2, b = B.gather(g[s], z0, q['vol'] // 2, B.L, sh=True); return e + e2, v + v2, b
        r = B.pieces(one, len(g), 4000); E, S, bad = (np.concatenate([a[i] for a in r]) for i in range(3))
        A = np.concatenate([E[:, :, None], S], -1).reshape(*dim, 7, 4); ok = (bad < .25).reshape(dim)
        for _ in range(8):
            if ok.all(): break
            pa, po = np.pad(A * ok[..., None, None], [(1, 1)] * 3 + [(0, 0)] * 2), np.pad(ok.astype(float), 1); a = 0; o = 0
            for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)): sl = tuple(slice(1 + e, n + 1 + e) for e, n in zip(d, dim)); a = a + pa[sl]; o = o + po[sl]
            new = ~ok & (o > 0); A[new] = a[new] / o[new][:, None, None]; ok = ok | new
        A[~ok] = 0; B.vol = A; B.vlo, B.vhi, B.vdim = lo, hi, dim
    def env(B):   # the room as a mirror sees it from its middle: 128 x 64, for A, B and daylight
        p = np.array(B.R.probe if B.R.probe is not None else (B.vlo + B.vhi) / 2 + [0, .1, 0]); W, H = 128, 64; ss = 3; y, x = np.mgrid[0:H * ss, 0:W * ss]; th = (y + .5) / (H * ss) * np.pi; ph = (x + .5) / (W * ss) * 2 * np.pi - np.pi; d = np.stack([np.sin(th) * np.cos(ph), np.cos(th), np.sin(th) * np.sin(ph)], -1).reshape(-1, 3)
        pr, u, v, t = B.hit(np.broadcast_to(p, d.shape), d, full=True); I = np.nonzero(pr >= 0)[0]; q = pr[I]; alb = np.concatenate([B.base, B.base, B.base.mean(1, keepdims=True)], 1); o = np.zeros((len(d), 7)); o[I] = B.look(q, u[I], v[I], B.L) * alb[q]; g = B.glow[q]; isB = B.gA[q][:, None]; o[I, :3] += g * (1 - isB); o[I, 3:6] += g * isB; M = np.nonzero(pr < 0)[0]; o[M, 6] = B.sky(d[M])
        B.envp = p; B.envi = np.minimum(o, 7).reshape(H, ss, W, ss, 7).mean((1, 3))

    def mirrors(B):   # each looking glass (kit.mirror): the room behind you, painted from where you would stand
        R = B.R
        for f in R.F:
            if not hasattr(f, 'mirror'): continue
            eye, far = f.mirror; a, b, d = f.P[0, 0], f.P[0, 1], f.P[1, 0]; n = f.N[0, 0]; c = (a + b) / 2; e = c + n * far; e[1] = eye; V = e - 2 * n * np.dot(e - c, n); x0, y0, w, h = R.rects[f.print]; W, H = round(w * R.sheet.width), round(h * R.sheet.height); ss = 3
            y, x = np.mgrid[0:H * ss, 0:W * ss]; q = a + (b - a) * ((x + .5) / (W * ss)).reshape(-1, 1) + (d - a) * (1 - (y + .5) / (H * ss)).reshape(-1, 1); dr = q - V; dr /= np.linalg.norm(dr, axis=1, keepdims=True)
            pr, u, v, t = B.hit(q + n * .02, dr, full=True); I = np.nonzero(pr >= 0)[0]; o = np.zeros((len(q), 3)); k = pr[I]; o[I] = B.look(k, u[I], v[I], B.L)[:, :3] * B.base[k] + B.glow[k] * (1 - B.gA[k][:, None]); o[pr < 0] = 1.1 * np.array([.8, .9, 1])
            o = np.minimum(o, 3.9).reshape(H, ss, W, ss, 3).mean((1, 3)) * [.74, .78, .77]; im = Image.fromarray((np.clip(o / f.glow, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)); X, Y = round(x0 * R.sheet.width), round(y0 * R.sheet.height); R.sheet.paste(im.resize((W + 4, H + 4)), (X - 2, Y - 2)); R.sheet.paste(im, (X, Y))

CTX = multiprocessing.get_context('fork'); _fn = _B = None
def _piece(s): _B.rng = np.random.default_rng(7 + s.start); return _fn(s)
def add2(E, S, I, gi, w, d): E[I, gi] += w * .25; S[I, gi] += (w * .25)[:, None] * d
def poly_tris(f):
    import mapbox_earcut as ec
    pg, (x0, z0, x1, z1), up = f.poly; T, S = [], []
    for g in (pg.geoms if hasattr(pg, 'geoms') else [pg]):
        rings = [np.array(g.exterior.coords)[:-1]] + [np.array(r.coords)[:-1] for r in g.interiors]; V = np.concatenate(rings); tri = ec.triangulate_float64(V, np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1, 3)
        s = (V[:, 0] - x0) / (x1 - x0); t = (z1 - V[:, 1]) / (z1 - z0) if up else (V[:, 1] - z0) / (z1 - z0); st = np.stack([s, t], 1); a, b, c = V[tri[:, 0]], V[tri[:, 1]], V[tri[:, 2]]; cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); fl = cr > 0 if up else cr < 0; tri[fl] = tri[fl][:, ::-1]; S.append(st[tri])
    S = np.concatenate(S); P = f.P[0, 0] + (f.P[0, 1] - f.P[0, 0]) * S[..., :1] + (f.P[1, 0] - f.P[0, 0]) * S[..., 1:]; return P, S
def f_outside(f):
    from shapely import contains_xy
    pg, (x0, z0, x1, z1), up = f.poly; w, h = f.lm; s, t = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h)); return ~contains_xy(pg.buffer(.01), x0 + s * (x1 - x0), z1 - t * (z1 - z0) if up else z0 + t * (z1 - z0))

def rgbe(c):
    m = np.maximum(c.max(-1), 1e-6); e = np.ceil(np.log2(m)).clip(-12, 8); return np.concatenate([(c / 2 ** e[..., None] * 255).round().clip(0, 255), (e + 128)[..., None]], -1).astype(np.uint8)
def pack(B):
    R = B.R; surf = sorted({f.surf for f in R.F if f.print is None}); arr = {}; head = dict(v=1, id=R.id, name=R.name, at=list(map(float, R.at)), surf=[[n] + SURF[n] for n in surf], solids=R.solids, points=R.points, parts=[], lm=[B.W, B.H], hole=R.hole, info=R.info, signs=R.signs); head.update(fronts=[dict(x=0, z=0, yaw=0, **R.hole)] + R.sides) if R.hole else None
    sheets = []
    for p in R.props:
        for l in np.unique(p['L']):
            if (p['page'], int(l)) not in sheets: sheets.append((p['page'], int(l)))
    sheets.sort(); head['sheets'] = [a + str(b) for a, b in sheets]
    def order(items): return sorted(items, key=lambda f: (f.part if isinstance(f, Face) else f['part']))
    nP = len(R.parts); rng = {k: [[0, 0] for _ in range(nP)] for k in 'SOPKVD'}
    piv = [np.zeros(3)] + [np.array(p['at']) for p in R.parts[1:]]; pr = [np.eye(3)] + [rot(p['yaw']) for p in R.parts[1:]]; lo, hi = np.full(3, 1e9), np.full(3, -1e9)
    def corner(n): return np.zeros(n, dtype=[('p', '<i2', 3), ('l', 'u1'), ('g', 'u1'), ('n', 'i1', 4), ('uv', '<i2', 2), ('a', 'u1', 4), ('b', 'u1', 4)])
    def pos(P, N, k): return np.round((P - piv[k]) @ pr[k] * 512).clip(-32767, 32767), np.round((N @ pr[k]) * 127)
    for kind, L in (('S', [f for f in R.F if not f.out and f.print is None]), ('O', [f for f in R.F if f.out and f.print is None]), ('P', [f for f in R.F if f.out and f.print is not None and f.two != 'mul']), ('K', [f for f in R.F if not f.out and f.print is not None and f.two != 'mul']), ('D', [f for f in R.F if f.two == 'mul'])):
        VV, II, n = [], [], 0
        for f in order(L):
            r, c = f.P.shape[:2]
            if f.poly: tri, S = poly_tris(f); P = tri.reshape(-1, 3); st = S.reshape(-1, 2); N = np.broadcast_to(f.N[0, 0], P.shape); uv = f.uv[0, 0] + (f.uv[0, 1] - f.uv[0, 0]) * st[:, :1] + (f.uv[1, 0] - f.uv[0, 0]) * st[:, 1:]; idx = np.arange(len(P))
            else:
                P, N, uv = f.P.reshape(-1, 3), f.N.reshape(-1, 3), f.uv.reshape(-1, 2); s, t = np.meshgrid(np.linspace(0, 1, c), np.linspace(0, 1, r)); st = np.stack([s.ravel(), t.ravel()], 1); i, j = np.meshgrid(np.arange(c - 1), np.arange(r - 1)); a = (j * c + i).ravel(); idx = np.stack([a, a + 1, a + c + 1, a, a + c + 1, a + c], 1)
                T = P[idx.reshape(-1, 3)]; ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); idx = idx.reshape(-1, 3)[ar > 1e-9].reshape(-1)
            v = corner(len(P)); p, nn = pos(P, N, f.part); v['p'] = p; v['n'][:, :3] = nn; v['g'] = round(min(255, math.sqrt(f.glow) * 40)); v['a'][:, 0:0] = 0
            if f.print is None: v['l'] = surf.index(f.surf); uv = uv - np.floor(uv.min(0)) ; 
            else: x, y, w, h = R.rects[f.print]; uv = np.stack([x + uv[:, 0] * w, y + (1 - uv[:, 1]) * h], 1) * 16
            if np.abs(uv).max() >= 31.9: uv = uv * 31.9 / np.abs(uv).max()
            v['uv'] = np.round(uv * 1024); 
            if f.lm: lm = (np.array(f.at) + .5 + st * (np.array(f.lm) - 1)) / [B.W, B.H] * 65535; v['a'] = np.round(lm).astype('<u2').view('u1').reshape(-1, 4)
            t = f.tint / (np.array(SURF[f.surf][1:4]) if f.print is None else 1); v['b'][:, :3] = np.round(np.sqrt(np.clip(f.tint if f.print is None else t, 0, 1)) * 255); v['b'][:, 3] = {None: 0, 'A': 128, 'B': 255}[f.lamp]
            if not idx.size: continue
            VV.append(v); II.append(idx.astype(np.uint32) + n); n += len(v); k = rng[kind][f.part]; k[1] += len(idx); lo, hi = np.minimum(lo, P.min(0)), np.maximum(hi, P.max(0))
        at = 0
        for k in rng[kind]: k[0] = at; at += k[1]
        arr[kind] = np.concatenate(VV) if VV else corner(0); arr[kind + 'i'] = np.concatenate(II) if II else np.zeros(0, np.uint32)
    VV, II, n = [], [], 0; LA = rgbe(B.L[:, :3]); LB = rgbe(B.L[:, 3:6]); LD = np.sqrt(B.L[:, 6].clip(0, 1)) * 127
    for q in sorted(range(len(R.props)), key=lambda i: R.props[i]['part']):
        p = R.props[q]; s = B.pstart[q]; m = len(p['P']); v = np.zeros(m, dtype=[('p', '<i2', 3), ('l', 'u1'), ('g', 'u1'), ('n', 'i1', 4), ('uv', '<u2', 2), ('t', 'u1', 4), ('a', 'u1', 4), ('b', 'u1', 4)]); po, nn = pos(p['P'], p['N'], p['part']); v['p'] = po; v['n'][:, :3] = nn; v['n'][:, 3] = np.round(LD[s:s + m]); lut = {l: sheets.index((p['page'], int(l))) for l in np.unique(p['L'])}; v['l'] = [lut[l] for l in p['L']]; v['g'] = round(min(255, math.sqrt(p['glow']) * 40)); v['uv'] = np.round(p['U'].clip(0, 1) * 65535); v['t'][:, :3] = np.round(np.clip(p['tint'], 0, 2) * 127); v['a'] = LA[s:s + m]; v['b'] = LB[s:s + m]; VV.append(v); II.append(p['I'].reshape(-1).astype(np.uint32) + n); n += m; rng['V'][p['part']][1] += p['I'].size
    at = 0
    for k in rng['V']: k[0] = at; at += k[1]
    arr['V'] = np.concatenate(VV) if VV else np.zeros(0, 'u1'); arr['Vi'] = np.concatenate(II) if II else np.zeros(0, np.uint32)
    head['glass'] = []
    for g in R.G: k = g['part']; head['glass'].append(dict(p=[round(float(x), 3) for x in ((g['P'] - piv[k]) @ pr[k]).ravel()], k=g['kind'], t=[round(float(x), 3) for x in g['tint']], part=k))
    # the light map: A, B, daylight, and which way it comes (in the face's own plane), one above the other; lamps as cube roots of a share of head.lmk, so that dim walls get fine steps too, daylight as a square root
    m = np.zeros((4, B.H, B.W, 3)); m[3] = .5
    for f in B.LF:
        w, h = f.lm; s = B.start[id(f)]; x, y = f.at; sl = (slice(y, y + h), slice(x, x + w)); l = B.L[s:s + w * h].reshape(h, w, 7); m[0][sl] = l[..., :3]; m[1][sl] = l[..., 3:6]; m[2][sl] = l[..., 6:]; d = B.D[s:s + w * h]; tx, no = B.ST[s:s + w * h], B.SN[s:s + w * h]; tx = tx - no * (tx * no).sum(1, keepdims=True); tx /= np.maximum(np.linalg.norm(tx, axis=1, keepdims=True), 1e-9); ty = np.cross(no, tx); m[3][sl] = np.stack([(d * tx).sum(1), (d * ty).sum(1), 0 * d[:, 0]], 1).reshape(h, w, 3) * .5 + .5
    head['lmk'] = []
    for i in (0, 1): v = m[i][m[i] > .002]; k = float(np.clip(np.percentile(v, 99.8) if len(v) else 1, .3, 8)); head['lmk'].append(round(k, 3)); m[i] = np.cbrt(m[i].clip(0, k) / k)
    m[2] = np.sqrt(m[2].clip(0, 1)); even(m, [(*f.at, *f.lm) for f in B.LF]); r = np.random.default_rng(1).random(m.shape) - .5; im = (m * 255 + r * .8).round().clip(0, 255).astype(np.uint8)
    b = io.BytesIO(); Image.fromarray(im.reshape(-1, B.W, 3)).save(b, 'WEBP', quality=95, method=5, use_sharp_yuv=True); lmw = b.getvalue()
    b = io.BytesIO(); R.sheet.save(b, 'WEBP', quality=86, method=5); shw = b.getvalue(); head['print'] = list(R.sheet.size)
    vol = B.vol; head['vol'] = dict(lo=[round(float(x), 3) for x in B.vlo], hi=[round(float(x), 3) for x in B.vhi], n=[int(x) for x in B.vdim]); mx = float(np.abs(vol).max()); head['vol']['m'] = mx
    VA = np.sign(vol) * np.sqrt(np.abs(vol) / mx); arr['vol'] = np.round(VA.transpose(3, 4, 2, 1, 0) * 127).astype(np.int8)   # [7 channels][c, vx, vy, vz][z][y][x]
    arr['env'] = np.stack([rgbe(B.envi[..., :3]), rgbe(B.envi[..., 3:6]), rgbe(np.repeat(B.envi[..., 6:], 3, -1))]); head['env'] = [round(float(x), 3) for x in B.envp]
    arr['lmw'] = np.frombuffer(lmw, np.uint8); arr['shw'] = np.frombuffer(shw, np.uint8)
    for i, p in enumerate(R.parts): head['parts'].append(dict(p or {}, **{k: rng[k][i] for k in 'SOPKVD' if rng[k][i][1]}))
    head['box'] = [[round(float(x), 2) for x in lo], [round(float(x), 2) for x in hi]]
    head['wins'] = [dict(q=[[round(float(c), 3) for c in v] for v in w['q']], bars=w['bars']) for w in R.wins]
    # a roof that only casts a shadow: a little wider than the ceilings, but not over the street fronts. Without it sun leaks in where a ceiling meets its wall
    from shapely.geometry import Polygon, box as sbox; from shapely.ops import unary_union
    ce = [];
    for f in R.F:
        if f.poly and not f.poly[2] and f.poly[0].area > 3:
            pg, (x0, z0, x1, z1), _ = f.poly; a, u, v = f.P[0, 0], f.P[0, 1] - f.P[0, 0], f.P[1, 0] - f.P[0, 0]; q = np.array(pg.exterior.coords); g = a + u * ((q[:, :1] - x0) / (x1 - x0)) + v * ((q[:, 1:] - z0) / (z1 - z0)); ce.append((float(a[1]), Polygon(g[:, [0, 2]])))
    ce += [(y, Polygon(q)) for y, q in getattr(R, 'roof', [])]   # (R.roof = [(height, [(x, z) ...])]: a vault has no flat ceiling of its own to cast it)
    if ce:
        U = unary_union([c[1].buffer(.3, join_style=2) for c in ce])
        for h in head.get('fronts') or []: c_, s_ = math.cos(h['yaw']), math.sin(h['yaw']); K = lambda x, z: (h['x'] + x * c_ + z * s_, h['z'] - x * s_ + z * c_); U = U.intersection(Polygon([K(-60, .02), K(60, .02), K(60, 90), K(-60, 90)]))
        head['roof'] = dict(y=round(max(c[0] for c in ce) + .3, 3), p=[[[round(x, 2), round(z, 2)] for x, z in list(g.exterior.coords)[:-1]] for g in (U.geoms if hasattr(U, 'geoms') else [U])])
    head['a'] = []; body = b''
    for k, a in arr.items():
        d = a.tobytes(); head['a'].append([k, len(body), len(d)]); body += d + b'\0' * (-len(d) % 4)
    j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); raw = len(j).to_bytes(4, 'little') + j + body; z = gzip.compress(raw, 9, mtime=0); os.makedirs(OUT, exist_ok=True); open(f'{OUT}/{R.id}.bin', 'wb').write(z)
    tri = sum(len(arr[k + 'i']) for k in 'SOPKVD') // 3; print(f"  {R.id}.bin {len(z) / 1024:.0f} KB (light map {len(lmw) // 1024}, pictures {len(shw) // 1024}) · {tri} triangles: " + ' '.join(f"{k} {len(arr[k + 'i']) // 3}" for k in 'SOPKVD') + f" · {len(R.solids)} solids, {len(R.parts) - 1} parts, sheets {head['sheets']}, {len(surf)} surfaces, vol {head['vol']['n']}")
def sheet(R):   # the room's own pictures on one sheet, tallest first
    L = sorted(R.prints.items(), key=lambda k: -k[1][1][1]); S = 1024
    if sum(k[1][1][0] * k[1][1][1] for k in L) > 700000: S = 2048
    x = y = row = 0; rects = {}
    for k, (im, (w, h)) in L:
        w, h = int(w), int(h)
        if x + w + 4 > S: x = 0; y += row + 4; row = 0
        rects[k] = (x + 2, y + 2, w, h); x += w + 4; row = max(row, h)
    H = 4
    while H < y + row + 6: H *= 2
    H = max(4, (y + row + 6 + 3) // 4 * 4); o = Image.new('RGB', (S, H), (128, 128, 128)); R.avg = {}
    for k, (im, _) in L:
        X, Y, w, h = rects[k]; im = im.convert('RGB').resize((w, h), Image.LANCZOS); o.paste(im.resize((w + 4, h + 4)), (X - 2, Y - 2)); o.paste(im, (X, Y)); R.avg[k] = ((np.asarray(im) / 255.) ** 2.2).mean((0, 1)); rects[k] = (X / S, Y / H, w / S, h / H)
    R.sheet = o; R.rects = rects
def run(id, q):
    t = time.time(); sp = importlib.util.spec_from_file_location('room_' + id.replace('-', '_'), f'{HERE}/rooms/{id}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); R = m.make(); print(id, flush=True); sheet(R)
    b0 = getattr(R, 'inside', None)
    P = np.concatenate([f.P.reshape(-1, 3) for f in R.F if not f.out]); R.bounds = b0 or (P.min(0) - 0, P.max(0)); pack(Bake(R, q)); print(f'  {time.time() - t:.0f} s in all', flush=True)
import spots as _spots
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if x[0] != '-']
    from coarse import coarse
    for i in a: run(i, QUICK if '--quick' in sys.argv else Q); coarse(f'{OUT}/{i}.bin')   # (what Low draws)
