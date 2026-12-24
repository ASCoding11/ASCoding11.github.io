"""One head, ready to be put on a body: the fitted MakeHuman head with real eyeballs, teeth, lashes and the shapes that move the face.
  make(V, obs, a, spec) -> dict: pos, nrm, uv (0..1 in the head's own square picture, v down), mat, tri, morphs {name: (dpos, dnrm)}, tex (linear), nm (normal map)
_mat on a head: x skin, y gloss (lips, nose, forehead), z wet (eyeball), w how thin (ears, nostrils: light comes through)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
import mh, hair as H, skin as S, fit as FT_
from fit import F, G, V0
FU = mh.MH + '/x/faceunits01/targets/faceunits/%s.target.gz'
def unit(n, **k): ix, d = mh.read_target(FU % n if os.path.exists(FU % n) else (FU % n)[:-3]); o = np.zeros((19158, 3)); o[ix] = d; return o
LR = lambda n, l=1., r=1.: unit(n + 'Left') * l + unit(n + 'Right') * r
MORPHS = {                                                              # what the game can move (js/faces.js knows these names)
    'blink': lambda: LR('eyeBlink'), 'squint': lambda: LR('eyeSquint') * .8 + LR('cheekSquint') * .45, 'wide': lambda: LR('eyeWide'),
    'browUp': lambda: unit('browInnerUp') * .8 + LR('browOuterUp') * .8, 'browSad': lambda: unit('browInnerUp') + LR('browDown') * .15, 'browDown': lambda: LR('browDown'),
    'jaw': lambda: unit('jawOpen') * .75, 'smile': lambda: LR('mouthSmile') * .6, 'smirk': lambda: LR('mouthSmile', .6, .05), 'frown': lambda: LR('mouthFrown'), 'pucker': lambda: unit('mouthPucker'), 'funnel': lambda: unit('mouthFunnel'),
    'stretch': lambda: LR('mouthStretch'), 'upper': lambda: LR('mouthUpperUp'), 'lower': lambda: LR('mouthLowerDown'), 'press': lambda: LR('mouthPress') * .6 + unit('mouthRollLower') * .4, 'sneer': lambda: LR('noseSneer')}
EYE_R = 0.0121
def sm(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def _loops():
    """the rings of the eyelids on the base mesh, each going round once: the front edge, the margin that rests on the ball, and the pocket behind it that is not needed"""
    from collections import defaultdict
    q = F[G == 'body']; q = q[(V0[q][:, :, 1].min(1) > .69) & (V0[q][:, :, 2].min(1) > .09)]; nb = defaultdict(set); fe = defaultdict(set)
    for i, f in enumerate(q):
        for k in range(4): x, y = f[k], f[(k + 1) % 4]; nb[x].add(y); nb[y].add(x); fe[frozenset((x, y))].add(i)
    def go(x, y):
        o = [x, y]
        while len(o) < 40:
            adj = set(w for g in fe[frozenset(o[-2:])] for w in q[g]); n = [w for w in nb[o[-1]] if w not in adj]
            if len(n) != 1: return None
            if n[0] == o[0]: return o
            o.append(n[0])
    L = {n: np.array([int(v) for v in go(*e)]) for n, e in (('edge', (13352, 13353)), ('margin', (7747, 7748)), ('back', (7773, 7774)))}; pocket = {int(L['back'][0])} | set(map(int, L['back'])); fr = set(pocket); stop = set(map(int, L['margin']))
    while fr: fr = set(int(w) for v in fr for w in nb[v]) - pocket - stop; pocket |= fr
    t = cKDTree(V0[:13380]); m = lambda v: t.query(V0[v] * [-1, 1, 1])[1]; pk = np.array(sorted(pocket)); return {1: (L['edge'], L['margin'], pk, L['back']), -1: (m(L['edge']), m(L['margin']), m(pk), m(L['back']))}
RIMS = _loops()

def eyeball(c, r, iris):
    """a ball open at the back, its cornea standing out a little; map: straight from the front"""
    th = np.radians(np.array([0, 9, 17, 24, 29, 33, 42, 56, 74, 98])); n = 20; P, U, I = [], [], []
    for t in th:
        for k in range(n + 1):
            f = 2 * np.pi * k / n; d = np.array([np.sin(t) * np.cos(f), np.sin(t) * np.sin(f), np.cos(t)]); bulge = 1 + .055 * np.clip(1 - (np.degrees(t) / 30) ** 2, 0, 1) ** .8
            P.append(c + d * r * bulge); m = np.degrees(t) / 100; U.append((.5 + .49 * m * np.cos(f), .5 - .49 * m * np.sin(f)))
    for i in range(len(th) - 1):
        for k in range(n): a, b = i * (n + 1) + k, (i + 1) * (n + 1) + k; I += [(a, b, b + 1)] + ([(a, b + 1, a + 1)] if i else [])
    P = np.array(P); return P, np.array(U), np.array(I)

def eye_picture(col, S_, seed=1):
    """iris and white of the eye, straight from the front; col: the iris's colour (linear). Its rim is at 29 of 100 degrees from the middle"""
    y, x = (np.mgrid[:S_, :S_] + .5) / S_ - .5; r = np.hypot(x, y) / .49; f = np.arctan2(y, x); g = np.random.default_rng(seed); q = r / .29
    ang = ndimage.gaussian_filter1d(g.normal(0, 1, 720), 1.2, mode='wrap'); ang /= ang.std(); ang2 = ndimage.gaussian_filter1d(g.normal(0, 1, 720), 5, mode='wrap'); ang2 /= ang2.std(); k = ((f + np.pi) / (2 * np.pi) * 720).astype(int) % 720
    fib = np.exp(.22 * ang[k] + .16 * ang2[(k + (q * 12).astype(int)) % 720]); col = np.array(col); inner = col * [1.1, .9, .62]; iris = (col * .95 * sm(q, .4, .75)[..., None] + inner * (1 - sm(q, .4, .75))[..., None]) * fib[..., None]
    iris *= (1 - .82 * sm(q, .80, 1.0))[..., None]; iris *= sm(q, .38, .46)[..., None] * .99 + .01
    n = ndimage.gaussian_filter(g.normal(0, 1, (S_, S_)), S_ / 40); n /= n.std(); w = np.array([.30, .275, .26]) * (1 + .03 * n[..., None]); red = sm(r, .45, .95); w = w * (1 - red[..., None] * np.array([.12, .38, .40]))
    for _ in range(26):                                                 # fine veins, coming in from the corners
        a = g.uniform(-.9, .9) + (np.pi if g.random() < .5 else 0); rr = np.linspace(.95, g.uniform(.45, .7), 60); aa = a + np.cumsum(g.normal(0, .02, 60)); px = ((.5 + .49 * rr * np.cos(aa)) * S_).astype(int); py = ((.5 - .49 * rr * np.sin(aa)) * S_).astype(int); w[np.clip(py, 0, S_ - 1), np.clip(px, 0, S_ - 1)] *= [.93, .72, .70]
    e = sm(q, .95, 1.06)[..., None]; lid = (1 - .55 * sm(-y / .49, .02, .42) - .18 * sm(y / .49, .22, .5)) * (1 - .3 * sm(np.abs(x) / .49, .3, .7)); return np.clip((iris * (1 - e) + w * e) * lid[..., None], .002, 1)

