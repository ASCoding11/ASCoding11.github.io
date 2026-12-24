"""Longspur's horse, the head. The source is a draft horse: a long heavy wedge of a head with a deep muzzle, a thick
throat that hides the jaw, small eyes and short ears. A stock horse's head is another shape: a broad forehead with the
eyes standing out as its widest point, a big round cheek and jaw that the throat tucks in behind, a face that tapers
to a light muzzle, and long ears. sculpt() reshapes the finished body's head to that, in metres.

Everything is said in the head's own frame, from the poll (the head's joint): s runs down the face toward the lips,
d from the middle of the head toward the forehead and nose line (so the jaw is negative), x to the horse's left."""
import numpy as np


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def bell(x, c, w):
    return np.exp(-0.5 * ((x - c) / w) ** 2)


class Frame:
    def __init__(s, a, b):
        s.a = np.asarray(a, float); f = np.asarray(b, float) - s.a; f[0] = 0; s.f = f / np.linalg.norm(f); s.u = np.array([0, s.f[2], -s.f[1]])
    def sd(s, W):
        q = W - s.a; return q @ s.f, q @ s.u
    def at(s, sv, dv, x=0.0):
        return s.a + s.f * sv + s.u * dv + np.array([x, 0, 0])


def midline(sv, dv, x, keep, top=True, lo=-0.06, hi=0.60, n=67):
    """The head's outline along its middle: d of the nose line (or the jaw line) by s, smoothed. Returns (s, d) samples."""
    ss = np.linspace(lo, hi, n); out = np.full(n, np.nan); m = keep & (abs(x) < 0.022)
    for i, s0 in enumerate(ss):
        k = m & (abs(sv - s0) < 0.012)
        if k.sum() > 2: out[i] = dv[k].max() if top else dv[k].min()
    ok = ~np.isnan(out); out = np.interp(ss, ss[ok], out[ok]); ker = np.array([1, 2, 3, 2, 1.0]); ker /= ker.sum(); return ss, np.convolve(np.pad(out, 2, 'edge'), ker, 'valid')


