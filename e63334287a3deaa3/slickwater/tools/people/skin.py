"""The head's own map and its skin: a photograph laid onto the fitted head.

layout()            the head's texture map: MakeHuman's head piece turned upright and squeezed so the face gets most of the picture, the neck as
                    a strip below it, and small squares for the eye and the teeth
paint(V, obs, a..)  the skin: the front photograph where the face looks at the camera, MakeHuman's scanned skin (CC0) brought to the same colour
                    where it doesn't, the photograph's own light taken out as far as it can be, hair masked off"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.interpolate import PchipInterpolator
import mh, fit as FT_
from fit import V0, F, FT, UV, G, FACES
SEG = os.environ.get('SEG_TASK', FACES + '/selfie_multiclass_256x256.tflite')
XA = mh.MH + '/x/'
STRIP = 0.17                                            # the bottom of the picture: neck, eye, mouth
EYE, TEETH, GUM = (0.66, 0.835, 0.155), (0.825, 0.835, 0.17, 0.08), (0.825, 0.92, 0.17, 0.075)      # (x, y down, size) fractions
_seg = None
def segment(rgb):
    """per pixel: 0 background 1 hair 2 body skin 3 face skin 4 clothes 5 other, as six soft masks"""
    global _seg
    import mediapipe as mp; from mediapipe.tasks.python import vision, BaseOptions
    if _seg is None: _seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(base_options=BaseOptions(model_asset_path=SEG), output_confidence_masks=True))
    r = _seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))); return np.stack([m.numpy_view().reshape(rgb.shape[:2]) for m in r.confidence_masks], -1)

def layout():
    """returns the head's quads (vertex numbers), each corner's place in the picture (0..1, y down) and what each quad is: 0 head, 1 neck, 2 mouth"""
    b = np.nonzero(G == 'body')[0]; c = UV[FT[b]].mean(1); head = (c[:, 0] > .64) & (c[:, 1] > .148) & (c[:, 1] < .82); y = V0[F[b]][:, :, 1]
    # (the shoulder of the body's own piece also reaches past .64: the head's piece is told by height and closeness to the middle)
    head &= (y.min(1) > 0.60) & (np.abs(V0[F[b]][:, :, 0]).max(1) < 0.12); mouth = (c[:, 0] > .757) & (c[:, 1] < .137) & (y.min(1) > 0.6)
    neck = ~head & ~mouth & (y.min(1) > 0.555) & (np.abs(V0[F[b]][:, :, 0]).max(1) < 0.115)
    q = np.concatenate([b[head], b[neck], b[mouth]]); kind = np.r_[np.zeros(head.sum(), int), np.ones(neck.sum(), int), np.full(mouth.sum(), 2)]
    uv = np.zeros((len(q), 4, 2)); u0 = UV[FT[q]]
    s, t = (u0[..., 1] - .149) / .669, (u0[..., 0] - .641) / .353                        # turned upright: s across, t down
    fx = PchipInterpolator([0, .12, .24, .30, .36, .5, .64, .70, .76, .88, 1], [0, .055, .125, .195, .27, .5, .73, .805, .875, .945, 1]); fy = PchipInterpolator([0, .2, .42, .5, .80, .9, 1], [0, .10, .27, .37, .83, .93, 1])
    k = kind == 0; uv[k, :, 0] = .004 + .992 * fx(np.clip(s[k], 0, 1)); uv[k, :, 1] = .003 + (1 - STRIP - .008) * fy(np.clip(t[k], 0, 1))
    k = kind == 1; X = V0[F[q[k]]]; cz = 0.045; th = np.arctan2(X[..., 0], X[..., 2] - cz); th = np.where((np.ptp(th, axis=1) > np.pi)[:, None] & (th < 0), th + 2 * np.pi, th)
    uv[k, :, 0] = .01 + .63 * (th + np.pi) / (2 * np.pi) ; uv[k, :, 0] = np.clip(uv[k, :, 0], .004, .648); uv[k, :, 1] = 1 - .006 - (STRIP - .02) * np.clip((X[..., 1] - 0.55) / 0.125, 0, 1)
    k = kind == 2; uv[k, :, 0] = GUM[0] + GUM[2] * (.1 + .8 * np.clip((V0[F[q[k]]][..., 0] + .03) / .06, 0, 1)); uv[k, :, 1] = GUM[1] + GUM[3] * (.1 + .8 * np.clip((V0[F[q[k]]][..., 2] - .05) / .1, 0, 1))
    return F[q], uv, kind, q

def lin(a): a = np.clip(a / 255, 0, 1); return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def srgb(a): a = np.clip(a, 0, 1); return 255 * np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def fill(img, w, r):
    """a soft field from where it is known (w) to everywhere"""
    out = np.zeros_like(img); tw = np.zeros(w.shape)
    for k in (r, r * 3, r * 9, r * 27):
        s = min(8, max(1, int(k / 4))); ww = ndimage.gaussian_filter(w[::s, ::s], k / s, mode='nearest'); a = np.stack([ndimage.gaussian_filter((img[..., i] * w)[::s, ::s], k / s, mode='nearest') for i in range(img.shape[2])], -1)
        z = (img.shape[0] / ww.shape[0], img.shape[1] / ww.shape[1]); ww = ndimage.zoom(ww, z, order=1); a = np.stack([ndimage.zoom(a[..., i], z, order=1) for i in range(a.shape[2])], -1)
        left = np.clip(1 - tw, 0, 1); g = np.clip(ww * 3, 0, 1) * left; out += a / np.maximum(ww, 1e-6)[..., None] * g[..., None]; tw += g
    return out / np.maximum(tw, 1e-6)[..., None]

LAY = layout()
def texel(V, S):
    """for each texel: the spot on the head (S,S,3), its normal, the MakeHuman texture place, and whether it is used"""
    Q, uv, kind, q = LAY; T = np.concatenate([np.arange(len(Q))[:, None] * 4 + [0, 1, 2], np.arange(len(Q))[:, None] * 4 + [0, 2, 3]]); C = Q.reshape(-1); P = np.c_[uv.reshape(-1, 2) * S, np.zeros(len(C))]
    ib, bc, _ = mh.raster(P, T, S, S); m = ib >= 0; Nv = mh.normals(V, mh.tri(F[G == 'body'])); pos = np.zeros((S, S, 3)); nrm = np.zeros((S, S, 3)); ouv = np.zeros((S, S, 2)); kd = np.full((S, S), -1)
    tc = T[ib[m]]; w = bc[m][..., None]; pos[m] = (V[C[tc]] * w).sum(1); n = (Nv[C[tc]] * w).sum(1); nrm[m] = n / np.linalg.norm(n, axis=1, keepdims=True); ouv[m] = (UV[FT[q].reshape(-1)[tc]] * w).sum(1); kd[m] = kind[tc[:, 0] // 4]
    return pos, nrm, ouv, kd, m

def ears():
    """per vertex: 1 on the ears"""
    import glob; w = np.zeros(len(V0))
    for f in glob.glob(mh.D + '/targets/ears/*-ear-wing-incr.target.gz'):
        ix, d = mh.read_target(f); l = np.linalg.norm(d, axis=1); w[ix] = np.maximum(w[ix], np.clip(l / l.max() * 12 - .2, 0, 1))
    return w
EAR = ears(); SH = lambda n: np.stack([np.ones(n.shape[:-1]), n[..., 0], n[..., 1], n[..., 2], n[..., 0] * n[..., 1], n[..., 0] * n[..., 2], n[..., 1] * n[..., 2], n[..., 0] ** 2 - n[..., 1] ** 2, 3 * n[..., 2] ** 2 - 1], -1)
lg = lambda a: np.log(np.maximum(a, 1e-4))
def soft(a, w, s):
    """a blurred over its known places only"""
    k = max(1, int(s / 5)); ww = ndimage.gaussian_filter(w[::k, ::k], s / k); o = np.stack([ndimage.gaussian_filter((a[..., i] * w)[::k, ::k], s / k) for i in range(a.shape[2])], -1) / np.maximum(ww, 1e-5)[..., None]; z = a.shape[0] / ww.shape[0]
    return np.stack([ndimage.zoom(o[..., i], z, order=1) for i in range(a.shape[2])], -1)

def look(o, V, pos, nrm, kd, m, S):
    """one photograph seen on the head: its colours per texel, and how far each may be trusted"""
    im = lin(o['im'].astype(float)); seg = segment(o['im']); H = im.shape[0]; P, Y, z = FT_.project(o['cam'], pos.reshape(-1, 3)); P = P.reshape(S, S, 2)
    R = FT_.Rotation.from_rotvec(o['cam'][:3]); vn = R.apply(nrm.reshape(-1, 3)); vd = np.c_[-Y[:, 0], -Y[:, 1], FT_.DIST - Y[:, 2]]; vd /= np.linalg.norm(vd, axis=1, keepdims=True); nv = (vn * vd).sum(1).reshape(S, S)
    T = mh.tri(F[G == 'body']); pv, _, zv = FT_.project(o['cam'], V); ok = V[T][:, :, 1].min(1) > 0.5; idb, bc, zb = mh.raster(np.c_[pv, zv], T[ok], H, H)
    zt = ndimage.minimum_filter(np.minimum(zb, 9), 3); vis = smooth(mh.bilinear(zt[..., None], P[..., 0], P[..., 1])[..., 0] - z.reshape(S, S), -0.012, -0.004)
    skin = ndimage.minimum_filter(np.clip(seg[..., 3] + seg[..., 2], 0, 1), 5 if o['v'] == 'base' else 19); ph = mh.bilinear(im, P[..., 0], P[..., 1]); sg = mh.bilinear(np.dstack([skin, seg[..., 1]]), P[..., 0], P[..., 1])
    return ph, nv, vis * m * smooth(sg[..., 0], .6, .95) * (kd <= 1), sg[..., 1] * vis, vn.reshape(S, S, 3), P

def paint(V, obs, a, S=1024, skin=None, hair=None, bald=False, stubble=0.0, delight=.95, heal=(), density=.97, comb=None, knoty=.012):
    """hair: the head hair's colour (linear), painted thinly where it grows. heal: spots to take out, (x, y, radius) in fractions of the photograph"""
    pos, nrm, ouv, kd, m = texel(V, S); obs = [dict(o) for o in obs]
    if heal:
        import cv2; im = obs[0]['im']; k = np.zeros(im.shape[:2], np.uint8); [cv2.ellipse(k, (int(x * im.shape[1]), int(y * im.shape[0])), (int(r * im.shape[0]), int((q or r) * im.shape[0])), g, 0, 360, 255, -1) for x, y, r, q, g in heal]; obs[0]['im'] = cv2.inpaint(im, k, 5, cv2.INPAINT_TELEA)
    ph, nv, t, hairm, vn, P = look(obs[0], V, pos, nrm, kd, m, S); wskin = smooth(nv, .34, .68) * t
    # the photograph's own light: what of each colour's brightness follows the way the skin faces (second order), fitted on plain skin
    sel = wskin > .9; L = lg(ph); med = np.median(L[sel], 0); sl = (wskin > .3) & (np.abs(L - med).max(-1) < .8); A = SH(vn[sl]); K = np.linalg.solve(A.T @ A + np.diag([0] + [len(A) * .003] * 8), A.T); lit = SH(vn)
    fs = np.stack([lit @ (K @ (L[sl][:, c] - med[c])) for c in range(3)], -1); fs -= np.median(fs[sl], 0); fl = fs.mean(-1, keepdims=True); ph = ph * np.exp(-np.clip(delight * fl + .5 * (fs - fl), -1, 1))
    # a face is the same on both sides, its light is not: the broad differences between left and right are light
    L = lg(ph); lo = soft(L, wskin * .999 + 1e-3, S / 14); fl = lo[:, ::-1]; wb = soft(wskin[..., None], np.ones((S, S)), S / 14)[..., 0]; both = smooth(np.minimum(wb, wb[:, ::-1]), .15, .5); ph = ph * np.exp((fl - lo) * .5 * both[..., None])
    # the side pictures, brought to the front one's colours, where that one sees the skin too much from the side
    num = ph * wskin[..., None] * 3; den = wskin * 3; have = wskin.copy()
    for o in obs[1:]:
        if o['v'] == 'v02' or o['v'] in ('v00', 'v01'):
            q, nq, tq, hq, _, _ = look(o, V, pos, nrm, kd, m, S); wq = smooth(nq, .45, .8) * tq; cm = wq * (wskin > .5)
            if cm.sum() < 400: continue
            q = q * np.exp(fill(np.clip(lg(ph) - lg(q), -1.5, 1.5), cm, S / 50)); ok = np.exp(-np.abs(lg(soft(q, wq + 1e-3, 6)) - lg(soft(ph, wskin + 1e-3, 6))).mean(-1) * 3) if 0 else 1.
            for qq, ww in ((q, wq * ok), (q[:, ::-1], wq[:, ::-1] * (.25 if o['v'] == 'v02' else 0))): ww = ww * (1 - smooth(nv, .38, .7) * t); num += qq * ww[..., None]; den = den + ww; have = np.maximum(have, ww)
    ph = num / np.maximum(den, 1e-4)[..., None]; wear = ndimage.gaussian_filter(eartex(S), S / 300); wall = np.clip(have, 0, 1) * (1 - wear)
    # the scanned skin, brought to this face's colour: overall, then place by place as far as the photographs tell
    man = a['gender'] == 'man'; dark = a['monk'] >= 7; fs = skin or ('skins02_cc0/skins/mindfront_skin_male_african_middleage/skin_male_african_middleage.png' if dark else 'makehuman_system_assets_cc0/skins/middleage_caucasian_%s/middleage_lightskinned_%s_diffuse.png' % (('male',) * 2 if man else ('female',) * 2))
    mk = lin(np.asarray(Image.open(XA + fs).convert('RGB')).astype(float)); sk = mh.bilinear(mk, ouv[..., 0] * mk.shape[1], (1 - ouv[..., 1]) * mk.shape[0])
    # light from one side: the broad difference between the two halves (the picture is laid out left to right alike) is taken
    # out, and so is any coloured light: broad colour may not stray far from the cheeks' own
    kn = np.clip(have, 0, 1) * m; bl = soft(lg(ph), kn + 1e-4, S / 26); two = ndimage.gaussian_filter(np.minimum(kn, kn[:, ::-1]), S / 60); ph = ph * np.exp(-(bl - bl[:, ::-1]) * .5 * two[..., None])
    bl = soft(lg(ph), kn + 1e-4, S / 60); cc = np.median(lg(ph[sel]), 0); dc = (bl - bl.mean(-1, keepdims=True)) - (cc - cc.mean()); ph = ph * np.exp(np.clip(dc, -.13, .13) - dc)
    cheek = np.exp(np.median(lg(ph[sel]), 0)); dl = (lg(ph) - lg(cheek)).mean(-1); s_ = np.abs((np.arange(S) + .5) / S - .5)[None]; eyel = V[FT_.MK['v'][int(a['gender'] == 'man')][[33, 263]]].mean((0, 1)); wall = wall * (1 - smooth(-ndimage.gaussian_filter(np.where(wall > .01, dl, 0), 3), .28, .55) * smooth(s_, .15, .2) * smooth(pos[..., 1], eyel[1] - .035, eyel[1] - .01) * (1 - smooth(ndimage.gaussian_filter(eartex(S), 4), .02, .1))); near = wall * smooth(wall, .5, .9) * smooth(dl, -.75, -.35) * smooth(-dl, -.7, -.4); low = soft(sk, m * 1., S / 50); det = np.clip(lg(sk) - lg(low), -.6, .4); base = fill(lg(ph), near, S / 35)
    far = smooth(soft(near[..., None], np.ones((S, S)), S / 9)[..., 0], .25, .02); base = base * (1 - .75 * far[..., None]) + lg(cheek * [.95, .91, .90]) * .75 * far[..., None]; base = base + wear[..., None] * np.array([.04, -.05, -.05]); back = np.exp(base + det * (.8 + .5 * wear[..., None]))
    pale = min(1, .40 / float(cheek @ [.3, .6, .1])); cheek = cheek * pale; base = base + np.log(pale); ph = ph * pale      # nobody is as white as paper
    # the neck takes one plain tone, the same as the body's skin is brought to (build.py), a little darker close under the jaw
    chin = V[FT_.MK['v'][int(man)][152]].mean(0); jaw = V[FT_.MK['v'][int(man)][234]].mean(0); line = np.interp(pos[..., 2], [jaw[2] - .03, jaw[2] + .01, chin[2] - .03, chin[2]], [jaw[1] - .035, jaw[1] - .05, chin[1] - .002, chin[1] - .006]); under = smooth(line - pos[..., 1], -.004, .020) * (pos[..., 1] > 0); tone = lg(cheek * NECK)
    base = base * (1 - under[..., None]) + (tone - .07 * np.exp(-np.clip(line - pos[..., 1] - .012, 0, 1) / .016)[..., None]) * under[..., None]; back = np.exp(base + det * (.8 + .5 * wear[..., None])); wall = wall * (1 - under)
    brow_ = (V[FT_.MK['v'][int(man)]] * FT_.MK['w'][int(man)][..., None]).sum(1)[[105, 334], 1].mean()
    # (a lock of the photograph's own hair on the forehead under the hairline, or on the temple above the brow, is no skin)
    wall = wall * (1 - smooth(-ndimage.gaussian_filter(np.where(wall > .01, dl, 0), 1.5), .30, .55) * np.maximum(smooth(scalp(pos, V, a, raw=True), -.034, -.020) * (s_ < .12), smooth(pos[..., 1], brow_ + .003, brow_ + .009) * smooth(s_, .09, .11) * (s_ < .22)))
    SC = scalp(pos, V, a) * (1 - wear); out = back * (1 - wall[..., None]) + ph * wall[..., None]
    # at the sides, what broad light and dark is left is evened out toward the cheek's own tone
    s = np.abs((np.arange(S) + .5) / S - .5)[None] * np.ones((S, 1)); side = smooth(s, .13, .25) * (kd == 0) * (1 - under); lo = soft(lg(out), m * 1. + 1e-4, S / 80); out = out * np.exp((lg(cheek * [.97, .94, .93]) + wear[..., None] * np.array([.03, -.05, -.05]) - lo) * (.92 * side)[..., None]); hc = np.array(hair if hair is not None else (.02, .014, .01))
    # and a dark patch before the ear or along the jaw is the shadow of the photograph's own hair: it is lifted to the skin about it (a man's beard may stay darker)
    lo = soft(lg(out), m * 1. + 1e-4, S / 110).mean(-1); d_ = lo - lg(cheek * [.97, .94, .93]).mean(); sd = smooth(s, .115, .165) * (kd == 0) * (1 - under) * (1 - wear) * (1 - SC) * (1 - smooth(pos[..., 1], eyel[1] - .022, eyel[1] - .010)); out = out * np.exp(np.maximum(0, (-.42 if man else -.07) - d_) * sd)[..., None]
    if not bald: 
        # painted hair: near the edge, and all over where it is cut close, single short strands with skin between them
        st = np.clip(noise(S, (1.7, .55), 8) * .5 + noise(S, (.9, .5), 9) * .35, -1.2, 1.2)
        if comb in ('tied', 'back', 'down', 'side'):
            # long hair lies combed: fine lines along the way it goes, which run out into the skin at the front at different places
            mv, mw = FT_.MK['v'][int(man)], FT_.MK['w'][int(man)]; L_ = (V[mv] * mw[..., None]).sum(1); br = L_[[105, 334], 1].mean(); ez = (L_[234, 2] + L_[454, 2]) / 2; Q_ = pos - np.array([0, br + knoty, ez - .105])
            an = (np.arctan2(Q_[..., 0], Q_[..., 1]) * .075 if comb == 'tied' else pos[..., 0] if comb == 'back' else pos[..., 2]) / .16 + .5; g1 = np.random.default_rng(7); rw = [ndimage.gaussian_filter1d(g1.normal(0, 1, 4096), s_) for s_ in (1.3, 5)]; ln_ = sum(np.interp(np.clip(an, 0, 1) * 4095, np.arange(4096), r_ / r_.std()) * w_ for r_, w_ in zip(rw, (.75, .5))); wob = np.interp(np.clip(an, 0, 1) * 4095, np.arange(4096), rw[1] / rw[1].std())
            SC = np.clip(smooth(scalp(pos - np.stack([0 * wob, .0022 * wob + .0012 * ln_, 0 * wob], -1), V, a), .05, .95), 0, 1) * (1 - wear); st = np.clip(ln_, -1.4, 1.4)
        cover = np.clip(SC * density + (st * .55) * smooth(SC, 0, .55) * (1.15 - .95 * SC * density), 0, .98); out = out * (1 - cover[..., None]) + hc * (.8 if hc.mean() < .12 else .5) * np.exp(.4 * st)[..., None] * cover[..., None]
    ix = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True); out = out[ix[0], ix[1]]      # carried on past the edges, so no seam shows
    return dict(paint=hc * (.8 if hc.mean() < .12 else .5), col=out, m=m, w=wall, pos=pos, nrm=nrm, nv=nv, kd=kd, scalp=SC, ph=ph, cheek=cheek, hairm=hairm, P=P, ouv=ouv)

