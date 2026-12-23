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
def yellow(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return soft(ndimage.binary_dilation((r > 70) & (r - b > 35) & (g > 50), iterations=3), 1.2)
def notbox(*bs): return lambda a: 1 - np.clip(sum(box(*b)(a) for b in bs), 0, 1)
def dark(a): return soft(a[..., :3].max(2) < 78, 2)                                   # the suit's cloth, not the shirt's shadows
def grey(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return soft(np.abs(r - b) < 34, 1.5)
def navy(a): r, b = a[..., 0], a[..., 2]; return soft((b - r > 4) & (_l(a) < 130), 1.2)
def _uv(a): H, W = a.shape[:2]; return np.abs((np.arange(W) + .5) / W - .5)[None], ((np.arange(H) + .5) / H)[:, None]
def waistcoat(a):                                                                       # over the shirt: back above, front below, cut away at the arms and the neck
    u, y = _uv(a); arm = np.interp(y, [.20, .30, .42, .50], [.2, .112, .112, .2]); neck = np.interp(y, [.30, .33, .345, .43, .605], [0, .045, .062, .062, 0])
    return soft((y < .705) & (u < np.minimum(arm, .176)) & (u >= neck), 1)
def bowtie(a): u, y = _uv(a); return soft((u < .029) & (np.abs(y - .428) < .003 + u * .36), .8)
def light(lo): return lambda a: soft(_l(a) > lo, 1.5)
def hair(a):                                                                            # painted on the head: the dark at the top, the sides and the back of it, not the brows, eyes or nostrils
    u, y = _uv(a); return np.clip((96 - _l(a)) / 42, 0, 1) * soft((y < .16) | ((u > .15) & (y < .45)), 6)
def badge(cx, cy, r, rgb=(206, 104, 34)):
    """Halcyon Group's badge over whatever was sewn on there: an orange disc with a pale edge and a pale diamond"""
    def f(a):
        H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W]; dx, dy = (x / W - cx) / r, (y / H - cy) / r; d = np.hypot(dx, dy); e = 1 / (r * W); on = lambda v: np.clip(v / e + .5, 0, 1)[..., None]
        disc, face, mark = on(1 - d), on(.86 - d), on(.42 - np.abs(dx) - np.abs(dy)); pale = np.array((212, 204, 188), np.float32)
        c = pale * (1 - face) + np.array(rgb, np.float32) * face; c = c * (1 - mark) + pale * mark; a[..., :3] = a[..., :3] * (1 - disc) + c * disc; return a
    return f
# Halcyon Group's colours. Black on black they melted into every shaded street, one kind like the next
PETROL, SLATE, GREY = (47, 112, 128), (78, 87, 96), (93, 95, 100)
silk = either(purple, both(box(.437, .435, .567, .613), lambda a: soft(a[..., 2] - a[..., 1] > 8, 1.5)))   # the bodyguard's shirt and cuffs
BOOTS = either(box(.02, .375, .26, .465, 3), box(.74, .375, .98, .465, 3), box(.235, .70, .322, .87, 3), box(.678, .70, .765, .87, 3), box(.20, .865, .425, 1, 3), box(.575, .865, .80, 1, 3))   # the soldier's
HANDS = [(0, .86, .205, 1), (.795, .86, 1, 1)]

CAST = {
    # the agent: a charcoal two-button suit taken to near-black, a white shirt, the striped tie made black silk; dark brown
    # hair (near-black, it looked like a knitted cap from behind, where the game's camera always is)
    'agent':    {'src': 'Professions/Business_Male_03', 'size': {'body': 2048, 'head': 1024, 'opacity': 512}, 'q': 82, 'hair': hair, 'sleeves': (.064, .040, .035, .022, HANDS, [(.30, .14, .354, .30), (.646, .14, .70, .30)]),
                 'ops': {'body': [tint((21, 21, 24), 1, box(.355, .855, .605, 1), .45), mul((.80, .82, .98), both(notbox((.355, .855, .605, 1), *HANDS), dark))],
                         'head': [tint((57, 43, 33), 1, hair, 1.05)], 'opacity': [tint((57, 43, 33), 1, None, 1.05, 34)]}},
    # Halcyon Group's guards: two site officers, the tactical team, a bodyguard, a marksman
    'sentry':   {'src': 'Professions/Security_Male_01', 'ops': {
                 'body': [heal(.531, .448, .587, .4725), tint(PETROL, 1, both(both(light(50), notskin), either(box(.32, 0, .67, .885), box(0, .42, .27, .84), box(.73, .42, 1, .84))), .9, 100), badge(.1535, .5215, .029), badge(.858, .5215, .029)],
                 'head': [tint((30, 62, 72), 1, both(lambda a: 1 - light(120)(a), both(notskin, box(.655, .59, 1, .95, 2))), .7, 48)]}},
    'sentry2':  {'src': 'Professions/Police_Male_04', 'skip': ['pistol'], 'ops': {
                 'body': [heal(.383, .498, .457, .532), heal(.552, .556, .608, .614), heal(.125, .455, .17, .48), heal(.835, .452, .88, .476),
                          tint(PETROL, 1, both(lambda a: notskin(a) * (1 - light(105)(a)), either(box(.325, .095, .685, .735, 3), box(0, .41, .285, .628, 1), box(.70, .41, 1, .628, 1))), .75, 30), badge(.148, .478, .027), badge(.853, .474, .027)],
                 'head': [tint((34, 80, 93), 1, lambda a: soft((a[..., 0] - a[..., 1] > 60) & (np.abs(a[..., 1] - a[..., 2]) < 26) & (np.arange(a.shape[0])[:, None] > .6 * a.shape[0]) & (np.arange(a.shape[1])[None] > .44 * a.shape[1]), 2), .8, 72)]}},

    'enforcer': {'src': 'Professions/Police_Male_02', 'skip': ['pistol'], 'ops': {'body': [fill((29, 29, 27), both(yellow, either(box(.43, .255, .565, .315), box(.395, .42, .48, .47)))),
                          tint(SLATE, 1, both(notskin, either(box(0, .02, .262, .425, 3), box(.715, .02, 1, .425, 3), box(0, .42, .285, .815, 1), box(.70, .42, 1, .815, 1))), .8, 41),
                          fill((206, 104, 34), either(box(.116, .532, .166, .584, 1), box(.834, .532, .884, .584, 1)))]}},

    'elite':    {'src': 'Professions/Business_Male_05', 'ops': {'body': [
                 tint(GREY, 1, both(both(notskin, lambda a: 1 - silk(a)), notbox((.2, .855, .8, 1))), .7, 50), tint((34, 78, 90), 1, silk, .6)]}},
    'marksman': {'src': 'Professions/Military_Male_06', 'ops': {
                 'body': [blur(.135, .525, .205, .635), blur(.795, .525, .865, .645), blur(.395, .543, .462, .57), blur(.535, .54, .605, .57), blur(.482, .587, .522, .622), tint((60, 75, 75), 1, both(notbox(*HANDS), lambda a: 1 - BOOTS(a)), .8, 112), tint((43, 36, 30), 1, lambda a: BOOTS(a), .8, 165), badge(.17, .578, .026), badge(.83, .583, .026)],
                 'head': [tint((60, 75, 75), 1, both(box(.3, .6, 1, 1), grey), .8, 112)]}},
    # people on holiday
    'civm1':    {'src': 'Adults/Male_Adult_01', 'bare': True},
    'civm2':    {'src': 'Adults/Male_Adult_08'},
    'civm3':    {'src': 'Adults/Male_Adult_14'},
    'civf1':    {'src': 'Adults/Female_Adult_03', 'bare': True},
    'civf2':    {'src': 'Adults/Female_Adult_13', 'bare': True},
    'civf3':    {'src': 'Adults/Female_Adult_17', 'bare': True},
    # the villa's party: a black dinner suit, an ivory dinner jacket, a waiter in a black waistcoat; a belted evening
    # dress (left pale: the game colours it) and a short one in gold
    'partym1':  {'src': 'Professions/Business_Male_01', 'ops': {'body': [tint((19, 19, 22), 1, box(.355, .855, .605, 1), .45), mul((.86, .86, 1.02), both(notbox((.355, .855, .605, 1), *HANDS), dark))]}},
    'partym2':  {'src': 'Professions/Business_Male_02', 'ops': {'body': [tint((19, 19, 22), 1, box(.355, .862, .605, 1), .45), tint((18, 18, 21), 1, both(navy, either(box(0, 0, .285, .432), box(.715, 0, 1, .432))), .8),
                 tint((206, 196, 172), 1, both(navy, either(box(.285, 0, .715, .857), box(0, .432, .285, .83), box(.715, .432, 1, .83))), .42)]}},
    'waiter':   {'src': 'Professions/Business_Male_06', 'ops': {'body': [tint((27, 27, 31), 1, waistcoat, .9), tint((16, 16, 18), 1, bowtie, .3)]}},
    'partyf1':  {'src': 'Adults/Female_Adult_11', 'ops': {'body': [tint((24, 20, 20), 1, both(notskin, either(box(0, .85, .325, 1), box(.675, .85, 1, 1), box(.13, .1, .33, .29), box(.67, .1, .87, .29))), .8),
                 tint((188, 182, 178), 1, both(notskin, either(box(.33, 0, .67, 1), box(0, .405, 1, .60))), .75)]}},
    'partyf2':  {'src': 'Adults/Female_Party_02', 'bare': True, 'ops': {'body': [tint((168, 138, 92), 1, both(notskin, box(.32, 0, .68, .81)), 1.1)]}},
}
