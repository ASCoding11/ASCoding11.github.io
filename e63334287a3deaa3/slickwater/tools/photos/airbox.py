# The State's newest aerial photo of a piece of the city with a grid of the game's metres on it: what stands there today, what a court or a plaza looks like.
#   python3 -B tools/photos/airbox.py out.jpg x0 z0 x1 z1 [ny_2024] [dots a metre, 12]       (a mark every 10 m; tall roofs lean, so trust the ground and low roofs)
import sys, math; a = sys.argv[1:]; sys.argv = ['x']; sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
import air, numpy as np
from PIL import Image, ImageDraw
o, (x0, z0, x1, z1), nm, sc = a[0], map(float, a[1:5]), a[5] if len(a) > 5 else 'ny_2024', float(a[6]) if len(a) > 6 else 12
p = air.picture(air.AIR[nm], x0, z0, x1, z1); im = p if isinstance(p, Image.Image) else Image.fromarray(np.asarray(p).astype('uint8')); im = im.convert('RGB').resize((int((x1 - x0) * sc), int((z1 - z0) * sc)), Image.LANCZOS); d = ImageDraw.Draw(im)
for x in range(math.ceil(x0 / 10) * 10, int(x1) + 1, 10): d.line(((x - x0) * sc, 0, (x - x0) * sc, 8), fill=(255, 0, 0)); d.text(((x - x0) * sc + 2, 8), str(x), fill=(255, 60, 60))
for z in range(math.ceil(z0 / 10) * 10, int(z1) + 1, 10): d.line((0, (z - z0) * sc, 8, (z - z0) * sc), fill=(255, 0, 0)); d.text((10, (z - z0) * sc - 5), str(z), fill=(255, 60, 60))
im.save(o, quality=90); print(o, im.size)
