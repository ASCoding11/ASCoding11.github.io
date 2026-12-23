#!/usr/bin/env python3
"""The rooms behind the glass (assets/tex/rooms.webp): Poly Haven's indoor panoramas (CC0), cut to the part seen from the street.

  python3 tools/tex/rooms.py CACHE     downloads into CACHE, writes assets/tex/rooms.webp (and CACHE/check.jpg to look at)

A cell is 240 degrees round (120 each way from the middle of the back wall) by 100 up and down (55 below, 45 above), so a
shader can look a direction up (js/city/facade.js, room). Cells go left to right, top to bottom, in the order of ROOMS:
20 shops (the first 9 places to eat or drink, then things to buy), 12 homes, 4 lobbies. at: which way the
panorama's camera looks at the back wall, 0..1 across the picture. Panoramas with people, paintings or brands in them are left out, or
blurred there (BLUR).
"""
import sys, os, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageFilter
ROOMS = [('comfy_cafe', .38), ('warm_bar', .69), ('warm_restaurant_night', .08), ('cowboy_town_saloon', .85), ('aft_lounge', .16), ('colorful_studio', .70), ('billiard_hall', .62), ('anniversary_lounge', .80), ('cowboy_town_hall', .45),
         ('witsand_woolshop', .42), ('phone_shop', .80), ('decor_shop', .72), ('gear_store', .76), ('christmas_photo_studio_04', .69), ('brown_photostudio_07', .10), ('carpentry_shop_02', .18), ('sculpture_exhibition', .42), ('provence_studio', .82), ('christmas_photo_studio_06', .72), ('yoga_room', .66),
         ('lythwood_room', .84), ('lythwood_lounge', .15), ('hotel_room', .28), ('kiara_interior', .88), ('relax_inn_seaview_suite', .30), ('combination_room', .12), ('photo_studio_loft_hall', .14), ('cabin', .20), ('reading_room', .84), ('small_empty_room_2', .18), ('studio_country_hall', .10), ('brown_photostudio_04', .19),
         ('st_fagans_interior', .40), ('entrance_hall', .12), ('vestibule', .50), ('ballroom', .33)]
W, H, COLS = 1024, 512, 4
# real shops' signs and a portrait, blurred until nothing can be read: boxes in a cell (x0, y0, x1, y1)
BLUR = {'phone_shop': [(0, 140, 215, 395), (225, 325, 350, 405), (490, 262, 610, 306), (380, 150, 670, 205), (630, 280, 770, 362), (690, 175, 950, 212), (755, 320, 985, 362), (960, 200, 1024, 268)], 'sculpture_exhibition': [(200, 155, 285, 280)]}
def get(cache, k):
    f = os.path.join(cache, k + '.jpg')
    if not os.path.exists(f):
        u = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/' + k + '.jpg'
        b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'asset-fetch/1.0'}), timeout=100).read(); open(f + '.part', 'wb').write(b); os.rename(f + '.part', f)
    m = Image.open(f); m.draft('RGB', (4096, 2048)); return m.convert('RGB').resize((4096, 2048), Image.LANCZOS)
def cell(cache, k, at):
    a = np.asarray(get(cache, k)); n = a.shape[1]; w = int(n * 240 / 360); x0 = int(at * n) - w // 2
    a = np.take(a, np.arange(x0, x0 + w) % n, axis=1)[int(2048 * 45 / 180):int(2048 * 145 / 180)]
    c = Image.fromarray(a).resize((W, H), Image.LANCZOS); soft = c.filter(ImageFilter.GaussianBlur(9))
    for b in BLUR.get(k, ()): c.paste(soft.crop(b), b)
    m = np.asarray(c).astype(np.float32) / 255
    lin = m ** 2.2; l = lin.mean(axis=(0, 1)); g = float(l @ [.2126, .7152, .0722])       # even them out: the same brightness on average, half of the colour cast taken off
    lin *= (0.20 / g) * (g / np.maximum(l, 1e-3)) ** 0.45; lin = lin / (1 + np.maximum(lin - 0.8, 0) * 0.8)
    return Image.fromarray((np.clip(lin, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8))
if __name__ == '__main__':
    cache = sys.argv[1]; os.makedirs(cache, exist_ok=True); rows = -(-len(ROOMS) // COLS)
    with cf.ThreadPoolExecutor(4) as p: C = list(p.map(lambda r: cell(cache, *r), ROOMS))
    A = Image.new('RGB', (W * COLS, H * rows))
    for i, c in enumerate(C): A.paste(c, (i % COLS * W, i // COLS * H))
    out = os.path.join(os.path.dirname(__file__), '../../assets/tex/rooms.webp'); A.save(out, quality=74, method=5); print(A.size, os.path.getsize(out) // 1024, 'KB')
    A.resize((1920, 1920 * A.height // A.width)).save(os.path.join(cache, 'check.jpg'), quality=85)
