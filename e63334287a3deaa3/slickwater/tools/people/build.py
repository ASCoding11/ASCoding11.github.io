"""A whole person: a Rocketbox body (MIT) with its own head taken off at the collar, and a head made by head.py put on; one atlas.
    python -I build.py <kind> <Rocketbox Avatars folder> <out folder>      then: node pack.mjs <out folder>/<kind> <file.glb>
The body half of the work (binding to the game's 67 joints, weights) is Agent 00X's people.py, used as it is and not changed."""
import io, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); BT = os.path.join(HERE, '../../../blacktie/tools/chars')
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
from scipy.spatial import cKDTree
def even(lum, m):
    """skin put together from patches has straight steps where they meet, which no blur takes out: a median keeps a step, so what is divided by it has none"""
    k = max(1, lum.shape[0] // 512); on = m > .6; ix = ndimage.distance_transform_edt(~on, return_distances=False, return_indices=True); f = lum[ix[0], ix[1]][::k, ::k]; md = ndimage.median_filter(f, 13)
    if k > 1: md = np.asarray(Image.fromarray(md.astype(np.float32)).resize(lum.shape[1::-1], Image.BILINEAR))
    return np.where(m > .02, np.clip(lum / np.maximum(md, .05), .6, 1.4), lum)

def _bt(n):
    import importlib.util; sp = importlib.util.spec_from_file_location(n, os.path.join(BT, n + '.py')); m = importlib.util.module_from_spec(sp); sys.modules[n] = m; sp.loader.exec_module(m); return m
_mine = sys.modules.pop('cast', None); BC = _bt('cast'); fbx = _bt('fbx'); BP = _bt('people')
import mh, fit as FT_, skin as S, head as HD, hair as H
IDX, NAMES = BP.IDX, BP.NAMES; sm = HD.sm

def radius(P, T, o, d):
    """how far out from each point o, going along d, the last triangle is (nan where none)"""
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; e1, e2 = b - a, c - a; out = np.full(len(o), np.nan)
    for i in range(len(o)):
        h = np.cross(d[i], e2); k = (e1 * h).sum(1); ok = np.abs(k) > 1e-12; f = 1 / np.where(ok, k, 1); s = o[i] - a; u = f * (s * h).sum(1); q = np.cross(s, e1); v = f * (q @ d[i]); t = f * (e2 * q).sum(1); m = ok & (u >= -1e-4) & (v >= -1e-4) & (u + v <= 1.0001) & (t > .01) & (t < .085)
        if m.any(): out[i] = t[m].max()
    return out

unit3 = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)
def N_v(V, T): return mh.normals(V, T)

