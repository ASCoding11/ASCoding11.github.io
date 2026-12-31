"""Makes the relief of a shiny floor or panel again (assets/rooms/tex/s_<name>.512 and .256.nr.webp) from the scan's own 1024 picture.

    python3 tools/rooms/smooth.py herring marble ...        in the game's folder; needs numpy and Pillow

The 1024 pictures were packed with loss, and on a nearly smooth surface half of what is left are the packing's 8 and 16 pixel blocks: shiny floors
showed them as a mosaic. Six light blurs that wrap round (as the tile does) take the blocks out and leave the grain and the joints a little softer;
the result is kept without loss, like relief() in surfs.py does it. Not for rough surfaces: there the blocks don't show, and the blur would."""
import sys, numpy as np
from PIL import Image
T = 'assets/rooms/tex/s_%s.%d.nr.webp'
def blur(a, k):
    for _ in range(k):
        for ax in (0, 1): a = (np.roll(a, 1, ax) + 2 * a + np.roll(a, -1, ax)) / 4
    return a
for n in sys.argv[1:]:
    b = blur(np.asarray(Image.open(T % (n, 1024)).convert('RGBA')).astype(float), 6)
    for s in (512, 256):
        f = 1024 // s; c = b.reshape(s, f, s, f, 4).mean((1, 3)); c[..., 2] = c[..., 2] // 4 * 4 + 2   # (roughness in steps of 4: half the size, nothing to see)
        Image.fromarray(c.round().clip(0, 255).astype(np.uint8), 'RGBA').save(T % (n, s), lossless=True, method=6, exact=True); print(n, s)
