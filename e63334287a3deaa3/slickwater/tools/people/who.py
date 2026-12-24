"""Who is who in Grand Burglary: a Rocketbox body, an invented face (its number in the Synthetic Identity Faces set) and hair."""
import os, sys
import numpy as np
def recolour(hue, width, rgb, sat=.25):
    """cloth of one hue (0..1) made another colour, its folds kept"""
    def op(c):
        x = c[..., :3] / 255; mx, mn = x.max(2), x.min(2); d = np.maximum(mx - mn, 1e-4); r, g, b = x[..., 0], x[..., 1], x[..., 2]
        h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6; dh = np.abs((h - hue + .5) % 1 - .5); m = np.clip((width - dh) / (width * .3), 0, 1) * np.clip((d / np.maximum(mx, .05) - sat) / .15, 0, 1)
        l = mx * .75 + mn * .25; new = l[..., None] / max(l[m > .5].mean() if (m > .5).any() else 1, .05) * np.array(rgb); c = c.copy(); c[..., :3] = np.clip((x * (1 - m[..., None]) + new * m[..., None]) * 255, 0, 255); return c
    return op
def only_dark(op, at=.36):
    """the same, but leaving light places (skin of nearly the cloth's own hue) alone"""
    def f(c):
        from scipy import ndimage
        l = ndimage.gaussian_filter(c[..., :3].max(2) / 255, c.shape[0] / 170); m = np.clip((at - l) / .06, 0, 1)[..., None]; d = c.copy(); d[..., :3] = c[..., :3] * (1 - m) + op(c)[..., :3] * m; return d
    return f
def dye(rgb, sat=.16, light=.45):
    """white or grey cloth made another colour, its folds kept"""
    def op(c):
        x = c[..., :3] / 255; mx, mn = x.max(2), x.min(2); m = np.clip((sat - (mx - mn) / np.maximum(mx, .05)) / .06, 0, 1) * np.clip((mx - light) / .12, 0, 1); c = c.copy(); c[..., :3] = np.clip((x * (1 - m[..., None]) + mx[..., None] ** 1.6 * np.array(rgb) * m[..., None]) * 255, 0, 255); return c
    return op
