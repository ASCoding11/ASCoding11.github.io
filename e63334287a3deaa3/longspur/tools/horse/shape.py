"""Longspur's horse, step one: the body. Takes the source model (see README.md: a draught horse) and makes the stock
horse the game rides: reads the mesh at rest, turns it to the game's axes, works out how each of the new skeleton's
bones moves the skin, then reshapes it bone by bone (finer legs, smaller feet and head, a lighter neck, a narrower and
shorter barrel, the mouth closed), sets eyes in the empty sockets, grows a tail bone, and scales it all to metres.

Everything here is numpy and scipy. Units: the source's own size until `reshape`, metres after."""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as spl
from scipy.spatial import cKDTree
from gltfio import Gltf
import skel, head

MOUTH = (1.778, 1.368)  # the corner of the mouth in the source, (y, z)
WITHERS = 1.66          # metres at the withers once reshaped: a tall stock horse


def load(path):
    """The body mesh at rest in the game's axes (x its left, y up, z forward), hooves on y = 0."""
    g = Gltf(path); node = next(i for i, n in enumerate(g.j['nodes']) if 'mesh' in n and g.j['meshes'][n['mesh']]['name'] == 'BASE LOW')
    p = g.skinned(node)[0]; P = p['pos'] * [-1, 1, -1]; N = p['nrm'] * [-1, 1, -1]
    P[:, 1] -= P[:, 1].min(); P[:, 0] -= (P[:, 0].min() + P[:, 0].max()) / 2
    return dict(pos=P, nrm=N, uv=p['uv'].copy(), idx=p['idx'].copy())


def weld(P, idx):
    """Vertices that share a place (the mesh is cut along the seams of its picture) as one: W, faces, and each vertex's welded number."""
    key = np.round(P / 1e-5).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    F = inv[idx]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    return P[first], F, inv, first


def laplacian(W, F):
    i0, i1, i2 = F[:, 0], F[:, 1], F[:, 2]; n = len(W)
    def cot(a, b, c):
        u = W[a] - W[c]; v = W[b] - W[c]; return (u * v).sum(1) / np.maximum(np.linalg.norm(np.cross(u, v), axis=1), 1e-12)
    r, c, v = [], [], []
    for a, b, o in ((i0, i1, i2), (i1, i2, i0), (i2, i0, i1)):
        w = np.clip(0.5 * cot(a, b, o), 1e-4, 50); r += [a, b]; c += [b, a]; v += [w, w]
    A = sp.coo_matrix((np.concatenate(v), (np.concatenate(r), np.concatenate(c))), shape=(n, n)).tocsr()
    area = np.zeros(n); ta = 0.5 * np.linalg.norm(np.cross(W[i1] - W[i0], W[i2] - W[i0]), axis=1)
    for k in (i0, i1, i2): np.add.at(area, k, ta / 3)
    return sp.diags(np.asarray(A.sum(1)).ravel()) - A, area, A