def place(o, c, side, mid):
    """where the photograph has the middle of the iris, as x and y at the eye's depth"""
    p = o['L'][468 if np.hypot(*(o['L'][468][:2] - FT_.project(o['cam'], c[None] + [0, 0, .012])[0][0])) < np.hypot(*(o['L'][473][:2] - FT_.project(o['cam'], c[None] + [0, 0, .012])[0][0])) else 473][:2]; q = c.copy()
    for _ in range(4):
        P = FT_.project(o['cam'], np.array([q, q + [.001, 0, 0], q + [0, .001, 0]]) + [0, 0, .0115])[0]; J = np.stack([P[1] - P[0], P[2] - P[0]], 1) / .001; q[:2] += np.linalg.solve(J, p - P[0])
    return mid[:2] + np.clip(q[:2] - mid[:2], [-.0025, -.0008], [.0025, .0016])

def iris_of(o):
    im = S.lin(o['im'].astype(float)); L = o['L']; c = []
    for k in (468, 473):
        x, y = L[k][:2]; r = np.mean([np.hypot(*(L[k + j][:2] - L[k][:2])) for j in (1, 2, 3, 4)]); yy, xx = np.mgrid[:im.shape[0], :im.shape[1]]; d = np.hypot(xx - x, yy - y) / r; m = (d > .52) & (d < .8) & (yy > y - .25 * r); c.append(np.median(im[m], 0))
    c = np.mean(c, 0); l = c.mean(); return np.clip(c / l * np.clip(l, .028, .16), .004, .5)

