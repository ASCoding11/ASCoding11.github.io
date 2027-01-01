"""Pictures drawn both when a room is baked (rooms/<id>.py) and when a packed one is corrected in place (repaint.py). Needs only pillow and numpy."""
import numpy as np
from PIL import Image, ImageDraw
def worn(im, seed=1, k=.25, col=(120, 105, 85)):   # rubbed and dirty
    r = np.random.default_rng(seed); w, h = im.size; n = np.zeros((h, w))
    for s, a in ((8, .5), (24, .3), (90, .2)): g = r.random((max(2, h * s // max(w, h) + 2), max(2, w * s // max(w, h) + 2))); n += a * np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255
    n = np.clip((n - .5) * 3.2, 0, 1)[..., None] * k; a = np.asarray(im).astype(float); return Image.fromarray((a * (1 - n) + np.array(col) * n).clip(0, 255).astype(np.uint8))
# everybody who has worked behind the clock has signed the wall: name, whose hand (a font), its size, colour, where its middle is (0..1 across and down) and how crooked
NAMES = (('E. Tully 1913', 'PlayfairDisplay', 50, '#3a2a20', .18, .12, 1), ('Oiled Nov. 1918', 'Caveat', 48, '#4a3a30', .53, .10, -2), ('M. Rourke', 'Caveat', 60, '#2f3b52', .83, .15, 3),
    ('J.P. + Ada', 'Caveat', 60, '#5a3026', .14, .34, -5), ('3 min slow, 1931', 'Caveat', 44, '#3d3630', .45, .28, 1), ('Snow in the VI', 'Caveat', 48, '#39404a', .80, .36, 2),
    ('Tully & Son 1947', 'PlayfairDisplay', 40, '#3a2a20', .22, .54, 0), ('New glass 1954', 'Caveat', 48, '#5b4632', .53, .47, 2), ('nobody noticed', 'Caveat', 34, '#6a5846', .55, .59, -1), ('B. Osei 1976', 'PermanentMarker', 36, '#27406b', .83, .56, -3),
    ('cleaned 1998', 'Caveat', 44, '#474039', .14, .72, 3), ('pigeons 2004', 'PermanentMarker', 32, '#5b1f1c', .42, .75, -2), ('S. Lindo 2011', 'PermanentMarker', 38, '#1f1f22', .77, .76, 2),
    ('W. QUILL, visitor', 'PlayfairDisplay', 34, '#2b2723', .25, .90, -1), ('still right', 'Caveat', 52, '#2f3b52', .60, .91, 4))
def names(font, w=900, h=460):   # font(name, size)
    im = Image.new('RGB', (w, h), '#cbbfa6'); had = []
    for t, f, s, c, x, y, q in NAMES:
        F = font(f, s); a, b, e, g = F.getbbox(t); m = Image.new('L', (int(e - a) + 24, int(g - b) + 24), 0); ImageDraw.Draw(m).text((12 - a, 12 - b), t, font=F, fill=225)
        m = m.rotate(q, expand=True, resample=Image.BICUBIC); X, Y = int(x * w - m.width / 2), int(y * h - m.height / 2); im.paste(Image.new('RGB', m.size, c), (X, Y), m)
        k = m.getbbox(); k = (X + k[0], Y + k[1], X + k[2], Y + k[3]); assert k[0] > 5 and k[1] > 5 and k[2] < w - 5 and k[3] < h - 5, t + ' runs off the wall'
        for o, n in had: assert k[0] > n[2] or k[2] < n[0] or k[1] > n[3] or k[3] < n[1], t + ' runs into ' + o
        had.append((t, k))
    return worn(im, 6)