def seg_dist(P, a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(P - (a + t[:, None] * ab), axis=1), t


def weights(W, F, sharp=2.5):
    """How much each bone moves each (welded) vertex: heat let out of every bone into the skin nearest it, as Blender's
    automatic weights do. Which bones may claim a vertex is said by hand below, in place of testing what a bone can see."""
    names, pi, jp, seg = skel.build(); nb = len(names); nv = len(W); x, y, z = W[:, 0], W[:, 1], W[:, 2]
    D = np.stack([seg_dist(W, seg[i][0], seg[i][1])[0] for i in range(nb)], 1); allow = np.ones((nv, nb), bool)
    for i, n in enumerate(names):
        side = 1 if n.endswith('L') else -1 if n.endswith('R') else 0; base = n[:-1] if side else n
        if base in ('scap', 'hum', 'rad', 'can', 'pas', 'hof', 'fem', 'tib', 'hcn', 'hpa', 'hhf'): allow[:, i] &= (x * side > -0.015)
        if base in ('rad', 'can', 'pas', 'hof'): allow[:, i] &= (z > 0.1) & (y < 1.3)
        if base in ('scap', 'hum'): allow[:, i] &= (z > -0.25) & (z < 0.85) & (y < 1.95)
        if base in ('tib', 'hcn', 'hpa', 'hhf'): allow[:, i] &= (z < -0.55) & (y < 1.35)
        if base == 'fem': allow[:, i] &= (z < -0.45)
        if base == 'ear':                                          # the ear's own flap only: what lies past its root along the ear. (The top of the skull is nearer
            e = seg[i][1] - seg[i][0]; e /= np.linalg.norm(e)        # the ear's bone than the head's, and used to be given to the ears, so the forehead moved when an ear turned.)
            allow[:, i] &= (y > 2.3) & (z > 0.98) & (x * side > 0.03) & ((W - seg[i][0]) @ e > 0.012)
        if base.startswith('tail'): allow[:, i] = False          # the source has no tail bone to weigh: grow_tail makes one
        if base == 'jaw': allow[:, i] = False                      # split from the head below, along the line of the mouth
        if base in ('neck1', 'neck2', 'neck3', 'head'): allow[:, i] &= (z > 0.2)
        if base in ('root', 'loin'): allow[:, i] &= (z < 0.3)
    Dm = np.where(allow, D, 1e9); near = Dm.argmin(1); dmin = Dm.min(1)
    L, area, _ = laplacian(W, F); H = sharp * area / np.maximum(dmin, 0.01) ** 2; lu = spl.splu((L + sp.diags(H)).tocsc()); Wt = np.zeros((nv, nb))
    for j in range(nb):
        m = near == j
        if m.any(): Wt[:, j] = lu.solve(H * m)
    Wt = np.clip(Wt, 0, None); Wt /= Wt.sum(1, keepdims=True)
    # the lower jaw: what lies under the line from the corner of the mouth back to the hinge below the eye
    ih, ij = names.index('head'), names.index('jaw'); hy, hz = jp[ij][1], jp[ij][2]; cy, cz = MOUTH; ln = np.hypot(cy - hy, cz - hz); ny, nz = (cz - hz) / ln, -(cy - hy) / ln
    below = -((y - hy) * ny + (z - hz) * nz); t = np.clip((below + 0.015) / 0.07, 0, 1); s = t * t * (3 - 2 * t) * (z > hz); Wt[:, ij] = Wt[:, ih] * s; Wt[:, ih] *= 1 - s
    return names, pi, jp, seg, Wt


def top4(Wt):
    order = np.argsort(-Wt, axis=1)[:, :4]; w = np.take_along_axis(Wt, order, 1); w[w < 0.01] = 0; w /= w.sum(1, keepdims=True); return order, w


def trim_feather(W, F, names, jp, Wt):
    """A draught horse's feet are hung with long hair, modelled as flesh behind each fetlock. Round the pastern and fetlock
    off to what the rest of the leg's girth says they should be, and smooth what was moved."""
    W = W.copy(); moved = np.zeros(len(W), bool)
    for leg, (c, f, h) in {'fL': ('canL', 'pasL', 'hofL'), 'fR': ('canR', 'pasR', 'hofR'), 'hL': ('hcnL', 'hpaL', 'hhfL'), 'hR': ('hcnR', 'hpaR', 'hhfR')}.items():
        ic, if_, ih = names.index(c), names.index(f), names.index(h); a, b, e = jp[ic], jp[if_], jp[ih]
        sel = np.where((Wt[:, [ic, if_, ih]].sum(1) > 0.5) & (W[:, 1] > 0.085) & (W[:, 1] < 0.40))[0]
        if not len(sel): continue
        P = W[sel]
        # the leg's middle line through the cannon's lower half, the fetlock and the pastern
        mid = a + (b - a) * 0.45; path = np.array([mid, b, e]); d1, t1 = seg_dist(P, path[0], path[1]); d2, t2 = seg_dist(P, path[1], path[2]); on2 = d2 < d1
        base = np.where(on2[:, None], path[1] + t2[:, None] * (path[2] - path[1]), path[0] + t1[:, None] * (path[1] - path[0])); s = np.where(on2, 1 + t2, t1); r = np.linalg.norm(P - base, axis=1)
        for lo in np.arange(0, 2, 0.125):
            m = (s >= lo) & (s < lo + 0.125)
            if m.sum() < 6: continue
            # along the pastern the front of the foot is the true girth; the back is where the hair hangs
            lim = np.percentile(r[m], 35) * (1.22 if lo < 0.9 else 1.12); over = m & (r > lim)
            if over.any(): k = (lim + (r[over] - lim) * 0.12) / r[over]; W[sel[over]] = base[over] + (P[over] - base[over]) * k[:, None]; moved[sel[over]] = True
    # relax the patch that moved (and a ring round it) a little
    n = len(W); A = sp.coo_matrix((np.ones(len(F) * 6), (np.concatenate([F[:, 0], F[:, 1], F[:, 1], F[:, 2], F[:, 2], F[:, 0]]), np.concatenate([F[:, 1], F[:, 0], F[:, 2], F[:, 1], F[:, 0], F[:, 2]]))), shape=(n, n)).tocsr(); A.data[:] = 1
    ring = (A @ moved.astype(float)) > 0; ring = ((A @ ring.astype(float)) > 0) | ring; deg = np.asarray(A.sum(1)).ravel()
    for _ in range(6): avg = (A @ W) / deg[:, None]; W[ring] = W[ring] * 0.5 + avg[ring] * 0.5
    return W


def islands(idx, n):
    """Which piece of the picture each (unwelded) vertex belongs to."""
    import scipy.sparse.csgraph as cg
    A = sp.coo_matrix((np.ones(len(idx) * 3), (np.concatenate([idx[:, 0], idx[:, 1], idx[:, 2]]), np.concatenate([idx[:, 1], idx[:, 2], idx[:, 0]]))), shape=(n, n))
    return cg.connected_components(A, directed=False)[1]


def close_mouth(W, F, P, idx, inv, turn=0.45):
    """The source's lower lip hangs open about 27 degrees from the corner of the mouth, showing the inside (gums, tongue:
    one piece of the picture). Turn the lip and chin up about the corner until the lips meet, easing the turn out along
    the jaw behind, and draw the inside back so none of it shows. Returns positions and the inside's mask."""
    cy, cz = MOUTH; W = W.copy(); y, z = W[:, 1] - cy, W[:, 2] - cz; a0 = np.radians(-35.0)          # the middle of the gap, seen from the side
    below = -(y * np.cos(a0) - z * np.sin(a0)); t = np.clip((below + 0.004) / 0.03, 0, 1); u = np.clip((W[:, 2] - 1.25) / 0.11, 0, 1)
    w = t * t * (3 - 2 * t) * u * u * (3 - 2 * u) * (W[:, 1] < 1.95) * (W[:, 2] > 1.2); ang = -turn * w; c, s = np.cos(ang), np.sin(ang)
    W[:, 1] = cy + y * c - z * s; W[:, 2] = cz + y * s + z * c
    lab = islands(idx, len(P)); nw = len(W); best = None
    for k in range(lab.max() + 1):
        m = lab == k; q = P[m]
        if m.sum() > 1000 and abs(q[:, 0]).max() < 0.12 and q[:, 1].min() > 1.6 and q[:, 2].min() > 1.0: best = k
    inside = np.zeros(nw, bool); inside[inv[lab == best]] = True; rest = np.zeros(nw, bool); rest[inv[lab != best]] = True; seam = inside & rest
    A = sp.coo_matrix((np.ones(len(F) * 6), (np.concatenate([F[:, 0], F[:, 1], F[:, 1], F[:, 2], F[:, 2], F[:, 0]]), np.concatenate([F[:, 1], F[:, 0], F[:, 2], F[:, 1], F[:, 0], F[:, 2]]))), shape=(nw, nw)).tocsr()
    steps = np.full(nw, 99); steps[seam] = 0; front = seam.copy()
    for k in range(1, 6):
        nxt = ((A @ front.astype(float)) > 0) & inside & (steps == 99); steps[nxt] = k; front = nxt
    t = np.clip(steps / 3.0, 0, 1) * inside; deep = np.array([0, 1.86, 1.27]); W += (t * 0.6)[:, None] * (deep - W)
    # press the lower lip's edge up to the upper lip's all the way round to the corners, carrying the lip and chin near it
    # along, so no shelf of the inside shows in a gap between them
    low = seam & (below > 0); upp = seam & ~low
    if low.any() and upp.any():
        gap, j = cKDTree(W[upp]).query(W[low]); move = (W[upp][j] - W[low]) * 0.92; near = np.where((below > -0.002) & ~upp)[0]
        d, k = cKDTree(W[low]).query(W[near], k=6); wk = 1.0 / (d * d + 1e-6); wk /= wk.sum(1, keepdims=True); f = np.clip(1 - d[:, 0] / 0.07, 0, 1)
        W[near] += (move[k] * wk[..., None]).sum(1) * (f * f * (3 - 2 * f))[:, None]
    return W, inside & ~seam


def frame(axis):
    """Axes for a bone that lies in the horse's own up-and-forward plane: [sideways, across, along]."""
    a = np.array([0, axis[1], axis[2]], float); a /= np.linalg.norm(a); return np.array([[1, 0, 0], np.cross(a, [1, 0, 0]), a]).T


def thin(axis, side, across, along=1.0):
    R = frame(axis); return R @ np.diag([side, across, along]) @ R.T


def rot_x(a):
    c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


# What each bone does to the flesh on it, said as the bone's own stretch [sideways, across, along] or as a whole
# matrix; a bone not named takes its parent's. Trunk: a tenth narrower and a little shorter. Legs: fine, flat bone below
# the knee and hock. Feet: a stock horse's small hard hoof. Head and neck: lighter. The jaw is turned to close the mouth.
TRUNK = np.diag([0.90, 1.0, 0.94])
def shapes(names, jp, seg):
    A = {}; ax = lambda n: seg[names.index(n)][1] - seg[names.index(n)][0]
    for n in ('root', 'loin', 'back', 'chest'): A[n] = TRUNK
    A['neck1'] = thin(ax('neck1'), 0.88, 0.90); A['neck2'] = thin(ax('neck2'), 0.82, 0.82); A['neck3'] = thin(ax('neck3'), 0.82, 0.82)
    A['head'] = np.eye(3) * 0.90; A['jaw'] = 0.90 * np.eye(3)
    for n in ('earL', 'earR'): e = ax(n); e = e / np.linalg.norm(e); A[n] = 0.90 * (1.10 * np.eye(3) + (1.22 - 1.10) * np.outer(e, e))      # longer ears: a draft's are short for its head
    for s in 'LR':
        A['scap' + s] = TRUNK; A['hum' + s] = TRUNK; A['rad' + s] = thin(ax('rad' + s), 0.86, 0.88, 1.06); A['can' + s] = thin(ax('can' + s), 0.74, 0.80, 1.06)
        A['pas' + s] = thin(ax('pas' + s), 0.74, 0.80); A['hof' + s] = np.diag([0.74, 0.86, 0.70])
        A['fem' + s] = TRUNK; A['tib' + s] = thin(ax('tib' + s), 0.90, 0.92, 1.048); A['hcn' + s] = thin(ax('hcn' + s), 0.74, 0.80, 1.048)
        A['hpa' + s] = thin(ax('hpa' + s), 0.74, 0.80); A['hhf' + s] = np.diag([0.74, 0.86, 0.70])
    for n in ('tail1', 'tail2', 'tail3', 'tail4', 'tail5'): A[n] = TRUNK
    return [A[n] for n in names]


def reshape(P, N, inv, names, pi, jp, seg, Wt):
    """Every vertex goes where its bones' stretches take it; joints follow their parents'. Returns positions, normals, joints, bone lines."""
    A = shapes(names, jp, seg); nj = np.zeros_like(jp)
    done = set()
    def place(i):
        if i in done: return
        if pi[i] < 0: nj[i] = jp[i]
        else: place(pi[i]); nj[i] = nj[pi[i]] + A[pi[i]] @ (jp[i] - jp[pi[i]])
        done.add(i)
    for i in range(len(names)): place(i)
    Wv = Wt[inv]; out = np.zeros_like(P); Nn = np.zeros_like(N)
    for i in range(len(names)):
        w = Wv[:, i:i + 1]
        if not w.any(): continue
        out += w * (nj[i] + (P - jp[i]) @ A[i].T); Nn += w * (N @ np.linalg.inv(A[i]))
    nseg = np.array([[nj[i], nj[i] + A[i] @ (seg[i][1] - seg[i][0])] for i in range(len(names))])
    return out, Nn / np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-12), nj, nseg