def make(V, obs, a, spec, S_=1024):
    V = V.copy(); r = S.paint(V, obs, a, S_, hair=spec.get('scalp'), bald=spec.get('bald', False), heal=spec.get('heal', ()), skin=spec.get('skin'), **spec.get('paint', {}))
    D = {k: f() for k, f in MORPHS.items()}; tex = r['col'].copy(); mv, mw = FT_.MK['v'][int(a['gender'] == 'man')], FT_.MK['w'][int(a['gender'] == 'man')]; at = lambda X: (X[mv] * mw[..., None]).sum(1); L = at(V)
    pull = np.zeros((19158, 3)); pitch = np.zeros((19158, 3)); parts = []; k = np.linalg.norm(L[33] - L[263]) / .0917
    for side, nm in ((1, 'l'), (-1, 'r')):
        # the ball sits where the lids' edges rest on it
        rv, mg, pocket, bk = RIMS[side]; R = EYE_R * k; E = V[mg]; c = V[np.unique(F[G == 'helper-%s-eye' % nm])].mean(0); mid = (E.min(0) + E.max(0)) / 2; c[0] = mid[0]; c[1] = mid[1]; c[:2] = place(obs[0], c, side, mid); d2 = ((E[:, :2] - c[:2]) ** 2).sum(1); zz = E[:, 2] - np.sqrt(np.maximum((R + .0004) ** 2 - d2, 1e-9)); c[2] = np.percentile(zz, 60)
        # and any lid that still dips into it comes out
        near = np.setdiff1d(np.nonzero((np.linalg.norm(V[:13380] - c, axis=1) < R * 1.02 + .0005) & (V[:13380, 2] > c[2] + .002))[0], bk); v = V[near] - c; l = np.linalg.norm(v, axis=1, keepdims=True); V[near] = c + v / l * np.maximum(l, R + .0004)
        # a blink must close: the upper lid's edge brought down to the lower one's, and over the ball, not through it
        W0 = V + D['blink']; ci, co = rv[np.argmin(V[rv, 0])], rv[np.argmax(V[rv, 0])]; ix = np.arange(len(rv)); i0, i1 = sorted((int(np.argmin(V[rv, 0])), int(np.argmax(V[rv, 0])))); A_, B_ = rv[i0:i1 + 1], np.r_[rv[i1:], rv[:i0 + 1]]; up, lo = (A_, B_) if V[A_, 1].mean() > V[B_, 1].mean() else (B_, A_)
        lo = lo[np.argsort(W0[lo, 0])]; ly = np.interp(W0[up, 0], W0[lo, 0], W0[lo, 1]); need = ly - .0003 - W0[up, 1]
        t = cKDTree(V[up]); band = np.nonzero((np.linalg.norm(V - c, axis=1) < R * 2.6) & (np.linalg.norm(D['blink'], axis=1) > 1e-5))[0]; dd, ii = t.query(V[band], 6); ww = 1 / (dd + 5e-4) ** 2; ww /= ww.sum(1, keepdims=True); amt = np.linalg.norm(D['blink'][band], axis=1) / np.maximum((np.linalg.norm(D['blink'][up], axis=1)[ii] * ww).sum(1), 1e-6)
        D['blink'][band, 1] += (need[ii] * ww).sum(1) * np.clip(amt, 0, 1); X = V[band] + D['blink'][band]; v = X - c; l = np.linalg.norm(v, axis=1, keepdims=True); f = (v[:, 2:] > 0) & (band[:, None] < 13380); D['blink'][band] = np.where(f, c + v / l * np.maximum(l, R + .0005), X) - V[band]
        P, U, I = eyeball(c, R, None); Y = np.zeros_like(P); Y[:, 0] = P[:, 2] - c[2]; Y[:, 2] = -(P[:, 0] - c[0]); Q = np.zeros_like(P); Q[:, 1] = P[:, 2] - c[2]; Q[:, 2] = -(P[:, 1] - c[1])      # turning, per radian: + to the left, + up
        ex, ey, es = S.EYE; parts.append(dict(P=P, U=np.c_[ex + es * U[:, 0], ey + es * U[:, 1]], I=I, mat=np.tile([0, .9, 1, 0], (len(P), 1)), N=(P - c) / np.linalg.norm(P - c, axis=1, keepdims=True), M={'eyeX': Y, 'eyeY': Q}, c=c))
        parts += lashes(V, D, rv, up, lo, c, side, a, S_)
    pitch = (LR('eyeLookUp') - LR('eyeLookDown')) * .5 / .35; pitch[13380:] = 0; D['eyeY'] = pitch; D['eyeX'] = np.zeros((19158, 3))
    # the head itself: one corner per vertex and map place
    Q, uv, kind, q = S.LAY; C = Q.reshape(-1); cu = np.c_[C, np.round(uv.reshape(-1, 2) * 16384).astype(int)]; K, first, inv = np.unique(cu, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1, 4); bad = np.setdiff1d(np.r_[RIMS[1][2], RIMS[-1][2]], np.r_[RIMS[1][3], RIMS[-1][3]]); inv = inv[~np.isin(Q, bad).any(1)]; I = np.concatenate([inv[:, [0, 1, 2]], inv[:, [0, 2, 3]]]); vi = K[:, 0]
    T = mh.tri(F[G == 'body']); N = mh.normals(V, T); lips = cKDTree(L[FT_.LIPS]).query(V[vi])[0]; nose = cKDTree(L[[1, 4, 5, 195, 98, 327]]).query(V[vi])[0]; fh = cKDTree(L[[9, 8, 107, 336]]).query(V[vi])[0]
    gl = np.maximum.reduce([.75 * sm(-lips, -.006, -.001), .55 * sm(-nose, -.012, -.003), .4 * sm(-fh, -.03, -.01), np.full(len(vi), .22)]); thin = S.EAR[vi] * 1.; hs_ = r['scalp'][np.clip((uv.reshape(-1, 2)[first][:, 1] * S_).astype(int), 0, S_ - 1), np.clip((uv.reshape(-1, 2)[first][:, 0] * S_).astype(int), 0, S_ - 1)]; gl = gl * (1 - sm(hs_, .3, .7)); inmouth = np.zeros(len(vi)); inmouth[np.isin(np.arange(len(vi)), np.unique(np.nonzero(kind[np.repeat(np.arange(len(Q)), 4)[first]] == 2)[0]))] = 1
    parts.insert(0, dict(P=V[vi], U=uv.reshape(-1, 2)[first], I=I, mat=np.c_[np.where(inmouth > 0, .6, 1), gl, np.zeros(len(vi)), thin], N=N[vi], vi=vi, M={}))
    # teeth
    o = H.load(H.XA + 'makehuman_system_assets_cc0/teeth/' + spec.get('teeth', 'teeth_base')); X = H.fit(o, V); PT, IT, UT = H.corners(o, X); kk = np.unique(np.c_[o['F'].reshape(-1), o['FT'].reshape(-1)], axis=0)[:, 0]; tx, ty, tw, th = S.TEETH; NT = mh.normals(X, o['F'])[kk]
    parts.append(dict(P=PT, U=np.c_[tx + tw * np.clip(UT[:, 0], .01, .99), ty + th * np.clip(UT[:, 1], .01, .99)], I=IT, mat=np.tile([0, .7, 0, 0], (len(PT), 1)), N=NT, M={n: (H.fit(o, V + d) - X)[kk] for n, d in D.items() if n in ('jaw', 'funnel')}))
    # ---- pictures for the small squares
    def put(rect, im): x0, y0 = int(round(rect[0] * S_)), int(round(rect[1] * S_)); tex[y0:y0 + im.shape[0], x0:x0 + im.shape[1]] = im
    es = int(round(S.EYE[2] * S_)); put(S.EYE, eye_picture(spec.get('iris', iris_of(obs[0])), es)); from PIL import Image
    ti = H.tex(o['tex']) if o['tex'] else None; tsz = (int(S.TEETH[2] * S_), int(S.TEETH[3] * S_)); ti = H.lin(np.asarray(Image.open(o['tex']).convert('RGB').resize(tsz, Image.LANCZOS))); put(S.TEETH, ti * [.62, .55, .47])
    gs = (int(S.GUM[3] * S_), int(S.GUM[2] * S_)); put(S.GUM, np.ones(gs + (3,)) * [.10, .022, .018]); lx, ly, ls = LASH; put((lx, ly), np.ones((int(ls * S_), int(ls * S_), 3)) * np.minimum(np.array(spec.get('lash', (.006, .004, .003))), 1))
    # ---- put together
    pos, nr, ut, mt, tr, own = [], [], [], [], [], []; base = 0; names = list(D); dP = {n: [] for n in names}
    for p in parts:
        pos.append(p['P']); nr.append(p['N']); ut.append(p['U']); mt.append(p['mat']); tr.append(p['I'] + base); base += len(p['P'])
        for n in names: dP[n].append(D[n][p['vi']] if 'vi' in p else p['M'].get(n, np.zeros_like(p['P'])))
    out = dict(pos=np.concatenate(pos), nrm=np.concatenate(nr), uv=np.concatenate(ut), mat=np.concatenate(mt), tri=np.concatenate(tr), tex=tex, nm=relief(r, tex, S_), nhead=len(vi), vi=vi, V=V, L=L, cheek=r['cheek'], paint=r['paint'], eyes=[p['c'] for p in parts if 'c' in p], scalp=r['scalp'], kind=kind)
    out['morphs'] = {}
    for n in names:
        d = np.concatenate(dP[n]); dn = np.zeros_like(d); dn[:len(vi)] = (mh.normals(V + D[n], T) - N)[vi]; dn[np.abs(dn) < .02] = 0; d[np.linalg.norm(d, axis=1) < 3e-5] = 0; out['morphs'][n] = (d, dn)
    return out