def eartex(S):
    Q, uv, kind, q = LAY; T = np.concatenate([np.arange(len(Q))[:, None] * 4 + [0, 1, 2], np.arange(len(Q))[:, None] * 4 + [0, 2, 3]]); C = Q.reshape(-1); ib, bc, _ = mh.raster(np.c_[uv.reshape(-1, 2) * S, np.zeros(len(C))], T, S, S); o = np.zeros((S, S)); k = ib >= 0; o[k] = (EAR[C[T[ib[k]]]] * bc[k]).sum(1); return np.clip(o, 0, 1)
NECK = np.array([.94, .925, .92])                         # the neck's and the body's skin, against the cheek
def noise(S, r, seed):
    n = ndimage.gaussian_filter(np.random.default_rng(seed).normal(0, 1, (S, S)), r, mode='wrap'); return n / n.std()
def scalp(pos, V, a, raw=False):
    """1 where head hair grows, with a soft uneven edge: above a line from the forehead round the temples, over and behind the ears to the nape"""
    mv, mw = FT_.MK['v'][int(a['gender'] == 'man')], FT_.MK['w'][int(a['gender'] == 'man')]; L = (V[mv] * mw[..., None]).sum(1); brow = L[[105, 334]].mean(0); ear = (L[234] + L[454]) / 2; top = V[:13380, 1].max(); half = abs(L[234][0] - L[454][0]) / 2
    z = pos[..., 2]; y = pos[..., 1]; x = np.abs(pos[..., 0]); front = brow[2]; H = top - brow[1]
    # height of the hairline by how far back: forehead, temple (it comes forward again beside the ear), over the ear, nape
    k = np.array([front - .165, front - .135, front - .105, ear[2] - .012, ear[2] + .004, ear[2] + .016, ear[2] + .024, front - .012, front + .03]); h = np.array([brow[1] - .085, brow[1] - .075, brow[1] - .055, brow[1] - .012, brow[1] - .004, brow[1] - .018, brow[1] + .018, brow[1] + H * .52, brow[1] + H * .5])
    i = np.argsort(k); line = np.interp(z, k[i], h[i])
    if raw: return y - line
    n = ndimage.gaussian_filter(np.random.default_rng(4).normal(0, 1, pos.shape[:2]), pos.shape[0] / 300); n /= n.std(); return smooth(y - line + n * .0014, -.007, .013) * (y > 0)

