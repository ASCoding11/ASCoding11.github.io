"""Takes the speckle out of a room's light map:  python3 tools/rooms/even.py grocer diner ... [--look]
bake.py's own blur (smooth) leaves out faces under 5 samples wide and keeps to samples of like brightness, so on narrow faces, and on wide ones with little light, each sample kept its luck with the lamps and the windows and showed as a
blotch. bake.py now ends with even() below; run by hand, this file does the same to rooms that are already packed, without lighting them again. The picture is packed a second time too, so do a room once, not ten times. --look writes
nothing and only prints the numbers."""
import io, sys
import numpy as np
THIN = 5
def along(A):   # A[along, across, colour]: the odd sample out goes (a middle one of three, so a real shadow's edge stays where it is), then a light blur along the length
    p = np.pad(A, ((1, 1), (0, 0), (0, 0)), 'edge'); A = np.median(np.stack([p[:-2], p[1:-1], p[2:]]), 0)
    for _ in range(2): p = np.pad(A, ((1, 1), (0, 0), (0, 0)), 'edge'); A = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
    if A.shape[1] > 2: p = np.pad(A, ((0, 0), (1, 1), (0, 0)), 'edge'); A = (p[:, :-2] + 2 * p[:, 1:-1] + p[:, 2:]) / 4
    return A
def near(A, n): p = np.pad(A, ((n, n), (n, n), (0, 0)), 'edge'); return np.lib.stride_tricks.sliding_window_view(p, (2 * n + 1, 2 * n + 1), (0, 1))   # each sample with those round it
def soft(A):
    for ax in (0, 1): p = np.pad(A, [(1, 1) if k == ax else (0, 0) for k in range(3)], 'edge'); A = (p.take(range(0, A.shape[ax]), ax) + 2 * A + p.take(range(2, A.shape[ax] + 2), ax)) / 4
    return A
def across(A):   # a wide face: only where most samples stray from the middle one of their nine (a lone dark one is a cup's shadow, an edge has a clean side), the more the stronger
    mid = np.median(near(A, 1), (-2, -1)); off = np.median(near(np.abs(A - mid).mean(-1, keepdims=True), 2), (-2, -1)) * 255; a = soft(mid); b = soft(soft(a)); f = lambda lo, hi: np.clip((off - lo) / (hi - lo), 0, 1); return A + (a + (b - a) * f(5, 11) - A) * f(1.5, 4)
def even(m, rects):   # m[band, y, x, colour] as it is stored (A, B, daylight, direction): the first three
    for x, y, w, h in rects:
        if w < THIN and h < THIN: continue
        for b in range(3):
            A = m[b, y:y + h, x:x + w]; m[b, y:y + h, x:x + w] = across(A) if min(w, h) >= THIN else along(A) if h > w else along(A.transpose(1, 0, 2)).transpose(1, 0, 2)
    return m
# ---- rooms that are already packed: where each face lies in the map is read back from its corners
DT = np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('uv', '<i2', 2), ('lm', '<u2', 2), ('t', 'u1', 4)])
def faces(D, W, H):
    q = []
    for k in 'SKPD':
        if not len(D.get(k + 'i', b'')): continue
        V = np.frombuffer(D[k], DT); I = np.frombuffer(D[k + 'i'], '<u4').reshape(-1, 3); T = V['lm'] / 65535. * [W, H]; g = np.arange(len(V))
        while True:   # corners joined by a triangle belong to one face
            low = g[I].min(1); n = g.copy()
            for c in range(3): np.minimum.at(n, I[:, c], low)
            n = n[n]
            if (n == g).all(): break
            g = n
        u, j = np.unique(g, return_inverse=True); lo = np.full((len(u), 2), 1e9); hi = -lo; np.minimum.at(lo, j, T); np.maximum.at(hi, j, T); used = np.zeros(len(u), bool); used[j[I.ravel()]] = True; used &= hi.max(1) > .4   # (outdoors: no light map, all noughts)
        lo, hi = np.floor(lo[used] + 1e-3).astype(int), np.floor(hi[used] + 1e-3).astype(int) + 1; q += [[*a, *b] for a, b in zip(lo.tolist(), hi.tolist())]
    own = -np.ones((H, W), int); par = list(range(len(q)))   # a cut-out face is stored triangle by triangle: those lie over each other
    def top(a):
        while par[a] != a: a = par[a]
        return a
    for n, (x, y, X, Y) in enumerate(q):
        for o in np.unique(own[y:Y, x:X]):
            if o >= 0: par[top(o)] = top(n)
        own[y:Y, x:X] = n
    d = {}
    for n, r in enumerate(q): k = top(n); e = d.get(k, r); d[k] = [min(e[0], r[0]), min(e[1], r[1]), max(e[2], r[2]), max(e[3], r[3])]
    return [(x, y, X - x, Y - y) for x, y, X, Y in d.values()]
def rough(m, rects):   # how far a sample is from the ones before and after it, 0 to 255: the mean, and the worst fiftieth
    o = []
    for b in range(3):
        v = [np.abs(np.diff(A if A.shape[0] > A.shape[1] else A.transpose(1, 0, 2), 2, 0)).mean(-1).ravel() for A in (m[b, y:y + h, x:x + w] for x, y, w, h in rects if (w < THIN) != (h < THIN))]; v = np.concatenate(v) * 255; o.append(f'{v.mean():.1f}/{np.percentile(v, 98):.0f}')
    return ' '.join(o)
if __name__ == '__main__':
    import repaint
    from PIL import Image
    for i in (a for a in sys.argv[1:] if a[0] != '-'):
        h, A = repaint.read(i); D = dict(map(tuple, A)); W, H = h['lm']; q = next(a for a in A if a[0] == 'lmw'); m = np.asarray(Image.open(io.BytesIO(q[1])).convert('RGB')).reshape(4, H, W, 3) / 255.; r = faces(D, W, H); was = rough(m, r); m = even(m.copy(), r)
        b = io.BytesIO(); Image.fromarray((m * 255 + (np.random.default_rng(1).random(m.shape) - .5) * .8).round().clip(0, 255).astype(np.uint8).reshape(-1, W, 3)).save(b, 'WEBP', quality=95, method=5, use_sharp_yuv=True); b = b.getvalue()
        print(f'{i}: {len(r)} faces, lamps A, lamps B, daylight {was} -> {rough(m, r)}, {len(q[1]) // 1024} -> {len(b) // 1024} KB', flush=True)
        if '--look' not in sys.argv: q[1] = b; repaint.write(i, h, A)
