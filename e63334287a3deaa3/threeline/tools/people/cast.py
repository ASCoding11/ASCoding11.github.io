"""Who is in the cast, and what is changed on them (people.py). Texture sizes are the atlas's; ops run on the 2048 px originals."""
import numpy as np
from scipy import ndimage

def _l(a): return a[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
def tint(rgb, k=1.0, where=None, contrast=1.0, mid=None):
    """recolour: keeps each texel's light and shade, takes the colour (0..255 at mid grey `mid`)"""
    def f(a):
        w = where(a) if where else np.ones(a.shape[:2], np.float32); L = _l(a); m = mid if mid is not None else float((L * w).sum() / max(1, w.sum()))
        t = (np.array(rgb, np.float32)[None, None] * (((L / max(1, m)) ** contrast) * k)[..., None]); a[..., :3] = a[..., :3] * (1 - w[..., None]) + t * w[..., None]; return a
    return f
def mul(rgb, where=None):
    def f(a):
        w = where(a) if where else 1.0; w = np.asarray(w)[..., None] if where else 1.0; a[..., :3] *= 1 - w + np.array(rgb, np.float32) * w; return a
    return f
def soft(m, r=2): return ndimage.gaussian_filter(m.astype(np.float32), r)
def box(x0, y0, x1, y1, r=0):
    """fractions of the square, y down"""
    def f(a):
        H, W = a.shape[:2]; m = np.zeros((H, W), np.float32); m[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = 1; return soft(m, r) if r else m
    return f
def both(f, g): return lambda a: f(a) * g(a)
def either(*fs): return lambda a: np.clip(sum(f(a) for f in fs), 0, 1)
def teal(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return soft(((g - r > 6) & (g > 40)) | ((g - r > 3) & (g > 90)), 1.5)
def purple(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return soft((b - g > 25) & (r - g > 15), 1.5)
def notskin(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return 1 - soft((r - b > 40) & (r > g) & (g > b) & (r > 70), 2)
def heal(x0, y0, x1, y1):
    """paint a patch out with the cloth beside it: smooth fill from the rim, plus the weave from just above"""
    def f(a):
        H, W = a.shape[:2]; X0, Y0, X1, Y1 = int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H); h, w = Y1 - Y0, X1 - X0
        u = np.linspace(0, 1, w)[None, :, None]; v = np.linspace(0, 1, h)[:, None, None]; r = 6
        L, R = a[Y0:Y1, X0 - r:X0, :3].mean(1, keepdims=True), a[Y0:Y1, X1:X1 + r, :3].mean(1, keepdims=True); T, Bt = a[Y0 - r:Y0, X0:X1, :3].mean(0, keepdims=True), a[Y1:Y1 + r, X0:X1, :3].mean(0, keepdims=True)
        sm = lambda q, ax: ndimage.uniform_filter1d(q, 15, axis=ax, mode='nearest')
        L, R, T, Bt = sm(L, 0), sm(R, 0), sm(T, 1), sm(Bt, 1); wl = 1 / (u + .02) ** 2; wr = 1 / (1.02 - u) ** 2; wt = 1 / (v + .02) ** 2; wb = 1 / (1.02 - v) ** 2
        fill = (L * wl + R * wr + T * wt + Bt * wb) / (wl + wr + wt + wb)
        rng = np.random.default_rng(3); g = rng.normal(0, 1.6, (h, w, 1)); a[Y0:Y1, X0:X1, :3] = np.clip(fill + ndimage.gaussian_filter(g, (0.7, 0.7, 0)) * 1.4, 0, 255); return a
    return f

def blur(x0, y0, x1, y1, r=18):
    """a patch, a name tape or a flag smoothed to a blank panel"""
    def f(a):
        H, W = a.shape[:2]; y, x = slice(int(y0 * H), int(y1 * H)), slice(int(x0 * W), int(x1 * W)); a[y, x, :3] = ndimage.gaussian_filter(a[y, x, :3], (r, r, 0), mode='nearest'); return a
    return f
def fill(rgb, where, n=2.0):
    def f(a):
        w = where(a)[..., None]; g = np.random.default_rng(5).normal(0, n, a.shape[:2] + (1,)); a[..., :3] = a[..., :3] * (1 - w) + (np.array(rgb, np.float32) + g) * w; return a
    return f

def hue(lo, hi, smin=.25, vmin=.12, r=1.5):
    """texels whose hue (0..360) lies between lo and hi, saturated and bright enough to be dyed cloth or paint"""
    def f(a):
        c = np.clip(a[..., :3], 0, 255) / 255; mx, mn = c.max(2), c.min(2); d = mx - mn + 1e-6; R, G, B = c[..., 0], c[..., 1], c[..., 2]
        h = np.where(mx == R, ((G - B) / d) % 6, np.where(mx == G, (B - R) / d + 2, (R - G) / d + 4)) * 60
        ok = (h >= lo) & (h <= hi) if lo <= hi else (h >= lo) | (h <= hi)
        return soft(ok & (d / (mx + 1e-6) > smin) & (mx > vmin), r)
    return f
def white(a): mx, mn = a[..., :3].max(2), a[..., :3].min(2); return soft((mx > 105) & (mx - mn < 34), 1.5)
def notpale(a): return 1 - soft((a[..., 0] > a[..., 2] + 18) & (_l(a) > 128), 2.5)
def notskin2(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return 1 - soft((r > g + 10) & (g > b) & (r - b > 26) & (r > 60), 3)
def grime(k=.35, seed=1, rgb=(38, 30, 22), where=None):
    """coal, oil and salt: broad smears darkened toward one dirty colour, with finer spatter in them"""
    def f(a):
        H, W = a.shape[:2]; g = np.random.default_rng(seed); n = np.zeros((H, W), np.float32)
        for s, w in ((H / 14, .55), (H / 45, .3), (H / 200, .15)):
            q = ndimage.gaussian_filter(g.normal(0, 1, (max(8, int(H / s * 3)), max(8, int(W / s * 3)))).astype(np.float32), 1); q = (q - q.min()) / (q.max() - q.min())
            n += w * ndimage.zoom(q, (H / q.shape[0], W / q.shape[1]), order=1)[:H, :W]
        m = np.clip((n - .42) * 3.2, 0, 1) * k; m = (m * where(a) if where else m)[..., None]
        a[..., :3] = a[..., :3] * (1 - m) + np.array(rgb, np.float32) * m * (.6 + .4 * a[..., :3] / 255); return a
    return f
def notbox(*bs): return lambda a: 1 - np.clip(sum(box(*b)(a) for b in bs), 0, 1)

def pale(a):                                                                          # the white trainers, not the denim beside them
    mx, mn = a[..., :3].max(2), a[..., :3].min(2); H = a.shape[0]
    return soft(ndimage.binary_closing(ndimage.binary_opening((mx - mn < 26) & (mx > 60), iterations=2), iterations=H // 90), 1.5)

def hem(P, on):
    """the cloth folk: patches of three cities' stuffs, big running stitches where they meet"""
    from scipy.spatial import cKDTree
    from scipy import ndimage as nd
    g = np.random.default_rng(8); S = g.uniform((-1, 0, -.3), (1, 1.95, .3), (520, 3)); d, ix = cKDTree(S).query(P, k=2); e = d[..., 1] - d[..., 0]; pal = np.array([(150, 74, 54), (172, 118, 88), (92, 102, 62), (206, 196, 172), (46, 44, 66), (150, 38, 92), (52, 112, 122), (206, 212, 206), (122, 152, 128), (196, 156, 62)], np.float32)
    c = pal[g.integers(0, len(pal), len(S))][ix[..., 0]]; pt = g.integers(0, 4, len(S))[ix[..., 0]]; x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = x + z
    h = np.where(pt == 0, .5 + .5 * np.sin(y * 420), np.where(pt == 1, .5 + .5 * np.sin(a * 380) * np.sin(y * 380), np.where(pt == 2, .5 + .5 * np.sign(np.sin(a * 120)), .6))); c = c * (.80 + .28 * h[..., None])
    seam = np.clip(1 - e / .010, 0, 1); st = (e < .014) & (np.sin((x + y * 1.3 + z) * 190) > .2) & (e > .002); c = c * (1 - .55 * seam[..., None]); c[st] = (236, 226, 200); c[~on] = (90, 80, 76); hh = h * .25 - seam * 1.2 + st * .8; hh = nd.gaussian_filter(hh, .7)
    gx, gy = np.gradient(hh, axis=1), np.gradient(hh, axis=0); n = np.dstack([-gx * 1.6, gy * 1.6, np.ones_like(hh)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return np.clip(c, 0, 255).astype(np.uint8), (n * 127.5 + 127.5).astype(np.uint8)

HANDS_M = [(0, .82, .25, 1), (.76, .82, 1, 1)]; HANDS_F = [(0, 0, .19, .30), (.81, 0, 1, .30)]
def inv(f): return lambda a: 1 - f(a)
# Nobody may carry a real name, badge, flag or brand, or read as police or a fire service. None of them is made after an actor.
CAST = {
    'marlow': {'src': 'Adults/Male_Adult_05', 'gear': 'marlow', 'scale': 1.03, 'puff': {'spine': .020, 'upperarm': .016, 'lowerarm': .010, 'clavicle': .016, 'pelvis': .012, 'thigh': .010, 'calf': .008}, 'size': {'body': 1024, 'head': 768}, 'q': 84, 'ops': {'body': [
                 tint((52, 60, 36), 1, hue(70, 160, .12, .06), .55), tint((224, 208, 170), 1, hue(28, 52, .22, .45), .9), grime(.35, 4, where=notbox(*HANDS_M)), tint((86, 58, 40), 1, either(*[box(*b, 2) for b in HANDS_M]), .7)]}},
    'dez':    {'src': 'Adults/Male_Adult_04', 'gear': 'dez', 'scale': 1.0, 'puff': {'thigh': -.006, 'calf': -.008, 'upperarm': -.006, 'spine': -.004}, 'size': {'body': 1024, 'head': 768}, 'q': 84, 'ops': {'body': [
                 tint((52, 52, 60), 1, both(either(box(0, 0, .29, .42, 2), box(.71, 0, 1, .42, 2)), lambda a: np.ones(a.shape[:2], np.float32)), .9), heal(.475, .50, .528, .575), tint((206, 36, 116), 1, hue(170, 215, .3, .12), .7), mul((1.25, 1.22, 1.35), box(.34, 0, .67, .84, 3))]}},
    'pip':    {'src': 'Adults/Female_Adult_12', 'gear': 'pip', 'scale': .915, 'puff': {'spine': -.004}, 'size': {'body': 1024, 'head': 768}, 'q': 84, 'ops': {'body': [
                 heal(.52, .555, .61, .645), tint((238, 238, 230), 1, both(either(hue(90, 160, .3, .15), hue(270, 330, .3, .15)), box(.33, 0, .67, .9)), .3), tint((222, 164, 30), 1.0, both(both(either(box(.325, 0, .675, .84, 2), box(0, .27, 1, .505, 2)), inv(hue(5, 40, .25, .35, 3))), lambda a: 1 - white(a)), .42),
                 tint((92, 112, 128), 1, either(box(0, .50, .32, .775, 2), box(.68, .50, 1, .775, 2)), .7), tint((226, 226, 220), 1, either(box(0, .765, .34, 1, 2), box(.66, .765, 1, 1, 2)), .35), tint((240, 236, 226), 1.0, both(either(box(.15, 0, .34, .235, 2), box(.66, 0, .85, .235, 2)), lambda a: 1 - hue(5, 40, .25, .35)(a)), .35)]}},
    'ada':    {'src': 'Adults/Female_Adult_14', 'gear': 'ada', 'size': {'body': 1024, 'head': 768}, 'q': 84, 'ops': {'body': [tint((66, 72, 112), 1, both(notbox(*HANDS_F), both(notskin2, lambda a: 1 - either(box(0, .54, .30, 1), box(.70, .54, 1, 1))(a))), .9)],
                 'head': [tint((168, 164, 160), 1, both(both(box(0, 0, 1, 1), hue(5, 45, .12, .02)), lambda a: 1 - soft(_l(a) > 92, 5)), .5)], 'opacity': [tint((176, 172, 170), 1.05, None, .55)]}},
    'nell':   {'src': 'Adults/Female_Adult_09', 'ops': {'body': [tint((96, 112, 84), 1, both(notpale, inv(white)), .9)]}},
    # those who are against you
    'clipper': {'src': 'Professions/Wood_Male_01', 'gear': 'clipper', 'ops': {'body': [tint((84, 58, 48), 1, both(notskin2, box(0, 0, 1, 1)), .8), grime(.5, 3, where=notskin2)]}},
    'clipper2': {'src': 'Professions/Construction_Male_04', 'skip': ['tools', 'helmet'], 'gear': 'clipper', 'ops': {'body': [tint((86, 78, 60), 1, hue(190, 250, .3), .9), tint((126, 92, 70), 1, both(white, box(.2, 0, .8, 1)), .8), grime(.5, 6)]}},
    'brute':  {'src': 'Professions/Construction_Male_02', 'skip': ['tools'], 'gear': 'brute', 'scale': 1.12, 'puff': {'spine': .05, 'upperarm': .034, 'lowerarm': .022, 'clavicle': .034, 'pelvis': .036, 'thigh': .024, 'calf': .014}, 'ops': {'body': [tint((78, 52, 44), 1, hue(190, 250, .3), .9), grime(.5, 5)], 'helmet': [tint((150, 60, 40), 1, None, .8), grime(.4, 4)]}},
    'crake':  {'src': 'Adults/Male_Adult_14', 'gear': 'crake', 'scale': 1.24, 'puff': {'spine': .058, 'upperarm': .042, 'lowerarm': .028, 'clavicle': .040, 'pelvis': .036, 'thigh': .026, 'calf': .014}, 'ops': {'body': [mul((.62, .48, .42), notskin2), grime(.5, 12, where=notskin2)]}},
    'glow':   {'src': 'Professions/Police_Male_02', 'skip': ['pistol', 'equipment', 'opacity'], 'gear': 'glow', 'puff': {'thigh': -.004}, 'ops': {'body': [heal(.43, .245, .57, .32), heal(.39, .42, .49, .475), mul((1.5, 1.35, 1.95)), tint((28, 196, 214), 1.2, either(box(.28, .39, .72, .404, 1), box(0, .40, .33, .412, 1), box(.67, .40, 1, .412, 1), box(.05, .93, .3, .94)), .3)], 'helmet': [mul((1.5, 1.35, 1.95))]}},
    'glow2':  {'src': 'Adults/Male_Adult_18', 'gear': 'glow', 'ops': {'body': [tint((52, 48, 70), 1, both(notskin, notbox(*HANDS_M)), .8)]}},
    'halogen': {'src': 'Professions/Business_Male_05', 'gear': 'halogen', 'scale': 1.04, 'ops': {'body': [mul((3.1, 2.95, 2.55), notskin2), tint((236, 224, 190), 1, notskin2, .55)]}},
    'hem':    {'src': 'Professions/Sports_Male_01', 'patch': hem, 'skip': ['opacity'], 'size': {'body': 768, 'head': 384}},
    'hembig': {'src': 'Professions/Sports_Male_01', 'patch': hem, 'skip': ['opacity'], 'scale': 1.22, 'size': {'body': 768, 'head': 384}, 'puff': {'spine': .05, 'upperarm': .05, 'lowerarm': .046, 'clavicle': .04, 'pelvis': .03, 'thigh': .034, 'calf': .03, 'neck': .03, 'hand': .012}},
    # families and friends
    'benny':  {'src': 'Professions/Construction_Male_02', 'skip': ['tools'], 'ops': {'body': [tint((70, 86, 62), 1, hue(190, 250, .3), .9), grime(.4, 8)], 'helmet': [tint((206, 194, 160), 1, None, .8)]}},
    'jo':     {'src': 'Adults/Female_Adult_11', 'ops': {'head': [mul((.93, .90, 1.16))], 'body': [tint((92, 60, 66), 1, notskin2, .5), mul((.93, .90, 1.16), lambda a: 1 - notskin2(a))]}},
    'win':    {'src': 'Adults/Male_Adult_12', 'ops': {'head': [tint((118, 114, 112), 1, lambda a: np.clip(ndimage.gaussian_filter(((_l(a) < 46) & (np.abs(a[..., 0] - a[..., 2]) < 30)).astype(np.float32), 14) * 1.5 - .25, 0, 1) * box(0, 0, 1, .46, 20)(a), .55), grime(.12, 9, (60, 40, 34))], 'body': [tint((120, 86, 60), 1, both(box(0, .10, 1, .86), hue(190, 250, .15, .05)), .8)]}},
    'mags':   {'src': 'Adults/Female_Adult_04'},
    'mum':    {'src': 'Professions/Medical_Female_02', 'ops': {'body': [blur(.0, .0, .0, .0) if False else (lambda a: a)]}},
    'teo':    {'src': 'Children/Male_Child_01', 'scale': 1.0, 'ops': {'body': [heal(.38, .52, .62, .82), tint((66, 96, 138), 1, hue(185, 245, .4, .15), .9)]}},
    # people of the streets
    'pa': {'src': 'Adults/Male_Adult_13'}, 'pb': {'src': 'Adults/Female_Adult_05'}, 'pc': {'src': 'Adults/Male_Adult_10'}, 'pd': {'src': 'Children/Female_Child_02'}, 'pe': {'src': 'Professions/Business_Female_01'}, 'pf': {'src': 'Adults/Male_Adult_18'},
}
for _k in ('pa', 'pb', 'pc', 'pd', 'pe', 'pf'): CAST[_k]['size'] = {'body': 512, 'head': 256, 'opacity': 256}