if __name__ == '__main__':
    import time
    for i in sys.argv[1:]:
        t = time.time(); V, obs, a = FT_.cached(i); r = paint(V, obs, a); print('%.1f s' % (time.time() - t)); Image.fromarray(srgb(r['col']).astype(np.uint8)).save('/tmp/shots/skin_%s.png' % i)
        Q, uv, kind, q = LAY; C = Q.reshape(-1); T = np.concatenate([np.arange(len(Q))[:, None] * 4 + [0, 1, 2], np.arange(len(Q))[:, None] * 4 + [0, 2, 3]]); Nv = mh.normals(V, mh.tri(F[G == 'body'])); W = 620; row = [np.asarray(Image.fromarray(obs[0]['im']).crop((134, 40, 634, 540)).resize((W, W)))]
        for yaw in (0, 35, 90):
            an = np.radians(yaw); R = np.array([[np.cos(an), 0, np.sin(an)], [0, 1, 0], [-np.sin(an), 0, np.cos(an)]]); c = np.array([0, .725, .05]); X = (V[C] - c) @ R.T; z = 1.2 - X[:, 2]; P = np.c_[W / 2 + X[:, 0] / z * W * 4, W / 2 - X[:, 1] / z * W * 4, z]
            ib, bc, _ = mh.raster(P, T, W, W); g = np.full((W, W, 3), .55); mm = ib >= 0; tc = T[ib[mm]]; w = bc[mm][..., None]; n = ((Nv[C[tc]] @ R.T) * w).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); u = (uv.reshape(-1, 2)[tc] * w).sum(1); k = r['col'].shape[0]
            g[mm] = mh.bilinear(r['col'], u[:, 0] * k, u[:, 1] * k) * (.5 + .55 * np.clip(n @ np.array([.35, .35, .87]), 0, 1))[:, None]; row.append(srgb(g).astype(np.uint8))
        Image.fromarray(np.concatenate(row, 1)).save('/tmp/shots/pt_%s.jpg' % i, quality=90)