def smooth_normals(P, idx, inv):
    """Normals from the faces, shared across the picture's seams."""
    fn = np.cross(P[idx[:, 1]] - P[idx[:, 0]], P[idx[:, 2]] - P[idx[:, 0]]); acc = np.zeros((inv.max() + 1, 3))
    for k in range(3): np.add.at(acc, inv[idx[:, k]], fn)
    acc /= np.maximum(np.linalg.norm(acc, axis=1, keepdims=True), 1e-12); return acc[inv]


def loops(F):
    """Open edges of the welded mesh joined into loops of vertex numbers (the source's only holes are its eye sockets)."""
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); key = np.sort(e, 1); _, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    open_ = e[cnt[inv.reshape(-1)] == 1]; nxt = {int(a): int(b) for a, b in open_}; out = []
    while nxt:
        a = next(iter(nxt)); lp = [a]; b = nxt.pop(a)
        while b != a: lp.append(b); b = nxt.pop(b)
        out.append(lp)
    return out


def eyeball(e, rings=8, segs=20, cap=1.15):
    """The ball that fills one socket (e: its centre c, the way it looks n, a along the face, b toward the forehead, and
    its radius r, from head.eye). Only the front `cap` radians are made: the rest is inside the head. Returns its points,
    normals, triangles and, for the picture, each point's place on a disc ([-1, 1] squared: the middle is the middle of
    the pupil, x runs along the face) and its centre."""
    c, n, a, b, r = e['c'], e['n'], e['a'], e['b'], e['r']; P = [c + n * r]; D = [[0, 0]]
    for i in range(1, rings + 1):
        th = cap * i / rings
        for j in range(segs): ph = 2 * np.pi * j / segs; dirn = n * np.cos(th) + (a * np.cos(ph) + b * np.sin(ph)) * np.sin(th); P.append(c + dirn * r); D.append([th / cap * np.cos(ph), th / cap * np.sin(ph)])
    P = np.array(P); N = (P - c) / r; T = []
    for j in range(segs): T.append([0, 1 + j, 1 + (j + 1) % segs])
    for i in range(rings - 1):
        for j in range(segs): p, q = 1 + i * segs + j, 1 + i * segs + (j + 1) % segs; T += [[p, p + segs, q + segs], [p, q + segs, q]]
    T = np.array(T)
    if np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ n < 0: T = T[:, ::-1]
    return P, N, T, np.array(D), c


