"""The shared people kit's own cast: bodies and heads that Longspur's does not have. Built by Longspur's tools
(../../longspur/tools/people, see its README), told to read this list instead of its own:  sh all.sh <Rocketbox Avatars folder> [kind ...]

A sports kit is printed on these avatars (stripes, a number, a sponsor). flatten() takes the print off and leaves the cloth,
so ../people.js can put a game's own kit picture on it. The masks say what each part is: the first (colour.a) the cloth that
takes the kit picture, the second (normal.a) half strength for socks and full for boots; _mat.w tells shorts (1) from a shirt (0).
"""
import importlib.util, os
import numpy as np
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__)); _s = importlib.util.spec_from_file_location('longspur_cast', os.path.join(HERE, '../../longspur/tools/people/cast.py'))
_c = importlib.util.module_from_spec(_s); _s.loader.exec_module(_c)
box, both, either, no, isle, L = _c.box, _c.both, _c.either, _c.no, _c.isle, _c.L

def flatten(where, level=206.0, cuts=(70, 150), wide=36, fine=0.75, dark=0.45):
    """takes the print off cloth: each printed colour is evened out to the same pale one, and only its folds and weave are kept"""
    def f(a, p):
        w = where(p); l = L(a); r, b = a[..., 0], a[..., 2]; cls = np.digitize(l, cuts) + 4 * ((r - b) > 60)      # black, gray, white, and the same in red
        out = np.zeros_like(l); wt = np.zeros_like(l)
        for k in np.unique(cls[w]):
            m = w & (cls == k); m = ndimage.binary_erosion(m, iterations=3)                                    # (not the soft edges between two colours)
            if m.sum() < 60: continue
            mf = m.astype(np.float32); bw = ndimage.gaussian_filter(mf, wide) + 1e-4; mean = ndimage.gaussian_filter(l * mf, wide) / bw
            q = (l / np.maximum(mean, 6) - 1) * (dark if k % 4 == 0 else 1); out += q * mf; wt += mf              # (black cloth is mostly noise: less of it)
        # what is left out (the edges of the print) is filled in from round about
        for s in (2, 5, 14, 40):
            g = ndimage.gaussian_filter(wt, s); fill = ndimage.gaussian_filter(out * wt, s) / np.maximum(g, 1e-4); hole = (wt < 0.5) & (g > 0.02); out[hole] = fill[hole]; wt[hole] = 1
        q = np.clip(1 + np.clip(out, -0.6, 0.35) * fine, 0.62, 1.22) * level; ww = w.astype(np.float32)[..., None]
        a[..., :3] = a[..., :3] * (1 - ww) + np.repeat(q[..., None], 3, -1) * ww; p['rgb'] = a.copy(); return a
    return f

def uniform(where, level=206.0, wide=26):
    """takes a camouflage print off: the cloth is painted afresh from its own folds (its normal map), with the broad light and shade of the picture"""
    def f(a, p):
        w = where(p).astype(np.float32); l = L(a); g = ndimage.gaussian_filter; ws = g(w, wide) + 1e-3; broad = g(l * w, wide) / ws; broad = broad / (g(l * w, 160) / (g(w, 160) + 1e-3)); n = p['normal'](); k = 0
        for s, q in ((1.2, 0.8), (4, 1.5), (11, 2.2)): k = k - q * (g(n[..., 0], s, order=(0, 1)) + g(-n[..., 1], s, order=(1, 0))) * s ** 0.5      # (hollow dark, ridge light)
        lit = np.clip(broad, 0.6, 1.2) ** 0.8 * np.clip(1 + np.clip(k, -0.55, 0.3), 0.4, 1.25) * (1 - 0.16 * np.clip(-n[..., 1], 0, 1)); q = np.clip(lit, 0.35, 1.25) * level
        a[..., :3] = a[..., :3] * (1 - w[..., None]) + np.repeat(q[..., None], 3, -1) * w[..., None]; p['rgb'] = a.copy(); return a
    return f

