"""Hair, grown on a finished head: cards that start on the scalp, are combed one way or another, fall, and never go into the head.
  grow(h, style, put, a) -> pos, nrm, uv, mat, idx      (in the body's own place, by `put`)
  python groom.py out.webp      the strands every card is cut from: one grey picture for everyone, coloured in the game
A style is a dict (STYLES), with anything overridden per person:
  comb    which way it lies: 'back', 'side' (a parting), 'forward', 'down', 'crown' (round from the crown), 'tied' (to the knot)
  top, sides, nape   how long (m); lift how far it stands off at the root; curl, wave (m); n cards; w their width; strip which strands"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.spatial import cKDTree
import mh, skin as S
from fit import F, G, V0
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
STYLES = {
    'buzz':   dict(comb='crown', top=.004, sides=.003, nape=.003, lift=.5, n=300, w=.008, strip='short', layers=1),      # (only painted)
    'crop':   dict(comb='crown', top=.020, sides=.006, nape=.005, lift=.7, n=1100, w=.008, strip='short', layers=2),
    'short':  dict(comb='forward', top=.036, sides=.012, nape=.009, lift=.6, n=1150, w=.009, strip='short', layers=3),
    'messy':  dict(comb='forward', top=.060, sides=.026, nape=.024, lift=.85, n=900, w=.012, strip='mid', layers=3, wave=.006),
    'part':   dict(comb='side', top=.075, sides=.018, nape=.013, lift=.42, n=900, w=.011, strip='mid', layers=3),
    'back':   dict(comb='back', top=.085, sides=.035, nape=.025, lift=.45, n=640, w=.014, strip='mid', layers=3),
    'tied':   dict(comb='tied', top=.16, sides=.15, nape=.12, lift=.10, n=620, w=.015, strip='long', layers=3, tail=.17),
    'bun':    dict(comb='tied', top=.16, sides=.15, nape=.12, lift=.10, n=620, w=.015, strip='long', layers=3, bun=.034),
    'bob':    dict(comb='down', top=.23, sides=.17, nape=.11, lift=.40, n=560, w=.019, strip='long', layers=3, part=.018),
    'long':   dict(comb='down', top=.40, sides=.34, nape=.28, lift=.40, n=560, w=.021, strip='long', layers=3, part=.0),
    'wavy':   dict(comb='down', top=.33, sides=.28, nape=.22, lift=.6, n=600, w=.021, strip='wave', layers=3, part=-.02, wave=.008),
    'curly':  dict(comb='out', top=.085, sides=.075, nape=.055, lift=1.0, n=760, w=.020, strip='curl', layers=3, curl=.010),
    'afro':   dict(comb='out', top=.050, sides=.042, nape=.028, lift=1.3, n=900, w=.017, strip='curl', layers=3, curl=.006),
    'coils':  dict(comb='out', top=.016, sides=.011, nape=.008, lift=1.1, n=900, w=.012, strip='curl', layers=1, curl=.003),
}
# ---------------------------------------------------------------- the strands
STRIPS = {'short': (0, 3), 'mid': (3, 6), 'long': (6, 10), 'wave': (10, 13), 'curl': (13, 16)}      # which of the 16 strips across the picture
def strands(W=1024, H=512, seed=5):
    """alpha and a grey for each strand, light on top; v runs from root to tip"""
    g = np.random.default_rng(seed); SS = 2; w, h = W * SS, H * SS; A = np.zeros((h, w), np.float32); L = np.zeros((h, w), np.float32); sw = w // 16; t = np.linspace(0, 1, h)
    for k in range(16):
        kind = next(n for n, (a, b) in STRIPS.items() if a <= k < b); x0 = k * sw; dens = {'short': 40, 'mid': 44, 'long': 46, 'wave': 42, 'curl': 34}[kind]
        for i in range(dens):
            z = i / dens; c = np.clip(.5 + g.normal(0, .21), .06, .94); clump = round(c * 5) / 5; end = 1 - g.random() ** (1.3 if kind != 'short' else .8) * {'short': .75, 'mid': .5, 'long': .35, 'wave': .35, 'curl': .4}[kind]; start = (g.uniform(0, .10) + abs(c - .5) * .22) * {'short': 1, 'mid': .6, 'long': .3, 'wave': .3, 'curl': .5}[kind]
            path = c + (clump - c) * t ** 1.5 * g.uniform(.1, .6) + g.normal(0, .035) * t + g.normal(0, .02) * np.sin(t * g.uniform(2, 6) + g.uniform(0, 6))
            if kind == 'wave': path = path + .11 * np.sin(t * 13 + k * 2 + c * 2.0) * sm(t, .05, .3)
            if kind == 'curl': path = .5 + (path - .5) * .5 + .24 * np.sin(t * g.uniform(17, 27) + g.uniform(0, 6)) * sm(t, 0, .12) * g.uniform(.4, 1)
            wd = g.uniform(1.5, 2.5) * SS / 2 * (1.15 if kind in ('short', 'curl') else 1); br = np.clip(.38 + .5 * z + g.normal(0, .14), .12, 1)
            for y in range(int(start * h), int(end * h)):
                f = y / h; ww = wd * (1 - .75 * sm(f, end - .35, end)) * (1 if f > .02 else 1); x = np.clip(path[y], .03, .97) * (sw - 1); a, b = int(np.floor(x - ww / 2)), int(np.ceil(x + ww / 2))
                for q in range(max(0, a), min(sw - 1, b) + 1):
                    cv = np.clip(ww / 2 + .5 - abs(q + .0 - x), 0, 1)
                    if cv > 0: L[y, x0 + q] = L[y, x0 + q] * (1 - cv) + br * (1 - .25 * abs(q - x) / max(ww, 1)) * cv; A[y, x0 + q] = max(A[y, x0 + q], cv)
    A = A.reshape(H, SS, W, SS).mean((1, 3)); Lq = (L * 1.).reshape(H, SS, W, SS).mean((1, 3)); L = np.where(A > .02, Lq / np.maximum(A, .02), 0)
    from scipy import ndimage; ix = ndimage.distance_transform_edt(A < .15, return_distances=False, return_indices=True); return np.clip(L[ix[0], ix[1]], 0, 1), np.clip(A * 1.15, 0, 1)

# ---------------------------------------------------------------- growing
class Head:
    """the head as something hair can lie on: nearest point and which way is out"""
    def __init__(s, V):
        q = F[G == 'body']; q = q[(V[q][:, :, 1].min(1) > .50) & (np.abs(V[q][:, :, 0]).max(1) < .22)]; T = mh.tri(q); N = mh.normals(V, T); r = np.random.default_rng(1); u = r.random((len(T) * 3, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); t = np.tile(T, (3, 1)); w = np.c_[1 - u.sum(1), u]
        s.P = np.r_[V[np.unique(T)], (V[t] * w[..., None]).sum(1)]; s.N = unit(np.r_[N[np.unique(T)], (N[t] * w[..., None]).sum(1)]); s.t = cKDTree(s.P)
    def add(s, b): k = b[0][:, 1] < s.P[:, 1].min() + .13; s.P = np.r_[s.P, b[0][k]]; s.N = np.r_[s.N, b[1][k]]; s.t = cKDTree(s.P)
    def out(s, X):
        d, i = s.t.query(X, 4); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1, keepdims=True); n = unit((s.N[i] * w[..., None]).sum(1)); p = (s.P[i] * w[..., None]).sum(1); return ((X - p) * n).sum(1), n

# Short hair is no cards: from a metre off its hairs are thinner than a pixel and a card of them runs together into a leaf. It is fur instead: the scalp again and
# again, each time a little further out and further along the way the hair lies; which hair of which layer a pixel shows is worked out in the game (furOf in js/chars.js).
#   uv    where on the scalp the hair grows: .5 + metres / .6, flat from the crown out        mat    how far out (0..1), how far inside the hairline, and how far the hair runs on
#   from one layer to the next, along the scalp (x, y: .5 + metres / .016)
FUR = {     # stand: how upright it is, 1 straight up; shells: how many layers
    'buzz': dict(stand=.85, shells=5), 'crop': dict(stand=.55, shells=9), 'short': dict(stand=.34, shells=11), 'coils': dict(stand=.95, shells=10), 'afro': dict(stand=.97, shells=13),
    'messy': dict(stand=.36, shells=13), 'curly': dict(stand=.80, shells=13), 'back': dict(stand=.20, shells=12), 'part': dict(stand=.20, shells=12), 'tied': dict(stand=.15, shells=6), 'bun': dict(stand=.15, shells=6),
    'under': dict(stand=.24, shells=5)}      # (what lies under the cards of long hair: without it the scalp shows at the parting and between their roots)
def fur(h, kind, st, put, a):
    fu = {**FUR[kind], **{k: v for k, v in st.items() if k in ('stand', 'shells')}}; V, L = h['V'], h['L']; hd = Head(V); brow = L[[105, 334], 1].mean(); ear = (L[234] + L[454]) / 2; top = V[:13380, 1].max(); mid = np.array([0, brow + .01, ear[2] - .035]); ax = unit(np.array([0, 1., -.30])); ex = np.array([1., 0, 0]); ey = np.cross(ax, ex); R = .098
    def flat(X): d = unit(X - mid); th = np.arccos(np.clip(d @ ax, -1, 1)); p = np.stack([d @ ex, d @ ey], -1); return unit(p) * (R * th)[..., None]
    q = F[G == 'body']; q = q[(V[q][:, :, 1].min(1) > brow - .13) & (np.abs(V[q][:, :, 0]).max(1) < .22) & (S.EAR[q].max(1) < .05)]; T = mh.tri(q); Nv = mh.normals(V, T); u2 = flat(V)
    # an even net of triangles over the flat picture of the scalp, laid back on the head
    s = st.get('net', .0215); n = int(.24 / s); I, J = np.meshgrid(np.arange(-n, n + 1), np.arange(-n, n + 1), indexing='ij'); g = np.stack([(I + .5 * (J % 2)) * s, J * s * .866], -1).reshape(-1, 2); W_ = 2 * n + 1
    tr = u2[T]; c0, e1, e2 = tr[:, 0], tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]; det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; ok_ = (np.abs(det) > 1e-10) & (np.linalg.norm(tr - tr.mean(1, keepdims=True), axis=2).max(1) < .03); P = np.full((len(g), 3), np.nan); N = np.zeros((len(g), 3))
    for i, x in enumerate(g):
        r = x - c0; b = (r[:, 0] * e2[:, 1] - r[:, 1] * e2[:, 0]) / np.where(det == 0, 1, det); c = (e1[:, 0] * r[:, 1] - e1[:, 1] * r[:, 0]) / np.where(det == 0, 1, det); z = np.nonzero(ok_ & (b >= -1e-4) & (c >= -1e-4) & (b + c <= 1 + 1e-4))[0]
        if not len(z): continue
        w = np.stack([1 - b[z] - c[z], b[z], c[z]], 1); p = (V[T[z]] * w[..., None]).sum(1); k = np.linalg.norm(p - mid, axis=1).argmax(); P[i] = p[k]; N[i] = unit((Nv[T[z[k]]] * w[k][:, None]).sum(0))
    # how far inside the hairline (.5 on it, 1 two centimetres in): the corners are too far apart to say more than that, and the game thins the hair out from it
    have = ~np.isnan(P[:, 0]); on = np.zeros(len(g)); on[have] = np.clip(.5 + S.scalp(P[have][None], V, a, raw=True)[0] / .04, 0, 1)
    q0 = (I * W_ * 0 + (I + n) * W_ + (J + n)); T0 = []
    for i in range(2 * n):
        for j in range(2 * n):
            A, B, C, D = q0[i, j], q0[i + 1, j], q0[i, j + 1], q0[i + 1, j + 1]; T0 += [(A, B, D), (A, D, C)] if (j - n) % 2 else [(A, B, C), (B, D, C)]
    T0 = np.array(T0); T0 = T0[have[T0].all(1) & (on[T0].max(1) > .49)]; us, iv = np.unique(T0, return_inverse=True); T0 = iv.reshape(-1, 3); P, N, on, g = P[us], N[us], on[us], g[us]; fc = np.cross(P[T0[:, 1]] - P[T0[:, 0]], P[T0[:, 2]] - P[T0[:, 0]]); T0 = np.where(((fc * N[T0[:, 0]]).sum(1) < 0)[:, None], T0[:, ::-1], T0)
    hgt = sm(P[:, 1], brow + .008, brow + .062); back = sm(-P[:, 2], -(ear[2] - .02), -(ear[2] - .07)); low = 1 - hgt; ln = st['top'] * hgt + low * (st['sides'] * (1 - back) + st['nape'] * back); ln = ln * (1 - .55 * low * (1 - sm(P[:, 1], brow - .085, brow - .01))); front = sm(P[:, 2], L[10][2] - .05, L[10][2] - .012); ln = ln * (1 - .30 * front * (kind != 'afro')); X_, Y_, Z_ = np.eye(3); cr = np.array([.008, top, ear[2] - .035]); comb = st['comb']
    if comb == 'forward': D = np.tile([.28, 0, 1.], (len(P), 1)) * hgt[:, None] - Y_ * low[:, None] * 1.4 + Z_ * low[:, None] * (.35 * (1 - back) - .2 * back)[:, None]
    elif comb == 'crown': D = unit(P - cr) + unit(np.cross(Y_, P - cr) + 1e-6) * .35 - Y_ * low[:, None]
    elif comb == 'back': D = np.tile([0, .1, -1.], (len(P), 1)) + X_ * (P - mid)[:, :1] * 1.5 + Y_ * (low * (1.6 * sm(P[:, 2], ear[2] + .03, ear[2] + .06) - .9))[:, None]
    elif comb == 'side': sg = np.tanh((P[:, :1] - .028) / .008); D = sg * X_ * hgt[:, None] + np.array([0, 0, .25]) * front[:, None] - Z_ * .45 * (1 - front[:, None]) - Y_ * low[:, None] * 1.3 - Z_ * low[:, None] * .4
    elif kind == 'under': wx = P[:, :1] - st.get('part', 0) - .010 * np.sin(P[:, 2:] * 90) * .4; D = np.tanh(wx / .006) * X_ * hgt[:, None] * 1.2 - Y_ * low[:, None] * 1.4 - Z_ * (.30 * (1 - front) + .6 * low * (1 - back))[:, None]; ln = .034 * (1 - .35 * front) * (.45 + .55 * sm(np.abs(wx[:, 0]), 0, .016) + .55 * (1 - hgt)).clip(0, 1)
    elif comb == 'tied': knot = np.array([0, brow + st.get('knoty', .012), ear[2] - .105]); D = knot - P; ln = np.minimum(.036, np.linalg.norm(D, axis=1) * .8)
    else: D = N * .2 - Y_
    tang = lambda d, no: unit(d - no * (d * no).sum(1, keepdims=True)); D = tang(D, N); K = fu['shells']; sd = fu['stand'] + (1 - fu['stand']) * .0; run = np.sqrt(1 - sd ** 2); x = P.copy(); no = N; Pp, Nn, U, M = [], [], [], []; step = ln * run / K
    dr = (flat(P + D * .002) - flat(P)) / .002; dv = np.clip(.5 + dr * step[:, None] / .016, 0, 1)
    for k in range(1, K + 1):
        f = k / K; x = x + tang(D, no) * step[:, None]; s2, no = hd.out(x); x = x + no * ((.0030 if kind == 'under' else .0004) + ln * sd * f - s2)[:, None]
        Pp.append(x.copy()); Nn.append(unit(no + tang(D, no) * .25 * run)); U.append(np.clip(.5 + g / .6, 0, 1)); M.append(np.c_[np.full(len(P), f), on, dv])
    m = len(P); lay = lambda ks: np.concatenate([T0 + (k - 1) * m for k in ks]); far = [K] if kind == 'under' else [max(2, round(K * .68)), max(1, round(K * .36))]      # (not the outermost: so few hairs reach it that from 3 m on they are loose specks against the sky)
    print('fur', kind, 'net', len(T0), 'layers', K)
    return dict(pos=put(np.concatenate(Pp)), nrm=np.concatenate(Nn), uv=np.concatenate(U), mat=np.concatenate(M), idx=lay(range(K, 0, -1)), idx2=lay(far), long=False, fur='curl' if kind in ('coils', 'afro', 'curly') else 'hair')

def grow(h, style, put, a, body=None):
    k_ = style if isinstance(style, str) else style.get('kind') or style.get('like')
    if k_ in FUR:
        st = {**STYLES[k_], **(style if isinstance(style, dict) else {})}; g_ = fur(h, k_, st, put, a)
        if st.get('tail') or st.get('bun'): g_['more'] = grow(h, {**st, 'like': k_, 'kind': '-', 'n': 60, 'knotted': 1}, put, a)      # (what hangs from the knot is cards)
        return g_
    if k_ in ('bob', 'long', 'wavy') and not (isinstance(style, dict) and style.get('over')):
        st = {**STYLES[k_], **(style if isinstance(style, dict) else {})}; g_ = fur(h, 'under', st, put, a); g_['more'] = grow(h, {**st, 'like': k_, 'over': 1}, put, a, body); return g_
    st = dict(STYLES[style] if isinstance(style, str) else {**STYLES[style['like']], **style}); g = np.random.default_rng(st.get('seed', 11)); V, L = h['V'], h['L']; hd = Head(V); hd.add(body) if body is not None else None; eyey = (L[33, 1] + L[263, 1]) / 2; brow = L[[105, 334], 1].mean(); ear = (L[234] + L[454]) / 2; top = V[:13380, 1].max(); mid = np.array([0, brow + .01, ear[2] - .035]); half = abs(L[234][0] - L[454][0]) / 2
    if max(st['top'], st['sides']) < .0105 and st['comb'] != 'out': return None
    if st.get('lite'): st['n'] = int(st['n'] * .62); st['w'] *= 1.25
    # roots: even over the scalp, a few more along the front edge
    q = F[G == 'body']; T = mh.tri(q[(V[q][:, :, 1].min(1) > eyey - .10)]); ar = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1); N = mh.normals(V, mh.tri(q)); m = st['n'] * 14; t = T[g.choice(len(T), m, p=ar / ar.sum())]; u = g.random((m, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); w = np.c_[1 - u.sum(1), u][..., None]; P = (V[t] * w).sum(1); Np = unit((N[t] * w).sum(1)); on = S.scalp(P[None], V, a)[0]; earw = (S.EAR[t] * w[..., 0]).sum(1); rec = st.get('recede', 0)
    if rec: on = on * sm(-(P[:, 2] - (L[10][2] - .02 - rec * (1 + 1.2 * np.minimum(1, np.abs(P[:, 0]) / .05) - 1.0))), -.004, .004) if 0 else on * (1 - sm(P[:, 2], L[10][2] - .045 - rec, L[10][2] - .040 - rec) * sm(P[:, 1], brow + .045, brow + .05))
    ok = (on > .12) & (earw < .05); P, Np, on = P[ok], Np[ok], on[ok]; keep = []; tr = []; rmin = .0050 * (620 / st['n']) ** .5
    grid = {}
    for i in range(len(P)):
        if on[i] < .55: continue
        c = tuple((P[i] / rmin).astype(int))
        if any(np.linalg.norm(P[j] - P[i]) < rmin for dx in (-1, 0, 1) for dy in (-1, 0, 1) for dz in (-1, 0, 1) for j in grid.get((c[0] + dx, c[1] + dy, c[2] + dz), ())): continue
        grid.setdefault(c, []).append(i); keep.append(i)
        if len(keep) >= st['n']: break
    if st['comb'] in ('tied', 'back', 'side') and st.get('edge', 1):
        # a row of fine ones right along the front, so the hair begins at the hairline and not behind it
        z = np.nonzero((on > .12) & (on < .97) & (P[:, 1] > brow - .01) & (P[:, 2] > ear[2] - .01))[0]; g.shuffle(z); ex = []
        for i in z:
            if all(np.linalg.norm(P[j] - P[i]) > .0028 for j in ex): ex.append(i)
            if len(ex) > 150: break
        keep += ex
    else: ex = []
    fine = np.arange(len(keep)) >= len(keep) - len(ex); P, Np = P[keep], Np[keep]; n = len(P); hgt = sm(P[:, 1], brow + .012, brow + .058); back = sm(-P[:, 2], -(ear[2] - .02), -(ear[2] - .07)); low = 1 - hgt; ln = st['top'] * hgt + low * (st['sides'] * (1 - back) + st['nape'] * back); fade = st.get('fade', 0); ln = ln * (1 - fade * (1 - sm(P[:, 1], brow - .05, brow + .02))) * g.uniform(.86, 1.1, n)
    front = sm(P[:, 2], L[10][2] - .055, L[10][2] - .02); side = np.sign(P[:, 0] - st.get('part', 0) + 1e-9)[:, None]; X, Y, Z = np.eye(3); cr = np.array([.008, top, ear[2] - .035]); rel = P - mid; comb = st['comb']
    knot = np.array([0, brow + st.get('knoty', .012), ear[2] - .105]); kd, kn = hd.out(knot[None]); knot = knot + kn[0] * (.012 - kd[0])
    if comb == 'back': D = np.tile([0, .1, -1.], (n, 1)) + X * rel[:, :1] * 1.5 - Y * low[:, None] * .9
    elif comb == 'side': D = side * X * 1.0 * hgt[:, None] + np.array([0, 0, .35]) * front[:, None] - Z * .55 * (1 - front[:, None]) - Y * low[:, None] * 1.3 - Z * low[:, None] * .4
    elif comb == 'forward': D = np.tile([.18, 0, 1.], (n, 1)) * hgt[:, None] - Y * low[:, None] * 1.4 + Z * low[:, None] * (.35 * (1 - back) - .2 * back)[:, None]
    elif comb == 'crown': D = unit(P - cr) + unit(np.cross(Y, P - cr)) * .35 - Y * low[:, None]
    elif comb == 'tied': D = knot - P
    elif comb == 'out': D = Np * .2 + g.normal(0, .8, (n, 3)) - Y * .25
    else: D = side * X * (1.0 * hgt[:, None]) - Y * (.25 + low[:, None]) - Z * (.45 + .35 * front[:, None]) * hgt[:, None] + np.array([0, 0, 0])
    D = D + g.normal(0, .10 if comb != 'out' else .3, (n, 3)); D = unit(D - Np * (D * Np).sum(1, keepdims=True)); lay = np.arange(n) % st['layers']; off = np.where(fine, .0004, .0014) + .0022 * lay * (1.6 if comb in ('down',) else 1) + .001 * g.random(n)
    seg = 5 if max(st['top'], st['sides']) < .05 else 7 if max(st['top'], st['nape']) < .2 else 10; pts = np.zeros((n, seg + 1, 3)); nr = np.zeros((n, seg + 1, 3)); lift = st['lift'] * (1 + .5 * hgt); pts[:, 0] = P - Np * .0012; nr[:, 0] = Np; d = unit(D + Np * (lift * (.9 if comb != 'tied' else 1))[:, None]); x = pts[:, 0].copy(); step = ln / seg; rest = st.get('grav', 0)
    if comb == 'tied': dist = np.linalg.norm(knot - P, axis=1); step = dist * 1.12 / seg; ln = dist
    curl = st.get('curl', 0); wave = st.get('wave', 0); ph = g.uniform(0, 6.28, n); prev = x.copy()
    for k in range(1, seg + 1):
        f = k / seg; s_, no = hd.out(x)
        if comb == 'tied': D2 = unit(knot - x); d = unit(D2 - no * (D2 * no).sum(1, keepdims=True) * (1 if k < seg - 1 else 0) + no * .02)
        elif comb == 'out': d = unit(d + Np * .25 + g.normal(0, .35 if curl > .005 else .2, (n, 3)) - Y * .10)
        else:
            t_ = d - no * (d * no).sum(1, keepdims=True) * np.minimum(1, .55 + .4 * f); g_ = {'down': .55 * f + .12, 'back': .10 + .45 * low, 'side': .05 + .5 * low}.get(comb, .06 + .35 * low); g_ = np.broadcast_to(g_, (n,))[:, None]; d = unit(unit(t_) * 1.0 - Y * g_ + (Np * (lift * .16)[:, None] if comb != 'down' else 0))
            if comb == 'down': far = sm(brow - .06 - x[:, 1], 0, .05)[:, None]; d = unit(d + far * (np.array([0, -1, 0]) - .10 * X * np.sign(x[:, :1])) * 1.4); d[:, 2] -= .10 * (front * hgt)      # clear of the face
        x = x + d * step[:, None]
        if wave: x = x + unit(np.cross(d, no)) * (wave * np.cos(ph + k * 1.7) * sm(f, .1, .5))[:, None] if 0 else x + no * (wave * .5 * np.cos(ph + k * 1.9) * f)[:, None]
        s2, n2 = hd.out(x); want = off * (.5 + .5 * f) + (0 if comb != 'down' else .004 * sm(f, .2, .6)); push = np.maximum(0, want - s2); x = x + n2 * push[:, None]
        if comb == 'tied': x = x - n2 * np.maximum(0, s2 - want - .004 * (f > .8))[:, None] * .9 * (f < .86)
        if comb == 'down': fr = (x[:, 2] > L[33, 2] - .012) & (x[:, 1] < brow + .03) & (np.abs(x[:, 0]) < half * .93); x[fr, 0] = np.sign(P[fr, 0] - st.get('part', 0)) * half * .93
        pts[:, k] = x; nr[:, k] = n2
    if comb == 'down':
        # loose hair has been cut: what hangs below the cut line ends there, a few millimetres up or down, a little shorter to the front
        ey = pts[:, -1, 1]; hang = ey < brow - .05
        if hang.sum() > 20:
            hem = np.quantile(ey[hang], .55) + .10 * np.clip(pts[:, -1, 2] - ear[2], 0, .06) + g.normal(0, .0035 if st['nape'] < .2 else .009, n)
            for i in np.nonzero(ey < hem)[0]:
                y = pts[i, :, 1]; k = int(np.argmax(y < hem[i])); q = k - 1 + (y[k - 1] - hem[i]) / max(y[k - 1] - y[k], 1e-6) if k else seg; at = np.linspace(0, q, seg + 1); pts[i] = np.stack([np.interp(at, np.arange(seg + 1), pts[i, :, c]) for c in range(3)], 1); nr[i] = unit(np.stack([np.interp(at, np.arange(seg + 1), nr[i, :, c]) for c in range(3)], 1))
    # cut closer than this it is painted on the skin (skin.py), not grown
    if comb != 'out': ok = fine | (ln > st.get('least', .0105)); pts, nr, lay, hgt, fine = pts[ok], nr[ok], lay[ok], hgt[ok], fine[ok]; n = len(pts)
    if not n: return None
    cards = [] if st.get('knotted') else [(pts, nr, np.full(n, st['w']) * g.uniform(.8, 1.2, n) * (1 if comb == 'out' else (.75 + .35 * hgt)) * np.where(fine, .62, 1), STRIPS[st['strip']], lay, 1.0)]
    if st.get('tail'): cards.append(tail(knot, kn[0], st['tail'], g, hd, st))
    if st.get('bun'): cards.append(bun(knot, kn[0], st['bun'], g))
    Pp, Nn, U, M, I, I2, base = [], [], [], [], [], [], 0; C0 = mid + np.array([0, .02, 0])
    for pt, nn, wd, (s0, s1), ly, full in cards:
        n, sg = pt.shape[0], pt.shape[1] - 1; tn = np.zeros_like(pt); tn[:, 1:-1] = pt[:, 2:] - pt[:, :-2]; tn[:, 0] = pt[:, 1] - pt[:, 0]; tn[:, -1] = pt[:, -1] - pt[:, -2]; tn = unit(tn); across = unit(np.cross(tn, nn)); tw = g.normal(0, .22 if comb != 'out' else 1.2, (n, 1, 1)); across = unit(across * np.cos(tw) + np.cross(tn, across) * np.sin(tw)); f = np.linspace(0, 1, sg + 1)[None, :, None]; ww = wd[:, None, None] / 2 * (.8 + .3 * np.sin(np.pi * f) - .25 * f); sp = g.integers(s0, s1, n); fl = g.random(n) < .5
        A, B = pt - across * ww, pt + across * ww; v = np.stack([A, B], 2).reshape(-1, 3); rad = unit(pt - C0); nn2 = unit(nn * .6 + rad * .55); an = np.stack([nn2 - across * .35, nn2 + across * .35], 2).reshape(-1, 3)
        u0 = (sp + .04) / 16; u1 = (sp + .96) / 16; u0, u1 = np.where(fl, u1, u0), np.where(fl, u0, u1); vv = np.broadcast_to(f[..., 0], (n, sg + 1)); U.append(np.stack([np.stack([np.repeat(u0[:, None], sg + 1, 1), vv], -1), np.stack([np.repeat(u1[:, None], sg + 1, 1), vv], -1)], 2).reshape(-1, 2))
        dep = np.clip((.40 + .60 * (ly + 1) / max(1, st['layers'])) if full == 1 else full, 0, 1); ao = np.clip(np.broadcast_to(np.asarray(dep)[..., None], (n, sg + 1)) * (.45 + .55 * sm(f[..., 0], 0, .45)), 0, 1); rnd = np.broadcast_to(g.random((n, 1)), (n, sg + 1)); mm = np.stack([ao, rnd, vv, np.full_like(vv, .5 if comb in ('down', 'tied') else 1.)], -1)      # (.5: long hair, its strands all end near the end of the card, js/chars.js)
        M.append(np.repeat(mm[:, :, None], 2, 2).reshape(-1, 4))
        i = (np.arange(n)[:, None] * (sg + 1) + np.arange(sg)[None]) * 2; i = i.reshape(-1); I.append(np.stack([i, i + 1, i + 3, i, i + 3, i + 2], 1).reshape(-1, 3) + base); rows = list(range(0, sg, 2)) + [sg]; c2 = np.arange(0, n, 2)[:, None] * (sg + 1); i = (c2 + np.array(rows[:-1])[None]).reshape(-1) * 2; e = (c2 + np.array(rows[1:])[None]).reshape(-1) * 2; I2.append(np.stack([i, i + 1, e + 1, i, e + 1, e], 1).reshape(-1, 3) + base); Pp.append(v); Nn.append(unit(an)); base += len(v)
    pos = put(np.concatenate(Pp)); return dict(pos=pos, nrm=np.concatenate(Nn), uv=np.concatenate(U), mat=np.concatenate(M), idx=np.concatenate(I), idx2=np.concatenate(I2), long=st['comb'] == 'down' and st['nape'] > .15 or bool(st.get('tail')))

def tail(k, out, length, g, hd, st):
    n, sg = 46, 8; a = g.uniform(0, 6.28, n); r = .009 * np.sqrt(g.random(n)); up = np.array([0, 1., 0]); sx = unit(np.cross(up, out)); sy = np.cross(out, sx); p = np.zeros((n, sg + 1, 3)); nn = np.zeros_like(p); L = length * g.uniform(.75, 1.05, n)
    for j in range(sg + 1): f = j / sg; c = k - out * .004 + out * (.030 * np.sin(min(1, f * 2.2) * np.pi / 2)) - up * (f ** 1.25)[None] * L[:, None] if 0 else k - out * .006 + np.outer(np.full(n, 1), out) * (.034 * np.sin(min(1., f * 2.4) * np.pi / 2)) - up * (f ** 1.3 * L)[:, None]; w = r * (.55 + 1.5 * np.sin(np.pi * min(1, .12 + f * .8))); d = sx * np.cos(a)[:, None] + (out * np.sin(a)[:, None] if f > .3 else sy * np.sin(a)[:, None]); p[:, j] = c + d * w[:, None]; nn[:, j] = d
    s, no = hd.out(p.reshape(-1, 3)); p = (p.reshape(-1, 3) + no * np.maximum(0, .008 - s)[:, None]).reshape(n, sg + 1, 3); return (p, unit(nn), np.full(n, .013), STRIPS['long'], np.zeros(n, int), .85)
def bun(k, out, R, g):
    n, sg = 90, 7; up = np.array([0, 1., 0]); sx = unit(np.cross(up, out)); sy = np.cross(out, sx); c = k + out * R * .62; p = np.zeros((n, sg + 1, 3)); nn = np.zeros_like(p); a0 = g.uniform(0, 6.28, n); lat = g.uniform(-.25, 1.45, n); tilt = g.normal(0, .35, n)
    for j in range(sg + 1): f = j / sg; a = a0 + f * 2.3; la = np.clip(lat + tilt * (f - .5), -.5, 1.5); d = (sx * np.cos(a)[:, None] + sy * np.sin(a)[:, None]) * np.cos(la)[:, None] + out * np.sin(la)[:, None] * .8; p[:, j] = c + d * R * g.uniform(.94, 1.03); nn[:, j] = d
    return (p, unit(nn), np.full(n, .016), STRIPS['long'], np.zeros(n, int), .9)

if __name__ == '__main__':
    from PIL import Image
    L, A = strands(); Image.fromarray((np.dstack([L, L, L, A]) * 255).astype(np.uint8)).save(sys.argv[1], quality=82, method=6, exact=True, alpha_quality=80); print(L.shape, os.path.getsize(sys.argv[1]) // 1024, 'KB')