def sculpt(W, F, hw, ear, jaw, a, b, loops):
    """W: the welded points, F their triangles. hw: how much of each belongs to the head, jaw and ears (0..1); ear, jaw:
    to the ears, and to the jaw, alone.
    a, b: the head bone's ends (the poll, and a point down the face). loops: the two sockets' rims. Returns the new
    points and the two eyes (see eye())."""
    W = W.copy(); fr = Frame(a, b); f, u = fr.f, fr.u; skin = hw * (1 - ear)
    # ---- 1. the throat: the neck met the jaw far down the face, in front of the eye. Draw that meeting place back
    # under the ear, so the jaw has a round corner of its own with the throat tucked in behind it
    s, d = fr.sd(W); g = np.exp(-0.5 * (((s - 0.265) / 0.085) ** 2 + ((d + 0.195) / 0.075) ** 2)); W -= f * (0.090 * g)[:, None]
    # ---- 2. the muzzle: a fifth shallower from the eye forward (and the jaw a little everywhere), measured down from
    # the nose line, which lifts the jaw and the mouth and leaves the profile alone
    s, d = fr.sd(W); ss, top = midline(s, d, W[:, 0], hw > 0.3); tp = np.interp(s, ss, top); k = 0.93 - 0.15 * sstep(0.17, 0.36, s)
    W += u[None, :] * (skin * ((tp - (tp - d) * k) - d))[:, None]
    # ---- 3. widths: the forehead and the eyes' rims broader, the cheeks and the face below them narrower, the bars
    # (between the cheek and the nostrils) narrowest, so the face tapers and the nostrils flare from it
    s, d = fr.sd(W); ss, top = midline(s, d, W[:, 0], hw > 0.3); tp = np.interp(s, ss, top); below = tp - d
    kx = 0.90 + 0.05 * sstep(0.26, 0.36, s) - 0.03 * bell(s, 0.39, 0.06) + 0.03 * sstep(0.45, 0.52, s)     # the cheeks and jaw, the face, the bars, the nostrils
    brow = bell(s, 0.17, 0.075) * sstep(0.16, 0.05, below); kx = kx + (1.08 - kx) * brow                 # the forehead and orbits
    W[:, 0] *= 1 + skin * (kx - 1)
    # ---- 4. the bones and muscle under the skin, each a soft push out from (or into) the side of the head
    s, d = fr.sd(W); x = W[:, 0]; out = np.sign(x) * sstep(0.008, 0.03, abs(x)) * skin
    def push(amount, sc, dc, ws, wd, turn=0.0):
        """A bell-shaped swelling centred (sc, dc), ws long and wd wide, its long way turned `turn` radians from the face's."""
        c, sn = np.cos(turn), np.sin(turn); p = (s - sc) * c + (d - dc) * sn; q = -(s - sc) * sn + (d - dc) * c; W[:, 0] += out * amount * np.exp(-0.5 * ((p / ws) ** 2 + (q / wd) ** 2))
    push(0.0060, 0.265, 0.012, 0.055, 0.010, -0.13)                # the facial crest: the ridge running forward from under the eye
    push(0.0050, 0.150, 0.030, 0.035, 0.012, 0.15)                 # the arch behind the eye
    push(0.0040, 0.195, -0.085, 0.060, 0.055)                      # the cheek: a broad flat round muscle
    push(-0.0060, 0.335, -0.040, 0.035, 0.022)                     # the hollow in front of it, under the crest
    push(-0.0070, 0.110, 0.085, 0.022, 0.018)                      # the hollow above and behind the eye
    push(-0.0040, 0.075, -0.075, 0.020, 0.050, -0.9)               # the groove between the jaw and the neck
    push(0.0030, 0.500, 0.010, 0.022, 0.020)                       # the nostrils' wings
    # the chin: a small round bump under the lower lip, with a groove behind it where a curb strap would lie
    s, d = fr.sd(W); ss, bot = midline(s, d, x, hw > 0.6, top=False); bt = np.interp(s, ss, bot); low = sstep(0.05, 0.0, d - bt) * skin
    W -= u[None, :] * (low * (0.007 * bell(s, 0.515, 0.020) - 0.004 * bell(s, 0.455, 0.022)))[:, None]
    # the lower lip sits just inside the upper one all the way round, as a horse's does, so its top never shows as a pale ledge
    s, d = fr.sd(W); tuck = jaw * sstep(0.40, 0.47, s); W[:, 0] *= 1 - 0.075 * tuck; W -= f[None, :] * (0.004 * tuck * sstep(0.50, 0.56, s))[:, None]
    # ---- 5. the nose line: a stock horse's is straight with the least dish under the eyes, not a draft's Roman nose
    s, d = fr.sd(W); ss, top = midline(s, d, x, hw > 0.3); tp = np.interp(s, ss, top); high = sstep(0.07, 0.0, tp - d) * skin
    W += u[None, :] * (high * (-0.004 * bell(s, 0.33, 0.07) - 0.004 * bell(s, 0.455, 0.035)))[:, None]
    # ---- 6. the eyes
    import scipy.sparse as sp
    n = len(W); A = sp.coo_matrix((np.ones(len(F) * 6), (np.concatenate([F[:, 0], F[:, 1], F[:, 1], F[:, 2], F[:, 2], F[:, 0]]), np.concatenate([F[:, 1], F[:, 0], F[:, 2], F[:, 1], F[:, 0], F[:, 2]]))), shape=(n, n)).tocsr(); A.data[:] = 1        # which points share an edge
    eyes = [eye(W, rings(F, len(W), lp), fr, A=A) for lp in loops]
    return W, eyes