def dock(a, b, c, r0=0.05, segs=10):
    """The tail's own flesh, which the long hair hangs from: a tapered tube through three points (the tail's first joints).
    Returns points, normals, triangles and how far along (0..1) each point is."""
    pts = [a + (b - a) * t for t in (-0.25, 0.15, 0.6, 1.0)] + [b + (c - b) * t for t in (0.4, 0.8, 1.02)]; rad = [1.0, 1.0, 0.86, 0.72, 0.58, 0.44, 0.0]; P = []; N = []; U = []; n = len(pts)
    for i, p in enumerate(pts):
        t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t); x = np.array([1.0, 0, 0]); y = np.cross(t, x)
        for j in range(segs): ph = 2 * np.pi * j / segs; d = x * np.cos(ph) + y * np.sin(ph); P.append(p + d * r0 * rad[i]); N.append(d if rad[i] else t); U.append(i / (n - 1))
    T = []
    for i in range(n - 1):
        for j in range(segs): p, q = i * segs + j, i * segs + (j + 1) % segs; T += [[p, q, q + segs], [p, q + segs, p + segs]]
    P = np.array(P); T = np.array(T); mid = P.mean(0)
    if np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ (P[T[0, 0]] - pts[0]) < 0: T = T[:, ::-1]
    return P, np.array(N), T, np.array(U)