KNEES = either(box(0, .2055, .30, .3115), box(.70, .2055, 1, .3115)); ARMS = either(box(0, .604, .262, 1), box(.738, .604, 1, 1))
SOCKS = either(box(0, .3115, .262, .604), box(.738, .3115, 1, .604)); BOOTS = isle('foot')
SHOE = either(BOOTS, box(.262, .70, .33, 1), box(.67, .70, .738, 1), box(.222, .85, .40, 1), box(.60, .85, .778, 1))
CLOTH = no(either(KNEES, ARMS, SOCKS, SHOE))
def ZONE(u, v):      # 1 shorts, a half the sleeves, nought the rest of the shirt (each is its own piece of the picture; the thin strips are the insides of the hems)
    sh = ((u < .275) | (u > .725)) & (v < .206) | ((np.abs(u - .304) < .012) | (np.abs(u - .696) < .012)) & (v < .3); sl = ((u > .262) & (u < .396) | (u > .604) & (u < .74)) & (v > .303) & (v < .605) & ~((u > .358) & (u < .642) & (v < .2)) | (np.abs(u - .335) < .012) & (v < .3) | (np.abs(u - .6675) < .012) & (v < .303)
    return np.where(sh, 1.0, np.where(sl, 0.5, 0.0))

BARE = either(isle('hand'), box(0, .858, .245, 1), box(.755, .858, 1, 1)); LEATHER = either(isle('foot'), box(.05, .385, .225, .432), box(.775, .385, .95, .432))
UNIFORM = no(either(BARE, LEATHER, isle('none')))
# a basketball player (Sports_Male_04): a vest, shorts, ankle socks and trainers. The vest's own piece holds the skin showing
# in its arm holes; a band of it along that skin is marked as trim (`aw`: less of the first mask), which ../people.js colours.
skinned = _c.skin
VEST = both(box(.33, .03, .67, .87), no(skinned))
HOOPS_SHORTS = both(either(box(0, 0, .28, .195), box(.72, 0, 1, .195), box(.325, .33, .35, .57), box(.65, .33, .675, .57)), no(skinned))
HOOPS_CLOTH = either(VEST, HOOPS_SHORTS); HOOPS_SOCKS = both(BOOTS, lambda p: p['v'] < .6); HOOPS_SHOES = both(BOOTS, lambda p: p['v'] >= .6)
def hoops_trim(p):
    holes = skinned(p) & box(.33, .03, .67, .87)(p); near = ndimage.distance_transform_edt(~holes) < p['u'].shape[0] * 0.011
    return np.where(VEST(p) & near, 0.6, 1.0).astype(np.float32)

# a swimmer (Sports_Male_01): bare chest, arms, legs and feet, and printed trunks, which are all the game has to cover
TRUNKS = both(either(box(0, 0, .29, .16), box(.71, 0, 1, .16)), no(skinned))

# a golfer (Male_Adult_11): a short-sleeved buttoned shirt, long trousers and leather shoes. The jeans are painted afresh
# from their own folds as smooth golf trousers, and the shoes white. The game colours the shirt (`a`) and trousers (`b`).
GOLF_SHIRT = both(either(isle('arm'), isle('trunk')), no(skinned)); GOLF_LEGS = both(isle('leg'), no(skinned))

