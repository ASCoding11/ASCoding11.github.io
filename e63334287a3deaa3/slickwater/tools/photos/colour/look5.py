# buildings in every flight: python look5.py out.jpg x,z [x,z …]; one row a building; the flight's name in green when the side seen lies in the sun
import sys, numpy as np, os; from PIL import Image, ImageDraw; import draw as D, sheet3 as Q
from scipy.spatial import cKDTree
T = cKDTree(D.B[:, 3:5]); px = 250; N = [n for n in Q.RES if os.path.exists(D.S + n + '_ft.npz')]; B = Q.best(N); C = sys.argv[2:]; o = Image.new('RGB', (len(N) * px, len(C) * (px + 14)), (20, 20, 20)); d = ImageDraw.Draw(o)
for r, c in enumerate(C):
    x, z = map(float, c.split(',')); b = int(T.query((x, z))[1])
    for i, (n, q) in enumerate(B):
        d.text((i * px + 3, r * (px + 14) + 1), '%s %s %s' % (n, c, 'sun %d' % q[b] if q.get(b) else ''), fill=(120, 255, 120) if q.get(b) else (200, 200, 200))
        try: o.paste(Q.crop(n, b, px - 3), (i * px, r * (px + 14) + 14))
        except Exception as e: pass
o.save(sys.argv[1], quality=90); print(o.size)
