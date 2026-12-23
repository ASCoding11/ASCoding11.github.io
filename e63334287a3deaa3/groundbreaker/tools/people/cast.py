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


def region(rgb, where, fold=.85, mid=None):
    """cloth of one colour wherever `where(place)` says, keeping the picture's own folds"""
    def f(a, p):
        w = soft(where(p), 1.0)[..., None]; L = _l(a); m = ndimage.gaussian_filter(L, a.shape[0] / 30) + 6; q = np.clip((L + 6) / m, .55, 1.35) ** fold
        a[..., :3] = a[..., :3] * (1 - w) + np.array(rgb, np.float32) * q[..., None] * w; return a
    return f
ARM = ('upperarm', 'lowerarm', 'clavicle'); HAND = ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'); LEG = ('thigh', 'calf'); FOOT = ('foot', 'ball')
def torso(p): return ~p['on'](*ARM, *HAND, *LEG, *FOOT)
def reach(p): return np.abs(p['x'])                                   # how far out along the arm: the arms hang at 45 degrees in the figure

RED, CREAM, PLUM, MUST = (214, 62, 44), (246, 232, 205), (74, 48, 92), (232, 168, 52)
GREEN, IVORY, BRASS, INKG = (22, 104, 84), (244, 238, 220), (214, 164, 70), (30, 52, 54)
WIND = lambda p: ~p['on'](*LEG, *FOOT, *HAND)
SILVER = [lambda a: _silver(a)]
def _silver(a): L = _l(a); m = L[a[..., 3] > 128].mean() if a.shape[-1] > 3 else L.mean(); a[..., :3] = (np.array([206, 210, 216], np.float32)[None, None] * np.clip(.62 + .42 * (L / max(1, m)), .45, 1.2)[..., None]); return a

# Nobody may carry a real name, badge, flag or brand, or read as police.
CAST = {
    # Ines, seventeen. What she had in the wardrobe: a tomato-red hooded windbreaker, one broad cream band sewn round the chest and
    # sleeves by her grandmother, plum work trousers, mustard gloves, cream boots. (head: of another figure, merge.py)
    'inesb': {'src': 'Adults/Female_Adult_04', 'skip': ['opacity'], 'size': {'body': 1024, 'head': 512}, 'q': 86, 'paint': {'body': [
              region(PLUM, lambda p: p['on'](*LEG) | (torso(p) & (p['y'] < 1.02))), region(RED, lambda p: WIND(p) & (p['y'] > 1.0)),
              region(CREAM, lambda p: WIND(p) & torso(p) & (p['y'] > 1.215) & (p['y'] < 1.30), .6), region(CREAM, lambda p: p['on'](*ARM) & (reach(p) > .345) & (reach(p) < .405), .6),
              region(MUST, lambda p: p['on'](*HAND)), region(CREAM, lambda p: p['on'](*FOOT) | (p['on']('calf') & (p['y'] < .36)), .8), region(RED, lambda p: p['on']('calf') & (p['y'] > .335) & (p['y'] < .37)), region((52, 40, 58), lambda p: p['on'](*FOOT) & (p['y'] < .028))]}},
    'inesh': {'src': 'Adults/Female_Adult_05', 'size': {'body': 512, 'head': 1024, 'opacity': 512}},
    # Mainstay: a long coat of bottle green, ivory at the front, a brass keystone line down it. No cape, no letter
    'marisol': {'src': 'Adults/Female_Adult_09', 'size': {'body': 1024, 'head': 768}, 'q': 86, 'ops': {'opacity': SILVER, 'head': [lambda a: _age(a)]}, 'paint': {'body': [
              region(INKG, lambda p: p['on'](*LEG) & (p['y'] < .86) & (np.abs(p['z']) < 9)), region(GREEN, lambda p: WIND(p) | (p['on'](*LEG) & (p['y'] > .70))),
              region(IVORY, lambda p: torso(p) & (p['z'] > .02) & (np.abs(p['x']) < .018 + .06 * np.clip((p['y'] - .95) / .5, 0, 1)) & (p['y'] > .92), .5),
              region(BRASS, lambda p: p['on'](*ARM) & (reach(p) > .50) & (reach(p) < .535), .5), region(BRASS, lambda p: (p['y'] > .70) & (p['y'] < .725) & p['on'](*LEG), .5), region(BRASS, lambda p: torso(p) & (p['y'] > 1.035) & (p['y'] < 1.07), .5),
              region(IVORY, lambda p: p['on'](*HAND), .6), region((70, 56, 44), lambda p: p['on'](*FOOT))]}},
    # the second shift: a bus driver, a school cook, a piano tuner. They have work clothes and one armband each
    'olu':   {'src': 'Professions/Construction_Male_03', 'skip': ['tools', 'helmet'], 'paint': {'body': [region((38, 92, 150), lambda p: WIND(p) | p['on'](*LEG)), region((250, 196, 70), lambda p: p['on'](*ARM) & (reach(p) > .30) & (reach(p) < .37), .5), region((250, 196, 70), lambda p: torso(p) & (p['y'] > 1.18) & (p['y'] < 1.24), .5)]}},
    'dot':   {'src': 'Adults/Female_Adult_04', 'paint': {'body': [region((196, 108, 58), lambda p: WIND(p) & (p['y'] > .9)), region((250, 196, 70), lambda p: p['on'](*ARM) & (reach(p) > .30) & (reach(p) < .37), .5)]}},
    'hush':  {'src': 'Adults/Male_Adult_05', 'paint': {'body': [region((96, 82, 128), lambda p: p['on'](*ARM)), region((250, 196, 70), lambda p: p['on'](*ARM) & (reach(p) > .32) & (reach(p) < .39), .5)]}},
    # the fire captain, and the crew
    'ruth':  {'src': 'Professions/Fire_Female_01', 'skip': ['mask', 'opacity', 'flashlight'], 'ops': {'helmet': [heal(.3, .02, .7, .3)]}},
    'fire':  {'src': 'Professions/Fire_Male_02', 'skip': ['opacity'], 'ops': {'body': [heal(.435, .215, .555, .262), heal(.085, .565, .185, .66), heal(.81, .565, .915, .66)], 'helmet': [heal(.40, .86, .49, .985)]}},
    # the town
    'townA': {'src': 'Adults/Female_Adult_08', 'size': {'body': 512, 'head': 256}, 'paint': {'body': [region((88, 160, 168), lambda p: torso(p) & (p['y'] > .98))]}},
    'townB': {'src': 'Adults/Male_Adult_02', 'size': {'body': 512, 'head': 256}, 'paint': {'body': [region((222, 142, 92), WIND)]}},
    'townC': {'src': 'Adults/Male_Adult_13', 'size': {'body': 512, 'head': 256}},
    'townD': {'src': 'Professions/Business_Female_03', 'size': {'body': 512, 'head': 256}, 'paint': {'body': [region((150, 72, 104), lambda p: WIND(p) | (p['on']('thigh') & (p['y'] > .52)))]}},
}
def _age(a):
    """sixty-eight: hair at the temples and brows gone grey, the skin a shade cooler and drier"""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; L = _l(a); dark = soft((L < 92) & (r > b), 3)[..., None]; grey = np.repeat((L * .75 + 78)[..., None], 3, -1); a[..., :3] = a[..., :3] * (1 - dark * .75) + grey * dark * .75; m = _l(a)[..., None]; a[..., :3] = m + (a[..., :3] - m) * .86; return a
