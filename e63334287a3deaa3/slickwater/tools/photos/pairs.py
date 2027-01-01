#!/usr/bin/env python3
"""The game beside open street photos, from the same spot with the same lens (tools/photos/pairs.json: 27 Panoramax pictures south of 59th Street,
CC BY-SA 4.0 or etalab-2.0; "placed": somebody has checked the spot, the others stand where the phone said it was, up to 20 m off).

  python3 -B tools/photos/pairs.py fetch <folder> [n ...]        the photos into a folder outside the repo (never commit them)
  node tests/pairs.js <folder> [n ...]                           our pictures beside them, g<n>.jpg (Q=medium PORT=8971 H24=<hour>)
  python3 -B tools/photos/pairs.py join <folder> <out.jpg> [n ...]   photo | game, 520 dots high
  python3 -B tools/photos/pairs.py tone <folder> [n ...]         how light and how colourful both are: streets and walls (no sky, no leaves), by lightness

What tone said on 24 December 2026 (13 pairs by day): the darkest tenth of a photo is at .33, ours at .41; the lightest hundredth .92 against .86; and in the shade
(lightness .35 to .55) the photos are grey (b -.001) where ours are blue (b -.027), with twice the colour. The middle is the same (.59 and .60)."""
import json, os, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); ROWS = json.load(open(HERE + '/pairs.json'))


def pick(a): return [r for r in ROWS if not a or r['n'] in {int(v) for v in a}]


def fetch(d, a):
    os.makedirs(d, exist_ok=True)
    for r in pick(a):
        f = '%s/p%d.jpg' % (d, r['n'])
        if os.path.exists(f): continue
        try: b = urllib.request.urlopen(urllib.request.Request(r['url'], headers={'User-Agent': 'map-tools/1.0'}), timeout=60).read()
        except Exception as e: print(r['n'], 'no picture:', e); continue
        open(f, 'wb').write(b); print(r['n'], r['at'], len(b) // 1024, 'kB')


def both(d, a): return [(r, '%s/p%d.jpg' % (d, r['n']), '%s/g%d.jpg' % (d, r['n'])) for r in pick(a) if os.path.exists('%s/p%d.jpg' % (d, r['n'])) and os.path.exists('%s/g%d.jpg' % (d, r['n']))]


def join(d, out, a):
    from PIL import Image
    H, rows, row, w = 520, [], [], 0
    for r, p, g in both(d, a):
        two = [Image.open(f).convert('RGB') for f in (p, g)]; two = [i.resize((round(i.width * H / i.height), H)) for i in two]; c = Image.new('RGB', (two[0].width + two[1].width + 4, H), '#fff'); c.paste(two[0], (0, 0)); c.paste(two[1], (two[0].width + 4, 0))
        if row and w + c.width > 1900: rows.append(row); row = []; w = 0
        row.append(c); w += c.width + 12
    if row: rows.append(row)
    if not rows: return print('nothing to join')
    o = Image.new('RGB', (max(sum(c.width + 12 for c in r) for r in rows), len(rows) * (H + 12)), '#111'); y = 0
    for r in rows:
        x = 0
        for c in r: o.paste(c, (x, y)); x += c.width + 12
        y += H + 12
    o.save(out, quality=88); print(out, o.size)


def tone(d, a):
    import numpy as np
    from PIL import Image
    def lab(f):   # OKLab, 300 dots wide
        i = Image.open(f).convert('RGB'); i = i.resize((300, round(i.height * 300 / i.width)), Image.BOX); v = np.asarray(i, float).reshape(-1, 3) / 255; l = np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
        q = np.cbrt(l @ np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]]).T)
        return q @ np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]]).T
    def rest(q):
        C = np.hypot(q[:, 1], q[:, 2]); h = np.degrees(np.arctan2(q[:, 2], q[:, 1])) % 360; return ~((h > 100) & (h < 160) & (C > .03)) & ~((h > 225) & (h < 290) & (C > .03) & (q[:, 0] > .55))
    B = [(lab(p), lab(g)) for r, p, g in both(d, a) if a or (r['placed'] and r['n'] not in (5, 10, 14, 18))]
    if not B: return print('no pairs')
    print(len(B), 'pairs; every number: photo / game'); cut = [0, .35, .55, .75, 1.01]
    for lo, hi in zip(cut, cut[1:]):
        o = [[], []]
        for two in B:
            for k in (0, 1):
                q = two[k]; m = rest(q) & (q[:, 0] >= lo) & (q[:, 0] < hi)
                if m.sum() > 60: o[k].append((m.mean() * 100, q[m, 1].mean(), q[m, 2].mean(), np.hypot(q[m, 1], q[m, 2]).mean()))
        p, g = (np.mean(v, 0) if v else np.zeros(4) for v in o); print('lightness %.2f-%.2f: %4.1f / %4.1f %% of the picture, green-red a %+.4f / %+.4f, blue-yellow b %+.4f / %+.4f, colour C %.4f / %.4f' % (lo, min(hi, 1), p[0], g[0], p[1], g[1], p[2], g[2], p[3], g[3]))
    q = [np.mean([np.percentile(two[k][:, 0], (2, 10, 25, 50, 75, 90, 98)) for two in B], 0) for k in (0, 1)]; print('lightness at 2 10 25 50 75 90 98 %: photo', np.round(q[0], 2), 'game', np.round(q[1], 2))


if __name__ == '__main__':
    c, a = sys.argv[1] if len(sys.argv) > 1 else '', sys.argv[2:]
    if c == 'fetch' and a: fetch(a[0], a[1:])
    elif c == 'join' and len(a) > 1: join(a[0], a[1], a[2:])
    elif c == 'tone' and a: tone(a[0], a[1:])
    else: print(__doc__)
