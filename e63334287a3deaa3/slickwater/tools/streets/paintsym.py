"""assets/streets/paint.png: the words and signs painted on the road, 4 cells side by side of 128 x 256 (the driver comes from below): BUS, ONLY, a bicycle under an arrow,
a bicycle under two chevrons (shared lane). White on black, our own drawing; the letters are plain strokes.   python3 paintsym.py   (pillow)"""
import os
from PIL import Image, ImageDraw
K = 4; im = Image.new('L', (512 * K, 256 * K), 0); d = ImageDraw.Draw(im)
def line(c, pts, w): p = [((c * 128 + x) * K, y * K) for x, y in pts]; d.line(p, fill=255, width=int(w * K), joint='curve')
def arc(c, x0, y0, x1, y1, a, b, w): d.arc([(c * 128 + x0) * K, y0 * K, (c * 128 + x1) * K, y1 * K], a, b, fill=255, width=int(w * K))
def poly(c, pts): d.polygon([((c * 128 + x) * K, y * K) for x, y in pts], fill=255)
def box(c, x0, y0, x1, y1): d.rectangle([(c * 128 + x0) * K, y0 * K, (c * 128 + x1) * K - 1, y1 * K - 1], fill=255)
T, Y0, Y1 = 9, 10, 246                                                       # stroke, top and foot of the tall letters
def letter(c, ch, x, w):
    a, b, m = x, x + w, 128
    if ch == 'B':
        box(c, a, Y0, a + T, Y1)
        for y0, y1 in ((Y0, m + 6), (m - 6, Y1)): r = w * .55; box(c, a, y0, b - r, y0 + 12); box(c, a, y1 - 12, b - r, y1); arc(c, b - 2 * r, y0, b, y0 + 60, 270, 360, T + 2); arc(c, b - 2 * r, y1 - 60, b, y1, 0, 90, T + 2); box(c, b - T - 1, y0 + 29, b, y1 - 29)
    if ch in 'UO':
        box(c, a, Y0 + (0 if ch == 'U' else 30), a + T, Y1 - 30); box(c, b - T, Y0 + (0 if ch == 'U' else 30), b, Y1 - 30); arc(c, a, Y1 - 60, b, Y1, 0, 180, T + 1)
        if ch == 'O': arc(c, a, Y0, b, Y0 + 60, 180, 360, T + 1)
    if ch == 'S':
        arc(c, a, Y0, b, Y0 + 60, 180, 360, T + 1); box(c, a, Y0 + 29, a + T, 98); box(c, b - T, Y0 + 29, b, 62); line(c, [(a + T / 2, 96), (a + T / 2 + 2, 108), (b - T / 2 - 2, 148), (b - T / 2, 160)], T + 2)
        box(c, b - T, 158, b, Y1 - 29); box(c, a, 194, a + T, Y1 - 29); arc(c, a, Y1 - 60, b, Y1, 0, 180, T + 1)
    if ch == 'N': box(c, a, Y0, a + T, Y1); box(c, b - T, Y0, b, Y1); poly(c, [(a, Y0), (a + T + 1, Y0), (b, Y1), (b - T - 1, Y1)])
    if ch == 'L': box(c, a, Y0, a + T, Y1); box(c, a, Y1 - 14, b, Y1)
    if ch == 'Y': m_ = (a + b) / 2; poly(c, [(a, Y0), (a + T + 1, Y0), (m_ + T / 2, 140), (m_ - T / 2, 140)]); poly(c, [(b, Y0), (b - T - 1, Y0), (m_ - T / 2, 140), (m_ + T / 2, 140)]); box(c, m_ - T / 2, 136, m_ + T / 2, Y1)
for i, ch in enumerate('BUS'): letter(0, ch, 6 + i * 41, 34)
for i, ch in enumerate('ONLY'): letter(1, ch, 4 + i * 31, 26)
def bike(c, y):                                                              # wheels, frame, bars and saddle, as tall as a road sign has to be to look right from a saddle
    for x in (34, 94): d.ellipse([(c * 128 + x - 25) * K, (y - 34) * K, (c * 128 + x + 25) * K, (y + 34) * K], outline=255, width=6 * K)
    line(c, [(34, y), (50, y - 52), (84, y - 52), (60, y), (34, y)], 6); line(c, [(60, y), (47, y - 62)], 6); line(c, [(94, y), (82, y - 66), (94, y - 70)], 6); line(c, [(38, y - 64), (56, y - 64)], 8)
bike(2, 206); box(2, 59, 50, 69, 118); poly(2, [(64, 6), (88, 56), (40, 56)])
bike(3, 206)
for y in (14, 62): poly(3, [(64, y), (110, y + 40), (110, y + 62), (64, y + 22), (18, y + 62), (18, y + 40)])
im.resize((512, 256), Image.LANCZOS).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'streets', 'paint.png'), optimize=True)
