"""What a room is drawn with on Low: for every heavy room a second list of triangles over the same corners (nothing new to load into memory but the list), with whatever is finer than a few
millimetres left out, and as much more as it takes to come under GOAL triangles; what you can take keeps its shape. bake.py ends with it; alone:   python tools/rooms/coarse.py [id…]   (pip install meshoptimizer)"""
import sys, os, glob, json, gzip, math, numpy as np, meshoptimizer as mo
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'rooms'); GOAL = 58000; ERR = tuple((d, e, min(.08, max(.03, e * 2.5))) for d, e in ((.003, .003), (.005, .005), (.008, .008), (.012, .012), (.017, .016), (.022, .02), (.027, .025), (.032, .03), (.037, .035), (.043, .04), (.05, .05))) + ((.05, .05, .12), (.05, .05, .18), (.055, .055, .25), (.065, .06, .25), (.08, .06, .3));   # what is smaller isn't drawn; how far a shape may be off; and no further than this share of its size (less for what is as big as a lamp or a vase: there it shows)
ABS = 4
STR = dict(S=24, O=24, P=24, K=24, D=24, V=28)   # bytes a corner
def pieces(tri, P):   # the things a list of triangles is made of (what touches is one), in groups of about the same size: [(size, triangles), …]
    _, w = np.unique(np.round(P * 512).astype(np.int64) @ np.array([1, 1 << 18, 1 << 36]), return_inverse=True); t = w[tri]; n = w.max() + 1; c = np.arange(n)
    while True:   # each corner takes the lowest name among its neighbours'
        q = c[t].min(1); d = c.copy(); [np.minimum.at(d, t[:, j], q) for j in range(3)]; d = d[d]
        if (d == c).all(): break
        c = d
    c = np.unique(c[t[:, 0]], return_inverse=True)[1]; m = c.max() + 1; lo, hi = np.full((m, 3), 1e9), np.full((m, 3), -1e9)
    for q in range(3): np.minimum.at(lo, c, P[tri[:, q]]); np.maximum.at(hi, c, P[tri[:, q]])
    z = np.linalg.norm(hi - lo, axis=1)[c]; b = np.floor(np.log(np.maximum(z, 1e-3)) / math.log(1.4)).astype(int); return [(1.4 ** k, tri[b == k]) for k in np.unique(b)]
def coarse(path):
    raw = gzip.open(path).read(); n = int.from_bytes(raw[:4], 'little'); h = json.loads(raw[4:4 + n]); A = {k: raw[4 + n + a:4 + n + a + l] for k, a, l in h['a'] if not k.endswith('l') or k == 'vol'}
    for p in h['parts']: p.pop('lo', None)
    full = sum(len(A[k + 'i']) // 12 for k in 'SOPKVD'); new = {}; e = 0; tot = full
    if full > GOAL:
        kinds = [k for k in 'SOKV' if len(A[k + 'i']) > 3000]; rest = sum(len(A[k + 'i']) // 12 for k in 'SOPKVD' if k not in kinds)
        V = {k: np.frombuffer(A[k], '<i2').reshape(-1, STR[k] // 2)[:, :3].astype(np.float32) / 512 for k in kinds}; I = {k: np.frombuffer(A[k + 'i'], '<u4') for k in kinds}
        G = {k: np.frombuffer(A[k], '<u1').reshape(-1, STR[k])[:, 7] > 30 for k in kinds}; cut = {}   # what glows (neon, lamps, screens) is seen from across the street: it keeps its shape
        for k in kinds:
            for i, p in enumerate(h['parts']):
                if k not in p: continue
                t = I[k][p[k][0]:p[k][0] + p[k][1]].reshape(-1, 3); g = G[k][t].all(1); cut[k, i] = [(z, q, on) for on in (False, True) if (g == on).any() for z, q in pieces(t[g == on], V[k])]
        for drop, e, share in ERR:
            new = {}; rng = []; tot = rest
            for k in kinds:
                L = []; at = 0
                for i, p in enumerate(h['parts']):
                    if k not in p: continue
                    keep = p.get('kind') in ('loot', 'thing', 'dial'); f = min(e, .006) if keep else e; g = []
                    for z, t, on in cut[k, i]:
                        on = on and z > .06
                        # a thing may lose no more of its shape than a share of its size; one as small as that isn't drawn at all
                        if not on and z < (min(drop, .006) if keep else drop) * 1.1: continue
                        u, inv = np.unique(t.ravel(), return_inverse=True); dst = np.zeros(t.size, np.uint32); m = mo.simplify(dst, inv.astype(np.uint32), V[k][u].copy(), target_index_count=0, target_error=float(min(f, .002) if on else min(f, z * (min(share, .08) if .19 < z < .6 else share))), options=ABS); g.append(u[dst[:m]].astype(np.uint32))
                    g = np.concatenate(g) if g else np.zeros(0, np.uint32); rng.append((i, k, at, len(g))); at += len(g); L.append(g)
                new[k] = np.concatenate(L); tot += len(new[k]) // 3
            if tot <= GOAL: break
        for i, k, a, c in rng: h['parts'][i].setdefault('lo', {})[k] = [int(a), int(c)]
        for k in new: A[k + 'l'] = new[k].astype('<u4').tobytes()
    h['a'] = []; body = b''
    for k, d in A.items(): h['a'].append([k, len(body), len(d)]); body += d + b'\0' * (-len(d) % 4)
    j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); z = gzip.compress(len(j).to_bytes(4, 'little') + j + body, 9, mtime=0); was = os.path.getsize(path); open(path, 'wb').write(z)
    print(f"  {h['id']}: {full} triangles, {tot} on Low" + (f' (within {e * 1000:.0f} mm, nothing under {drop * 1000:.0f} mm)' if new else '') + f' · {was // 1024} → {len(z) // 1024} KB', flush=True)
if __name__ == '__main__': [coarse(p) for p in sorted(glob.glob(OUT + '/*.bin')) if not sys.argv[1:] or os.path.basename(p)[:-4] in sys.argv[1:]]
