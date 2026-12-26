#!/usr/bin/env python3
"""Openly licensed street photos near a place in the game, on one sheet: what does it really look like there?

  python3 -I tools/photos/near.py <folder> x z [radius m, 120] [most, 24] [every nth, 1]
  python3 -I tools/photos/near.py <folder> box x0 z0 x1 z1 [most] [every nth]

Asks Panoramax (panoramax.xyz: street photos people have put there under CC BY-SA 4.0 or the French open licence), puts the photos
into <folder>/img and <folder>/sheet.jpg, and prints a line for each: number, place in the game's metres, which way it looks (degrees from the
game's uptown, 90 east: 'yaw' of tests/tour.json), day, who took it, licence, file.

What it is for: LOOKING, as you would stand there: is that wall granite or brick, which colour, how high the base, what stands at the curb. Facts
like these belong to nobody. The photos themselves stay out of the repository and out of the game (no textures made from them, no signs or brands
taken over); keep <folder> outside of it. Name the photographers whose pictures you used in credits/<part>.md.
There are about 700 south of 59th Street: a lot at W 40 St between Seventh and Ninth, the Hudson greenway from W 46 to W 55 St, First Avenue from
E 54 St to the bridge, the East River walk from E 53 to E 60 St, some round City Hall, the Trade Center, Broadway downtown, the Brooklyn Bridge, Sixth
Avenue at 51st. Everywhere else mostly none. Google's pictures may not be used this way.
"""
import json, os, subprocess, sys
CX = [836.21795, 738.47431, -538.74791, -0.02339, -0.11085, -0.00038]; CZ = [539.17812, -409.71512, -971.04418, -0.04215, 0.0615, -0.00069]      # degrees (from -73.98, 40.75, times 100) -> the game's metres
LO = [-73.985561653, 0.010355816, -0.005744681, -6.79e-07, -8.47e-07, 6.79e-07]; LA = [40.757898784, -0.004368278, -0.007874603, -4.67e-07, 5.11e-07, -1.48e-07]      # and back (from km)
poly = lambda c, u, v: c[0] + c[1] * u + c[2] * v + c[3] * u * u + c[4] * u * v + c[5] * v * v
world = lambda lo, la: (poly(CX, (lo + 73.98) * 100, (la - 40.75) * 100), poly(CZ, (lo + 73.98) * 100, (la - 40.75) * 100))
lonlat = lambda x, z: (poly(LO, x / 1000, z / 1000), poly(LA, x / 1000, z / 1000))
get = lambda url, f: subprocess.run(['curl', '-s', '-L', '-m', '40', '-A', 'map-tools/1.0', '-o', f, url]).returncode == 0

def main(a):
    d = a[0]; os.makedirs(d + '/img', exist_ok=True)
    if a[1] == 'box': x0, z0, x1, z1 = sorted([float(a[2]), float(a[4])])[0], min(float(a[3]), float(a[5])), max(float(a[2]), float(a[4])), max(float(a[3]), float(a[5])); rest = a[6:]
    else: x, z = float(a[1]), float(a[2]); r = float(a[3]) if len(a) > 3 else 120; x0, z0, x1, z1 = x - r, z - r, x + r, z + r; rest = a[4:]
    most = int(rest[0]) if rest else 24; nth = int(rest[1]) if len(rest) > 1 else 1
    c = [lonlat(x, z) for x in (x0, x1) for z in (z0, z1)]; q = d + '/q.json'
    box = '%.6f,%.6f,%.6f,%.6f' % (min(p[0] for p in c), min(p[1] for p in c), max(p[0] for p in c), max(p[1] for p in c))
    if not get('https://api.panoramax.xyz/api/search?bbox=%s&limit=1000' % box, q): sys.exit('no answer')
    L = []
    for f in json.load(open(q)).get('features', []):
        x, z = world(*f['geometry']['coordinates'][:2]); p = f['properties']
        if x0 <= x <= x1 and z0 <= z <= z1: L.append((f.get('collection') or '', p.get('datetime') or '', f['id'], x, z, p, f.get('assets') or {}))
    L.sort(key=lambda e: e[:3]); print(len(L), 'photos there'); L = L[::nth][:most]; out = []
    for i, (s, t, n, x, z, p, h) in enumerate(L):
        n = ''.join(k for k in n if k.isalnum() or k == '-'); f = '%s/img/%s.jpg' % (d, n); u = (h.get('sd') or h.get('hd') or h.get('thumb') or {}).get('href', '')
        if not u.startswith('https://') or not os.path.exists(f) and not get(u, f): continue
        az = p.get('view:azimuth'); yaw = None if az is None else round((az - 29) % 360)
        print('%2d  x %.0f z %.0f  yaw %s  %s  %s, %s  %s' % (i, x, z, yaw, t[:10], p.get('geovisio:producer'), p.get('license'), f)); out.append((i, x, z, yaw, f))
    try: from PIL import Image, ImageDraw
    except ImportError: return print('(no PIL: look at the files one by one)')
    W, H, C = 460, 345, 4; im = Image.new('RGB', (W * C, H * ((len(out) + C - 1) // C or 1))); g = ImageDraw.Draw(im)
    for k, (i, x, z, yaw, f) in enumerate(out):
        at = (k % C * W, k // C * H)
        try: b = Image.open(f).convert('RGB'); b.thumbnail((W, H)); im.paste(b, at)
        except Exception as e: print(i, 'not a picture', e)
        g.text((at[0] + 5, at[1] + 5), '%d  %.0f, %.0f  yaw %s' % (i, x, z, yaw), fill=(255, 255, 0), stroke_width=2, stroke_fill=(0, 0, 0))
    im.save(d + '/sheet.jpg', quality=86); print(d + '/sheet.jpg')

if __name__ == '__main__':
    if len(sys.argv) < 4: sys.exit(__doc__)
    main(sys.argv[1:])
