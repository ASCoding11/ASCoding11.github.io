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
def dye(rgb, sat=.16, light=.45):
    """white or grey cloth made another colour, its folds kept"""
    def op(c):
        x = c[..., :3] / 255; mx, mn = x.max(2), x.min(2); m = np.clip((sat - (mx - mn) / np.maximum(mx, .05)) / .06, 0, 1) * np.clip((mx - light) / .12, 0, 1); c = c.copy(); c[..., :3] = np.clip((x * (1 - m[..., None]) + mx[..., None] ** 1.6 * np.array(rgb) * m[..., None]) * 255, 0, 255); return c
    return op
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
    'marlow': dict(src='Professions/Medical_Female_02', face='b_id0564', hair=dict(like='bob', nape=.14, top=.25), hairc='#241812', skip=['stetoskop'], drop=[(.545, 0, .66, .036), (.572, .036, .605, .072)], bare=1, ops={'body': [dye((.17, .18, .21))]}),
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
    ('nyf03', A_ + 'Female_Adult_03', 'id0195', dict(like='curly', top=.12, sides=.11, nape=.09), DARK, dict(bare=1)),
    ('nyf04', A_ + 'Female_Adult_04', 'b_id0552', 'buzz', BROWN, dict(bare=1)),
    ('nyf05', A_ + 'Female_Adult_05', 'id0237', 'bob', DARK, dict(bare=1)),
    ('nyf06', A_ + 'Female_Adult_08', 'b_id1271', 'wavy', CHEST, dict(bare=1)),
    ('nyf07', A_ + 'Female_Adult_09', 'b_id1067', 'bob', BLOND, {}),
    ('nyf08', A_ + 'Female_Adult_11', 'b_id0191', 'coils', BLACK, dict(bare=1)),
    ('nyf09', A_ + 'Female_Adult_13', 'id0246', dict(like='curly', top=.07, sides=.06, nape=.05), BROWN, dict(bare=1)),
    ('nyf10', A_ + 'Female_Adult_14', 'b_id0471', dict(like='curly', top=.06, sides=.05, nape=.04), GREY, dict(bare=1)),
    ('nyf11', A_ + 'Female_Adult_15', 'id0390', 'bob', BROWN, {}),
    ('nyf12', A_ + 'Female_Adult_17', 'b_id0071', 'long', BROWN, dict(bare=1)),
    ('nyf13', P_ + 'Business_Female_01', 'b_id1306', dict(like='afro', top=.045), BLACK, {}),
    ('nyf14', P_ + 'Business_Female_02', 'id0610', 'bob', BLACK, {}),
    ('nyf15', P_ + 'Business_Female_03', 'b_id0461', dict(like='curly', top=.06, sides=.05, nape=.03), BROWN, dict(bare=1)),
    ('nyf16', P_ + 'Business_Female_04', 'id0450', 'bob', BLACK, dict(bare=1)),
    ('nyf17', P_ + 'Construction_Female_01', 'b_id1129', 'tied', GREY, {}),
    ('nyf18', P_ + 'Medical_Female_01', 'b_id1114', 'bun', DARK, dict(bare=1)),
    ('nyf19', P_ + 'Sports_Female_02', 'b_id1154', 'tied', BLACK, dict(bare=1)),
]
for k, src, face, hair, hairc, more in NY: CAST[k] = dict(src=src, face=face, hair=hair, hairc=hairc, hs=512, lite=1, **more)