def build(path, sharp=2.5):
    """The whole body: a dict of the finished mesh in metres (see the keys at the end)."""
    m = load(path); W, F, inv, first = weld(m['pos'], m['idx']); names, pi, jp, seg, Wt = weights(W, F, sharp)
    W2 = trim_feather(W, F, names, jp, Wt); W2, inside = close_mouth(W2, F, m['pos'], m['idx'], inv)
    P, N, nj, nseg = reshape(W2[inv], m['nrm'], inv, names, pi, jp, seg, Wt); Wf = np.zeros_like(W); Wf[inv] = P
    # to metres: the withers (the top line over the shoulder blade's joint) at WITHERS, the hooves on the ground
    g = P[:, 1].min(); zs = nj[names.index('scapL')][2]; top = P[(abs(P[:, 0]) < 0.04) & (abs(P[:, 2] - zs) < 0.03), 1].max(); s = WITHERS / (top - g)
    fin = lambda a: (a - [0, g, 0]) * s
    P = fin(P); Wf = fin(Wf); nj = fin(nj); nseg = fin(nseg)
    # the head, reshaped from a draft horse's to a stock horse's (head.py)
    ih = names.index('head'); ears = Wt[:, names.index('earL')] + Wt[:, names.index('earR')]; hw = Wt[:, ih] + Wt[:, names.index('jaw')] + ears
    sockets = sorted(loops(F), key=lambda l: -Wf[l][:, 0].mean()); Wf, balls = head.sculpt(Wf, F, hw, ears, Wt[:, names.index('jaw')], nseg[ih][0], nseg[ih][1], sockets); P = Wf[inv]
    N = smooth_normals(P, m['idx'], inv); isl = islands(m['idx'], len(P))
    out = dict(pos=P, nrm=N, uv=m['uv'], idx=m['idx'], inv=inv, welded=Wf, faces=F, wt=Wt[inv], names=names, parent=pi, joints=nj, bones=nseg, scale=s, island=isl, inside=inside[inv], src=m['pos'])
    # eyes: a ball behind each socket
    out['eyes'] = [eyeball(e) for e in balls]; out['lids'] = [e['rim'] for e in balls]; out['balls'] = balls
    # how far each point of the lids turns when the eye shuts (upper lids down, lower lids up: head.eye)
    bl = np.zeros((len(Wf), 2))
    for e in balls: i, u, l = e['blink']; bl[i, 0] = u; bl[i, 1] = l
    out['blink'] = bl[inv]
    t1, t2, t3 = (nj[names.index(n)] for n in ('tail1', 'tail2', 'tail3')); out['dock'] = dock(t1 + (nj[names.index('root')] - t1) * 0.12, t2, t3, 0.047)
    return out
