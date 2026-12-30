# duo.py out.jpg height file... : pictures beside each other, all of one height
import sys
from PIL import Image
out, h, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
P = []
for f in files:
    crop = None
    if '@' in f: f, c = f.split('@'); crop = [float(v) for v in c.split(',')]
    p = Image.open(f).convert('RGB')
    if crop: w, H = p.size; p = p.crop((int(crop[0]*w), int(crop[1]*H), int(crop[2]*w), int(crop[3]*H)))
    P.append(p.resize((max(1, round(p.width * h / p.height)), h), Image.LANCZOS))
W = sum(p.width for p in P); o = Image.new('RGB', (W, h)); x = 0
for p in P: o.paste(p, (x, 0)); x += p.width
o.save(out, quality=88); print(o.size)
