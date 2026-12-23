#!/usr/bin/env python3
"""The picture for a game's loading screen (e63334287a3deaa3/loadscreen.js).

  python3 .github/scripts/loadart.py picture.png e63334287a3deaa3/<game>/load.webp

Writes the picture as a WebP small enough not to hold the game up (1440 wide, under about 90 KB; a third
argument allows more, for a busy picture in a game whose download is large anyway) and prints the tiny
copy that goes in the page as `tiny`, on screen until the real one has arrived. Needs Pillow."""
import base64, io, sys
from PIL import Image

src, out = sys.argv[1:3]
most = int(sys.argv[3]) if len(sys.argv) > 3 else 90
im = Image.open(src).convert('RGB')
im = im.resize((1440, round(im.height * 1440 / im.width)), Image.LANCZOS)
for q in (72, 64, 56, 48, 40, 32):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
    if b.tell() <= most * 1024: break
open(out, 'wb').write(b.getvalue())
t = io.BytesIO(); im.resize((24, round(im.height * 24 / im.width)), Image.LANCZOS).save(t, 'WEBP', quality=30, method=6)
print(f'{out}: {b.tell() // 1024} KB at quality {q}')
print("tiny: 'data:image/webp;base64," + base64.b64encode(t.getvalue()).decode() + "'")
