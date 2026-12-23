#!/usr/bin/env python3
"""Puts back the walls the tiles lack. tools/city/stage2c.py drops a wall of the City's 3D model whose top or foot is not level (a front with setbacks
   behind it), so some buildings are open to the street. This walks round every roof: where the ground or the next roof outside is lower and no wall
   fills the step, it adds one, facing out, with the flags style.py would give it. The rest of a tile stays byte for byte as it was.
   python3 -B mend.py <out folder> [x0 x1 z0 z1]     reads assets/city/t, writes only the tiles it changed; the box is in metres
   To put them in: copy them over assets/city/t and raise VERSION in js/city/city.js. Running it again finds next to nothing.
   Buildings that bridge a street (flag 2) keep their openings: nothing is added below 5.4 m there."""
import sys, os, re, glob, json, time
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../city')
import numpy as np
from functools import lru_cache
from multiprocessing import Pool
from PIL import Image, ImageDraw
from codec import enc, dec
C = H + '/../../assets/city/'; Q = 64.; R = 4; M = 30; N = (256 + 2 * M) * R; STEP = .5

@lru_cache(24)
def tile(tx, tz):
    f = C + 't/%d_%d.bin' % (tx, tz); return dec(open(f, 'rb').read()) if os.path.exists(f) else None
def parts(t, c, x, i):   # the pieces of a triangulated set: corners (metres from the tile's middle) and triangles
    a = b = 0
    for n, m in t[c].astype(int): yield t[x][a:a + n].astype(float) / Q, t[i][b:b + m].astype(int).reshape(-1, 3); a += n; b += m
def streets():
    D = json.load(open(C + 'roads.json')); n = np.array(D['N'], float).reshape(-1, 4) / 10; S = []
    for q in D['E']:
        if q[3]: continue
        p = [n[q[0], :2]]; o = np.round(p[0] * 10)
        for k in range(0, len(q[18]), 2): o = o + q[18][k:k + 2]; p.append(o / 10)
        p.append(n[q[1], :2]); nm = D['names'][q[2]]; big = q[5] + q[6] > 1320 or 'Ave' in nm or nm == 'Broadway'
        for a, b in zip(p[:-1], p[1:]): S.append((*a, *b, big))
    return np.array(S, float)
def init():
    global RD; RD = streets()