def plate(x0, y0, x1, y1, text=None, turn=0, ink=(214, 218, 222), back=None):
    """a badge or lettering painted out with the cloth round it, and the game's own invented name put there (x, y: 0..1 from the top left)"""
    def op(c):
        from PIL import Image, ImageDraw, ImageFont
        c = c.copy(); H, W = c.shape[:2]; a, b, e, f = int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H); h, w = f - b, e - a; n = max(3, W // 170)
        L, R, T, B = (np.median(c[b:f, a - n:a, :3], 1), np.median(c[b:f, e:e + n, :3], 1), np.median(c[b - n:b, a:e, :3], 0), np.median(c[f:f + n, a:e, :3], 0)); u, v = np.linspace(0, 1, w)[None, :, None], np.linspace(0, 1, h)[:, None, None]
        q = ((L[:, None] * (1 - u) + R[:, None] * u) + (T[None] * (1 - v) + B[None] * v)) / 2; c[b:f, a:e, :3] = np.clip(q + np.random.default_rng(3).normal(0, 1.6, (h, w, 1)), 0, 255)
        if text:
            im = Image.new('L', (w * 4, h * 4), 0); d = ImageDraw.Draw(im); z = h * 4
            while True:
                ft = ImageFont.truetype(FONT, z); q4 = d.textbbox((0, 0), text, font=ft); z -= 2
                if q4[2] - q4[0] < w * 3.7 and q4[3] - q4[1] < h * 3.2: break
            d.text((w * 2 - (q4[0] + q4[2]) / 2, h * 2 - (q4[1] + q4[3]) / 2), text, fill=255, font=ft); m = np.asarray(im.rotate(turn).resize((w, h), Image.LANCZOS))[..., None] / 255
            if back is not None: c[b:f, a:e, :3] = back
            c[b:f, a:e, :3] = c[b:f, a:e, :3] * (1 - m) + np.array(ink) * m
        return c
    return op
import glob as _g; FONT = (_g.glob('/usr/share/fonts/**/*Bold*.ttf', recursive=True) + _g.glob('/usr/share/fonts/**/*.ttf', recursive=True) + [''])[0]
CAST = {
    'mara':  dict(src='Adults/Female_Adult_07', face='id0359', hs=1024, hair='tied', hairc='#2a1c14', bare=1, ops={'body': [recolour(.94, .07, (.42, .44, .43), .55)]}),
    'jonah': dict(src='Adults/Male_Adult_12', face='id0217', hs=1024, hair='short', hairc='#1d1511'),
}
CAST.update({
    'odell':  dict(src='Professions/Construction_Male_04', face='b_id1038', hair='crop', hairc='#8d8a86', ops={'body': [recolour(.61, .09, (.13, .17, .25), .45)]}),
    'nell':   dict(src='Professions/Chef_Female_01', face='b_id0691', hair='crop', hairc='#a9a7a3'),
    'dov':    dict(src='Adults/Male_Adult_03', face='id0226', hair='messy', hairc='#3a2c22'),
    'fenn':   dict(src='Adults/Female_Adult_12', face='b_id0363', hair=dict(like='curly', top=.06, sides=.045, nape=.035), hairc='#1a1310', bare=1),
    'hale':   dict(src='Professions/Business_Male_03', face='id0803', hair='back', hairc='#6f6a66'),
    'marlow': dict(src='Professions/Medical_Female_02', face='b_id0564', hair=dict(like='bob', nape=.075, sides=.15, top=.25), hairc='#241812', skip=['stetoskop'], drop=[(.545, 0, .66, .036), (.572, .036, .605, .072)], bare=1, slim=1, ops={'body': [dye((.17, .18, .21))]}),
})
# ---- New Yorkers: kind, body, face, hair, its colour, anything else. They get smaller pictures and a lighter face than the cast.
BLACK, DARK, BROWN, CHEST, SAND, BLOND, GREY, SILVER, WHITE_, RED = '#15110f', '#1f1612', '#33231a', '#4a3021', '#6b5138', '#8f7248', '#6d6a67', '#8d8a86', '#b5b2ad', '#4d1f12'
A_, P_ = 'Adults/', 'Professions/'
NY = [
    # men
    ('nym01', A_ + 'Male_Adult_02', 'id0514', 'short', BLACK, {}),
    ('nym02', A_ + 'Male_Adult_04', 'b_id0617', dict(like='afro', top=.075, sides=.06, nape=.04), BLACK, {}),
    ('nym03', A_ + 'Male_Adult_05', 'b_id0581', 'messy', SAND, {}),
    ('nym04', A_ + 'Male_Adult_06', 'b_id0725', dict(like='curly', top=.055, sides=.04, nape=.03), BLACK, {}),
    ('nym05', A_ + 'Male_Adult_07', 'b_id0012', dict(like='curly', top=.05, sides=.035, nape=.03), DARK, {}),
    ('nym06', A_ + 'Male_Adult_08', 'id0935', 'buzz', BLACK, {}),
    ('nym07', A_ + 'Male_Adult_09', 'id0566', dict(like='coils', top=.02), GREY, dict(bare=1)),
    ('nym08', A_ + 'Male_Adult_10', 'b_id1310', 'messy', DARK, {}),
    ('nym09', A_ + 'Male_Adult_11', 'b_id0561', 'buzz', BROWN, dict(bare=1)),
    ('nym10', A_ + 'Male_Adult_13', 'b_id0111', 'short', DARK, {}),
    ('nym11', A_ + 'Male_Adult_14', 'b_id0094', 'short', BROWN, {}),
    ('nym12', A_ + 'Male_Adult_16', 'b_id0152', 'buzz', BLACK, dict(bare=1)),
    ('nym13', A_ + 'Male_Adult_20', 'b_id0003', 'coils', BLACK, dict(bare=1)),
    ('nym14', P_ + 'Business_Male_01', 'b_id0683', 'part', BLACK, {}),
    ('nym15', P_ + 'Business_Male_02', 'id0823', 'crop', SILVER, {}),
    ('nym16', P_ + 'Business_Male_04', 'id0261', 'buzz', GREY, {}),
    ('nym17', P_ + 'Business_Male_05', 'id0623', 'buzz', BROWN, {}),
    ('nym18', P_ + 'Business_Male_06', 'id0473', 'coils', BLACK, {}),
    ('nym19', P_ + 'Business_Male_07', 'id0761', None, GREY, dict(bald=True)),
    ('nym20', P_ + 'Construction_Male_02', 'b_id1141', 'short', BROWN, {}),
    ('nym21', P_ + 'Construction_Male_07', 'b_id0160', 'buzz', BLACK, {}),
    ('nym22', P_ + 'Delivery_Male_01', 'b_id0120', 'messy', DARK, {}),
    ('nym23', P_ + 'Medical_Male_01', 'id0126', 'back', DARK, {}),
    ('nym24', P_ + 'Wood_Male_01', 'id0694', dict(like='afro', top=.035, sides=.028, nape=.02), BLACK, {}),
    ('nym25', P_ + 'Sports_Male_04', 'b_id0615', 'buzz', BLACK, dict(bare=1)),
    # women
    ('nyf01', A_ + 'Female_Adult_01', 'b_id1234', 'tied', DARK, dict(bare=1)),
    ('nyf02', A_ + 'Female_Adult_02', 'b_id0672', 'short', CHEST, dict(bare=1)),
    ('nyf03', A_ + 'Female_Adult_03', 'id0195', dict(like='curly', top=.085, sides=.07, nape=.055), DARK, dict(bare=1, slim=1, yoke=1)),
    ('nyf04', A_ + 'Female_Adult_04', 'b_id0552', 'buzz', BROWN, dict(bare=1)),
    ('nyf05', A_ + 'Female_Adult_05', 'id0237', 'bob', DARK, dict(bare=1)),
    ('nyf06', A_ + 'Female_Adult_08', 'b_id1271', 'wavy', CHEST, dict(bare=1, slim=1, yoke=1)),
    ('nyf07', A_ + 'Female_Adult_09', 'b_id1067', 'bob', BLOND, dict(vneck=1)),
    ('nyf08', A_ + 'Female_Adult_11', 'b_id0191', 'coils', BLACK, dict(bare=1)),
    ('nyf09', A_ + 'Female_Adult_13', 'id0246', dict(like='curly', top=.07, sides=.06, nape=.05), BROWN, dict(bare=1)),
    ('nyf10', A_ + 'Female_Adult_14', 'b_id0471', dict(like='curly', top=.06, sides=.05, nape=.04), GREY, dict(bare=1)),
    ('nyf11', A_ + 'Female_Adult_15', 'id0390', 'bob', BROWN, dict(vneck=1, slim=1)),
    ('nyf12', A_ + 'Female_Adult_17', 'b_id0071', 'long', BROWN, dict(bare=1)),
    ('nyf13', P_ + 'Business_Female_01', 'b_id1306', dict(like='afro', top=.045), BLACK, {}),
    ('nyf14', P_ + 'Business_Female_02', 'id0610', 'bob', BLACK, dict(slim=1)),
    ('nyf15', P_ + 'Business_Female_03', 'b_id0461', dict(like='curly', top=.06, sides=.05, nape=.03), BROWN, dict(bare=1)),
    ('nyf16', P_ + 'Business_Female_04', 'id0450', 'bob', BLACK, dict(vneck=1, bare=1)),
    ('nyf17', P_ + 'Construction_Female_01', 'b_id1129', 'tied', GREY, {}),
    ('nyf18', P_ + 'Medical_Female_01', 'b_id1114', 'bun', DARK, dict(bare=1)),
    ('nyf19', P_ + 'Sports_Female_02', 'b_id1154', 'tied', BLACK, dict(bare=1)),
]
for k, src, face, hair, hairc, more in NY: CAST[k] = dict(src=src, face=face, hair=hair, hairc=hairc, hs=512, lite=1, **more)

# ---- people at work, whom a street of New York always has: they are the game's `JOBS` (js/chars.js), so that a doorman stands at a door and does not stroll
_medic = [recolour(.62, .09, (.075, .105, .2), .4), plate(.555, .488, .598, .548), plate(.832, .515, .876, .576)]
_wings = [(.36, .925, .505, 1.0)]        # (a pilot's wings and name, which a doorman has no use for: loose pieces of their own)
JOBS = [
    ('door1', P_ + 'Pilot_Male_01', 'b_id0647', dict(like='coils', top=.02), GREY, dict(drop=_wings)),
    ('door2', P_ + 'Pilot_Male_02', 'id0128', 'short', SILVER, dict(drop=_wings)),
    ('scrubsm', P_ + 'Medical_Male_04', 'b_id0942', 'short', BROWN, dict(skip=['protection'], bare=1, ops={'body': [recolour(.44, .09, (.07, .15, .27), .4)]})),
    ('scrubsf', P_ + 'Medical_Female_01', 'b_id0690', 'bun', DARK, dict(bare=1, ops={'body': [dye((.16, .42, .46))]})),
    ('medicm', P_ + 'Medical_Male_02', 'b_id0711', 'coils', BLACK, dict(ops={'body': _medic})),
    ('medicf', P_ + 'Medical_Female_03', 'b_id0847', 'tied', DARK, dict(ops={'body': _medic})),
    ('build1', P_ + 'Construction_Male_01', 'id0895', 'buzz', BLACK, {}),
    ('build2', P_ + 'Construction_Male_03', 'b_id1035', 'short', DARK, dict(ops={'body': [recolour(.59, .09, (.20, .22, .21), .45)]})),
    ('parks1', P_ + 'Gardener_Male_01', 'id0448', 'short', BLACK, dict(ops={'body': [only_dark(recolour(.08, .06, (.13, .22, .12), .2), .42)]})),
]
for k, src, face, hair, hairc, more in JOBS: CAST[k] = dict(src=src, face=face, hair=hair, hairc=hairc, hs=512, lite=1, **more)

# ---- City Patrol (invented), the Bastion's guards (invented), and robbers. Every real or generic lettering on the uniforms is painted out.
CP, BA = 'CITY PATROL', 'BASTION'; M4 = lambda t: [plate(.12, .452, .172, .485), plate(.834, .447, .886, .48), plate(.380, .497, .462, .534), plate(.555, .556, .606, .612, t)]
FORCE = [
    ('patrol1', P_ + 'Police_Male_03', 'b_id0773', 'short', BLACK, dict(ops={'body': [plate(.430, .186, .570, .246, CP, 180), plate(.584, .552, .640, .582, CP)]})),
    ('patrol2', P_ + 'Police_Male_07', 'id0970', 'coils', BLACK, dict(ops={'body': [plate(.440, .264, .566, .318, CP, 180), plate(.512, .566, .574, .597, CP), plate(.176, .008, .220, .058)]})),
    ('patrolf', P_ + 'Security_Female_01', 'id0512', 'tied', BROWN, dict(nape=.052, ops={'body': [plate(.426, .228, .572, .274, CP, 180), plate(.378, .466, .434, .498, CP)]})),
    ('sentry', P_ + 'Security_Male_01', 'b_id0529', 'crop', GREY, dict(ops={'body': [plate(.12, .489, .188, .556, BA), plate(.825, .489, .892, .556, BA), plate(.534, .448, .586, .473, BA)]})),
    ('sentry2', P_ + 'Security_Female_01', 'id0518', 'crop', BROWN, dict(nape=.052, ops={'body': [plate(.426, .228, .572, .274, BA, 180), plate(.378, .466, .434, .498, BA)]})),
    ('enforcer', P_ + 'Police_Male_04', 'id0742', 'buzz', BLACK, dict(bare=1, ops={'body': M4(BA)})),
    ('marksman', P_ + 'Police_Male_04', 'b_id1470', 'coils', BLACK, dict(bare=1, ops={'body': M4(BA)})),
    ('elite', P_ + 'Business_Male_01', 'b_id1157', 'buzz', BROWN, {}),
    ('rob1', A_ + 'Male_Adult_20', 'b_id1023', 'back', DARK, dict(bare=1, ops={'body': [only_dark(recolour(.05, .06, (.07, .07, .08), .3))]})),
    ('rob2', A_ + 'Female_Adult_04', 'b_id1203', 'crop', BLACK, dict(bare=1)),
]
for k, src, face, hair, hairc, more in FORCE: CAST[k] = dict(src=src, face=face, hair=hair, hairc=hairc, hs=512, lite=1, skip=['pistol', 'hat'], **more)

# ---- other clothes for the two leads (actor.wear({ outfit })): the same head on another body
def outfit(who, src, **more): d = {k: v for k, v in CAST[who].items() if k in ('face', 'hs', 'hair', 'hairc')}; d.update(src=src, **more); return d
CAST.update({
    'mara_suit':  outfit('mara', P_ + 'Business_Female_01'),
    'mara_guard': outfit('mara', P_ + 'Security_Female_01', nape=.052, skip=['pistol', 'hat'], ops=CAST['sentry2']['ops']),
    'mara_works': outfit('mara', P_ + 'Construction_Female_01', skip=['helmet']),
    'jonah_suit':  outfit('jonah', P_ + 'Business_Male_02'),
    'jonah_guard': outfit('jonah', P_ + 'Security_Male_01', skip=['pistol', 'hat'], ops=CAST['sentry']['ops']),
    'jonah_works': outfit('jonah', P_ + 'Construction_Male_07', skip=['helmet']),
})