def build(kind, spec, root, outdir):
    folder = os.path.join(root, spec['src']); name = os.path.basename(folder); out = os.path.join(outdir, kind); os.makedirs(out, exist_ok=True); sc = fbx.Scene(os.path.join(folder, 'Export', name + '.fbx')); hi = [i for i in sc.models() if sc.obj[i].props[2] == 'Mesh' and 'hipoly' in sc.name(i)][0]; me = sc.mesh(hi)
    V, NM, W, P, turn = BP.bind(sc, me); jid, wgt = BP.weights(me, len(V)); off = P[IDX['foot_l']][1] - .1; P = P - [0, off, 0] if abs(off) > .4 else P      # (one body's bones float a metre over it)
    P, W = BP.finish(P, W, V, jid, wgt); N = (NM @ me['N'].T).T; N /= np.linalg.norm(N, axis=1, keepdims=True); eye = np.zeros(len(V))
    for b, w in me['W'].items():
        if BP.bare(b) in ('LEye', 'REye'): np.add.at(eye, w['ix'], w['w'])
    part = lambda m: m.split('_', 1)[1].lower().replace('head', 'head') if not m.lower().endswith('head') else 'head'; skip = set(spec.get('skip', [])) | {'opacity', 'helmet'}; mats = [(i, m, part(m)) for i, m in enumerate(me['mats']) if part(m) not in skip]
    # ---- the head: made, scaled so its eyes are as far apart as this body's, and put with them where the body had them
    spec = dict(spec); hx = spec.get('hairc', '#241a14').lstrip('#'); spec.setdefault('scalp', tuple(S.lin(np.array([int(hx[i:i + 2], 16) for i in (0, 2, 4)], float)) * .8)); 
    import groom; hs_ = spec.get('hair'); hs_ = {**groom.STYLES[hs_], 'kind': hs_} if isinstance(hs_, str) else {**groom.STYLES[hs_['like']], **hs_, 'kind': hs_['like']} if hs_ else {}; spec['paint'] = {'comb': hs_.get('comb'), 'knoty': hs_.get('knoty', .012), **spec.get('paint', {})}
    fV, obs, a = FT_.cached(spec['face']); HS = spec.get('hs', 1024); h = HD.make(fV, obs, a, spec, HS); e_rb = V[eye > .5]; el, er = e_rb[e_rb[:, 0] > 0].mean(0), e_rb[e_rb[:, 0] < 0].mean(0); em = (h['eyes'][0] + h['eyes'][1]) / 2; ipd = abs(h['eyes'][0][0] - h['eyes'][1][0]); L = h['L']
    k = spec.get('headscale', 1.0) * (.112 if a['gender'] == 'man' else .106) / np.linalg.norm((L[33] + L[263]) / 2 - L[152]); at = (el + er) / 2 + np.array(spec.get('headat', (0, 0, 0))); put = lambda X: (X - em) * k + at
    hp = put(h['pos']); L = put(L); nk, hd = P[IDX['neck_01']], P[IDX['Head']]
    hi_ = [t for t in mats if t[2] == 'head'][0][0]; T = me['tris']; vt = me['vert']; ht = vt[T[me['tmat'] == hi_]]; cut = nk[1] + spec.get('cut', .024)
    kt_ = T[me['tmat'] == hi_]
    # (only the piece with the chin on it: the rest is the old head's hair)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    w_ = vt[kt_]; _, pi = np.unique(np.round(V, 4), axis=0, return_inverse=True); g_ = pi.reshape(-1)[w_]; n_ = g_.max() + 1; _, lab = connected_components(coo_matrix((np.ones(len(g_) * 2), (np.r_[g_[:, 0], g_[:, 0]], np.r_[g_[:, 1], g_[:, 2]])), (n_, n_)), directed=False); skinp = ~np.isin(w_, np.nonzero(eye > .1)[0]).any(1); cd = np.linalg.norm(V[w_].mean(1) - (L[152] + [0, 0, -.005]), axis=1); cd[~skinp] = 9; kt_ = kt_[lab[g_[:, 0]] == lab[g_[cd.argmin(), 0]]]
    if (V[vt[kt_]][:, :, 1].min(1) > cut - .02).all(): kt_ = T[me['tmat'] == hi_]      # (the face is a piece of its own, without the neck)
    ht = vt[kt_]
    # ---- the neck: its lower part takes the shape of the body's own neck, so that it goes into the collar and meets the chest
    ax = hd - nk; ax /= np.linalg.norm(ax); rel = hp - nk; tt = rel @ ax; r_ = rel - tt[:, None] * ax; rr = np.linalg.norm(r_, axis=1); d = r_ / np.maximum(rr, 1e-6)[:, None]; nh = h['nhead']; cand = np.nonzero((np.arange(len(hp)) < nh) & (hp[:, 1] < L[152][1] + .06) & (hp[:, 1] > cut - .06))[0]; seen = ht[(V[ht][:, :, 1].min(1) > cut - .12)]
    _, u1, iv = np.unique(np.round(hp[cand], 5), axis=0, return_index=True, return_inverse=True); R = radius(V, seen, nk + tt[cand[u1], None] * ax, d[cand[u1]])[iv.reshape(-1)]; 
    R = np.where((d[cand, 2] < .2) & (R > spec.get('nape', .072)), np.nan, R); R = np.where((d[cand, 2] < .35) & bool(spec.get('slim')), np.minimum(R, rr[cand] + .003), R); known = ~np.isnan(R); th = np.arctan2(d[cand] @ [1, 0, 0], d[cand] @ [0, 0, 1]); kq = np.c_[np.cos(th) * .06, np.sin(th) * .06, tt[cand]]; low = rr[cand] < .085; dk, ik = cKDTree(kq[known]).query(kq, 4); q_ = 1 / (dk + 1e-3) ** 2; R = np.where(known, R, (R[known][ik] * q_).sum(1) / q_.sum(1) - .002); w = np.zeros(len(hp)); top = cut + .05; ww = 1 - sm(hp[cand, 1], cut + .008, top); jaw = 1 - sm(rr[cand] - R, .010, .034); w[cand] = np.where(np.isnan(R), 0, ww * np.where(hp[cand, 1] < cut + .008, 1, jaw)); R0 = np.zeros(len(hp)); R0[cand] = np.nan_to_num(R)
    hp = hp + d * ((R0 + .0009 - rr) * w)[:, None]
    # at the back the body's old hair may have stood in for its neck: wherever the new one would come out through the shirt or the skin of the back, it stays inside
    bi_ = [t for t in mats if t[2] == 'body'][0][0]; bt = vt[T[me['tmat'] == bi_]]; bt = bt[(V[bt][:, :, 1].min(1) > cut - .14) & (np.abs(V[bt][:, :, 0]).max(1) < .2)]; rel = hp - nk; t2 = rel @ ax; r2 = rel - t2[:, None] * ax; q2 = np.linalg.norm(r2, axis=1); bk = np.nonzero((np.arange(len(hp)) < nh) & (hp[:, 1] < cut + .06) & (hp[:, 1] > cut - .06) & (d[:, 2] < .25))[0]
    Rb = radius(V, bt, nk + t2[bk, None] * ax, r2[bk] / np.maximum(q2[bk], 1e-6)[:, None]); out_ = ~np.isnan(Rb) & (q2[bk] > Rb - .004); hp[bk[out_]] -= (r2[bk[out_]] / q2[bk[out_], None]) * (q2[bk[out_]] - Rb[out_] + .004)[:, None]; print('neck kept in at', out_.sum(), 'of', len(bk)); lost = np.zeros(len(hp), bool)
    if spec.get('slim') and not spec.get('yoke'): lost[bk[~np.isnan(Rb) & (hp[bk, 1] < cut + .012)]] = True       # (under the clothes there is no neck: nothing to come through when the back bends)
    keepv = np.ones(len(hp), bool); keepv[:nh] = hp[:nh, 1] > cut - .050; sh = np.abs(hp[:nh, 0]) > .1; keepv[:nh] &= ~sh; far_ = np.zeros(len(hp), bool); far_[cand] = ((rr[cand] - R > .03) & (hp[cand, 1] < cut + .012)) | ((rr[cand] - R > .022) & (d[cand, 2] < .3) & (hp[cand, 1] < cut + .075) & (rr[cand] > .06)); keepv &= ~far_; print('neck: far', int(far_.sum()), 'back of it', int((far_ & (d[:, 2] < 0)).sum())); keepv |= bool(spec.get('yoke')) & (d[:, 2] < .3) & (np.abs(hp[:, 0]) < .075) & (hp[:, 1] > cut - .06) & (np.arange(len(hp)) < nh); ht_ = h['tri'][keepv[h['tri']].all(1)]; ht_ = ht_[~lost[ht_].all(1)]
    hn = h['nrm'].copy(); nn = mh.normals(hp[:nh], ht_[(ht_ < nh).all(1)]); _, inv = np.unique(np.round(hp[:nh], 5), axis=0, return_inverse=True); inv = inv.reshape(-1); s = np.zeros((inv.max() + 1, 3)); np.add.at(s, inv, nn); s = s[inv]; s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9); hn[:nh] = np.where((w[:nh] > .001)[:, None], s, hn[:nh])
    # weights: the head bone, the neck bone below the jaw, and at the bottom just what the body's own skin has there
    own = np.unique(seen); kt = cKDTree(V[own]); dd, ii = kt.query(hp[:nh], 3); JW = np.zeros((len(hp), 67)); JW[:, IDX['Head']] = 1; rb = np.zeros((nh, 67)); q = 1 / (dd + 1e-4)
    for j in range(3): np.add.at(rb, (np.arange(nh)[:, None], jid[own[ii[:, j]]]), wgt[own[ii[:, j]]] * q[:, j:j + 1])
    if spec.get('slim'):
        bo = np.unique(bt); db, ib_ = cKDTree(V[bo]).query(hp[:nh], 3); r3 = np.zeros((nh, 67)); q = 1 / (db + 1e-4)
        for j in range(3): np.add.at(r3, (np.arange(nh)[:, None], jid[bo[ib_[:, j]]]), wgt[bo[ib_[:, j]]] * q[:, j:j + 1])
        rb = np.where((hp[:nh, 2] < nk[2] + .01)[:, None], r3, rb)
    rb /= rb.sum(1, keepdims=True); up = sm(hp[:nh, 1] + .35 * np.clip(hd[2] + .02 - hp[:nh, 2], 0, .06), cut + .0, hd[1] + .012) if 1 else 0; mid = np.zeros((nh, 67)); mid[:, IDX['Head']] = up; mid[:, IDX['neck_01']] = 1 - up; lw = 1 - sm(hp[:nh, 1], cut, cut + .02); JW[:nh] = mid * (1 - lw[:, None]) + rb * lw[:, None]
    nb = unit3(sum(N_v(V, seen)[own[ii[:, j]]] for j in range(3))); ln = lw * np.clip((nb * d[:nh]).sum(1) * 2, 0, 1); hn[:nh] = unit3(hn[:nh] * (1 - ln[:, None]) + nb * ln[:, None]); bad = ((hn[:nh] * d[:nh]).sum(1) < 0) & (hp[:nh, 1] < cut + .06) & (d[:nh, 2] < .25) & (rr[:nh] > .02); hn[:nh][bad] = d[:nh][bad]
    tj = np.argsort(-JW, 1)[:, :4]; tw = np.take_along_axis(JW, tj, 1); tw[tw < .004] = 0; tw /= tw.sum(1, keepdims=True); tj = np.where(tw > 0, tj, 0)
    # ---- the pictures
    td = os.path.join(folder, 'Textures'); files = {f.lower(): os.path.join(td, f) for f in os.listdir(td)}
    def find(m, what):
        m = m.lower().replace('equpiment', 'equipment'); q = m.split('_'); c = sorted((f for f in files if f.startswith(m + '_' + what)), key=len) or (sorted(f for f in files if f.startswith('%s_%s_%s_%s' % (q[0], q[2], what, q[1]))) if len(q) == 3 else [])       # (f110_A_head: f110_head_color_a)
        return files[c[0]] if c else None
    BS = spec.get('bs', 1024); EX = 256 * BS // 1024; full = {}
    mats = [t for t in mats if find(t[1], 'color') or print('no picture for', t[1])]
    for i, m, p in mats:
        c = np.asarray(Image.open(find(m, 'color')).convert('RGBA')).astype(np.float32)
        for op in spec.get('ops', {}).get(p, []): c = op(c)
        full[p] = c
    kept = kt_[(V[vt[kt_]][:, :, 1] < cut + .006).all(1) & (V[vt[kt_]][:, :, 2].mean(1) > nk[2] - .062) & ((V[vt[kt_]][:, :, 2].mean(1) > nk[2] - .02) | (V[vt[kt_]][:, :, 1].mean(1) > cut - .012) | bool(spec.get('backless')))]; un = me['UV'][kept] if len(kept) else np.zeros((1, 3, 2)); u0, u1 = un.reshape(-1, 2).min(0) - .004, un.reshape(-1, 2).max(0) + .004
    extra = [p for _, _, p in mats if p not in ('body', 'head')]; AW, AH = BS + HS, max(BS, HS) + EX; under = HS + EX <= BS and len(extra) * 2 < 2; AH = BS if under else AH; atlas = np.zeros((AH, AW, 3), np.float32) + 90; nrm = np.zeros((AH // 2, AW // 2, 3), np.uint8); nrm[...] = (128, 128, 255); rects = {'body': (0, 0, BS, BS), 'head': (BS, HS, EX, EX) if under else (0, BS, EX, EX)}
    for n_, p in enumerate(extra): rects[p] = (EX * (1 + 2 * n_), BS, EX, EX)
    # skin on the body: found by its colour and by which bones move it (the foot of a deep neckline, 'vneck', goes with the chest's), and brought to the face's own colour
    hc = full['head']; Hh = hc.shape[0]; f0 = np.median(hc[int(Hh * .33):int(Hh * .37), int(Hh * .42):int(Hh * .58), :3].reshape(-1, 3), 0); fc = f0 / f0.sum(); bones = ('hand', 'lowerarm', 'thumb', 'index', 'middle', 'ring', 'pinky', 'neck', 'Head') + (('calf', 'thigh', 'upperarm', 'spine_03', 'clavicle', 'foot') if spec.get('bare') else ()); bj = np.array([any(n.startswith(b) for b in bones) for n in NAMES]); hw = (bj[jid] * wgt).sum(1); hw = np.maximum(hw, (np.abs(V[:, 0]) < .085) * (V[:, 1] > nk[1] - .30) * (V[:, 1] < nk[1] + .05) * (V[:, 2] > nk[2])) if spec.get('vneck') else hw; skins = {}; near = {}; ref = []
    for p in ('body', 'head'):
        i = [t for t in mats if t[2] == p][0][0]; t = T[me['tmat'] == i]; c = full[p]; hh, wh = c.shape[:2]; sc_ = 512; uv = me['UV'][t].reshape(-1, 2); X = np.c_[uv[:, 0] % 1.0001 * sc_, (1 - uv[:, 1] % 1.0001) * sc_, np.zeros(len(uv))]; ib, bc, _ = mh.raster(X, np.arange(len(uv)).reshape(-1, 3), sc_, sc_); g = np.zeros((sc_, sc_)); mm = ib >= 0; g[mm] = (hw[vt[t][ib[mm]]] * bc[mm]).sum(1); g = ndimage.maximum_filter(g, 5); yy = np.zeros((sc_, sc_)); yy[mm] = (V[vt[t][ib[mm]]][:, :, 1] * bc[mm]).sum(1); ix_ = ndimage.distance_transform_edt(~mm, return_distances=False, return_indices=True); near[p] = sm(yy[ix_[0], ix_[1]], cut - .085, cut - .012)
        cs = np.asarray(Image.fromarray(c[..., :3].astype(np.uint8)).resize((sc_, sc_), Image.BOX)).astype(float); l = cs.sum(2) + 1e-3; dc = np.abs(ndimage.uniform_filter(cs, (5, 5, 0)) / ndimage.uniform_filter(l, 5)[..., None] - fc).sum(2); m = sm(g, .3, .5) * (1 - sm(dc, .06, .13)) * sm(l / f0.sum(), .22, .4); m = ndimage.gaussian_filter(ndimage.minimum_filter(ndimage.maximum_filter(m, 7), 5), 1.2); skins[p] = np.clip(m, 0, 1)
        if p == 'head':
            skins[p] = np.ones_like(m); nb_ = (V[vt[t]][:, :, 1] < cut + .012).all(1) & (V[vt[t]][:, :, 1] > cut - .045).all(1); nq = np.zeros((sc_, sc_), bool); nq[mm] = nb_[ib[mm]]
            if nq.sum() > 80: ref.append(S.lin(cs[nq])); continue
        ref.append(S.lin(cs[(m > .8) & (l / f0.sum() > .6)]))
    ref_ = [np.median(x, 0) if len(x) > 60 else None for x in ref]; goal = h['cheek'] * np.array(S.NECK)
    for p, rf in zip(('body', 'head'), ref_):
        if rf is None: continue
        c = full[p]; m = np.asarray(Image.fromarray((skins[p] * 255).astype(np.uint8)).resize(c.shape[1::-1], Image.BICUBIC)) / 255.; x = S.lin(c[..., :3]); g = (rf @ [.3, .6, .1]); lum = (x @ [.3, .6, .1]) / g; nr_ = np.asarray(Image.fromarray((near[p] * 255).astype(np.uint8)).resize(c.shape[1::-1], Image.BICUBIC)) / 255.; sg_ = c.shape[0] / 90; ml = np.maximum(ndimage.gaussian_filter(m, sg_), 1e-3); lo_ = np.maximum(ndimage.gaussian_filter(lum * m, sg_) / ml, .05); lum = np.maximum(lum, .02) / lo_ ** (.35 + .65 * nr_); lum = even(lum, m)      # the source's own broad shading goes, most of all where it meets the new neck
        new = goal * lum[..., None] ** .85 * (np.maximum(x, 1e-4) / np.maximum((x @ [.3, .6, .1])[..., None], 1e-4) / (rf / g)) ** (.35 * (1 - nr_[..., None])); c[..., :3] = S.srgb(x * (1 - m[..., None]) + new * m[..., None])
    # the back of the neck still has the old hair painted on it: plain skin there
    kb = kept[V[vt[kept]][:, :, 2].mean(1) < nk[2] + .012] if len(kept) else kept
    if len(kb):
        c = full['head']; hh, wh = c.shape[:2]; uv = me['UV'][kb].reshape(-1, 2); X = np.c_[uv[:, 0] % 1.0001 * wh, (1 - uv[:, 1] % 1.0001) * hh, np.zeros(len(uv))]; ib, _, _ = mh.raster(X, np.arange(len(uv)).reshape(-1, 3), wh, hh); m = ndimage.gaussian_filter(ndimage.maximum_filter((ib >= 0).astype(float), 9), 4)[..., None]; c[..., :3] = c[..., :3] * (1 - m) + S.srgb((goal * np.exp(ndimage.gaussian_filter(np.random.default_rng(2).normal(0, .12, (hh, wh)), 1.2))[..., None])) * m
    # where a shirt ends under its collar the old hair hid a gap: from that edge a strip goes up behind the collar, in the shirt's own colour
    def tuck(t, au_):
        if not spec.get('slim'): return []
        w_ = np.unique(np.round(V, 4), axis=0, return_inverse=True)[1].reshape(-1)[vt[t]]; ed = set(); [ed.add((int(f[a_]), int(f[(a_ + 1) % 3]))) for f in w_ for a_ in range(3)]; Y = V[vt[t]].reshape(-1, 3); Y = Y[(np.abs(Y[:, 0]) < .1) & (Y[:, 2] < nk[2] + .01) & (Y[:, 1] > nk[1] - .10)]; out = []; ax_ = nk[2] + .01
        def up(x):
            q_ = Y[(np.abs(Y[:, 0] - x[0]) < .022) & (Y[:, 1] > x[1] + .004) & (Y[:, 1] < x[1] + .055)]
            if not len(q_): return None
            h_ = q_[:, 1].min() - x[1] + .012; return x + np.array([-x[0] * .8 * h_, h_, (ax_ - x[2]) * 3.5 * h_ * .5])
        for f in range(len(t)):
            for a_ in range(3):
                i_, j_ = a_, (a_ + 1) % 3
                if (int(w_[f, j_]), int(w_[f, i_])) in ed: continue
                x, y = V[vt[t[f, i_]]], V[vt[t[f, j_]]]
                if max(abs(x[0]), abs(y[0])) > (.12 if spec.get('yoke') else .075) or max(x[2], y[2]) > nk[2] - (.0 if spec.get('yoke') else .015) or min(x[1], y[1]) < nk[1] - (.14 if spec.get('yoke') else .09): continue
                x2, y2 = up(x), up(y)
                if spec.get('yoke') and max(x[1], y[1]) < nk[1] - .03 and min(abs(x[0]), abs(y[0])) < .06: x2 = None
                elif spec.get('yoke') and x2 is not None and max(abs(x[0]), abs(y[0])) > .06: continue
                if x2 is None or y2 is None:
                    # (nothing above it: a T-shirt cut low at the back. Skin goes on from its edge to the neck)
                    if spec.get('yoke'): to = lambda q: (lambda c_: c_ + (lambda v_: v_ / max(np.linalg.norm(v_), 1e-6) * .040)(np.array([q[0], 0, q[2] - c_[2]])))(nk + ax * (cut + .02 - nk[1])); x2, y2 = to(x), to(y); out += [(np.array([y - [0, .004, -.003], x - [0, .004, -.003], x2]), None, f), (np.array([y - [0, .004, -.003], x2, y2]), None, f)]
                    continue
                out += [(np.array([y, x, x2]), (j_, i_, i_), f), (np.array([y, x2, y2]), (j_, i_, j_), f)]
        if out: print('tucked', len(out) // 2)
        return out
    # scraps of the body's own long hair that lay on its shoulders: a few triangles on their own beside or behind the neck
    def scraps(t):
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        if not len(t): return t
        w_ = np.unique(np.round(V, 4), axis=0, return_inverse=True)[1].reshape(-1)[vt[t]]; l_ = connected_components(coo_matrix((np.ones(len(w_) * 2), (np.r_[w_[:, 0], w_[:, 1]], np.r_[w_[:, 1], w_[:, 2]])), (len(V),) * 2), False)[1][w_[:, 0]]; y_ = V[vt[t]]; ok = np.ones(len(t), bool)
        for c0 in np.unique(l_):
            q_ = l_ == c0
            if q_.sum() < 12 and y_[q_][..., 2].max() < nk[2] + .03 and y_[q_][..., 1].min() > nk[1] - .16: ok[q_] = False; print('scrap of', q_.sum())
        return t[ok]
    def region(i, p):
        t = T[me['tmat'] == i]
        if p == 'body':                                                          # drop: badges and the like, by where they are on the picture (x0, y0, x1, y1 from the top left)
            q_ = me['UV'][t]; c_ = np.c_[q_[:, :, 0].mean(1) % 1, 1 - q_[:, :, 1].mean(1) % 1]
            for x0, y0, x1, y1 in spec.get('drop', []): k_ = ~((c_[:, 0] > x0) & (c_[:, 0] < x1) & (c_[:, 1] > y0) & (c_[:, 1] < y1)); t, c_ = t[k_], c_[k_]
        return scraps(kept if p == 'head' else t)
    # holes the maker left under the old hair, at the back of the collar: closed with a fan
    def patch(t, uvt):
        w_ = np.unique(np.round(V, 4), axis=0, return_inverse=True)[1].reshape(-1)[vt[t]]; ed = {}
        for f in range(len(t)):
            for a_ in range(3): ed[(w_[f, a_], w_[f, (a_ + 1) % 3])] = (f, a_)
        nx = {b_: (a_, ed[(a_, b_)]) for a_, b_ in ed if (b_, a_) not in ed}; seen_, out = set(), []
        ways = {}
        for a_, b_ in ed:
            if (b_, a_) not in ed: ways.setdefault(b_, []).append((a_, ed[(a_, b_)]))
        for s0 in [q for q in ways if len(ways[q]) > 1]:                          # (a rim that touches itself: from the point where it does, each way round is a hole of its own)
            for x, e0 in ways[s0]:
                loop = [e0]; go = {s0}
                while x != s0 and x in nx and x not in go and len(loop) < 30: go.add(x); loop.append(nx[x][1]); x = nx[x][0]
                if x != s0 or not 3 <= len(loop) <= 26: continue
                cs = [t[f][(a_ + 1) % 3] for f, a_ in loop]; X = V[vt[cs]]
                if np.abs(X[:, 0]).max() < .12 and X[:, 2].max() < nk[2] - .02 and X[:, 1].min() > nk[1] - .22 and np.ptp(X[:, 1]) < .16: out.append(cs); seen_.update(go)
        for s0 in list(nx):
            loop, x = [], s0
            while x in nx and x not in seen_ and len(loop) < 60: seen_.add(x); loop.append(nx[x][1]); x = nx[x][0]
            if os.environ.get('HOLES') and loop: X = V[vt[[t[f][(a_ + 1) % 3] for f, a_ in loop]]]; print('hole', len(loop), x == s0, X.min(0).round(3), X.max(0).round(3), nk.round(3))
            if x != s0 or not 3 <= len(loop) <= 26: continue
            cs = [t[f][(a_ + 1) % 3] for f, a_ in loop]; X = V[vt[cs]]
            if np.abs(X[:, 0]).max() < .12 and X[:, 2].max() < nk[2] - .02 and X[:, 1].min() > nk[1] - .22 and np.ptp(X[:, 1]) < .16: out.append(cs)
        if spec.get('mend') and not out:                                          # a bite out of the collar's own edge: the edge there, taken round its middle
            cs = {int(w_[f, a_]): t[f][a_] for f, a_ in [nx[x][1] for x in nx]}; cs = [q for q in cs.values() if abs(V[vt[q]][0]) < .085 and V[vt[q]][2] < nk[2] - .03 and nk[1] - .16 < V[vt[q]][1] < cut + .02]
            if len(cs) > 3: X = V[vt[cs]]; m_ = X.mean(0); cs = [cs[q] for q in np.argsort(np.arctan2(X[:, 1] - m_[1], X[:, 0] - m_[0]))]; print('mend', np.round(X, 3).tolist()); out.append(cs)
        return out
    parts = []
    for i, m, p in mats:
        x, y, wd, hg = rects[p]; t = region(i, p)
        if not len(t): continue
        uv = me['UV'][t]; im = Image.fromarray(np.clip(full[p][..., :3], 0, 255).astype(np.uint8)); im = BP.pad(im, uv); nf = find(m, 'normal'); ni = BP.pad(Image.open(nf).convert('RGB'), uv) if nf else None; u2 = uv.copy(); u2[..., 1] = 1 - u2[..., 1]
        if p == 'head': box = (u0[0], 1 - u1[1], u1[0], 1 - u0[1]); cr = lambda im: im.crop([int(round(box[0] * im.size[0])), int(round(box[1] * im.size[1])), int(round(box[2] * im.size[0])), int(round(box[3] * im.size[1]))]); im = cr(im); ni = cr(ni) if ni else None; u2 = (u2 - [box[0], box[1]]) / [box[2] - box[0], box[3] - box[1]]
        im = im.resize((wd, hg), Image.LANCZOS)
        if wd < 2048: im = im.filter(ImageFilter.UnsharpMask(0.8, 40, 0))
        atlas[y:y + hg, x:x + wd] = np.asarray(im)
        if ni: nrm[y // 2:(y + hg) // 2, x // 2:(x + wd) // 2] = np.asarray(ni.resize((wd // 2, hg // 2), Image.LANCZOS))
        c = t.reshape(-1); vv = vt[c]; sk = np.zeros(len(vv))
        if p in skins: g = skins[p]; q2 = me['UV'][c]; sk = g[np.clip(((1 - q2[:, 1]) * 512).astype(int), 0, 511), np.clip((q2[:, 0] * 512).astype(int), 0, 511)]
        f = find(m, 'specular'); gl = np.zeros(len(vv)); q2 = me['UV'][c]
        if f: sp = BP.lum(np.asarray(Image.open(f).convert('RGB').resize((256, 256), Image.BOX)).astype(np.float32)); gl = sp[np.clip(((1 - q2[:, 1]) * 256).astype(int), 0, 255), np.clip((q2[:, 0] * 256).astype(int), 0, 255)] / 255
        tint = (sk < .5) * (p == 'body') * spec.get('tintable', 1.0); au = np.c_[(x + np.clip(u2.reshape(-1, 2)[:, 0], .003, .997) * wd) / AW, (y + np.clip(u2.reshape(-1, 2)[:, 1], .003, .997) * hg) / AH]
        if p == 'body':
            for X3, wh_, f in tuck(t, None):
                if wh_ is None:
                    kn_ = np.abs(hp[:nh] - (nk + [0, cut + .03 - nk[1], -.05])).sum(1).argmin(); n3 = np.cross(X3[1] - X3[0], X3[2] - X3[0]); n3 /= max(np.linalg.norm(n3), 1e-9); uq = np.array([(BS + h['uv'][kn_, 0] * HS) / AW, h['uv'][kn_, 1] * HS / AH]); c_ = (len(t) and f * 3)
                    if n3[2] > 0: X3 = X3[::-1]; n3 = -n3
                    parts.append(dict(pos=X3, nrm=unit3(np.c_[X3[:, 0] * 4, np.full(3, .42), np.full(3, -.85)]), uv=np.repeat(uq[None], 3, 0), mat=np.repeat([[1., .22, 0, 0]], 3, 0), jnt=np.repeat(jid[vv[c_]][None], 3, 0), wgt=np.repeat(wgt[vv[c_]][None], 3, 0))); continue
                o_ = np.array([f * 3 + q for q in wh_]); n3 = np.cross(X3[1] - X3[0], X3[2] - X3[0]); n3 /= max(np.linalg.norm(n3), 1e-9)
                for X_, o3_, n_3 in ((X3, o_, n3), (X3[::-1], o_[::-1], -n3)): parts.append(dict(pos=X_, nrm=np.repeat(n_3[None], 3, 0), uv=au[o3_], mat=np.c_[sk[o3_], np.full(3, .1), np.zeros(3), np.full(3, 1. * spec.get('tintable', 1.0))], jnt=jid[vv[o3_]], wgt=wgt[vv[o3_]]))
            for cs in patch(t, None):
                cs = np.array(cs); at_ = {int(k2): n for n, k2 in enumerate(c)}; sel = np.array([at_[int(q2)] for q2 in cs]); mid_ = V[vt[cs]].mean(0); n_ = len(cs); cu = au[sel]; best = np.median(cu, 0); cu = cu[np.abs(cu - best).sum(1).argmin()]
                o3 = np.stack([np.arange(n_), (np.arange(n_) + 1) % n_], 1); P3 = np.stack([V[vt[cs[o3[:, 0]]]], V[vt[cs[o3[:, 1]]]], np.repeat(mid_[None], n_, 0)], 1); nn3 = np.cross(P3[:, 1] - P3[:, 0], P3[:, 2] - P3[:, 0]).sum(0); nn3 /= np.linalg.norm(nn3); 
                if nn3[2] > 0: P3 = P3[:, ::-1]; o3 = o3[:, ::-1]
                j3 = np.stack([vt[cs[o3[:, 0]]], vt[cs[o3[:, 1]]], np.full(n_, vt[cs[0]])], 1) if nn3[2] <= 0 else np.stack([np.full(n_, vt[cs[0]]), vt[cs[o3[:, 0]]], vt[cs[o3[:, 1]]]], 1); print('closed a hole of', n_)
                parts.append(dict(pos=P3.reshape(-1, 3), nrm=np.repeat([[0, .25, -.97]], n_ * 3, 0), uv=np.repeat(cu[None], n_ * 3, 0), mat=np.repeat([[0, .1, 0, 1. * spec.get('tintable', 1.0)]], n_ * 3, 0), jnt=jid[j3.reshape(-1)], wgt=wgt[j3.reshape(-1)]))
        parts.append(dict(pos=V[vv], nrm=N[c], uv=au, mat=np.c_[sk, np.where(sk > .5, .22, np.clip(gl * 1.6, 0, 1)), np.zeros(len(vv)), np.where(sk > .5, 0, tint)], jnt=jid[vv], wgt=wgt[vv]))
    atlas[0:HS, BS:BS + HS] = S.srgb(h['tex']); nm = np.clip(h['nm'] * 127.5 + 127.5, 0, 255).astype(np.uint8); nrm[0:HS // 2, BS // 2:(BS + HS) // 2] = np.asarray(Image.fromarray(nm).resize((HS // 2, HS // 2), Image.LANCZOS))
    def weld(ps):
        c = {k2: np.concatenate([p[k2] for p in ps]) for k2 in ps[0]}; key = np.c_[np.round(c['pos'] * 1e5), np.round(c['uv'] * 32768), np.round(c['nrm'] * 100)].astype(np.int64); _, f, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); return {k2: v[f] for k2, v in c.items()}, inv.reshape(-1)
    body, bi = weld(parts); huv = np.c_[(BS + h['uv'][:, 0] * HS) / AW, h['uv'][:, 1] * HS / AH]; used = np.unique(ht_); re = np.full(len(hp), -1); re[used] = np.arange(len(used)); hm = h['mat'][used]
    head = dict(pos=hp[used], nrm=hn[used], uv=huv[used], mat=hm, jnt=tj[used], wgt=tw[used]); hidx = re[ht_].reshape(-1); mo = {n: (dp[used] * k * (1 - w[used])[:, None], dn[used] * (1 - w[used])[:, None]) for n, (dp, dn) in h['morphs'].items()}
    # the neck's lower edge gets a hem that hangs down inside the clothes: a collar that stands off the neck showed the street through the gap
    _, wl = np.unique(np.round(head['pos'], 5), axis=0, return_inverse=True); wl = wl.reshape(-1); tq = hidx.reshape(-1, 3); ed = np.concatenate([tq[:, [0, 1]], tq[:, [1, 2]], tq[:, [2, 0]]]); ek = np.sort(wl[ed], axis=1); _, ei, en = np.unique(ek[:, 0] * len(wl) + ek[:, 1], return_inverse=True, return_counts=True); ed = ed[(en[ei.reshape(-1)] == 1) & (ek[:, 0] != ek[:, 1])]
    ed = ed[(head['pos'][ed][:, :, 1] < cut + .035).all(1) & (used[ed] < nh).all(1)]; hv, hi2 = np.unique(ed, return_inverse=True); hi2 = hi2.reshape(-1, 2) + len(used); down = {k2: v[hv].copy() for k2, v in head.items()}; ri = down['pos'] - nk; ri[:, 1] = 0; down['pos'] = down['pos'] - [0, .035, 0] - ri / np.maximum(np.linalg.norm(ri, axis=1, keepdims=True), 1e-6) * .007
    hem = np.concatenate([np.c_[ed[:, 1], ed[:, 0], hi2[:, 0]], np.c_[ed[:, 1], hi2[:, 0], hi2[:, 1]]]).reshape(-1); head = {k2: np.concatenate([v, down[k2]]) for k2, v in head.items()}; hidx = np.concatenate([hidx, hem]); mo = {n: (np.concatenate([a_, a_[hv]]), np.concatenate([b_, b_[hv]])) for n, (a_, b_) in mo.items()}; print('hem', len(ed))
    meshes = [('Body', body, bi, None), ('Face', head, hidx, mo)]
    # what the far versions are cut from: the body with a plain head (no lashes, no teeth, no inside of the mouth)
    nT = ht_[(ht_ < nh).all(1) | (h['mat'][ht_][:, :, 2] > .5).all(1)]; far = [{k2: v[np.r_[re[nT].reshape(-1), hem]] for k2, v in head.items()}]; fb, fi = weld([{k2: v[bi] for k2, v in body.items()}] + far); meshes.append(('Far', fb, fi, None))
    g = groom.grow(h, {**hs_, 'like': 'buzz', 'lite': spec.get('lite')} if spec.get('hair') else None, put, a, body=((V - at) / k + em, N_v(V, vt[T])) if hs_.get('comb') == 'down' else None) if spec.get('hair') else None
    hairs = [('Hair', g)] + ([('HairT', g['more'])] if g.get('more') else []) if g else []
    for hn_, g in hairs:
        JH = np.zeros((len(g['pos']), 4), int); JH[:, 0] = IDX['Head']; WH = np.zeros((len(g['pos']), 4)); WH[:, 0] = 1
        dn_ = 1 - sm(g['pos'][:, 1], nk[1] - .10, nk[1] + .02) if g.get('long') else np.zeros(len(g['pos'])); JH[:, 1] = IDX['neck_01']; JH[:, 2] = IDX['spine_03']; b1 = 1 - sm(g['pos'][:, 1], hd[1] - .02, hd[1] + .06) if g.get('long') else dn_; WH[:, 2] = dn_; WH[:, 1] = b1 * (1 - dn_) * .8; WH[:, 0] = 1 - WH[:, 1] - WH[:, 2]
        hm_ = dict(pos=g['pos'], nrm=g['nrm'], uv=g['uv'], mat=g['mat'], jnt=JH, wgt=WH); meshes.append((hn_, hm_, g['idx'].reshape(-1), None)); i2 = g['idx2'].reshape(-1); us, iv2 = np.unique(i2, return_inverse=True); meshes.append((hn_ + '1', {k2: v[us] for k2, v in hm_.items()}, iv2.reshape(-1), None))
    J = []
    for j in range(67):
        p = BP.PAR[j]; R_, t = (W[j], P[j]) if p < 0 else (W[p].T @ W[j], W[p].T @ (P[j] - P[p])); M = np.eye(4); M[:3, :3] = W[j]; M[:3, 3] = P[j]; J.append({'name': NAMES[j], 'parent': int(p), 't': np.round(t, 6).tolist(), 'q': np.round(BP.quat(R_), 7).tolist(), 'ibm': np.linalg.inv(M).T.reshape(-1).astype('f4').tolist()})
    ev = (put(h['eyes'][0]) + put(h['eyes'][1])) / 2 - hd; man = {'tones': [round(float(q), 4) for q in [*(h['cheek'] * np.array([.95, .91, .90])), *h['paint']]], 'eyes': [round(abs(h['eyes'][0][0] - h['eyes'][1][0]) * k / 2, 4), round(float(ev[1]), 4), round(float(ev[2]), 4)], 'kind': kind, 'height': round(float(hp[:, 1].max()), 4), 'joints': J, 'meshes': [], 'hairU': spec.get('hairc', '#241a14') if hairs else None, 'fur': hairs[0][1].get('fur') if hairs else None, 'lite': spec.get('lite', 0), 'src': name, 'face': spec['face']}
    with open(os.path.join(out, 'raw.bin'), 'wb') as f:
        def w4(x, ty): o = f.tell(); f.write(np.ascontiguousarray(x).astype(ty).tobytes()); return o
        for nme, m, ix, mo in meshes:
            e = {'name': nme, 'n': len(m['pos']), 'tris': len(ix) // 3, 'at': {k2: w4(m[k2], ty) for k2, ty in (('pos', 'f4'), ('nrm', 'f4'), ('uv', 'f4'), ('mat', 'f4'), ('jnt', 'u4'), ('wgt', 'f4'))}}; e['at']['idx'] = w4(ix, 'u4')
            if mo: e['morphs'] = [{'name': n, 'pos': w4(dp, 'f4'), 'nrm': w4(dn, 'f4')} for n, (dp, dn) in mo.items()]
            man['meshes'].append(e)
    Image.fromarray(np.clip(atlas, 0, 255).astype(np.uint8)).save(os.path.join(out, 'color.webp'), quality=spec.get('q', 84), method=6); Image.fromarray(nrm).save(os.path.join(out, 'normal.webp'), quality=80, method=6); json.dump(man, open(os.path.join(out, 'raw.json'), 'w'))
    print(kind, name, 'head scale %.3f' % k, 'cut %.3f' % cut, 'atlas', AW, AH, [(m['name'], m['n'], m['tris']) for m in man['meshes']], 'webp %d + %d KB' % (os.path.getsize(out + '/color.webp') // 1024, os.path.getsize(out + '/normal.webp') // 1024)); return man

if __name__ == '__main__':
    import who as PC
    build(sys.argv[1], PC.CAST[sys.argv[1]], sys.argv[2], sys.argv[3])
    import coat; print('coat', coat.coat(sys.argv[3] + '/' + sys.argv[1]))