def rings(F, n, loop, count=12):
    """The rings of points round one socket, from the hole's own edge outward (the source has sixteen points in each)."""
    import scipy.sparse as sp
    A = sp.coo_matrix((np.ones(len(F) * 6), (np.concatenate([F[:, 0], F[:, 1], F[:, 1], F[:, 2], F[:, 2], F[:, 0]]), np.concatenate([F[:, 1], F[:, 0], F[:, 2], F[:, 1], F[:, 0], F[:, 2]]))), shape=(n, n)).tocsr()
    step = np.full(n, -1); step[loop] = 0; front = np.zeros(n, bool); front[loop] = True; out = [np.asarray(loop)]
    for k in range(1, count):
        nxt = ((A @ front.astype(float)) > 0) & (step < 0); step[nxt] = k; front = nxt; out.append(np.where(nxt)[0])
    return out


def eye(W, rg, fr, r=0.029, shrink=0.92, M=3, last=10, A=None):
    """One eye. The source's socket is a funnel: its lids' edge (the ring M) stands a centimetre out from a hole at the
    back, and a ball set behind that hole looked small and sunk, with the funnel's wall showing pale all round it. So
    the ball is brought forward to the lids, and the lids are laid on it: the edge is moved onto the ball's surface
    (the corners back, the middle of each lid forward, as lids wrap an eye), the funnel is tucked inside the ball, and
    the skin round the eye follows by less and less out to the ring `last`. The opening is a little shorter than the
    source's, and its outline is redrawn as an almond (two smooth arcs between the corners): the source's lower lid had
    a kink in it. Changes W in place; returns dict(c centre, n the way it looks, a along the opening toward its front
    corner, b up across it, r, rim: the lids' edge as points in order, axis: the line through c the lids turn about
    when the eye shuts, blink: (points, how far each upper-lid point turns down, how far each lower-lid point turns up,
    in radians, for the eye fully shut), rim_up: the first of those for each point of rim)."""
    R = W[rg[M]]; cm = R.mean(0); _, _, vt = np.linalg.svd(R - cm); n = vt[2]
    if n[0] * cm[0] < 0: n = -n
    q = R - cm; q = q - np.outer(q @ n, n); a = np.linalg.svd(q)[2][0]; a = a if a @ fr.f > 0 else -a; b = np.cross(n, a); b = b if b @ fr.u > 0 else -b
    pol = lambda X: ((X - cm) @ a, (X - cm) @ b); angs = [np.arctan2(*pol(W[rg[k]])[::-1]) for k in range(last + 1)]       # where each point is round the opening, before anything moves
    p, t = pol(R); ang = angs[M]; p2 = p * shrink
    # the almond: a straight line from the back corner to the front one, the upper lid an arc above it, the lower lid a
    # shallower arc below. Every point keeps its place along the line
    iF, iB = int(np.argmax(p2)), int(np.argmin(p2)); cf = np.array([p2[iF], t[iF]]); cb = np.array([p2[iB], t[iB]]); mid = (cf + cb) / 2; ax = cf - cb; half = np.linalg.norm(ax) / 2; ax /= 2 * half; up = np.array([-ax[1], ax[0]])
    xy = np.c_[p2, t] - mid; sl = np.clip(xy @ ax / half, -1, 1); h = xy @ up; upper = h > 0; upper[[iF, iB]] = False; lower = ~upper; lower[[iF, iB]] = False
    hn = np.where(upper, h.max(), -0.88 * -h.min()) * (1 - sl ** 2) ** 0.68; hn[[iF, iB]] = 0; xy = np.outer(sl * half, ax) + np.outer(hn, up) + mid; p2, t = xy[:, 0], xy[:, 1]
    rho = np.hypot(p2, t); dc = float(np.sqrt(r * r - rho ** 2).mean()); c = cm - n * dc
    Tm = cm + np.outer(p2, a) + np.outer(t, b) + np.outer(np.sqrt((r + 0.0005) ** 2 - rho ** 2) - dc, n)
    o = np.argsort(ang); per = lambda v, x: np.interp(x, np.r_[ang[o] - 2 * np.pi, ang[o], ang[o] + 2 * np.pi], np.r_[v[o], v[o], v[o]]); vec = lambda V, x: np.stack([per(V[:, k], x) for k in range(3)], 1)
    D = Tm - R
    for k in range(M + 1, last + 1):
        i = rg[k]; w = ((last + 1 - k) / (last + 1 - M)) ** 1.5; W[i] += vec(D, angs[k]) * w
    for k in range(M):
        i = rg[k]; W[i] = c + (vec(Tm, angs[k]) - c) * (1 - 0.07 * (M - k))
    W[rg[M]] = Tm
    # lids are thin skin lying on the ball, not a ledge standing off it: the first rings out from the edge are held
    # close to the ball's surface (the lower lid all the way, the upper lid less, under its brow), and nothing is left inside it
    th = lambda V: np.arccos(np.clip(((V - c) @ n) / np.linalg.norm(V - c, axis=1), -1, 1)); thm = th(Tm)
    for k in range(M + 1, last + 1):
        i = rg[k]; v = W[i] - c; R = np.linalg.norm(v, axis=1); pk, tk = v @ a, v @ b; away = np.maximum(th(W[i]) - per(thm, np.arctan2(tk, pk)), 0) * r
        cap = r + 0.0012 + np.minimum(0.55 * away, 0.004) + 0.2 * away; hold = max(0.0, 1 - (k - M - 1) / 4.0) * np.where(tk > 0, 0.6, 1.0)
        R2 = np.maximum(np.where(R > cap, R + (cap - R) * hold, R), r + 0.0009); W[i] = c + v * (R2 / R)[:, None]
    # the skin under and behind the eye is then smoothed (each point moved toward the middle of its neighbours, a few
    # times): laying the lids on the ball left a ledge along the lower lid and a pocket behind the back corner, and
    # both caught the light. The upper lid keeps most of its fold under the brow
    if A is not None:
        free = np.concatenate([rg[k] for k in range(M + 1, last)]); ringf = np.concatenate([np.full(len(rg[k]), 1.0 if k <= M + 4 else (last - k) / 3.0) for k in range(M + 1, last)]); deg = np.asarray(A.sum(1)).ravel()[free][:, None]
        for _ in range(5):
            v = W[free] - cm; w = 0.3 + 0.7 * np.maximum(sstep(0.004, -0.004, v @ b), sstep(-0.010, -0.018, v @ a)); avg = (A[free] @ W) / deg; W[free] += (avg - W[free]) * (0.5 * w * ringf)[:, None]
            v = W[free] - c; R = np.linalg.norm(v, axis=1); W[free] = c + v * (np.maximum(R, r + 0.0009) / R)[:, None]
    # ---- shutting the eye: every point of the lids turns about the line through the ball's middle that runs along the
    # opening, so a lid slides over the ball instead of cutting through it. The upper lid comes most of the way down
    # and the lower one rises to meet it; the skin behind each lid follows by less and less
    qv = Tm - c; qa = qv @ a; phi = np.arctan2(qv @ b, qv @ n); ends = [iB, iF] if qa[iB] < qa[iF] else [iF, iB]
    def line(m):
        j = np.r_[ends[0], np.where(m)[0][np.argsort(qa[m])], ends[1]]; return lambda x: np.interp(x, qa[j], phi[j])
    lu, ll = line(upper), line(lower); meet = ll(qa) + 0.14 * (lu(qa) - ll(qa)); up3 = np.where(upper, np.maximum(phi - meet, 0), 0.0); lo3 = np.where(lower, np.maximum(meet - phi, 0), 0.0)
    ids, ups, los = [], [], []
    for k in range(last + 1):
        f = 1.0 if k <= M else ((last + 1 - k) / (last + 1 - M)) ** 2; ids.append(np.asarray(rg[k])); ups.append(per(up3, angs[k]) * f); los.append(per(lo3, angs[k]) * f)
    axis = a * np.sign(np.cross(a, b) @ n)                   # turning about it by a positive angle brings the upper lid down
    return dict(c=c, n=n, a=a, b=b, r=r, rim=Tm[o], axis=axis, blink=(np.concatenate(ids), np.concatenate(ups), np.concatenate(los)), rim_up=up3[o])
