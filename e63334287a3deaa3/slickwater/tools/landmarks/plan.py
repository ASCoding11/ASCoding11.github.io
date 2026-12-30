"""A plan of a place as a picture: every building with its number, height and the metres round it, and the streets' names. To find out which building is which.
   python3 plan.py <x> <z> <half width, m> <out.png> [scale, pixels a metre]"""
import json, os, sys, math, numpy as np
from PIL import Image, ImageDraw
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from tile import bld
R = json.load(open(os.path.join(H, '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
x, z, r = map(float, sys.argv[1:4]); s = float(sys.argv[5]) if len(sys.argv) > 5 else 1000 / r / 2
im = Image.new('RGB', (int(2 * r * s),) * 2, '#fff'); d = ImageDraw.Draw(im); P = lambda a, b: ((a - x + r) * s, (b - z + r) * s)
for q in R['E']:
    a, b = N[q[0]], N[q[1]]; m = (a + b) / 2
    if abs(m[0] - x) > r or abs(m[1] - z) > r: continue
    d.line([P(a[0], a[1]), P(b[0], b[1])], fill='#e8c060', width=3); nm = R['names'][q[2]] if isinstance(q[2], int) and 0 <= q[2] < len(R['names']) else '?'; d.text(P(m[0], m[1]), nm, fill='#a04000')
for e, c, W, Y, roofs, bi, bh, k in bld(x, z, r * 1.5):
    for w in W: d.line([P(w[0], w[1]), P(w[2], w[3])], fill='#000', width=1)
    q = P((W[:, 0].min() + W[:, 0].max()) / 2, (W[:, 1].min() + W[:, 1].max()) / 2); d.text((q[0] - 14, q[1] - 10), '%d\n%.0f' % (k[2], bh[1]), fill='#0050c0')
g = 10 if r < 90 else 50
for i in range(math.ceil((x - r) / g), math.floor((x + r) / g) + 1): d.line([P(i * g, z - r), (P(i * g, z - r)[0], 8)], fill='#c00'); d.text((P(i * g, 0)[0] + 2, 0), str(i * g), fill='#c00')
for i in range(math.ceil((z - r) / g), math.floor((z + r) / g) + 1): d.line([(0, P(0, i * g)[1]), (8, P(0, i * g)[1])], fill='#c00'); d.text((0, P(0, i * g)[1] + 1), str(i * g), fill='#c00')
im.save(sys.argv[4])