CAST = {
    'golf': {'src': 'Adults/Male_Adult_11', 'only': 'body', 'ops': {'body': [flatten(GOLF_LEGS, cuts=(255,), wide=9, fine=0.45), flatten(GOLF_SHIRT), _c.recolour(isle('foot'), (226, 223, 216), 1.0, 0.45)]}, 'a': GOLF_SHIRT, 'b': GOLF_LEGS},
    # a swimmer: the game paints the wetsuit on him itself (hush-pools/figures.js); only the print comes off his trunks
    'swim': {'src': 'Professions/Sports_Male_01', 'only': 'body', 'bare': 1, 'neck': 0.032,      # (cut where the other men's necks are, or some heads leave a gap behind)
             'ops': {'body': [flatten(TRUNKS)]}, 'a': TRUNKS},
    # the basketball player: the game colours all four
    'hoops': {'src': 'Professions/Sports_Male_04', 'only': 'body', 'bare': 1, 'ops': {'body': [flatten(HOOPS_CLOTH), flatten(HOOPS_SOCKS, wide=24)]}, 'a': HOOPS_CLOTH, 'aw': hoops_trim,
              'b': either(HOOPS_SOCKS, HOOPS_SHOES), 'bw': lambda p: np.where(HOOPS_SHOES(p), 1.0, 0.5), 'zone': lambda u, v: np.where((v < .195) & ((u < .28) | (u > .72)) | (np.abs(u - .337) < .012) & (v < .57) | (np.abs(u - .663) < .012) & (v < .57), 1.0, 0.0)},
    # a footballer: shirt, shorts, long socks and boots, all of which the game colours
    'kit': {'src': 'Professions/Sports_Male_02', 'only': 'body', 'bare': 1, 'ops': {'body': [flatten(CLOTH), flatten(SOCKS, wide=24)]}, 'a': CLOTH, 'b': either(SOCKS, SHOE), 'bw': lambda p: np.where(SHOE(p), 1.0, 0.5), 'zone': ZONE},
    # a soldier: a plain combat jacket and cargo trousers bloused over laced boots, all of which the game colours; bare hands
    'soldier': {'src': 'Professions/Military_Male_06', 'only': 'body', 'ops': {'body': [uniform(UNIFORM)]}, 'a': UNIFORM, 'b': LEATHER},
    # athletes' heads (Longspur's list has more). `sculpt`: features with real height and real skin with its light taken out (sculpt.py). From 0.8 up he has a beard, so his jaw is left dark
    'fair': {'src': 'Professions/Sports_Male_02', 'only': 'head', 'sculpt': 0.45}, 'stubble': {'src': 'Professions/Sports_Male_01', 'only': 'head', 'sculpt': 1}, 'locs': {'src': 'Professions/Sports_Male_03', 'only': 'head', 'sculpt': 0.7},
    'crop': {'src': 'Professions/Sports_Male_04', 'only': 'head', 'sculpt': 0.6}, 'afro': {'src': 'Adults/Male_Adult_04', 'only': 'head', 'sculpt': 0.9}, 'blond': {'src': 'Adults/Male_Adult_16', 'only': 'head', 'sculpt': 0.3},
    'buzz': {'src': 'Adults/Male_Adult_11', 'only': 'head', 'sculpt': 0.7}, 'fringe': {'src': 'Adults/Male_Adult_10', 'only': 'head', 'sculpt': 0.35}, 'sleek': {'src': 'Professions/Business_Male_02', 'only': 'head', 'sculpt': 0.6},
    'short': {'src': 'Professions/Police_Male_06', 'only': 'head', 'sculpt': 0.5}, 'goatee': {'src': 'Professions/Police_Male_07', 'only': 'head', 'sculpt': 0.8}, 'quiff': {'src': 'Adults/Male_Adult_20', 'only': 'head', 'sculpt': 0.4}, 'waves': {'src': 'Adults/Male_Adult_06', 'only': 'head', 'sculpt': 0.6},
    # the heads of Longspur's people that the other games borrow, built again with a face that moves (Longspur keeps its own files)
    'vest': {'src': 'Professions/Business_Male_04', 'only': 'head', 'sculpt': 0.6}, 'suit': {'src': 'Professions/Business_Male_05', 'only': 'head', 'sculpt': 0.6}, 'shirt': {'src': 'Professions/Business_Male_06', 'only': 'head', 'sculpt': 0.6},
    'wool': {'src': 'Adults/Male_Adult_07', 'only': 'head', 'sculpt': 0.6}, 'rolled': {'src': 'Adults/Male_Adult_08', 'only': 'head', 'sculpt': 0.6}, 'h_curly': {'src': 'Adults/Male_Adult_12', 'only': 'head', 'sculpt': 0.6}, 'h_dark': {'src': 'Professions/Medical_Male_01', 'only': 'head', 'sculpt': 0.6},
    'bunf': {'src': 'Adults/Female_Adult_17', 'only': 'head', 'sculpt': 0, 'skip': ['opacity']},
    'coatf': {'src': 'Adults/Female_Adult_09', 'only': 'head', 'sculpt': 0}, 'knit': {'src': 'Adults/Female_Adult_02', 'only': 'head', 'sculpt': 0}, 'sheriff': {'src': 'Adults/Female_Adult_04', 'only': 'head', 'sculpt': 0}, 'leatherf': {'src': 'Adults/Female_Adult_07', 'only': 'head', 'sculpt': 0},
}
for _k in CAST.values():
    if _k.get('only') == 'body': _k['warp'] = 1      # the skin in his collar is looked up in a head's picture, which is stretched (sculpt.py, warp())
