#!/usr/bin/env python3
"""Make the WebP copies of a game's preview.jpg that the Back Room cards and What's new covers show.

    python3 .github/scripts/previews.py e63334287a3deaa3/<game> [more folders]   remake them for these games
    python3 .github/scripts/previews.py                                          make any that are missing

Each folder's preview.jpg (1920 x 1200) gets preview-640.webp and preview-1280.webp beside it, the same picture made
smaller. The Back Room page picks the smallest one that is still sharp for each card (srcset), and a cover takes the
1280 one on ordinary screens; screens sharp enough to need more still get preview.jpg itself. So whenever a game's
preview.jpg changes, run this for that game and commit the two .webp files with it, or its card keeps the old picture.
(If a copy is missing, the card falls back to preview.jpg, so a new game never shows a broken picture.)
Needs Pillow (pip install pillow). See README.md, "Faster opens".
"""
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BACK_ROOM = os.path.join(ROOT, 'e63334287a3deaa3')
WIDTHS = (640, 1280)
QUALITY = 88   # looks the same as preview.jpg at card size; lower starts to soften detailed shots


def make(folder):
    src = os.path.join(folder, 'preview.jpg')
    im = Image.open(src).convert('RGB')
    w, h = im.size
    for tw in WIDTHS:
        if tw >= w:
            continue
        out = os.path.join(folder, 'preview-%d.webp' % tw)
        im.resize((tw, round(h * tw / w)), Image.LANCZOS).save(out, 'WEBP', quality=QUALITY, method=6)
        print('made', os.path.relpath(out, ROOT))


def main(args):
    if args:
        for a in args:
            make(os.path.join(ROOT, a) if not os.path.isabs(a) else a)
        return
    for name in sorted(os.listdir(BACK_ROOM)):
        d = os.path.join(BACK_ROOM, name)
        if os.path.isfile(os.path.join(d, 'preview.jpg')) and not all(
                os.path.isfile(os.path.join(d, 'preview-%d.webp' % tw)) for tw in WIDTHS):
            make(d)


if __name__ == '__main__':
    main(sys.argv[1:])
