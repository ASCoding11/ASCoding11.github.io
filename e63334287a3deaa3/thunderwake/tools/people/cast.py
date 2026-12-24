"""Whose head and hands each person has, and what is changed on them (people.py); their clothes, hair and beards are in wardrobe.py. Texture sizes are the atlas's; ops run on the 2048 px originals."""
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

def pale(a):                                                                          # the white trainers, not the denim beside them
    mx, mn = a[..., :3].max(2), a[..., :3].min(2); H = a.shape[0]
    return soft(ndimage.binary_closing(ndimage.binary_opening((mx - mn < 26) & (mx > 60), iterations=2), iterations=H // 90), 1.5)
SHOES_KIT = both(either(box(.23, .60, .445, .925, 2), box(.57, .60, .785, .925, 2)), pale)
HANDS_KIT = [(0, .83, .25, 1), (.76, .83, 1, 1)]
TEE = box(.29, 0, .68, .115, 1)

# Only the head, the neck and the bare hands of these are ever seen: everything else is under clothes made by dress.py.
def grey(k=.9, mid=(150, 148, 142)): return lambda a: _put(a, a[..., :3] * (1 - k) + _l(a)[..., None] / 128 * np.array(mid, np.float32) * k)
def _put(a, c): a[..., :3] = np.clip(c, 0, 255); return a
def bare(skin=(168, 128, 104)):
    """a white shirt under the clothes: its collar and cuffs become skin"""
    def f(a):
        r = a[..., :3].astype(np.float32); mx, mn = r.max(-1), r.min(-1); k = np.clip((mx - 105) / 30, 0, 1) * np.clip((.24 - (mx - mn) / np.maximum(mx, 1)) / .08, 0, 1); k = k[..., None]
        return _put(a, r * (1 - k) + np.array(skin, np.float32) * (.6 + .4 * mx[..., None] / 255) * k)
    return f
def frost(skin, k=.8, vein=(70, 92, 110)):
    """giants' skin: slate, with paler rime where the light catches and darker lines"""
    def f(a):
        L = _l(a)[..., None] / 170.; c = np.array(skin, np.float32) * np.clip(L, 0, 1.5) ** 1.15; hi = np.clip(L - .95, 0, .5) * 2; c = c + hi * np.array((60, 74, 80), np.float32); lo = np.clip(.55 - L, 0, .5) * 2; c = c * (1 - lo * .5) + np.array(vein, np.float32) * lo * .35
        return _put(a, a[..., :3] * (1 - k) + c * k)
    return f
SZ = {'body': 512, 'head': 768}
def who(src, head=(), body=(), hair=(), scale=1.0, **k): return dict({'src': src, 'size': dict(SZ, opacity=512), 'bare': True, 'scale': scale, 'ops': {'head': list(head), 'body': list(body), 'opacity': list(hair)}}, **k)
WEATHER = grime(.16, 21, (120, 62, 44))
CAST = {
    'magni':   who('Professions/Sports_Male_01', [WEATHER], [WEATHER], skip=['opacity'], scale=1.05),
    'modi':    who('Adults/Male_Adult_01', [], [], [tint((44, 33, 27), 1)], scale=1.0),
    'bride':   who('Professions/Sports_Male_01', [WEATHER], [WEATHER], skip=['opacity'], scale=1.05),
    'maid':    who('Adults/Male_Adult_01', [], [], [tint((44, 33, 27), 1)], scale=1.0),
    'ragna':   who('Adults/Female_Adult_02', [mul((1.0, .95, .93)), grime(.3, 5, (112, 66, 52))], [], [grey(1.0, (186, 184, 178))]),
    'bersi':   who('Professions/Business_Male_07', [mul((1.02, .93, .88)), grime(.4, 6, (60, 40, 30))], [grime(.4, 7, (60, 40, 30))], scale=1.03),
    'tove':    who('Children/Female_Child_01', [WEATHER], [], []),
    'lad':     who('Children/Male_Child_01', [WEATHER], [], []),
    'fisher':  who('Adults/Male_Adult_13', [WEATHER], [], []),
    'netter':  who('Adults/Female_Adult_09', [WEATHER], [], []),
    'weaver':  who('Adults/Female_Adult_17', [], [], []),
    'drengr':  who('Adults/Male_Adult_16', [WEATHER], [], []),
    'thrym':   who('Adults/Male_Adult_05', [frost((132, 150, 160))], [frost((120, 138, 150))], [grey(1, (196, 206, 212))]),
    'busla':   who('Adults/Female_Adult_12', [frost((138, 148, 162))], [frost((126, 138, 152))], [grey(1, (120, 132, 150))]),
    'jotun':   who('Adults/Male_Adult_15', [frost((128, 142, 150), .92)], [bare(), frost((150, 166, 176), .95)], skip=['opacity'], scale=1.0),
    'jotunb':  who('Professions/Sports_Male_02', [frost((112, 122, 126), .9)], [frost((104, 114, 120), .95)], skip=['opacity'], scale=1.0),
    'draug':   who('Adults/Male_Adult_14', [frost((104, 122, 104), .85, (30, 44, 38)), grime(.6, 9, (26, 34, 26))], [frost((98, 116, 100), .9, (30, 44, 38)), grime(.6, 8, (26, 34, 26))], skip=['opacity']),
    'draugb':  who('Adults/Male_Adult_20', [frost((116, 126, 116), .85, (30, 44, 40)), grime(.6, 3, (24, 30, 26))], [frost((104, 116, 106), .9, (30, 44, 40)), grime(.6, 4, (24, 30, 26))], skip=['opacity']),
}