LASH = (0.60, 0.985, 0.012)                                              # a dark spot in the picture for the lashes
def lashes(V, D, rv, up, lo, c, side, a, S_):
    g = np.random.default_rng(3); woman = a['gender'] != 'man'; out = []
    for row, n, ln, lift in ((up, 78 if woman else 60, .0064 if woman else .0048, .5), (lo, 40, .003, -.45)):
        row = row[np.argsort(V[row, 0])]; row = row[1:-1]; A = V[row]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; t = np.sort(g.uniform(.03, .98, n)) * s[-1]; W = np.stack([np.interp(t, s, A[:, i]) for i in range(3)], 1); i0 = np.clip(np.searchsorted(s, t) - 1, 0, len(row) - 2); u = (t - s[i0]) / np.maximum(s[i0 + 1] - s[i0], 1e-9)
        P, I, M = [], [], {k: [] for k in D}
        for j in range(n):
            o = W[j] - c; o /= np.linalg.norm(o); f = (t[j] / s[-1]) if side > 0 else 1 - t[j] / s[-1]; L_ = ln * (.55 + .55 * f) * g.uniform(.75, 1.1); fan = np.array([side * (f - .42) * 1.1 + g.normal(0, .12), 0, 0]); d = o * 1.2 + fan + [0, lift * .1 - .12 * (lift > 0), 0]; d /= np.linalg.norm(d); e = d + [0, lift * .9, 0]; e /= np.linalg.norm(e); w = np.cross(d, [0, 1, 0]); w /= np.linalg.norm(w); hw = .00013
            p0 = W[j] + o * .0002; p1 = p0 + d * L_ * .55; p2 = p1 + e * L_ * .45; b = len(P); P += [p0 - w * hw, p0 + w * hw, p1 - w * hw * .7, p1 + w * hw * .7, p2]; I += [(b, b + 1, b + 3), (b, b + 3, b + 2), (b + 2, b + 3, b + 4)]
            for k in D: m = D[k][row[i0[j]]] * (1 - u[j]) + D[k][row[i0[j] + 1]] * u[j]; M[k] += [m] * 5
        # on a blink the upper lashes swing down with the lid
        P = np.array(P); I = np.array(I); M = {k: np.array(m) for k, m in M.items()}
        if lift > 0: root = P.reshape(n, 5, 3)[:, :1]; dy = (P.reshape(n, 5, 3) - root); sw = np.zeros_like(dy); sw[..., 1] = -dy[..., 1] * 1.6 - np.abs(dy[..., 2]) * .55; M['blink'] = M['blink'] + sw.reshape(-1, 3)
        N = P - c; N /= np.linalg.norm(N, axis=1, keepdims=True); out.append(dict(P=P, U=np.tile([LASH[0] + LASH[2] / 2, LASH[1] + LASH[2] / 2], (len(P), 1)), I=np.r_[I, I[:, ::-1]], mat=np.zeros((len(P), 4)), N=N, M=M))
    return out

def relief(r, tex, S_):
    """pores, lines and stubble as a normal map, read from the photograph's own fine light and dark"""
    l = np.log(np.maximum(tex @ [.35, .5, .15], 2e-3)); b = lambda s: ndimage.gaussian_filter(l, s * S_ / 1024); h = (b(.7) - b(2.2)) * .9 + (b(2.2) - b(7)) * 1.3; h = np.clip(h, -.25, .2) * (.25 + .75 * r['w']) * (r['kd'] <= 1); gy, gx = np.gradient(h * 5.5 * S_ / 1024)
    n = np.dstack([-gx, gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); m = np.ones((S_, S_)); m[int(.825 * S_):, int(.65 * S_):] = 0; n = n * m[..., None] + np.array([0, 0, 1.]) * (1 - m[..., None]); return n
