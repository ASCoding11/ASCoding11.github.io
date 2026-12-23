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
CAST = {
    'mara':  dict(src='Adults/Female_Adult_07', face='id0359', hs=1024, hair='tied', hairc='#2a1c14', bare=1, ops={'body': [recolour(.94, .07, (.42, .44, .43), .55)]}),
    'jonah': dict(src='Adults/Male_Adult_12', face='id0217', hs=1024, hair='short', hairc='#1d1511'),
}
