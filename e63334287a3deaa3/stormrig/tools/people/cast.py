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
def dark(a): return soft((a[..., :3].max(2) < 92) & (np.ptp(a[..., :3], axis=2) < 34), 1.5)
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
SHOES_KIT = both(either(box(.23, .60, .445, .925, 2), box(.57, .60, .785, .925, 2)), pale)
HANDS_KIT = [(0, .83, .25, 1), (.76, .83, 1, 1)]
TEE = box(.29, 0, .68, .115, 1)

# Nobody may carry a real name, badge, flag or brand, or read as police or a fire service.
CAST = {
    # you: a lifeboat mechanic. The denim taken to a dark sea-navy work jacket, an orange crew shirt, brown boots
    'kit':      {'src': 'Adults/Male_Adult_12', 'size': {'body': 1536, 'head': 768}, 'q': 82, 'ops': {'body': [
                 tint((205, 88, 30), 1, TEE, .7), tint((92, 62, 40), 1, SHOES_KIT, .8),
                 tint((33, 46, 60), 1, both(both(box(.30, .11, .70, .84, 2), notbox(*HANDS_KIT)), lambda a: 1 - SHOES_KIT(a)), .8), tint((34, 47, 61), 1, either(box(0, .43, .30, .83, 2), box(.70, .43, 1, .83, 2)), .8),
                 tint((62, 58, 53), 1, either(box(0, 0, .30, .43, 2), box(.70, 0, 1, .43, 2)), .75), grime(.5, 4, where=notbox(*HANDS_KIT)), grime(.22, 9)]}},
    # the engineer on the speaking pipes: the reflective waistcoat in lifeboat orange over grey-green overalls
    'morwenna': {'src': 'Professions/Construction_Female_01', 'ops': {'body': [tint((214, 92, 28), 1, hue(40, 70, .35), .9), tint((54, 72, 74), 1, hue(190, 250, .3), .9), grime(.35, 2)], 'helmet': [grime(.4, 6)]}},
    # the Harbourmaster: her own claret tweed and spectacles
    'vane':     {'src': 'Professions/Business_Female_02', 'ops': {'body': [mul((.92, .84, 1.02), hue(330, 30, .3))]}},
    # the Wreckers: tarred oilskins, a docker, a masked stoker, and the foreman who does the rounds
    'lampman':  {'src': 'Professions/Fire_Male_02', 'head': 'Professions/Fire_Male_05', 'skip': ['opacity'], 'ops': {
                 'body': [heal(.435, .215, .555, .262), heal(.085, .565, .185, .66), heal(.81, .565, .915, .66), tint((58, 52, 40), 1, hue(28, 70, .4), .85), tint((128, 112, 82), 1, both(white, box(0, .1, 1, .88)), .9), grime(.55, 3)],
                 'helmet': [heal(.40, .86, .49, .985), tint((52, 47, 38), 1, hue(28, 75, .4), .8), grime(.5, 5)]}},
    'stoker':   {'src': 'Professions/Fire_Male_07', 'skip': ['opacity'], 'ops': {
                 'body': [heal(.10, .565, .205, .66), heal(.80, .565, .905, .66), tint((112, 58, 34), 1, hue(28, 75, .4), .9), tint((120, 104, 76), 1, both(white, box(0, .1, 1, .88)), .85), mul((.92, .86, .78)), grime(.5, 7)],
                 'helmet': [tint((86, 50, 34), 1, hue(28, 75, .4), .85), grime(.5, 8)], 'mask': [tint((74, 60, 44), 1, hue(350, 40, .4), .9), grime(.3, 2)]}},
    'hand':     {'src': 'Professions/Delivery_Male_01', 'ops': {'body': [tint((70, 74, 58), 1, hue(335, 20, .45), 1.05), grime(.55, 11, where=notbox((0, .82, .26, 1), (.74, .82, 1, 1)))], 'head': [grime(.18, 3)]}},
    'foreman':  {'src': 'Adults/Male_Adult_05', 'ops': {'body': [mul((.55, .47, .40), notskin2), grime(.4, 12)]}},
    # the prisoners
    'denzil':   {'src': 'Adults/Male_Adult_03', 'ops': {'body': [mul((1.02, .90, .74), box(.32, 0, .68, 1, 2)), tint((168, 158, 132), 1, hue(335, 12, .4), .8), grime(.5, 13, where=notskin2)]}},
    'jago':     {'src': 'Adults/Male_Adult_04', 'ops': {'body': [tint((104, 78, 38), 1, both(either(box(.30, 0, .70, .87, 2), box(0, .43, .30, .83, 2), box(.70, .43, 1, .83, 2)), dark), .85),
                 tint((46, 62, 68), 1, hue(170, 335, .35), .25), tint((62, 48, 38), 1, either(box(.21, .69, .395, 1, 2), box(.605, .60, .795, 1, 2)), .55), grime(.45, 14, where=notskin2)]}},
    'tamsin':   {'src': 'Adults/Female_Adult_07', 'ops': {'body': [grime(.5, 16, where=notskin2)]}},
    # not a person in the game: the bare athletic body the rigs' plates are measured on and their under-suit is made from
    'under':    {'src': 'Professions/Sports_Male_01', 'bare': True, 'size': {'body': 256, 'head': 128}},
}
