"""What a place looks like from above: New York State's 2024 aerial photo, turned so that the avenues run up the picture as in the game.
   python3 aerial.py <x> <z> <half-width in metres> <out.jpg>      a grid line every 10 m (bold every 50), its numbers are the world's metres
   For looking at only: roofs, courts, plazas, setbacks. The high towers lean away from the camera. Needs pyproj and pillow."""
import sys, os, math, io, urllib.parse, urllib.request
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'city'))
from PIL import Image, ImageDraw
import numpy as np
from common import w2263, O
x, z, r = map(float, sys.argv[1:4]); FT = 0.3048006096
a = np.array(w2263(np.array([O[0], O[0] + 1000.0, O[0]]), np.array([O[1], O[1], O[1] + 1000.0]))).T        # where (0,0), 1000 ft east and north land in the world
M = np.column_stack([(a[1] - a[0]) / 1000, (a[2] - a[0]) / 1000]); back = lambda p: np.linalg.solve(M, np.array(p) - a[0]) + O
c = back((x, z)); half = r * 1.45 / FT; n = 1600
q = dict(bbox='%f,%f,%f,%f' % (c[0] - half, c[1] - half, c[0] + half, c[1] + half), bboxSR=2263, imageSR=2263, size='%d,%d' % (n, n), format='jpg', f='image', layers='')
im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request('https://orthos.its.ny.gov/arcgis/rest/services/wms/2024/MapServer/export?' + urllib.parse.urlencode(q), headers={'User-Agent': 'map-check/1.0'}), timeout=60).read())).convert('RGB')
N = 900; pts = [back((x + (u - .5) * 2 * r, z + (v - .5) * 2 * r)) for u, v in ((0, 0), (1, 0), (0, 1))]; px = [((p[0] - c[0] + half) / (2 * half) * n, (c[1] + half - p[1]) / (2 * half) * n) for p in pts]
A = ((px[1][0] - px[0][0]) / N, (px[2][0] - px[0][0]) / N, px[0][0], (px[1][1] - px[0][1]) / N, (px[2][1] - px[0][1]) / N, px[0][1])
im = im.transform((N, N), Image.AFFINE, A, Image.BICUBIC); d = ImageDraw.Draw(im, 'RGBA'); s = N / (2 * r); g = 10 if r <= 90 else 50
for k in range(int((x - r) // g) + 1, int((x + r) // g) + 1): X = (k * g - x + r) * s; d.line((X, 0, X, N), fill=(255, 255, 0, 120 if k * g % 50 == 0 else 45)); (k * g % 50 == 0 or r <= 45) and d.text((X + 2, 2), str(k * g), fill=(255, 255, 0))
for k in range(int((z - r) // g) + 1, int((z + r) // g) + 1): Y = (k * g - z + r) * s; d.line((0, Y, N, Y), fill=(255, 255, 0, 120 if k * g % 50 == 0 else 45)); (k * g % 50 == 0 or r <= 45) and d.text((2, Y + 2), str(k * g), fill=(255, 255, 0))
im.save(sys.argv[4], quality=88)
