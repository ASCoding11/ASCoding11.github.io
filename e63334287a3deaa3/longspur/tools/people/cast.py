"""Longspur's cast (people.py): which avatar each body and head is made from, which two garments of a body take a dye
(`a`, `b`) and what is repainted so a modern avatar can stand in an 1880s street (`ops`, before the dyes; `after`, after).

A rule is asked about every texel of the avatar's picture at once: p['rgb'] its colour, p['x'] p['y'] p['z'] where it is
on the figure (metres, as modelled), p['on']('sh', 'el') the joints it follows, p['isle']('arm', 'trunk', 'leg', 'foot',
'hand') what the piece of cloth it is in is mostly on, p['u'] p['v'] its place in the picture (v down).
"""
import numpy as np
from scipy import ndimage

def L(a): return a[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
def hsv(a):
    c = np.clip(a[..., :3], 0, 255) / 255; mx, mn = c.max(-1), c.min(-1); d = mx - mn + 1e-6; R, G, B = c[..., 0], c[..., 1], c[..., 2]
    h = np.where(mx == R, ((G - B) / d) % 6, np.where(mx == G, (B - R) / d + 2, (R - G) / d + 4)) * 60
    return h, d / (mx + 1e-6), mx
def hue(lo, hi, smin=.18, vmin=.08):
    def f(p):
        h, s, v = hsv(p['rgb']); ok = (h >= lo) & (h <= hi) if lo <= hi else (h >= lo) | (h <= hi); return ok & (s > smin) & (v > vmin)
    return f
def skin(p):
    r, g, b = p['rgb'][..., 0], p['rgb'][..., 1], p['rgb'][..., 2]; return (r > g + 12) & (g > b + 4) & (r - b > 34) & (r > 95)
def lum(lo, hi=999): return lambda p: (L(p['rgb']) >= lo) & (L(p['rgb']) < hi)
def isle(*k): return lambda p: p['isle'](*k)
def on(*k): return lambda p: p['on'](*k)
def both(*f): return lambda p: np.logical_and.reduce([g(p) for g in f])
def either(*f): return lambda p: np.logical_or.reduce([g(p) for g in f])
def no(f): return lambda p: ~f(p)
def box(u0, v0, u1, v1): return lambda p: (p['u'] >= u0) & (p['u'] < u1) & (p['v'] >= v0) & (p['v'] < v1)
def above(y): return lambda p: p['y'] > y
def grow(f, n=3): return lambda p: ndimage.binary_dilation(f(p), iterations=n)
def fill_holes(f): return lambda p: ndimage.binary_closing(f(p), iterations=3)
cloth = no(skin)

# ---- repainting
def recolour(where, rgb, k=1.0, contrast=1.0):
    """takes the colour, keeps every texel's own light and shade"""
    def f(a, p):
        w = ndimage.gaussian_filter(where(p).astype(np.float32), 1.5); l = L(a); m = float((l * w).sum() / max(1.0, w.sum()))
        t = np.array(rgb, np.float32)[None, None] * (((l / max(4.0, m)) ** contrast) * k)[..., None]; a[..., :3] = a[..., :3] * (1 - w[..., None]) + np.clip(t, 0, 255) * w[..., None]; p['rgb'] = a.copy(); return a
    return f
def shade(where, k):
    def f(a, p): w = ndimage.gaussian_filter(where(p).astype(np.float32), 1.5)[..., None]; a[..., :3] *= 1 - w + k * w; p['rgb'] = a.copy(); return a
    return f
def heal(u0, v0, u1, v1):
    """paints a badge or a logo out with the cloth round it"""
    def f(a, p):
        H, W = a.shape[:2]; X0, Y0, X1, Y1 = int(u0 * W), int(v0 * H), int(u1 * W), int(v1 * H); h, w = Y1 - Y0, X1 - X0; r = 6
        u = np.linspace(0, 1, w)[None, :, None]; v = np.linspace(0, 1, h)[:, None, None]
        Lf, R = a[Y0:Y1, X0 - r:X0, :3].mean(1, keepdims=True), a[Y0:Y1, X1:X1 + r, :3].mean(1, keepdims=True); T, B = a[Y0 - r:Y0, X0:X1, :3].mean(0, keepdims=True), a[Y1:Y1 + r, X0:X1, :3].mean(0, keepdims=True)
        sm = lambda q, ax: ndimage.uniform_filter1d(q, 15, axis=ax, mode='nearest'); Lf, R, T, B = sm(Lf, 0), sm(R, 0), sm(T, 1), sm(B, 1)
        wl = 1 / (u + .02) ** 2; wr = 1 / (1.02 - u) ** 2; wt = 1 / (v + .02) ** 2; wb = 1 / (1.02 - v) ** 2; g = np.random.default_rng(3).normal(0, 1.6, (h, w, 1))
        a[Y0:Y1, X0:X1, :3] = np.clip((Lf * wl + R * wr + T * wt + B * wb) / (wl + wr + wt + wb) + ndimage.gaussian_filter(g, (0.7, 0.7, 0)) * 1.4, 0, 255); p['rgb'] = a.copy(); return a
    return f

SLEEVES = both(isle('arm'), cloth); TORSO = isle('trunk'); LEGS = isle('leg'); FEET = isle('foot')
BROWN = (74, 50, 33); BLACK = (34, 31, 29); TAN = (128, 96, 62)

TOP = either(isle('arm'), TORSO); NONE = lambda p: 0 * p['x']
RED = hue(320, 12, .3); GLOVES = isle('hand'); PADS = both(LEGS, hue(36, 70, .45))

CAST = {
    # ---------------- men: a shirt and a waistcoat or coat, or a shirt and trousers
    'vest':   {'src': 'Professions/Business_Male_04', 'a': either(SLEEVES, both(TORSO, lum(86))), 'b': both(TORSO, lum(0, 86))},
    'plaid':  {'src': 'Professions/Delivery_Male_01', 'only': 'body', 'a': either(SLEEVES, both(TORSO, hue(330, 30))), 'b': LEGS},
    'work':   {'src': 'Professions/Wood_Male_01', 'only': 'body', 'a': both(TOP, cloth), 'b': both(LEGS, no(hue(10, 45, .35)))},
    'hunter': {'src': 'Adults/Male_Adult_05', 'a': either(SLEEVES, both(TORSO, hue(70, 170, .12))), 'b': both(TORSO, hue(20, 60, .12), lum(70))},
    'wool':   {'src': 'Adults/Male_Adult_07', 'a': both(TORSO, hue(0, 40, .3)), 'b': either(SLEEVES, both(TORSO, no(hue(0, 40, .3))))},
    'tweed':  {'src': 'Adults/Male_Adult_03', 'a': both(either(TOP, isle('hand')), RED, cloth), 'b': both(TOP, no(RED), cloth)},
    'linen':  {'src': 'Adults/Male_Adult_14', 'a': both(TOP, cloth), 'b': LEGS},
    'rolled': {'src': 'Adults/Male_Adult_08', 'a': both(TOP, hue(180, 260, .1)), 'b': LEGS},
    'shirt':  {'src': 'Professions/Business_Male_06', 'a': both(TOP, cloth), 'b': LEGS},
    'suit':   {'src': 'Professions/Business_Male_05', 'a': both(TOP, hue(250, 320, .2)), 'b': both(either(TOP, LEGS), no(hue(250, 320, .2)), cloth)},
    'duster': {'src': 'Professions/Medical_Male_03', 'cut': {'body': lambda p, uv: (uv[:, 0] > 0.655) & (uv[:, 0] < 0.765) & (uv[:, 1] < 0.06)},     # (the name badge clipped to the pocket)
               'a': both(TOP, hue(190, 250, .12)), 'b': both(TOP, no(hue(190, 250, .12)), cloth, lum(120))},
    'ranch':  {'src': 'Professions/Gardener_Male_01', 'only': 'body', 'skin': NONE, 'ops': {'body': [recolour(GLOVES, (150, 112, 72)), recolour(both(FEET, hue(30, 70, .3)), BROWN, 1.15), shade(PADS, 0.5)]},
               'a': both(TOP, hue(10, 45, .2)), 'b': LEGS},
    # more faces (the heads of plaid, work and ranch wear modern caps, and the cook's wears a cook's hat: they are left out)
    'h_curly': {'src': 'Adults/Male_Adult_12', 'only': 'head'}, 'h_dark': {'src': 'Professions/Medical_Male_01', 'only': 'head'},
    # ---------------- women: `a` the jacket, blouse or coat, `b` the legs; the game puts a long skirt over the legs of all
    # but the sheriff, who wears the long coat and its trousers
    'apron':   {'src': 'Professions/Chef_Female_01', 'only': 'body', 'a': both(TOP, cloth), 'b': both(LEGS, cloth)},
    'jacketf': {'src': 'Professions/Business_Female_02', 'a': both(TOP, cloth), 'b': LEGS},
    'coatf':   {'src': 'Adults/Female_Adult_09', 'a': both(TOP, cloth), 'b': LEGS},
    'blouse':  {'src': 'Adults/Female_Adult_15', 'a': both(TOP, cloth), 'b': LEGS},
    'knit':    {'src': 'Adults/Female_Adult_02', 'a': both(TOP, cloth), 'b': LEGS},
    'brownf':  {'src': 'Professions/Business_Female_03', 'a': both(TOP, cloth), 'b': LEGS},
    'sheriff': {'src': 'Adults/Female_Adult_04', 'only': 'head'}, 'leatherf': {'src': 'Adults/Female_Adult_07', 'only': 'head'},
}
