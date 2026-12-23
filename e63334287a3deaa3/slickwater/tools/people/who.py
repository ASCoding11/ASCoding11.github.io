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