def mend(key):
    tx, tz = key; h, t = tile(tx, tz)
    if not len(t['bI']): return key, None, 0, 0
    him = Image.new('F', (N, N)); hd = ImageDraw.Draw(him); gim = Image.new('L', (N, N)); gd = ImageDraw.Draw(gim); T = []
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1):
            o = tile(tx + dx, tz + dz)
            if not o: continue
            o = o[1]; off = np.array([dx, dz]) * 256.
            for (X, I), k in zip(parts(o, 'gC', 'gX', 'gI'), o['gK'][:, 0]):
                if k <= 2:
                    p = (X + off + 128 + M) * R
                    if p.max(0).min() > 0 and p.min(0).max() < N: [gd.polygon([tuple(p[j]) for j in a], fill=1) for a in I]
            for (X, I), y in zip(parts(o, 'rC', 'rX', 'rI'), o['rY'][:, 0] / Q):
                p = (X + off + 128 + M) * R
                if len(X) and p.max(0).min() > 0 and p.min(0).max() < N: T.append((y, p, I))
    for y, p, I in sorted(T, key=lambda q: q[0]):
        for a in I: hd.polygon([tuple(p[j]) for j in a], fill=float(y))
    hm = np.asarray(him); gm = np.asarray(gim)
    def at(A, p): i = np.clip(((p + 128 + M) * R).astype(int), 0, N - 1); return A[i[:, 1], i[:, 0]]
    # every wall about here, the neighbours' too (two houses may share one)
    W = []; Y = []
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1):
            o = tile(tx + dx, tz + dz)
            if o and len(o[1]['wX']): W.append(o[1]['wX'] / Q + [dx * 256, dz * 256, dx * 256, dz * 256]); Y.append(o[1]['wY'] / Q)
    W = np.vstack(W); Y = np.vstack(Y); d = W[:, 2:] - W[:, :2]; L = np.hypot(d[:, 0], d[:, 1]) + 1e-9; U = d / L[:, None]; lo = np.minimum(W[:, :2], W[:, 2:]) - .6; hi = np.maximum(W[:, :2], W[:, 2:]) + .6
    own = np.repeat(np.arange(len(t['bC'])), t['bC'][:, 1]); add = {}; metres = 0; corn = set(t['bI'][np.repeat(np.arange(len(t['bC'])), t['bC'][:, 0])][(t['wF'][:, 0] & 64) > 0, 0].tolist())
    for (X, I), y, b in zip(parts(t, 'rC', 'rX', 'rI'), t['rY'][:, 0] / Q, own):
        if y < 3: continue
        ed = {}
        for a in I:
            for i in range(3): u, v = a[i], a[(i + 1) % 3]; k = (min(u, v), max(u, v)); ed[k] = None if k in ed else (u, v, a[(i + 2) % 3])
        for e in ed.values():
            if e is None: continue
            a, c, m = X[e[0]], X[e[1]], X[e[2]]; g = c - a; l = np.hypot(*g)
            if l < .9: continue
            u = g / l; n = np.array([u[1], -u[0]])
            if n @ (m - a) > 0: a, c, u, n = c, a, -u, -n   # now n = (uz, -ux) looks out, as the game wants it
            k = max(1, int(l / STEP)); s = (np.arange(k) + .5) / k; p = a + (c - a) * s[:, None]; z = np.minimum(at(hm, p + n * .6), at(hm, p + n * 1.1)); z = np.where(z < .6, 0, z)
            if (z > y - .7).all(): continue
            near = np.nonzero((lo[:, 0] < max(a[0], c[0])) & (hi[:, 0] > min(a[0], c[0])) & (lo[:, 1] < max(a[1], c[1])) & (hi[:, 1] > min(a[1], c[1])) & (np.abs(U @ u) > .96))[0]
            gap = np.full((k, 2), -1.)
            for j in np.nonzero(z <= y - .7)[0]:
                r = p[j] - W[near, :2]; w = near[(np.abs(r[:, 0] * U[near, 1] - r[:, 1] * U[near, 0]) < .45) & ((r * U[near]).sum(1) > -.15) & ((r * U[near]).sum(1) < L[near] + .15)]
                at0 = z[j]; best = (0, 0)
                for q0, q1 in sorted(map(tuple, Y[w])) + [(y, y)]:
                    if min(q0, y) - at0 > best[1] - best[0]: best = (at0, min(q0, y))
                    at0 = max(at0, q1)
                if best[1] - best[0] > .7: gap[j] = best
            if t['bI'][b, 3] & 2: gap[gap[:, 1] <= 5.6] = -1; gap[:, 0] = np.where((gap[:, 1] > 0) & (gap[:, 0] < 5.4), 5.4, gap[:, 0])
            j = 0
            while j < k:
                if gap[j, 1] < 0: j += 1; continue
                i = j
                while j < k and gap[j, 1] >= 0 and abs(gap[j] - gap[i]).max() < .5: j += 1
                if (j - i) * l / k < .8: continue
                y0, y1 = np.median(gap[i:j], 0); q0, q1 = a + (c - a) * (i / k), a + (c - a) * (j / k); add.setdefault(int(b), []).append([*q0, *q1, float(y0), float(y1)])
    if not add: return key, None, 0, 0
    A = [[], [], []]; o = 0; front = 0; bC = t['bC'].copy()
    for b, nw in enumerate(t['bC'][:, 0].astype(int)):
        for k, nm in enumerate(('wX', 'wY', 'wF')): A[k].append(t[nm][o:o + nw])
        o += nw; ws = add.get(b)
        if not ws: continue
        # pieces that carry straight on are one wall
        ch = True
        while ch:
            ch = False
            for i, w in enumerate(ws):
                for j, v in enumerate(ws):
                    if i != j and np.hypot(w[2] - v[0], w[3] - v[1]) < .12 and abs(w[4] - v[4]) < .3 and abs(w[5] - v[5]) < .3:
                        p, q = np.array([w[2] - w[0], w[3] - w[1]]), np.array([v[2] - v[0], v[3] - v[1]])
                        if p @ q > .9998 * np.hypot(*p) * np.hypot(*q): w[2:4] = v[2:4]; w[4] = min(w[4], v[4]); ws.pop(j); ch = True; break
                if ch: break
        w = np.array(ws); g = w[:, 2:4] - w[:, :2]; l = np.hypot(g[:, 0], g[:, 1]); n = np.column_stack([g[:, 1], -g[:, 0]]) / l[:, None]; mid = (w[:, :2] + w[:, 2:4]) / 2; F = np.zeros(len(w), int)
        for dist in (1, 2, 3, 4.5, 6, 8, 10, 13, 16, 20): p = mid + n * dist; F[(F == 0) & (at(hm, p) > 3)] = 9; F[(F == 0) & (at(gm, p) > 0)] = 1 if dist <= 6 else 2
        F[F == 9] = 0; f = F.copy(); wide = np.zeros(len(w), int); foot = w[:, 4] < 1
        for i in np.nonzero((F == 1) & foot)[0]:
            p = mid[i] + [tx * 256 + 128, tz * 256 + 128]; r = RD[:, 2:4] - RD[:, :2]; q = np.clip(((p - RD[:, :2]) * r).sum(1) / np.maximum((r * r).sum(1), 1e-6), 0, 1); e = int(np.argmin(np.hypot(*(RD[:, :2] + r * q[:, None] - p).T)))
            wide[i] = 0 if abs(r[e] @ g[i]) < .6 * l[i] * np.hypot(*r[e]) else 2 if RD[e, 4] else 1
        av = (wide == 2).any() or (A[2][-1] & 4).any(); f |= np.where(wide == 2, 4, 0) | np.where(wide == 1, 8, 0) | np.where(foot, 128, 0)
        if t['bI'][b, 3] & 1: f |= np.where(foot & ((wide == 2) | ((wide == 1) & (not av))), 16, 0)
        if t['bI'][b, 0] in corn: f |= np.where((F == 1) & (w[:, 5] > t['bH'][b, 0] / Q - 1.2) & (l > 1), 64, 0)
        A[0].append(np.clip(np.round(w[:, :4] * Q), -32767, 32767).astype(np.int16)); A[1].append(np.clip(np.round(w[:, 4:] * Q), 0, 65535).astype(np.uint16)); A[2].append(f.astype(np.uint8)[:, None]); bC[b, 0] += len(w); metres += l.sum(); front += l[foot & (F > 0)].sum()
        # a building is known by the middle of its walls' first corners (City.cut, over.bin): walls of no size keep that middle where it was
        if nw:
            c = t['wX'][o - nw:o, :2].astype(float).mean(0); d = (A[0][-1][:, :2] - c).sum(0); k = max(1, int(np.ceil(np.abs(d).max() / (60 * Q)))); q = np.round(c - d / k).astype(np.int16)
            A[0].append(np.tile(np.r_[q, q], (k, 1)).astype(np.int16)); A[1].append(np.zeros((k, 2), np.uint16)); A[2].append(np.zeros((k, 1), np.uint8)); bC[b, 0] += k
    new = dict(t, bC=bC, wX=np.vstack(A[0]), wY=np.vstack(A[1]), wF=np.vstack(A[2])); out = enc({a[0]: (new[a[0]], a[4]) for a in h['a']}, {k: v for k, v in h.items() if k != 'a'})
    open(OUT + '/%d_%d.bin' % key, 'wb').write(out); return key, len(new['wX']) - len(t['wX']), metres, front
if __name__ == '__main__':
    OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); ks = sorted(tuple(map(int, re.match(r'(-?\d+)_(-?\d+)', os.path.basename(f)).groups())) for f in glob.glob(C + 't/*.bin'))
    if len(sys.argv) > 5: x0, x1, z0, z1 = map(float, sys.argv[2:6]); ks = [k for k in ks if k[0] * 256 + 256 > x0 and k[0] * 256 < x1 and k[1] * 256 + 256 > z0 and k[1] * 256 < z1]
    t0 = time.time()
    with Pool(4, init) as P: r = [q for q in P.imap(mend, ks, 4) if q[1]]
    print('%d of %d tiles changed, %d walls added, %.1f km of them, %.1f km of street fronts, %.0fs' % (len(r), len(ks), sum(q[1] for q in r), sum(q[2] for q in r) / 1000, sum(q[3] for q in r) / 1000, time.time() - t0))
