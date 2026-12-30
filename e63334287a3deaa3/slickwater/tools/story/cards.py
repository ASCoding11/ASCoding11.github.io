"""Walter's postcards, from tools/story/cards.js: faded like an old print, with a white edge, small.   python3 tools/story/cards.py <folder with postcard-*.jpg>"""
import sys, glob, os
from PIL import Image, ImageEnhance, ImageOps, ImageFilter
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'story', 'cards'); os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(os.path.join(sys.argv[1], 'postcard-*.jpg'))):
    im = ImageOps.fit(Image.open(f).convert('RGB'), (640, 420), Image.LANCZOS); im = ImageEnhance.Color(im).enhance(0.8); r, g, b = im.split()
    # the blacks lifted and brown, the whites cream
    r = r.point(lambda v: 38 + v * 0.84); g = g.point(lambda v: 30 + v * 0.83); b = b.point(lambda v: 34 + v * 0.70); im = Image.merge('RGB', (r.point(int), g.point(int), b.point(int))).filter(ImageFilter.GaussianBlur(0.4))
    im = ImageOps.expand(im, 14, '#efe6cf'); p = os.path.join(out, os.path.basename(f)[9:]); im.save(p, quality=72, optimize=True, progressive=True); print(os.path.basename(p), os.path.getsize(p))
