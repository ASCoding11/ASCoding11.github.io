#!/usr/bin/env python3
"""python3 -I pack.py <folder make.js wrote to> <assets/tex/signs.webp>: the signs' colours, with how much lights up at night as alpha."""
import sys
from PIL import Image
a = Image.open(sys.argv[1] + '/signs_rgb.png').convert('RGB')
a.putalpha(Image.open(sys.argv[1] + '/signs_a.png').convert('L').point(lambda v: max(1, v)))
a.save(sys.argv[2], 'WEBP', quality=80, method=6, exact=True)
