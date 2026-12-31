"""The street cameras' pictures, from tools/story/cctv.js: gray, soft, dark at the edges, small.   python3 tools/story/cctv.py <folder with cam1A.jpg ...>"""
import sys, glob, os
from PIL import Image, ImageOps, ImageFilter, ImageChops, ImageDraw
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'story', 'cctv'); os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(os.path.join(sys.argv[1], 'cam[1-4][ABC].jpg'))):
    im = ImageOps.grayscale(Image.open(f)).resize((480, 300), Image.LANCZOS); im = ImageOps.autocontrast(im, cutoff=1).filter(ImageFilter.GaussianBlur(0.5))
    v = Image.new('L', im.size, 90); ImageDraw.Draw(v).ellipse((-70, -60, 550, 360), fill=255); im = ImageChops.multiply(im, v.filter(ImageFilter.GaussianBlur(50)))
    p = os.path.join(out, os.path.basename(f)[3:]); im.save(p, quality=62, optimize=True); print(os.path.basename(p), os.path.getsize(p))
